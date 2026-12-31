import { EBalatroJokerType, EBalatroPorkerHand, EBalatroPorkerSuit, EBalatroShopItemType, EBalatroTarotType } from '../../../data/enums.mjs';
import { CalculateStepType, LiveEventSourceKind, LiveEventType } from '../constants.mjs';
import { getModifiedRules, isCardConsideredFace, isSameSuit } from '../hand_recognizer.mjs';
import { JokerBase } from './joker_base.mjs';

const J = EBalatroJokerType;
const H = EBalatroPorkerHand;
const S = EBalatroPorkerSuit;

function emitGmField(emitter, gm, joker, fieldName, oldVal, newVal) {
  if (!emitter || oldVal === newVal) return;
  emitter.Emit({ Type: LiveEventType.GmFieldChanged, Source: { Kind: LiveEventSourceKind.Joker, Joker: joker }, FieldName: fieldName, OldValue: oldVal, NewValue: newVal, Delta: newVal - oldVal });
}

export class SuitJoker extends JokerBase {
  InitializeByType() {
    this.TargetSuit = this.JokerType === J.GreedJoker ? S.Diamonds : this.JokerType === J.LustJoker ? S.Hearts : this.JokerType === J.WrathJoker ? S.Spades : S.Clubs;
    this.MultBonus = this.Params[0] ?? 3;
  }
  OnCardMult(ctx) {
    const c = ctx.card;
    if (c.SuitDismissed?.() || c.Suit === this.TargetSuit) return this.MultBonus;
    for (const j of ctx.gameManager?.JokerSlots ?? []) {
      if (j.JokerType === J.BlurredJoker) {
        if ((c.Suit === S.Hearts || c.Suit === S.Spades) === (this.TargetSuit === S.Hearts || this.TargetSuit === S.Spades)) return this.MultBonus;
      }
    }
    return 0;
  }
}

export class HandMultJoker extends JokerBase {
  InitializeByType() {
    this.TargetHandType = this.JokerType === J.JoyousJoker ? H.Pair : this.JokerType === J.EccentricJoker ? H.ThreeOfAKind : this.JokerType === J.LunaticJoker ? H.TwoPair : this.JokerType === J.WildJoker ? H.Straight : H.Flush;
    this.MultBonus = this.Params[0] ?? 0;
  }
  OnJokerMult(ctx) { return this.ContainsHandType(ctx.allHandTypes, this.TargetHandType) ? this.MultBonus : 0; }
}

export class HandChipJoker extends JokerBase {
  InitializeByType() {
    this.TargetHandType = this.JokerType === J.TreacherousJoker ? H.Pair : this.JokerType === J.CunningJoker ? H.ThreeOfAKind : this.JokerType === J.CleverJoker ? H.TwoPair : this.JokerType === J.InsidiousJoker ? H.Straight : H.Flush;
    this.ChipsBonus = this.Params[0] ?? 0;
  }
  OnJokerChips(ctx) { return this.ContainsHandType(ctx.allHandTypes, this.TargetHandType) ? this.ChipsBonus : 0; }
}

export class MarkerJoker extends JokerBase {}

export class ConstellationJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 1; this.GrowthMult = this.Params[1] ?? 0.1; this.MultMultiplier = this.Params[2] ?? 1; this.PlanetsUsed = 0; }
  OnPlanetUsed() { this.PlanetsUsed += 1; }
  OnJokerMultMul() { return (this.Params[2] ?? 1) + Math.floor(this.PlanetsUsed / this.TriggerCount) * this.GrowthMult; }
  SerializeCustomState() { return [{ key: 'PlanetsUsed', value: this.PlanetsUsed ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'PlanetsUsed') this.PlanetsUsed = kv.value ?? 0; }
}

export class GoldenJoker extends JokerBase {
  InitializeByType() { this.MoneyPerRound = this.Params[0] ?? 4; }
  OnBlindSettle() { return this.MoneyPerRound; }
}

export class HandMultMulJoker extends JokerBase {
  InitializeByType() { this.TargetHandType = this.Params[0] ?? 0; this.MultValue = this.Params[1] ?? (this.JokerType === J.Order ? 3 : 2); }
  OnJokerMultMul(ctx) { return this.ContainsHandType(ctx.allHandTypes, this.TargetHandType) ? this.MultValue : 1; }
}

export class HappyAndyJoker extends JokerBase {
  InitializeByType() { this.HandLimitReduce = this.Params[0] ?? 1; this.DiscardsIncrease = this.Params[1] ?? 3; }
  GetHandLimitModifier() { return -this.HandLimitReduce; }
  GetDiscardsPerRoundModifier() { return this.DiscardsIncrease; }
  OnRemoveFromHand(gm) {
    gm.HandLimit = Math.max(gm.HandLimit - this.GetHandLimitModifier(), 0);
    gm.DiscardsRemaining = Math.max(gm.DiscardsRemaining - this.GetDiscardsPerRoundModifier(), 0);
    gm.RefillHand?.();
  }
  EmitOnRemoveFromHandEvents(emitter, gm) {
    const [oh, od] = [gm.HandLimit, gm.DiscardsRemaining];
    this.OnRemoveFromHand(gm);
    emitGmField(emitter, gm, this, 'HandLimit', oh, gm.HandLimit);
    emitGmField(emitter, gm, this, 'DiscardsRemaining', od, gm.DiscardsRemaining);
  }
}

export class CastleJoker extends JokerBase {
  InitializeByType() { this.TargetSuit = this.LCGRandom.randomInt(1, 4); this.DiscardCountRequired = this.Params[0] ?? 1; this.GrowthChips = this.Params[1] ?? 3; this.Chips = this.Params[2] ?? 0; }
  OnDiscard(cards) {
    if (!cards) return;
    let cnt = 0;
    for (const c of cards) if (c.SuitDismissed?.() || c.Suit === this.TargetSuit) cnt += 1;
    this.Chips += Math.floor(cnt / this.DiscardCountRequired) * this.GrowthChips;
  }
  OnRoundEnd() { this.TargetSuit = this.LCGRandom.randomInt(1, 4); }
  OnJokerChips() { return this.Chips; }
  GetTrackedScoringAttributes() { return ['Chips']; }
  SerializeCustomState() { return [{ key: 'TargetSuit', value: this.TargetSuit ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'TargetSuit' && kv.value > 0) this.TargetSuit = kv.value; }
  EmitOnRoundEndEvents(emitter, gm, ji) {
    const os = this.TargetSuit;
    this.OnRoundEnd(gm);
    if (emitter && os !== this.TargetSuit) emitter.Emit({ Type: LiveEventType.JokerAttrChanged, Source: { Kind: LiveEventSourceKind.Joker, Joker: this, JokerIndex: ji }, AttributeName: 'TargetSuit', OldValue: os, NewValue: this.TargetSuit, Delta: this.TargetSuit - os, Trigger: 'OnRoundEnd', JokerIndex: ji });
  }
}

export class YorickJoker extends JokerBase {
  InitializeByType() { this.TotalDiscarded = 0; this.DiscardThreshold = this.Params[0] ?? 23; this.GrowthMult = this.Params[1] ?? 1; this.MultMultiplier = this.Params[2] ?? 1; }
  OnDiscard(cards) { this.TotalDiscarded += cards?.length ?? 0; this.MultMultiplier = (this.Params[2] ?? 1) + Math.floor(this.TotalDiscarded / this.DiscardThreshold) * this.GrowthMult; }
  OnJokerMultMul() { return this.MultMultiplier; }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
  SerializeCustomState() { return [{ key: 'TotalDiscarded', value: this.TotalDiscarded ?? 0 }]; }
  DeserializeCustomState(kvList) {
    for (const kv of kvList ?? []) if (kv.key === 'TotalDiscarded') this.TotalDiscarded = kv.value ?? 0;
    this.MultMultiplier = (this.Params[2] ?? 1) + Math.floor(this.TotalDiscarded / this.DiscardThreshold) * this.GrowthMult;
  }
}

export class TheBannerJoker extends JokerBase {
  OnJokerChips(ctx) { return (ctx.gameManager?.DiscardsRemaining ?? 0) * (this.Params[0] ?? 30); }
}

export class FacelessJoker extends JokerBase {
  InitializeByType() { this.MinFaceCards = this.Params[0] ?? 3; this.MoneyReward = this.Params[1] ?? 5; }
  OnDiscard(cards, gm) {
    if (!cards) return;
    let cnt = 0;
    for (const c of cards) if (isCardConsideredFace(c, gm?.JokerSlots)) cnt += 1;
    if (cnt >= this.MinFaceCards && gm) gm.CurrentMoney += this.MoneyReward;
  }
}

export class FibonacciJoker extends JokerBase {
  InitializeByType() {
    const p = this.Params;
    this.MultBonusPerCard = p[p.length - 1] ?? 8;
    this.TriggerNumbers = p.length > 1 ? p.slice(0, -1).map((x) => x ?? 0) : [1, 2, 3, 5, 8];
  }
  OnCardMult(ctx) { return this.TriggerNumbers.includes(ctx.card?.Number) ? this.MultBonusPerCard : 0; }
}

export class FailedStandUpJoker extends JokerBase {
  InitializeByType() {
    const p = this.Params;
    this.RetriggerCount = p[p.length - 1] ?? 1;
    this.TriggerNumbers = p.length > 1 ? p.slice(0, -1).map((x) => x ?? 0) : [2, 3, 4, 5];
  }
  GetCardRetriggerCount(card) { return this.TriggerNumbers.includes(card?.Number) ? this.RetriggerCount : 0; }
}

export class TheRunnerJoker extends JokerBase {
  InitializeByType() { this.TargetHandType = this.Params[0] ?? 0; this.GrowthChips = this.Params[1] ?? 15; this.Chips = 0; }
  GetTrackedScoringAttributes() { return ['Chips']; }
  OnJokerChips(ctx) {
    if (!this.ContainsHandType(ctx.allHandTypes, this.TargetHandType)) return this.Chips;
    this.Chips = (this.Chips ?? 0) + this.GrowthChips;
    return this.Chips;
  }
}

export class HorrorFaceJoker extends JokerBase {
  InitializeByType() { this.ChipsBonus = this.Params[0] ?? 30; }
  OnCardChips(ctx) { return isCardConsideredFace(ctx.card, ctx.gameManager?.JokerSlots) ? ctx.currentChips + this.ChipsBonus : ctx.currentChips; }
}

export class PhotographJoker extends JokerBase {
  InitializeByType() { this.FaceMultiplier = this.Params[0] ?? 2; this._triggeredThisScore = false; this._triggeredCardIndex = null; }
  OnBeforeScore(cards) { this._triggeredThisScore = false; this._triggeredCardIndex = null; return cards; }
  OnCardMultMul(ctx) {
    if (this._triggeredCardIndex != null && ctx.cardIndex === this._triggeredCardIndex) return this.FaceMultiplier;
    if (!this._triggeredThisScore && isCardConsideredFace(ctx.card, ctx.gameManager?.JokerSlots)) {
      this._triggeredThisScore = true;
      this._triggeredCardIndex = ctx.cardIndex;
      return this.FaceMultiplier;
    }
    return 1;
  }
}

export class ComedyAndTragedyJoker extends JokerBase {
  InitializeByType() { this.RetriggerCount = this.Params[0] ?? 1; }
  GetCardRetriggerCount(card, jokers) { return isCardConsideredFace(card, jokers) ? this.RetriggerCount : 0; }
}

export class TribouletJoker extends JokerBase {
  InitializeByType() {
    const p = this.Params;
    this.MultValue = p[p.length - 1] ?? 2;
    this.TriggerNumbers = p.length > 1 ? p.slice(0, -1).map((x) => x ?? 0) : [12, 13];
  }
  OnCardMultMul(ctx) { return this.TriggerNumbers.includes(ctx.card?.Number) ? this.MultValue : 1; }
}

export class MysticSummitJoker extends JokerBase {
  OnJokerMult(ctx) { return ctx.gameManager?.DiscardsRemaining === 0 ? (this.Params[0] ?? 15) : 0; }
}

export class StoneJoker extends JokerBase {
  InitializeByType() { this.BuffTypeID = this.Params[0] ?? 0; this.ChipsPerCard = this.Params[1] ?? 25; }
  OnJokerChips(ctx) {
    const gm = ctx.gameManager;
    if (!gm) return 0;
    let cnt = 0;
    for (const l of [gm.DeckCards, gm.HandCards, gm.DiscardPile, gm.PlayedCards]) {
      for (const c of l ?? []) if (c.BuffType === this.BuffTypeID) cnt += 1;
    }
    return cnt * this.ChipsPerCard;
  }
}

export class HologramJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 1; this.GrowthMult = this.Params[1] ?? 0.25; this.MultMultiplier = this.Params[2] ?? 1; this.CardsAdded = 0; }
  OnCardAddedToDeck() { this.CardsAdded += 1; this.MultMultiplier = (this.Params[2] ?? 1) + Math.floor(this.CardsAdded / this.TriggerCount) * this.GrowthMult; }
  OnJokerMultMul() { return this.MultMultiplier; }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
}

export class MarbleJoker extends JokerBase {
  OnRoundStart(gm) {
    if (!gm) return;
    const [num, suit] = gm.RandomPoker();
    gm.AddPokerToDeck(num, suit, 8);
    this._lastAddedNumber = num; this._lastAddedSuit = suit; this._lastAddedBuff = 8;
  }
  EmitOnRoundStartEvents(emitter, gm) {
    this.OnRoundStart(gm);
    if (emitter && this._lastAddedNumber != null) emitter.Emit({ Type: LiveEventType.DeckChanged, Source: { Kind: LiveEventSourceKind.Joker, Joker: this }, Action: 'add', Number: this._lastAddedNumber, Suit: this._lastAddedSuit, BuffType: this._lastAddedBuff });
  }
}

export class AbstractJoker extends JokerBase {
  InitializeByType() { this.MultPerJoker = this.Params[0] ?? 3; this.InitMult = this.Params[1] ?? 0; }
  OnJokerMult(ctx) { return this.InitMult + (ctx.gameManager?.JokerSlots?.length ?? 0) * this.MultPerJoker; }
}

export class SpaceJoker extends JokerBase {
  EmitOnSetupSteps(ctx, scoreSteps) {
    const ht = ctx.handType;
    if (ht == null || !this.LCGRandom) return;
    const prob = this.Params[0] ?? 2500;
    if (this.LCGRandom.randomInt(10000) > prob) return;
    const gm = ctx.gameManager;
    if (!gm) return;
    const oldLv = gm.HandLevels?.[ht] ?? 1;
    if (!gm.UpgradeHand(ht, 0, this.Config.ID)) return;
    const newLv = gm.HandLevels?.[ht] ?? (oldLv + 1);
    scoreSteps?.Push({ Type: CalculateStepType.JokerGrowUP, Joker: this, JokerIndex: ctx.jokerIndex, Label: `太空小丑升级牌型JokerGrowUP handType=${ht} Lv${oldLv} → Lv${newLv}` });
    scoreSteps?.Push({ Type: CalculateStepType.HandLevelUp, Joker: this, JokerIndex: ctx.jokerIndex, HandType: ht, OldLevel: oldLv, NewLevel: newLv, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `太空小丑升级牌型 handType=${ht} Lv${oldLv} → Lv${newLv}` });
  }
}

export class AcrobatJoker extends JokerBase {
  OnJokerMultMul(ctx) { return ctx.gameManager?.HandsRemaining === 1 ? (this.Params[0] ?? 3) : 1; }
}

export class SatelliteJoker extends JokerBase {
  InitializeByType() { this.MoneyPerType = this.Params[0] ?? 1; this.InitMoney = this.Params[1] ?? 0; }
  OnBlindSettle(gm) {
    if (!gm) return 0;
    let t = 0;
    for (const c of Object.values(gm.UsedPlanetTypes ?? {})) t += c;
    return this.InitMoney + t * this.MoneyPerType;
  }
}

export class SteelJoker extends JokerBase {
  InitializeByType() {
    this.BuffTypeSet = new Set();
    for (const v of this.Config?.Param1 ?? []) {
      const n = Number(String(v).trim());
      if (!Number.isNaN(n)) this.BuffTypeSet.add(n);
    }
    const p = this.Config?.Param ?? [];
    this.TriggerCount = p[0] != null ? Number(String(p[0]).trim()) : 1;
    this.MultPerCard = p[1] != null ? Number(String(p[1]).trim()) : 0;
  }
  _CountBuffCardsInFullDeck(gm) {
    if (!gm) return 0;
    let cnt = 0;
    for (const l of [gm.DeckCards, gm.HandCards, gm.PlayedCards, gm.DiscardPile]) {
      for (const c of l ?? []) if (c.BuffType && this.BuffTypeSet.has(c.BuffType)) cnt += 1;
    }
    return cnt;
  }
  OnJokerMultMul(ctx) {
    if ((this.TriggerCount ?? 0) <= 0) return 1;
    const triggers = Math.floor(this._CountBuffCardsInFullDeck(ctx.gameManager) / this.TriggerCount);
    return triggers > 0 ? 1 + triggers * (this.MultPerCard ?? 0) : 1;
  }
}

export class EvenStevenJoker extends JokerBase {
  OnCardMult(ctx) { const n = ctx.card?.Number; return (n >= 2 && n <= 10 && n % 2 === 0) ? (this.Params[0] ?? 4) : 0; }
}

export class OddToddJoker extends JokerBase {
  InitializeByType() {
    const p = this.Params;
    this.ChipsValue = p[p.length - 1] ?? 31;
    this.TriggerNumbers = p.length > 1 ? p.slice(0, -1).map((x) => x ?? 0) : [1, 3, 5, 7, 9];
    this._triggerSet = new Set(this.TriggerNumbers);
  }
  OnCardChips(ctx) { return this._triggerSet.has(ctx.card?.Number) ? ctx.currentChips + this.ChipsValue : ctx.currentChips; }
}

export class VampireJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 1; this.GrowthMult = this.Params[1] ?? 0.1; this.MultMultiplier = this.Params[2] ?? 1; this.EnhancedCardCount = 0; }
  EmitOnBeforeScoreSteps(ctx, scoreSteps, cards) {
    const oldMult = this.MultMultiplier;
    const devoured = [];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c.BuffType != null && c.BuffType > 0) {
        const bb = c.BuffType;
        c.RemoveBuff();
        this.EnhancedCardCount += 1;
        devoured.push(i + 1);
        scoreSteps?.Push({ Type: CalculateStepType.JokerVampireDevour, Joker: this, JokerIndex: ctx.jokerIndex, Card: c, CardIndex: i + 1, BuffBefore: bb, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `吸血鬼 → ${c.GetFullName()} 吞 enhancement` });
      }
    }
    if (devoured.length > 0) scoreSteps?.Push({ Type: CalculateStepType.JokerVampireDevourAnim, Joker: this, JokerIndex: ctx.jokerIndex, CardIndices: devoured, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `吸血鬼 → 吞 ${devoured.length} 张增强牌` });
    this.MultMultiplier = (this.Params[2] ?? 1) + Math.floor(this.EnhancedCardCount / this.TriggerCount) * this.GrowthMult;
    const delta = this.MultMultiplier - oldMult;
    if (Math.abs(delta) >= 1e-6) scoreSteps?.Push({ Type: CalculateStepType.JokerVampireGainMult, Joker: this, JokerIndex: ctx.jokerIndex, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, OldValue: oldMult, NewValue: this.MultMultiplier, Delta: delta, Label: `吸血鬼 → 倍率成长 ×${oldMult} → ×${this.MultMultiplier}` });
    return cards;
  }
  OnJokerMultMul() { return this.MultMultiplier; }
  SerializeCustomState() { return [{ key: 'EnhancedCardCount', value: this.EnhancedCardCount ?? 0 }]; }
  DeserializeCustomState(kvList) {
    for (const kv of kvList ?? []) if (kv.key === 'EnhancedCardCount') {
      this.EnhancedCardCount = kv.value ?? 0;
      this.MultMultiplier = (this.Params[2] ?? 1) + Math.floor(this.EnhancedCardCount / this.TriggerCount) * this.GrowthMult;
    }
  }
}

export class JugglerJoker extends JokerBase {
  GetHandLimitModifier() { return this.Params[0] ?? 1; }
  OnRemoveFromHand(gm) { gm.HandLimit = Math.max(gm.HandLimit - this.GetHandLimitModifier(), 0); }
  EmitOnRemoveFromHandEvents(emitter, gm) { const o = gm.HandLimit; this.OnRemoveFromHand(gm); emitGmField(emitter, gm, this, 'HandLimit', o, gm.HandLimit); }
}

export class DrunkardJoker extends JokerBase {
  GetDiscardsPerRoundModifier() { return this.Params[0] ?? 1; }
  OnRemoveFromHand(gm) { gm.DiscardsRemaining = Math.max(gm.DiscardsRemaining - this.GetDiscardsPerRoundModifier(), 0); }
  EmitOnRemoveFromHandEvents(emitter, gm) { const o = gm.DiscardsRemaining; this.OnRemoveFromHand(gm); emitGmField(emitter, gm, this, 'DiscardsRemaining', o, gm.DiscardsRemaining); }
}

export class UseItemJoker extends JokerBase {
  InitializeByType() { this.ItemTypeID = this.Params[0] ?? 0; this.TriggerCount = Math.max(1, this.Params[1] ?? 1); this.GrowthMult = this.Params[2] ?? 0; this.MultMultiplier = this.Params[3] ?? 1; this._useCount = 0; }
  OnItemUsed(itemType) {
    if (this.ItemTypeID !== 0 && itemType !== this.ItemTypeID) return;
    this._useCount += 1;
    this.MultMultiplier = (this.Params[3] ?? 1) + Math.floor(this._useCount / this.TriggerCount) * this.GrowthMult;
  }
  OnJokerMultMul() { return this.MultMultiplier; }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
  SerializeCustomState() { return [{ key: 'UseCount', value: this._useCount ?? 0 }]; }
  DeserializeCustomState(kvList) {
    for (const kv of kvList ?? []) if (kv.key === 'UseCount') {
      this._useCount = kv.value ?? 0;
      this.MultMultiplier = (this.Params[3] ?? 1) + Math.floor(this._useCount / this.TriggerCount) * this.GrowthMult;
    }
  }
}

export class KingJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 1; this.GrowthChips = this.Params[1] ?? 0; this.Chips = this.Params[2] ?? 0; this._pendingFaceCards = 0; }
  OnDiscard(cards, gm) {
    if (!cards) return;
    for (const c of cards) if (isCardConsideredFace(c, gm?.JokerSlots)) this._pendingFaceCards += 1;
    const t = Math.floor(this._pendingFaceCards / this.TriggerCount);
    if (t > 0) { this.Chips += t * this.GrowthChips; this._pendingFaceCards %= this.TriggerCount; }
  }
  OnJokerChips() { return this.Chips; }
  GetTrackedScoringAttributes() { return ['Chips']; }
  SerializeCustomState() { return [{ key: 'Chips', value: this.Chips ?? 0 }, { key: 'Pending', value: this._pendingFaceCards ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) { if (kv.key === 'Chips') this.Chips = kv.value ?? 0; else if (kv.key === 'Pending') this._pendingFaceCards = kv.value ?? 0; } }
}

export class DiscordGrowJoker extends JokerBase {
  InitializeByType() { this.MinDiscards = this.Params[0] ?? 0; this.GrowthMult = this.Params[1] ?? 0; this.MultMultiplier = this.Params[2] ?? 1; }
  OnRoundEnd(gm) { if (gm && gm.DiscardsRemaining >= this.MinDiscards) this.MultMultiplier += this.GrowthMult; }
  OnJokerMultMul() { return this.MultMultiplier; }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
  SerializeCustomState() { return [{ key: 'MultMultiplier', value: Math.floor(this.MultMultiplier * 1000) }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'MultMultiplier') this.MultMultiplier = (kv.value ?? 1000) / 1000; }
}

export class DiscordMoneyJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 1; this.MoneyValue = this.Params[1] ?? 0; }
  OnDiscard(cards, gm) {
    if (!cards) return;
    let cnt = 0;
    for (const c of cards) if (c.BuffType != null && c.BuffType > 0) cnt += 1;
    if (cnt >= this.TriggerCount && gm) gm.CurrentMoney += this.MoneyValue;
  }
}

export class JQKMultJoker extends JokerBase {
  InitializeByType() { this.MultValue = this.Params[0] ?? 0; }
  OnCardMult(ctx) { return isCardConsideredFace(ctx.card, ctx.gameManager?.JokerSlots) ? this.MultValue : 0; }
}

export class DiscordMultJoker extends JokerBase {
  InitializeByType() { this.MinDiscards = this.Params[0] ?? 0; this.MultValue = this.Params[1] ?? 0; }
  OnJokerMult(ctx) { return (ctx.gameManager && ctx.gameManager.DiscardsRemaining >= this.MinDiscards) ? this.MultValue : 0; }
}

class DoctorBaseJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 0; this.RecoverCount = this.Params[1] ?? 0; this._roundBuff = 0; this._pendingRecover = 0; }
  OnRoundEnd() { this._roundBuff = 0; this._pendingRecover = 0; }
}
export class Doctor1Joker extends DoctorBaseJoker {
  OnBeforeScore(cards) { if (this.TriggerCount > 0) { for (const c of cards) if (c.BuffType > 0) this._roundBuff += 1; const t = Math.floor(this._roundBuff / this.TriggerCount); if (t > 0) { this._pendingRecover += t * this.RecoverCount; this._roundBuff %= this.TriggerCount; } } return cards; }
  OnJokerChips(ctx) { if (this._pendingRecover > 0 && ctx.gameManager) { ctx.gameManager.DiscardsRemaining += this._pendingRecover; this._pendingRecover = 0; } return 0; }
}
export class Doctor2Joker extends DoctorBaseJoker {
  OnBeforeScore(cards) { if (this.TriggerCount > 0) { for (const c of cards) if (c.BuffType > 0) this._roundBuff += 1; const t = Math.floor(this._roundBuff / this.TriggerCount); if (t > 0) { this._pendingRecover += t * this.RecoverCount; this._roundBuff %= this.TriggerCount; } } return cards; }
  OnJokerChips(ctx) { if (this._pendingRecover > 0 && ctx.gameManager) { ctx.gameManager.HandsRemaining += this._pendingRecover; this._pendingRecover = 0; } return 0; }
}
export class Doctor3Joker extends DoctorBaseJoker {
  OnBeforeScore(cards) { if (this.TriggerCount > 0) { for (const c of cards) if (isCardConsideredFace(c, null)) this._roundBuff += 1; const t = Math.floor(this._roundBuff / this.TriggerCount); if (t > 0) { this._pendingRecover += t * this.RecoverCount; this._roundBuff %= this.TriggerCount; } } return cards; }
  OnJokerChips(ctx) { if (this._pendingRecover > 0 && ctx.gameManager) { ctx.gameManager.DiscardsRemaining += this._pendingRecover; this._pendingRecover = 0; } return 0; }
}
export class Doctor4Joker extends DoctorBaseJoker {
  OnBeforeScore(cards) { if (this.TriggerCount > 0) { for (const c of cards) if (isCardConsideredFace(c, null)) this._roundBuff += 1; const t = Math.floor(this._roundBuff / this.TriggerCount); if (t > 0) { this._pendingRecover += t * this.RecoverCount; this._roundBuff %= this.TriggerCount; } } return cards; }
  OnJokerChips(ctx) { if (this._pendingRecover > 0 && ctx.gameManager) { ctx.gameManager.HandsRemaining += this._pendingRecover; this._pendingRecover = 0; } return 0; }
}

export class HandAllLevelChipsJoker extends JokerBase {
  InitializeByType() { this.Coefficient = this.Params[0] ?? 0; }
  OnJokerChips(ctx) {
    const levels = ctx.gameManager?.HandLevels;
    if (!levels) return 0;
    let sum = 0;
    for (const lv of Object.values(levels)) sum += lv ?? 1;
    return sum * this.Coefficient;
  }
}

export class HandAllLevelMultJoker extends JokerBase {
  InitializeByType() { this.Coefficient = this.Params[0] ?? 0; }
  OnJokerMult(ctx) {
    const levels = ctx.gameManager?.HandLevels;
    if (!levels) return 0;
    let sum = 0;
    for (const lv of Object.values(levels)) sum += lv ?? 1;
    return sum * this.Coefficient;
  }
}

export class HandLevelUpJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 0; this.PlayHandType = this.Params[1] ?? 0; this.UpgradeHandType = this.Params[2] ?? 0; this.TotalPlayCount = 0; }
  EmitOnSetupSteps(ctx, scoreSteps) {
    const gm = ctx.gameManager;
    if (!gm || this.UpgradeHandType <= 0 || this.TriggerCount <= 0) return;
    if ((ctx.allHandTypes?.[0] ?? 0) !== this.PlayHandType) return;
    this.TotalPlayCount += 1;
    if (Math.floor(this.TotalPlayCount / this.TriggerCount) > Math.floor((this.TotalPlayCount - 1) / this.TriggerCount)) {
      const oldLv = gm.HandLevels?.[this.UpgradeHandType] ?? 1;
      if (gm.UpgradeHand(this.UpgradeHandType, 0, this.Config.ID) && scoreSteps) {
        const newLv = gm.HandLevels?.[this.UpgradeHandType] ?? (oldLv + 1);
        scoreSteps.Push({ Type: CalculateStepType.JokerGrowUP, Joker: this, JokerIndex: ctx.jokerIndex, Label: `偏爱之冠小丑升级牌型JokerGrowUP handType=${this.UpgradeHandType} Lv${oldLv} → Lv${newLv}` });
        scoreSteps.Push({ Type: CalculateStepType.HandLevelUp, Joker: this, JokerIndex: ctx.jokerIndex, HandType: this.UpgradeHandType, OldLevel: oldLv, NewLevel: newLv, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `偏爱之冠小丑升级牌型HandLevelUp handType=${this.UpgradeHandType} Lv${oldLv} → Lv${newLv}` });
      }
    }
  }
  SerializeCustomState() { return [{ key: 'TotalPlayCount', value: this.TotalPlayCount ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'TotalPlayCount') this.TotalPlayCount = kv.value ?? 0; }
}

export class SameHandJoker extends JokerBase {
  InitializeByType() {
    const p = this.Params;
    this.MoneyValue = p[p.length - 1] ?? 0;
    this.TargetHandTypes = p.slice(0, -1).map((x) => x ?? 0);
    this.TargetHandType = this.TargetHandTypes.length === 1 ? (this.TargetHandTypes[0] ?? 0) : 0;
    this.LastHandType = 0;
    this._currentHandType = 0;
  }
  EmitOnSetupSteps(ctx, scoreSteps) {
    const ht = ctx.allHandTypes?.[0] ?? 0;
    this._currentHandType = ht;
    const matched = this.TargetHandTypes.length > 0 ? this.TargetHandTypes.includes(ht) : ht === this.TargetHandType;
    if (matched && ht !== 0 && ht === this.LastHandType && ctx.gameManager) {
      const gm = ctx.gameManager;
      const oldMoney = gm.CurrentMoney ?? 0;
      gm.CurrentMoney = oldMoney + this.MoneyValue;
      scoreSteps?.Push({ Type: CalculateStepType.SameHandMoney, Joker: this, JokerIndex: ctx.jokerIndex, HandType: ht, MoneyBonus: this.MoneyValue, OldMoney: oldMoney, NewMoney: gm.CurrentMoney, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `连击奖励: handType=${ht} +$${this.MoneyValue}` });
    }
    this.LastHandType = ht;
  }
  OnRoundEnd() { this.LastHandType = 0; }
  SerializeCustomState() { return [{ key: 'LastHandType', value: this.LastHandType ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'LastHandType') this.LastHandType = kv.value ?? 0; }
}

export class HandGrowJoker extends JokerBase {
  InitializeByType() { this.TargetHandType = this.Params[0] ?? 0; this.GrowthMult = this.Params[1] ?? 0; this.Mult = this.Params[2] ?? 0; this._accumulated = false; }
  OnBeforeScore(cards) { this._accumulated = false; return cards; }
  OnJokerMult(ctx) {
    if (!this._accumulated && ctx.allHandTypes) {
      this._accumulated = true;
      if (ctx.allHandTypes.includes(this.TargetHandType)) this.Mult += this.GrowthMult;
    }
    return this.Mult;
  }
  GetTrackedScoringAttributes() { return ['Mult']; }
  SerializeCustomState() { return [{ key: 'Mult', value: Math.floor(this.Mult * 1000) }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'Mult') this.Mult = (kv.value ?? 0) / 1000; }
}

export class OneTurnKillJoker extends JokerBase {
  InitializeByType() { this.TriggerCount = this.Params[0] ?? 0; this.GrowthMult = this.Params[1] ?? 0; this.MultMultiplier = this.Params[2] ?? 1; this.MoneyValue = this.Params[3] ?? 0; this._handsPlayed = 0; this._triggered = false; this.AddMoney = false; }
  OnRoundStart() { this._handsPlayed = 0; this._triggered = false; this.bAddMoney = false; this.AddMoney = false; }
  OnBeforeScore(cards) { this._handsPlayed += 1; return cards; }
  OnRoundEnd(gm) {
    if (this._triggered) return;
    this._triggered = true;
    if ((gm._lastScoreAchieved ?? 0) >= (gm.TargetScore ?? 0) && this._handsPlayed <= this.TriggerCount) this.MultMultiplier += this.GrowthMult;
    else this.AddMoney = true;
  }
  OnBlindSettle() { return this.AddMoney ? this.MoneyValue : 0; }
  OnJokerMultMul() { return this.MultMultiplier; }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
  SerializeCustomState() { return [{ key: 'MultMultiplier', value: Math.floor(this.MultMultiplier * 1000) }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'MultMultiplier') this.MultMultiplier = (kv.value ?? 1000) / 1000; }
}

export class Poor1Joker extends JokerBase {
  InitializeByType() { this.TriggerCount = Math.max(1, this.Params[0] ?? 1); this.GrowthChips = this.Params[1] ?? 0; this.Chips = this.Params[2] ?? 0; this._pendingNonScoring = 0; }
  OnJokerChips(ctx) {
    const ns = Math.max(0, (ctx.gameManager?.PlayedCards?.length ?? 0) - (ctx.cards?.length ?? 0));
    if (ns > 0) { this._pendingNonScoring += ns; const t = Math.floor(this._pendingNonScoring / this.TriggerCount); if (t > 0) { this.Chips += t * this.GrowthChips; this._pendingNonScoring %= this.TriggerCount; } }
    return this.Chips;
  }
  GetTrackedScoringAttributes() { return ['Chips']; }
  SerializeCustomState() { return [{ key: 'Chips', value: this.Chips ?? 0 }, { key: 'Pending', value: this._pendingNonScoring ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) { if (kv.key === 'Chips') this.Chips = kv.value ?? 0; else if (kv.key === 'Pending') this._pendingNonScoring = kv.value ?? 0; } }
}

export class Poor2Joker extends JokerBase {
  InitializeByType() { this.TriggerCount = Math.max(1, this.Params[0] ?? 1); this.GrowthMult = this.Params[1] ?? 0; this.Mult = this.Params[2] ?? 0; this._pendingNonScoring = 0; }
  OnJokerMult(ctx) {
    const ns = Math.max(0, (ctx.playCards?.length ?? 0) - (ctx.cards?.length ?? 0));
    if (ns > 0) { this._pendingNonScoring += ns; const t = Math.floor(this._pendingNonScoring / this.TriggerCount); if (t > 0) { this.Mult += t * this.GrowthMult; this._pendingNonScoring %= this.TriggerCount; } }
    return this.Mult;
  }
  GetTrackedScoringAttributes() { return ['Mult']; }
  SerializeCustomState() { return [{ key: 'Mult', value: Math.floor(this.Mult * 1000) }, { key: 'Pending', value: this._pendingNonScoring ?? 0 }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) { if (kv.key === 'Mult') this.Mult = (kv.value ?? 0) / 1000; else if (kv.key === 'Pending') this._pendingNonScoring = kv.value ?? 0; } }
}

export class MagicJoker extends JokerBase {
  InitializeByType() {
    this.TargetHandType = this.Params[0] ?? 0;
    this.BuffTypes = this.Params.slice(1).filter((x) => x && x !== 0);
  }
  OnBeforeScore(cards, _gm, ctx, scoreSteps) {
    if ((ctx.allHandTypes?.[0] ?? 0) !== this.TargetHandType || this.BuffTypes.length === 0) return cards;
    const addedIdx = []; const addedCards = [];
    for (let i = 0; i < ctx.cards.length; i++) {
      const c = ctx.cards[i];
      if (c.BuffType == null || c.BuffType === 0) {
        const buff = this.BuffTypes[this.LCGRandom.randomInt(this.BuffTypes.length) - 1];
        if (buff != null) { addedIdx.push(i + 1); addedCards.push(c); c.ApplyBuff(buff); }
      }
    }
    if (scoreSteps && addedIdx.length > 0) {
      scoreSteps.Push({ Type: CalculateStepType.JokerShake, Joker: this, JokerIndex: ctx.jokerIndex, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `独角小丑 → 添加 ${addedIdx.length} 张增强牌` });
      scoreSteps.Push({ Type: CalculateStepType.CardAddBuff, Joker: this, JokerIndex: ctx.jokerIndex, Cards: addedCards, CardIndices: addedIdx, ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0, Label: `独角小丑 → 添加 ${addedIdx.length} 张增强牌` });
    }
    return cards;
  }
}

export class RefreshStronger1Joker extends JokerBase {
  InitializeByType() { this.RefreshInterval = Math.max(1, this.Params[0] ?? 1); this.ChipsGrowth = this.Params[1] ?? 0; this.Chips = this.Params[2] ?? 0; this.MultGrowth = this.Params[3] ?? 0; this.Mult = this.Params[4] ?? 0; this.SavedRefreshCount = this.SavedRefreshCount ?? 0; }
  _getRefreshTimes(gm) { return Math.floor(((this.SavedRefreshCount ?? 0) + (gm?.ShopRefreshCount ?? 0)) / Math.max(1, this.RefreshInterval ?? 1)); }
  OnRoundEnd(gm) { this.SavedRefreshCount = (this.SavedRefreshCount ?? 0) + (gm?.ShopRefreshCount ?? 0); }
  OnJokerChips(ctx) { return this.Chips + this._getRefreshTimes(ctx.gameManager) * this.ChipsGrowth; }
  OnJokerMult(ctx) { return this.Mult + this._getRefreshTimes(ctx.gameManager) * this.MultGrowth; }
  SerializeCustomState() { return [{ key: 'SavedRefreshCount', value: this.SavedRefreshCount ?? 0 }]; }
  DeserializeCustomState(kvList) { this.SavedRefreshCount = 0; for (const kv of kvList ?? []) if (kv.key === 'SavedRefreshCount') this.SavedRefreshCount = kv.value ?? 0; }
}

export class RefreshStronger2Joker extends JokerBase {
  InitializeByType() { this.RefreshInterval = Math.max(1, this.Params[0] ?? 1); this.ChipsGrowth = this.Params[1] ?? 0; this.Chips = this.Params[2] ?? 0; this.MultGrowthMul = this.Params[3] ?? 0; this.MultMultiplier = this.Params[4] ?? 1; this.SavedRefreshCount = this.SavedRefreshCount ?? 0; this.RefreshCountAfterBuy = 0; this.AlreadyAddToHand = false; }
  _getRefreshTimes(gm) { return Math.floor(((this.SavedRefreshCount ?? 0) + (gm?.ShopRefreshCount ?? 0) - (this.RefreshCountAfterBuy ?? 0)) / Math.max(1, this.RefreshInterval ?? 1)); }
  OnAddToHand(gm) { if (this.AlreadyAddToHand) return; this.RefreshCountAfterBuy = gm?.ShopRefreshCount ?? 0; this.AlreadyAddToHand = true; }
  OnRoundEnd(gm) { this.SavedRefreshCount = (this.SavedRefreshCount ?? 0) + (gm?.ShopRefreshCount ?? 0); this.RefreshCountAfterBuy = 0; }
  OnJokerChips(ctx) { return this.Chips + this._getRefreshTimes(ctx.gameManager) * this.ChipsGrowth; }
  OnJokerMultMul(ctx) { return this.MultMultiplier + this._getRefreshTimes(ctx.gameManager) * this.MultGrowthMul; }
  SerializeCustomState() { return [{ key: 'SavedRefreshCount', value: this.SavedRefreshCount ?? 0 }, { key: 'RefreshCountAfterBuy', value: this.RefreshCountAfterBuy ?? 0 }]; }
  DeserializeCustomState(kvList) { this.SavedRefreshCount = 0; for (const kv of kvList ?? []) { if (kv.key === 'SavedRefreshCount') this.SavedRefreshCount = kv.value ?? 0; else if (kv.key === 'RefreshCountAfterBuy') this.RefreshCountAfterBuy = kv.value ?? 0; } }
}

export class HandLevelChipsJoker extends JokerBase {
  InitializeByType() { this.Coefficient = this.Params[0] ?? 1; this.ChipsPerLevel = this.Params[1] ?? 0; }
  OnJokerChips(ctx) {
    const gm = ctx.gameManager;
    if (!gm?.HandLevels || !ctx.allHandTypes?.length) return 0;
    const lv = gm.HandLevels[ctx.allHandTypes[0]] ?? 1;
    this.ChipsValue = Math.floor(lv / (this.Coefficient > 0 ? this.Coefficient : 1)) * this.ChipsPerLevel;
    return this.ChipsValue;
  }
}

export class UniqueRanksJoker extends JokerBase {
  InitializeByType() { this.Addchip = this.Params[0] ?? 0; this.CheckMinCount = 2; this.Chips = 0; }
  CalcChips(ctx) {
    if (!ctx.cards || ctx.cards.length < this.CheckMinCount) return false;
    const seen = new Set();
    for (const c of ctx.cards) { if (!c) continue; if (seen.has(c.Number)) return false; seen.add(c.Number); }
    return true;
  }
  OnJokerChips(ctx) { this.Chips = this.CalcChips(ctx) ? (this.Addchip ?? 0) : 0; return this.Chips; }
}

export class SuitStraightJoker extends JokerBase {
  InitializeByType() { this.TargetHandType = H.Straight; this.SameSuitCount = this.Params[0] ?? 3; this.GrowthChip = this.Params[1] ?? 0; this.Chips = this.Params[2] ?? 0; this.bAccumulated = false; }
  OnBeforeScore(cards) { this.bAccumulated = false; return cards; }
  OnJokerChips(ctx) {
    if (!ctx.cards) return this.Chips;
    if (!this.bAccumulated && ctx.allHandTypes) {
      this.bAccumulated = true;
      if (ctx.allHandTypes.includes(this.TargetHandType)) {
        const [ok] = isSameSuit(ctx.playCards, getModifiedRules(ctx.gameManager?.JokerSlots ?? []), this.SameSuitCount);
        if (ok) this.Chips += this.GrowthChip;
      }
    }
    return this.Chips;
  }
  GetTrackedScoringAttributes() { return ['Chips']; }
  SerializeCustomState() { return [{ key: 'Chips', value: this.Chips }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'Chips') this.Chips = kv.value ?? 0; }
}

export class FullHandJoker extends JokerBase {
  InitializeByType() { this.ScoreCount = this.Params[0] ?? 5; this.GrowthMult = this.Params[1] ?? 0; this.Mult = this.Params[2] ?? 0; }
  OnJokerMult(ctx) { if ((ctx.cards?.length ?? 0) === this.ScoreCount) this.Mult += this.GrowthMult; return this.Mult; }
  GetTrackedScoringAttributes() { return ['Mult']; }
  SerializeCustomState() { return [{ key: 'Mult', value: this.Mult }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'Mult') this.Mult = kv.value ?? 0; }
}

export class TwoCradsJoker extends JokerBase {
  InitializeByType() { this.ScoreCount = this.Params[0] ?? 2; this.Mult = this.Params[1] ?? 0; }
  OnJokerMult(ctx) { return (ctx.cards?.length ?? 0) === this.ScoreCount ? this.Mult : 0; }
}

export class SpareCardsJoker extends JokerBase {
  InitializeByType() { this.Addchip = this.Params[0] ?? 0; this.Chips = 0; }
  OnJokerChips(ctx) { const ns = Math.max(0, (ctx.playCards?.length ?? 0) - (ctx.cards?.length ?? 0)); this.Chips = ns > 0 ? ns * this.Addchip : 0; return this.Chips; }
}

export class CardDestructionJoker extends JokerBase {
  InitializeByType() { this.GrowthChip = this.Params[0] ?? 0; this.BaseChip = this.Params[1] ?? 0; this.DestructCount = 0; }
  OnItemUsed(it, _gm, data, sc) { if (it === EBalatroShopItemType.Tarot && data?.TarotType === EBalatroTarotType.TheDestruct) this.DestructCount += sc?.length ?? 0; }
  EmitOnJokerChipsSteps(ctx, scoreSteps) { this.scoreSteps = scoreSteps; return super.EmitOnJokerChipsSteps(ctx, scoreSteps); }
  OnJokerChips(ctx) {
    let broken = 0;
    for (const c of ctx.playCards ?? []) if (c?.IsBroken) broken += 1;
    if (broken > 0) {
      if (this.scoreSteps) { this.scoreSteps.Push({ Type: CalculateStepType.JokerGrowUP, Joker: this, JokerIndex: ctx.jokerIndex, Label: `强盗小丑升级牌型 brokenCount=${broken}` }); this.scoreSteps = null; }
      this.DestructCount += broken;
    }
    this.Chip = this.BaseChip + this.GrowthChip * this.DestructCount;
    return this.Chip;
  }
  GetTrackedScoringAttributes() { return ['Chips']; }
  SerializeCustomState() { return [{ key: 'DestructCount', value: this.DestructCount }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'DestructCount') this.DestructCount = kv.value ?? 0; }
}

export class FaceDestructionJoker extends JokerBase {
  InitializeByType() { this.GrowthMult = this.Params[0] ?? 0.25; this.BaseMult = this.Params[1] ?? 1; this.MultMultiplier = 1.0; this.DestructCount = 0; }
  OnItemUsed(it, gm, data, sc) { if (it === EBalatroShopItemType.Tarot && data?.TarotType === EBalatroTarotType.TheDestruct) { for (const c of sc ?? []) if (isCardConsideredFace(c, gm?.JokerSlots)) this.DestructCount += 1; } }
  EmitOnJokerMultMulSteps(ctx, scoreSteps) { this.scoreSteps = scoreSteps; return super.EmitOnJokerMultMulSteps(ctx, scoreSteps); }
  OnJokerMultMul(ctx) {
    let broken = 0;
    for (const c of ctx.playCards ?? []) if (c?.IsBroken) broken += 1;
    if (broken > 0) {
      if (this.scoreSteps) { this.scoreSteps.Push({ Type: CalculateStepType.JokerGrowUP, Joker: this, JokerIndex: ctx.jokerIndex, Label: `奸细小丑升级牌型 brokenCount=${broken}` }); this.scoreSteps = null; }
      this.DestructCount += broken;
    }
    if (this.DestructCount > 0) { this.MultMultiplier = this.BaseMult + this.GrowthMult * this.DestructCount; return this.MultMultiplier; }
    return this.BaseMult;
  }
  SerializeCustomState() { return [{ key: 'DestructCount', value: this.DestructCount }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'DestructCount') this.DestructCount = kv.value ?? 0; }
}

export class ThinDeckJoker extends JokerBase {
  InitializeByType() { this.GrowthMult = this.Params[0] ?? 0; this.Mult = 0; }
  CalcMult(gm) {
    if (!gm) return 0;
    const dc = gm.GetAllDeckCardsCount?.() ?? 0;
    if (dc <= 0) return 0;
    const gc = gm.Config.GameConstants;
    return Math.max(gc.PokerSuitCount * gc.PokerNumberCount - dc, 0) * this.GrowthMult;
  }
  OnItemUsed(it, gm) { if (it === EBalatroShopItemType.Tarot) this.Mult = this.CalcMult(gm); }
  OnJokerMult(ctx) { if (!ctx.gameManager) return 0; this.Mult = this.CalcMult(ctx.gameManager); return this.Mult; }
  GetTrackedScoringAttributes() { return ['Mult']; }
}

export class LuckyTriggerJoker extends JokerBase {
  InitializeByType() { this.LuckyTriggerCount = 0; this.GrowthMult = this.Params[0] ?? 0.25; this.BaseMult = this.Params[1] ?? 1; this.MultMultiplier = 1.0; }
  OnJokerMultMul(ctx) {
    if (ctx.luckyTriggerCount > 0) this.LuckyTriggerCount += ctx.luckyTriggerCount;
    this.MultMultiplier = this.BaseMult + this.GrowthMult * this.LuckyTriggerCount;
    return this.MultMultiplier;
  }
  GetTrackedScoringAttributes() { return ['MultMultiplier']; }
  SerializeCustomState() { return [{ key: 'LuckyTriggerCount', value: this.LuckyTriggerCount }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'LuckyTriggerCount') this.LuckyTriggerCount = kv.value ?? 0; }
}

export class MarkVarietyJoker extends JokerBase {
  InitializeByType() { this.GrowthMult = this.Params[0] ?? 0; this.MultMultiplier = 0; }
  OnJokerMultMul(ctx) {
    const gm = ctx.gameManager;
    const seen = new Set();
    for (const l of [gm?.DeckCards, gm?.HandCards, gm?.DiscardPile, gm?.PlayedCards]) {
      for (const c of l ?? []) if (c?.BuffType > 0) seen.add(c.BuffType);
    }
    if (seen.size > 0) { this.MultMultiplier = 1 + seen.size * this.GrowthMult; return this.MultMultiplier; }
    return 1;
  }
}

export class LagreHandJoker extends JokerBase {
  InitializeByType() { this.HandLimitIncrease = this.Params[0] ?? 2; this.HandsRemainingReduce = this.Params[1] ?? 1; }
  GetHandLimitModifier() { return this.HandLimitIncrease; }
  GetHandsPerRoundModifier() { return -this.HandsRemainingReduce; }
  OnRemoveFromHand(gm) {
    gm.HandLimit = Math.max(gm.HandLimit - this.GetHandLimitModifier(), 0);
    gm.HandsRemaining = Math.max(gm.HandsRemaining - this.GetHandsPerRoundModifier(), 0);
    gm.RefillHand?.();
  }
  EmitOnRemoveFromHandEvents(emitter, gm) {
    const [ol, oh] = [gm.HandLimit, gm.HandsRemaining];
    this.OnRemoveFromHand(gm);
    emitGmField(emitter, gm, this, 'HandLimit', ol, gm.HandLimit);
    emitGmField(emitter, gm, this, 'HandsRemaining', oh, gm.HandsRemaining);
  }
}

export class SparePairJoker extends JokerBase {
  InitializeByType() { this.UnScoreCount = this.Params[0] ?? 2; this.GrowthMult = this.Params[1] ?? 0; this.Mult = this.Params[2] ?? 0; }
  OnJokerMult(ctx) { if (Math.max(0, (ctx.playCards?.length ?? 0) - (ctx.cards?.length ?? 0)) === this.UnScoreCount) this.Mult += this.GrowthMult; return this.Mult; }
  GetTrackedScoringAttributes() { return ['Mult']; }
  SerializeCustomState() { return [{ key: 'Mult', value: this.Mult }]; }
  DeserializeCustomState(kvList) { for (const kv of kvList ?? []) if (kv.key === 'Mult') this.Mult = kv.value ?? 0; }
}

export class PlainCardsJoker extends JokerBase {
  InitializeByType() { this.AddChips = this.Params[0] ?? 0; this.AddMult = this.Params[1] ?? 0; this.Chips = 0; this.Mult = 0; }
  GetPlayCardsNoBuffTypeCount(ctx) {
    let cnt = 0;
    for (const c of ctx.cards ?? []) if (c && (c.BuffType == null || c.BuffType <= 0)) cnt += 1;
    return cnt;
  }
  OnJokerChips(ctx) { this.Chips = this.GetPlayCardsNoBuffTypeCount(ctx) * this.AddChips; return this.Chips; }
  OnJokerMult(ctx) { this.Mult = this.GetPlayCardsNoBuffTypeCount(ctx) * this.AddMult; return this.Mult; }
}
