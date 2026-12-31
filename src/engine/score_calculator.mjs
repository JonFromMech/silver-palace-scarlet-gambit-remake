import { CalculateStepType } from './constants.mjs';
import { recognizeHand } from './hand_recognizer.mjs';
import { ScoreSteps } from './score_steps.mjs';

export class ScoreCalculator {
  constructor(lcgRandom, enableDebug = false) {
    this.LCGRandom = lcgRandom;
    this.bEnableDebug = Boolean(enableDebug);
  }

  CalculateWithSteps(gameMgr, config, cards, jokers = [], handLevels = null, heldCards = [], heldCardOrigIndices = null) {
    const scoreSteps = new ScoreSteps();

    scoreSteps.SetCurrentPhase('Recognize');
    const { handType, scoringCards, allHandTypes, origIndices } = recognizeHand(config, cards, jokers);
    if (handType == null) return [0, {}, null, scoreSteps.GetAll()];

    const handCfg = config?.ById?.HandsByType?.get(handType);
    if (!handCfg) return [0, {}, null, scoreSteps.GetAll()];

    const ctx = gameMgr?.BuildScoringContext
      ? gameMgr.BuildScoringContext(scoringCards, allHandTypes)
      : {
          gameManager: gameMgr, config, cards: scoringCards, allHandTypes,
          LCGRandom: null, card: null, cardIndex: null, currentChips: null,
          heldCards: null, totalChips: null, totalMult: null, score: null,
          scoreDetails: null, jokerIndex: null, luckyTriggerCount: null,
        };
    ctx.config = config;
    ctx.playCards = cards;
    ctx.LCGRandom = this.LCGRandom;
    ctx.handType = handType;
    ctx.scoringCards = scoringCards;

    scoreSteps.SetCurrentPhase('Setup');
    for (let ji = 0; ji < jokers.length; ji++) {
      ctx.jokerIndex = ji + 1;
      jokers[ji].EmitOnSetupSteps(ctx, scoreSteps);
    }

    scoreSteps.SetCurrentPhase('BaseScore');
    let handLevel = 1;
    if (gameMgr?.HandLevels?.[handType] != null) handLevel = gameMgr.HandLevels[handType];
    else if (handLevels?.[handType] != null) handLevel = handLevels[handType];

    const baseChips = handCfg.Score + handCfg.GrowthScore * (handLevel - 1);
    const baseMult = handCfg.Rate + handCfg.GrowthRate * (handLevel - 1);

    scoreSteps.Push({
      Type: CalculateStepType.HandRecognized,
      HandType: handType,
      HandName: handCfg.TypeName,
      HandLevel: handLevel,
      ScoringCards: scoringCards,
      AllHandTypes: allHandTypes,
      ChipsDelta: baseChips,
      MultDelta: baseMult,
      MultFactor: 1.0,
      Label: `${handCfg.TypeName} Lv${handLevel} 初始 chips=+${baseChips} mult=+${baseMult}`,
    });

    scoreSteps.SetCurrentPhase('CardModify');
    let modCards = cards;
    for (let ji = 0; ji < jokers.length; ji++) {
      ctx.jokerIndex = ji + 1;
      const res = jokers[ji].EmitOnBeforeScoreSteps(ctx, scoreSteps, modCards);
      if (res != null) modCards = res;
    }

    scoreSteps.SetCurrentPhase('PerCard');
    let totalChips = baseChips;
    let totalMult = baseMult;
    const [cardChips, afterCardMult] = this._RunPhaseC(ctx, jokers, totalMult, scoreSteps, origIndices);
    totalMult = afterCardMult;
    totalChips += cardChips;

    scoreSteps.SetCurrentPhase('PerHeld');
    [totalChips, totalMult] = this._RunPhaseD(ctx, jokers, heldCards ?? [], totalChips, totalMult, scoreSteps, heldCardOrigIndices);

    scoreSteps.SetCurrentPhase('PerJoker');
    for (let ji = 0; ji < jokers.length; ji++) {
      const joker = jokers[ji];
      ctx.jokerIndex = ji + 1;

      const jChips = joker.EmitOnJokerChipsSteps(ctx, scoreSteps);
      if (jChips && jChips !== 0) totalChips += jChips;

      const jMult = joker.EmitOnJokerMultSteps(ctx, scoreSteps);
      if (jMult && jMult !== 0) totalMult += jMult;

      const jMultMul = joker.EmitOnJokerMultMulSteps(ctx, scoreSteps);
      if (jMultMul && jMultMul !== 1) totalMult *= jMultMul;

      ctx.totalMult = totalMult;
      ctx.totalChips = totalChips;
      [totalChips, totalMult] = joker.EmitEditionSteps(ctx, scoreSteps);
    }

    scoreSteps.SetCurrentPhase('AfterScore');
    let scoreDetails = {
      handType, handName: handCfg.TypeName, baseChips, cardChips,
      totalChips, baseMult, totalMult, allHandTypes, scoringCards,
    };

    for (let ji = 0; ji < jokers.length; ji++) {
      ctx.jokerIndex = ji + 1;
      ctx.score = totalChips;
      ctx.scoreDetails = scoreDetails;
      const [newScore, newDetails] = jokers[ji].EmitOnAfterScoreSteps(ctx, scoreSteps);
      if (newScore != null) totalChips = newScore;
      if (newDetails != null) scoreDetails = newDetails;
    }

    const finalScore = totalChips * totalMult;
    scoreSteps.Push({
      Type: CalculateStepType.FinalScore,
      ChipsDelta: 0,
      MultDelta: 0,
      MultFactor: 1.0,
      FinalScore: finalScore,
      FinalChips: totalChips,
      FinalMult: totalMult,
      Label: `最终得分 ${totalChips} x ${totalMult} = ${finalScore}`,
    });

    return [finalScore, scoreDetails, null, scoreSteps.GetAll()];
  }

  _RunPhaseC(ctx, jokers, startMult, scoreSteps, scoringCardOrigIndices) {
    let totalCardChips = 0;
    let currentMult = startMult ?? 1;
    const scoringCards = ctx.cards;

    for (let ci = 0; ci < scoringCards.length; ci++) {
      const card = scoringCards[ci];
      const origIdx = scoringCardOrigIndices?.[ci] ?? (ci + 1);
      scoreSteps.Push({
        Type: CalculateStepType.CardPopUp, Card: card, CardIndex: origIdx,
        ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0,
        Label: `${card.GetFullName()} CardPopUp`,
      });
    }

    for (let ci = 0; ci < scoringCards.length; ci++) {
      const card = scoringCards[ci];
      const origIdx = scoringCardOrigIndices?.[ci] ?? (ci + 1);
      const isStone = Boolean(card.IsStoneCard?.());

      let totalRetriggers = 0;
      const triggerJokerIndices = [];
      if (!card.IsBroken && !isStone) {
        for (let ji = 0; ji < jokers.length; ji++) {
          const r = jokers[ji].GetCardRetriggerCount(card, jokers) || 0;
          if (r >= 1) {
            triggerJokerIndices.push(ji + 1);
            totalRetriggers += r;
          }
        }
      }

      const totalTriggers = totalRetriggers + 1;
      for (let t = 1; t <= totalTriggers; t++) {
        if (card.IsBroken) break;
        if (t > 1) {
          scoreSteps.Push({
            Type: CalculateStepType.CardRetrigger, Card: card, CardIndex: origIdx,
            TriggerIndex: t, TotalTriggers: totalTriggers, TriggerJokerIndices: triggerJokerIndices,
            ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0,
            Label: `${card.GetFullName()} 重触发 (${t}/${totalTriggers})`,
          });
        }

        ctx.cardIndex = origIdx;
        let [cardChips] = card.EmitChipContributionSteps(ctx, scoreSteps);

        ctx.totalMult = currentMult;
        const [newMult, , , contribType, moneyBonus] = card.EmitMultContributionSteps(ctx, scoreSteps);
        if (moneyBonus && moneyBonus > 0) {
          ctx.gameManager?.SetCurrentMoney?.(moneyBonus, 'LuckyCard');
        }
        if (contribType) currentMult = newMult;

        ctx.currentChips = cardChips;
        ctx.totalMult = currentMult;
        [cardChips, currentMult] = card.EmitEditionSteps(ctx, scoreSteps);

        if (!isStone) {
          for (let ji = 0; ji < jokers.length; ji++) {
            const joker = jokers[ji];
            ctx.card = card;
            ctx.cardIndex = origIdx;
            ctx.jokerIndex = ji + 1;
            ctx.currentChips = cardChips;

            cardChips = joker.EmitOnCardChipsSteps(ctx, scoreSteps);
            const mDelta = joker.EmitOnCardMultSteps(ctx, scoreSteps);
            if (mDelta && mDelta !== 0) currentMult += mDelta;
            const mMul = joker.EmitOnCardMultMulSteps(ctx, scoreSteps);
            if (mMul && mMul !== 1) currentMult *= mMul;
          }
        }
        totalCardChips += cardChips;
      }
    }
    return [totalCardChips, currentMult];
  }

  _RunPhaseD(ctx, jokers, heldCards, totalChips, totalMult, scoreSteps, heldCardOrigIndices) {
    if (!heldCards || heldCards.length === 0) return [totalChips, totalMult];
    for (let hi = 0; hi < heldCards.length; hi++) {
      ctx.cardIndex = heldCardOrigIndices?.[hi] ?? (hi + 1);
      const mul = heldCards[hi].EmitHeldEffectSteps(ctx, scoreSteps) ?? 1;
      if (mul !== 1) totalMult *= mul;
    }
    for (let ji = 0; ji < jokers.length; ji++) {
      ctx.heldCards = heldCards;
      ctx.totalChips = totalChips;
      ctx.totalMult = totalMult;
      ctx.jokerIndex = ji + 1;
      [totalChips, totalMult] = jokers[ji].EmitOnHeldCardEffectSteps(ctx, scoreSteps);
    }
    return [totalChips, totalMult];
  }
}
