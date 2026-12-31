import {
  EBalatroJokerEdition,
  EBalatroJokerType,
  EBalatroPorkerBuff,
  EBalatroShopItemType,
} from '../../data/enums.mjs';
import { LiveEventSourceKind, LiveEventType, SortMode } from './constants.mjs';
import { Poker } from './poker.mjs';
import { LCGRandom, computeRoundShuffleSeed } from './rng.mjs';
import { LiveEventBus } from './live_event_bus.mjs';
import { ScoreCalculator } from './score_calculator.mjs';
import { JokerFactory } from './jokers/joker_factory.mjs';
import { LevelEffectFactory } from './level_effects/level_effect_factory.mjs';
import { PlayerFactory } from './players/player_factory.mjs';

function isCardModified(card) {
  return (
    card.BuffType != null ||
    card.BuffValue !== 0 ||
    card.Edition !== 0 ||
    card.Seal !== 0 ||
    card.ExtraBonus !== 0
  );
}

function serializeCard(card) {
  return {
    number: card.Number,
    suit: card.Suit,
    buff_type: card.BuffType ?? 0,
    buff_value: card.BuffValue,
    edition: card.Edition,
    seal: card.Seal,
    extra_bonus: card.ExtraBonus,
  };
}

export class GameManager {
  constructor(lcgRandom, config, fieldID = 0, playerID = 1, roundIndex = 1, bEnableDebug = false, effectIDs = null) {
    this.Config = config;
    this.LCGRandom = lcgRandom;
    this.BaseSeed = lcgRandom.seed;
    this.EnableDebug = Boolean(bEnableDebug);

    const gc = config.GameConstants;
    this.PlayerID = playerID ?? 1;
    this.CurrentRound = roundIndex ?? 1;
    this.CurrentMoney = gc.InitialMoney;
    this.MoneyAtBlindStart = gc.InitialMoney;
    this.MoneyAtBlindPlaySell = 0;
    this.HandsRemaining = gc.InitialHands;
    this.DiscardsRemaining = gc.InitialDiscards;
    this.HandLimit = gc.HandLimit;
    this.FieldID = fieldID ?? 0;
    this.RoundBounus = 0;
    this.TargetScore = 100;
    this.CustomDeckID = 0;
    this.bFirstPlayRound = false;
    this.GMForceRoundGoldReward = 0;

    this.PVEFieldCache = new Map();
    this._InitPVEFieldConfig();

    this.FullDeckCards = [];
    this.FormalDeckCards = [];
    this.DeckCards = [];
    this.HandCards = [];
    this.PlayedCards = [];
    this.DiscardPile = [];
    this.DestructCards = [];

    this.JokerSlots = [];
    this.MaxJokerSlots = gc.MaxJokerSlots;
    this.LiveEventBus = new LiveEventBus();
    this.ConsumableSlots = [];
    this.MaxConsumableSlots = gc.MaxConsumableSlots;
    this.PendingPlanets = [];

    this.HandLevels = {};
    this.HandLevelsPlanetType = 0;
    this._InitHandLevels();

    this.RunUid = 0;
    this.TotalCardsDiscarded = 0;
    this.TotalCardsPlayed = 0;
    this.PlayedHands = [];
    this.EditionCards = {};
    this.MaxHandScore = 0;
    this.UsedPlanetTypes = {};
    this._sortMode = SortMode.NumberPriority;
    this.ShopRefreshCount = 0;
    this._pendingGoldCardReward = 0;
    this._BlindRewardCtx = null;
    this._lastScoreAchieved = 0;
    this.CalcBlindIgnoreMoney = 0;

    this.JokerFactory = new JokerFactory(this.LCGRandom, this.Config);
    this.LevelEffects = LevelEffectFactory.CreateAll(effectIDs, this);
    this.PlayerEffectFactory = new PlayerFactory(this.LCGRandom, this.Config);
    this.PlayerEffect = this.PlayerEffectFactory.CreatePlayerEffect(this.PlayerID);
  }

  _InitHandLevels() {
    for (const row of this.Config?.Tables?.C_BalatroHandsTable ?? []) {
      this.HandLevels[row.Type] = 1;
    }
  }

  _InitPVEFieldConfig() {
    this.PVEFieldCache.clear();
    for (const row of this.Config?.Tables?.P_BalatroPVEFieldTable ?? []) {
      let rounds = this.PVEFieldCache.get(row.FieldID);
      if (!rounds) {
        rounds = new Map();
        this.PVEFieldCache.set(row.FieldID, rounds);
      }
      rounds.set(row.RoundIndex, row);
    }
    const cur = this.PVEFieldCache.get(this.FieldID)?.get(this.CurrentRound);
    if (cur) {
      this.TargetScore = cur.GoalPoint ?? 100;
      this.RoundBounus = cur.RewardID ?? 0;
    }
  }

  InitializeCustomDeck() {
    this.CustomDeckID = 0;
    if (!this.bFirstPlayRound) return null;
    const fieldRow = this.PVEFieldCache.get(this.FieldID)?.get(this.CurrentRound);
    if (!fieldRow || !fieldRow.DecKID || fieldRow.DecKID <= 0) return null;

    const deckRows = (this.Config?.Tables?.C_BalatroDeckTable ?? [])
      .filter((r) => r && r.DeckID === fieldRow.DecKID)
      .sort((a, b) => a.ID - b.ID);
    if (deckRows.length === 0) return null;

    const reversed = [];
    for (let i = deckRows.length - 1; i >= 0; i--) {
      reversed.push({ ID: deckRows[i].ID, suit: deckRows[i].PokerSuit, number: deckRows[i].PokerPoint });
    }
    this.CustomDeckID = fieldRow.DecKID;
    return reversed;
  }

  InitializeDeck() {
    this.DeckCards = [];
    if (this.FullDeckCards.length === 0) {
      const [replaced, customCards] = this.PlayerEffect
        ? this.PlayerEffect.InitializeDeckModifier(this)
        : [false, null];
      if (replaced && customCards) {
        this.FormalDeckCards = customCards;
      } else {
        const gc = this.Config.GameConstants;
        for (let suit = 1; suit <= gc.PokerSuitCount; suit++) {
          for (let num = 1; num <= gc.PokerNumberCount; num++) {
            this.FormalDeckCards.push(new Poker(num, suit));
          }
        }
      }
      this.FullDeckCards = this.FormalDeckCards.map((c) => {
        const clone = new Poker(c.Number, c.Suit);
        clone.BuffType = c.BuffType;
        clone.BuffValue = c.BuffValue;
        clone.Edition = c.Edition;
        clone.Seal = c.Seal;
        clone.ExtraBonus = c.ExtraBonus;
        return clone;
      });
    }

    const custom = this.InitializeCustomDeck();
    if (custom && custom.length > 0) {
      for (const item of custom) {
        this.DeckCards.push(new Poker(item.number, item.suit));
      }
    }
    if (!this.CustomDeckID || this.CustomDeckID <= 0) {
      this.DeckCards = this.FormalDeckCards;
    }
    this.ShuffleDeck();
  }

  RandomPoker() {
    const gc = this.Config.GameConstants;
    const suit = this.LCGRandom.randomInt(1, gc.PokerSuitCount);
    const num = this.LCGRandom.randomInt(1, gc.PokerNumberCount);
    return [num, suit];
  }

  ShuffleDeck() {
    if (this.CustomDeckID && this.CustomDeckID > 0) return;
    const roundSeed = computeRoundShuffleSeed(this.BaseSeed, this.CurrentRound);
    const rng = new LCGRandom(roundSeed);
    for (let i = this.DeckCards.length; i >= 2; i--) {
      const j = rng.randomInt(i);
      const tmp = this.DeckCards[i - 1];
      this.DeckCards[i - 1] = this.DeckCards[j - 1];
      this.DeckCards[j - 1] = tmp;
    }
  }

  DrawCards(count) {
    for (let i = 0; i < count; i++) {
      if (this.DeckCards.length === 0 || this.HandCards.length >= this.HandLimit) break;
      this.HandCards.push(this.DeckCards.pop());
    }
    this.SortHandCards();
  }

  RefillHand() {
    this.DrawCards(this.HandLimit - this.HandCards.length);
    this.SortHandCards();
  }

  SetSortMode(mode) {
    this._sortMode = mode;
    this.SortHandCards();
  }

  SortHandCards() {
    const weight = (c) => {
      if (!c.Number) return 0;
      return c.Number === 1 ? 14 : c.Number;
    };
    const cmpTail = (a, b) => {
      const ba = a.BuffType ?? 0;
      const bb = b.BuffType ?? 0;
      if (ba !== bb) return bb - ba;
      return (b.Edition ?? 0) - (a.Edition ?? 0);
    };
    if (this._sortMode === SortMode.NumberPriority) {
      this.HandCards.sort((a, b) => {
        const wa = weight(a); const wb = weight(b);
        if (wa !== wb) return wb - wa;
        const sa = a.Suit ?? 0; const sb = b.Suit ?? 0;
        if (sa !== sb) return sa - sb;
        return cmpTail(a, b);
      });
    } else {
      this.HandCards.sort((a, b) => {
        const sa = a.Suit ?? 0; const sb = b.Suit ?? 0;
        if (sa !== sb) return sa - sb;
        const wa = weight(a); const wb = weight(b);
        if (wa !== wb) return wb - wa;
        return cmpTail(a, b);
      });
    }
  }

  DiscardCards(cardIndices) {
    if (this.DiscardsRemaining <= 0) return false;
    const sorted = [...cardIndices].sort((a, b) => b - a);
    const discarded = [];
    for (const idx of sorted) {
      const c = this.HandCards[idx];
      if (!c) continue;
      discarded.push(c);
      this.DiscardPile.push(c);
      this.HandCards.splice(idx, 1);
      this.TotalCardsDiscarded += 1;
    }
    this.DiscardsRemaining -= 1;
    this.RefillHand();
    this.TriggerJokerOnDiscard(discarded);
    return true;
  }

  PlayCards(cardIndices) {
    if (this.HandsRemaining <= 0) return [false, 0, null, []];
    const cards = [];
    for (const idx of cardIndices) {
      const c = this.HandCards[idx];
      if (c) cards.push(c);
    }
    if (cards.length === 0) return [false, 0, null, []];

    let [score, scoreDetails, , calcuSteps] = this.CalculateScore(cards);
    if (scoreDetails?.handType) {
      this.PlayedHands.push(scoreDetails.handType);
    }
    for (const c of cards) {
      const ed = c.Edition ?? 0;
      if (ed !== 0) {
        this.EditionCards[ed] = (this.EditionCards[ed] ?? 0) + 1;
      }
    }
    score = Math.floor(score);
    if (score > this.MaxHandScore) this.MaxHandScore = score;

    const sortedDesc = [...cardIndices].sort((a, b) => b - a);
    for (const idx of sortedDesc) {
      const c = this.HandCards[idx];
      if (!c) continue;
      this.PlayedCards.push(c);
      this.HandCards.splice(idx, 1);
      this.TotalCardsPlayed += 1;
    }
    this.HandsRemaining -= 1;
    return [true, score, scoreDetails, calcuSteps];
  }

  CalculateScore(cards) {
    const calc = new ScoreCalculator(this.LCGRandom, this.EnableDebug);
    const playedSet = new Set(cards);
    const heldCards = [];
    const heldOrigIndices = [];
    for (let i = 0; i < this.HandCards.length; i++) {
      const hc = this.HandCards[i];
      if (!playedSet.has(hc)) {
        heldCards.push(hc);
        heldOrigIndices.push(i + 1);
      }
    }
    return calc.CalculateWithSteps(this, this.Config, cards, this.JokerSlots, this.HandLevels, heldCards, heldOrigIndices);
  }

  AddJokerByType(jokerType, edition) {
    const row = (this.Config?.Tables?.P_BalatroJokersTable ?? []).find((r) => r.Type === jokerType);
    if (!row) return false;
    return this.AddJoker(row.ID, edition);
  }

  AddJoker(jokerID, edition, isEternal = false) {
    let effMax = this.MaxJokerSlots;
    if (edition === EBalatroJokerEdition.Negative) {
      effMax += this.Config.GameConstants.NegativeSlot ?? 1;
    }
    if (this.JokerSlots.length >= effMax) return false;
    const joker = this.JokerFactory.CreateJoker(jokerID, edition);
    if (!joker) return false;
    joker.IsEternal = Boolean(isEternal);
    joker.EmitOnAddToHandEvents(this.LiveEventBus, this);
    this.JokerSlots.push(joker);
    this.RecalcHandLimit();
    this.RecalcMaxJokerSlots();
    return true;
  }

  RecalcHandLimit() {
    const base = this.Config.GameConstants.HandLimit;
    let delta = 0;
    if (this.PlayerEffect) delta += this.PlayerEffect.GetHandLimitModifier() ?? 0;
    for (const j of this.JokerSlots) delta += j.GetHandLimitModifier() ?? 0;
    for (const le of this.LevelEffects ?? []) delta += le.GetHandLimitModifier() ?? 0;
    this.HandLimit = Math.max(1, base + delta);
  }

  RecalcMaxJokerSlots() {
    const gc = this.Config.GameConstants;
    const negSlot = gc.NegativeSlot ?? 1;
    let negCount = 0;
    for (const j of this.JokerSlots) {
      if (j.Edition === EBalatroJokerEdition.Negative) negCount += 1;
    }
    const pDelta = this.PlayerEffect ? (this.PlayerEffect.GetJokerSlotLimitModifier() ?? 0) : 0;
    this.MaxJokerSlots = gc.MaxJokerSlots + pDelta + negCount * negSlot;
  }

  _ComputeInitialDiscards() {
    let total = this.Config.GameConstants.InitialDiscards;
    if (this.PlayerEffect) total += this.PlayerEffect.GetDiscardsPerRoundModifier() ?? 0;
    for (const j of this.JokerSlots) total += j.GetDiscardsPerRoundModifier() ?? 0;
    for (const le of this.LevelEffects ?? []) total += le.GetDiscardsModifier() ?? 0;
    return Math.max(0, total);
  }

  _ComputeInitialHands() {
    let total = this.Config.GameConstants.InitialHands;
    if (this.PlayerEffect) total += this.PlayerEffect.GetHandsPerRoundModifier() ?? 0;
    for (const j of this.JokerSlots) total += j.GetHandsPerRoundModifier() ?? 0;
    for (const le of this.LevelEffects ?? []) total += le.GetHandsModifier() ?? 0;
    return Math.max(0, total);
  }

  BuildScoringContext(scoringCards, allHandTypes) {
    return {
      gameManager: this, config: this.Config, cards: scoringCards, allHandTypes,
      LCGRandom: null, card: null, cardIndex: null, currentChips: null,
      heldCards: null, totalChips: null, totalMult: null, score: null,
      scoreDetails: null, jokerIndex: null, luckyTriggerCount: null,
    };
  }

  ReorderJokers(newJokerIDs) {
    const count = this.JokerSlots.length;
    if (!Array.isArray(newJokerIDs) || newJokerIDs.length !== count) return false;
    if (count === 0) return true;
    const byId = new Map();
    for (const j of this.JokerSlots) byId.set(j.JokerID, j);
    const seen = new Set();
    for (const id of newJokerIDs) {
      if (!byId.has(id) || seen.has(id)) return false;
      seen.add(id);
    }
    for (let i = 0; i < count; i++) {
      this.JokerSlots[i] = byId.get(newJokerIDs[i]);
    }
    return true;
  }

  TriggerJokerOnDiscard(discardedCards) {
    for (const j of this.JokerSlots) {
      j.EmitOnDiscardEvents(this.LiveEventBus, discardedCards, this);
    }
  }

  DestroyHandCards(count) {
    const destroyed = [];
    const n = Math.min(count, this.HandCards.length);
    for (let i = 0; i < n; i++) {
      if (this.HandCards.length === 0) break;
      const idx = this.LCGRandom.randomInt(this.HandCards.length) - 1;
      const [removed] = this.HandCards.splice(idx, 1);
      destroyed.push(removed);
      this.DestructCards.push(removed);
    }
    return destroyed;
  }

  DestroySpecifyHandCards(destructCards) {
    if (!destructCards || destructCards.length > this.HandCards.length) return false;
    const indices = [];
    const used = new Set();
    for (const target of destructCards) {
      for (let i = 0; i < this.HandCards.length; i++) {
        if (this.HandCards[i] === target && !used.has(i)) {
          indices.push(i);
          used.add(i);
          break;
        }
      }
    }
    indices.sort((a, b) => b - a);
    for (const idx of indices) {
      const [removed] = this.HandCards.splice(idx, 1);
      if (removed) this.DestructCards.push(removed);
    }
    return true;
  }

  _CreatePoker(number, suit, buffType) {
    const c = new Poker(number, suit);
    if (buffType != null) c.ApplyBuff(buffType);
    return c;
  }

  CopyPokerToDeck(source) {
    const c = this._CreatePoker(source.Number, source.Suit, source.BuffType);
    c.BuffValue = source.BuffValue ?? 0;
    c.Edition = source.Edition ?? 0;
    c.Seal = source.Seal ?? 0;
    this._AddPokerToDeck(c);
    return c;
  }

  AddPokerToDeck(number, suit, buffType) {
    this._AddPokerToDeck(this._CreatePoker(number, suit, buffType));
  }

  _AddPokerToDeck(card) {
    this.DeckCards.push(card);
    this.DeckCardsNum = this.DeckCards.length;
    this._NotifyHologramJokers();
  }

  GetAllDeckCardsCount() {
    return this.DeckCards.length + this.HandCards.length + this.PlayedCards.length + this.DiscardPile.length;
  }

  GetHasDeckCardsCount() {
    return this.DeckCards.length + this.HandCards.length;
  }

  _NotifyHologramJokers() {
    for (const j of this.JokerSlots) {
      if (j.JokerType === EBalatroJokerType.Hologram) {
        j.EmitOnCardAddedToDeckEvents(this.LiveEventBus);
      }
    }
  }

  AddPokerToHand(number, suit, buffType) {
    this.HandCards.push(this._CreatePoker(number, suit, buffType));
  }

  ReturnCards() {
    for (const container of [this.HandCards, this.PlayedCards, this.DiscardPile]) {
      for (let i = container.length - 1; i >= 0; i--) {
        const card = container.splice(i, 1)[0];
        if (card.IsBroken) this.DestructCards.push(card);
        else this.DeckCards.push(card);
      }
    }
  }

  EndRound(scoreAchieved) {
    this._SettleHandCardBuffs();
    this.ReturnCards();
    this._lastScoreAchieved = scoreAchieved ?? 0;
    if (this.PlayerEffect) {
      this.PlayerEffect.EmitOnRoundEndEvents(this.LiveEventBus, this);
    }
    for (let i = 0; i < this.JokerSlots.length; i++) {
      this.JokerSlots[i].EmitOnRoundEndEvents(this.LiveEventBus, this, i + 1);
    }
    this.FreezeBlindRewardContext();
    this.GMForceRoundGoldReward = 0;

    if ((scoreAchieved ?? 0) >= this.TargetScore) {
      this.CurrentRound += 1;
      const nextRow = this.PVEFieldCache.get(this.FieldID)?.get(this.CurrentRound);
      if (nextRow) {
        this.TargetScore = nextRow.GoalPoint;
        this.RoundBounus = nextRow.RewardID ?? 0;
        return [true, nextRow.ShopID ?? 0];
      }
      this.TargetScore = Math.floor(this.TargetScore * this.Config.GameConstants.TargetScoreMultiplier);
      return [false, 0];
    }
    return [false, 0];
  }

  MarkBlindStart() {
    this.MoneyAtBlindStart = this.CurrentMoney;
    this.MoneyAtBlindPlaySell = 0;
  }

  StartRound() {
    if (this.PlayerEffect) this.PlayerEffect.EmitOnRoundStartEvents(this.LiveEventBus, this);
    for (const j of this.JokerSlots) j.EmitOnRoundStartEvents(this.LiveEventBus, this);
    this.RecalcHandLimit();
    this.HandsRemaining = this._ComputeInitialHands();
    this.DiscardsRemaining = this._ComputeInitialDiscards();
  }

  CalcBlindReward(isWin) {
    if (!isWin) {
      return { goldDelta: 0, moneyProfit: 0, handsRemaining: 0, roundBonus: 0, breakdown: [], playerEffectBonus: 0 };
    }
    const ctx = this._BlindRewardCtx;
    if (!ctx) {
      return { goldDelta: 0, moneyProfit: 0, handsRemaining: 0, roundBonus: 0, breakdown: [], playerEffectBonus: 0 };
    }
    const gc = this.Config.GameConstants;
    const leftHandsReward = gc.LeftHandsReward ?? 0;
    let moneyProfit = Math.min(
      Math.floor((ctx.currentMoney + ctx.goldCardReward) / (gc.MoneyProfit || 1)),
      gc.MoneyPointMax
    );
    if (this.PlayerEffect && this.PlayerEffect.OnBlindAwardCalcMoneyProfit() === false) {
      moneyProfit = 0;
    }

    const peBonus = ctx.playerEffectBonus ?? 0;
    let jokerTotal = 0;
    const jokerItems = [];
    for (const jr of ctx.jokerRewards) {
      jokerTotal += jr.bonus;
      jokerItems.push({ type: 'Joker', value: jr.bonus, jokerType: jr.jokerType, jokerName: jr.jokerName });
    }

    const playSellDelta = ctx.currentMoney - ctx.moneyAtBlindStart - (ctx.MoneyAtBlindPlaySell ?? 0);
    const handsMoney = leftHandsReward * ctx.handsRemaining;
    const rewardSum = moneyProfit + handsMoney + ctx.roundBonus + ctx.goldCardReward + ctx.gmForceReward + jokerTotal + peBonus;

    const breakdown = [
      { type: 'WinReward', value: ctx.roundBonus },
      { type: 'HandsRemaining', value: handsMoney, hidden: handsMoney === 0 },
      { type: 'Interest', value: moneyProfit, cap: gc.MoneyPointMax },
      { type: 'CharacterAbility', value: peBonus },
      ...jokerItems,
    ];

    return {
      goldDelta: rewardSum + playSellDelta,
      moneyProfit,
      handsRemaining: ctx.handsRemaining,
      roundBonus: ctx.roundBonus,
      breakdown,
      goldCardReward: ctx.goldCardReward,
      playerEffectBonus: peBonus,
      IgnoreMoney: ctx.IgnoreMoney,
    };
  }

  FreezeBlindRewardContext() {
    let peBonus = 0;
    if (this.PlayerEffect) peBonus += this.PlayerEffect.OnBlindSettle(this) ?? 0;
    const jokerRewards = [];
    for (const j of this.JokerSlots) {
      const b = j.OnBlindSettle?.(this) ?? 0;
      if (b > 0) {
        jokerRewards.push({ bonus: b, jokerType: j.JokerType, jokerName: j.Config?.CardName ?? 0 });
      }
    }
    this._BlindRewardCtx = {
      currentMoney: this.CurrentMoney,
      moneyAtBlindStart: this.MoneyAtBlindStart ?? this.CurrentMoney,
      handsRemaining: this.HandsRemaining,
      roundBonus: this.RoundBounus ?? 0,
      goldCardReward: this._pendingGoldCardReward ?? 0,
      gmForceReward: this.GMForceRoundGoldReward ?? 0,
      jokerRewards,
      playerEffectBonus: peBonus,
      IgnoreMoney: this.CalcBlindIgnoreMoney,
      MoneyAtBlindPlaySell: this.MoneyAtBlindPlaySell,
    };
    this._pendingGoldCardReward = 0;
    this.CalcBlindIgnoreMoney = 0;
  }

  _SettleHandCardBuffs() {
    const goldPer = this.Config.GameConstants.GoldCardMoney ?? 10;
    let total = 0;
    let runningMoney = this.CurrentMoney;
    for (let i = 0; i < this.HandCards.length; i++) {
      const c = this.HandCards[i];
      if (c.BuffType === EBalatroPorkerBuff.GoldCard) {
        total += goldPer;
        const oldVal = runningMoney;
        runningMoney += goldPer;
        this.LiveEventBus.Emit({
          Type: LiveEventType.MoneyChanged,
          Source: { Kind: LiveEventSourceKind.Buff, BuffType: EBalatroPorkerBuff.GoldCard },
          OldValue: oldVal,
          NewValue: runningMoney,
          Delta: goldPer,
          Reason: 'GoldCardReward',
          Card: c,
          CardIndex: i + 1,
        });
      }
    }
    this._pendingGoldCardReward = total;
  }

  UpgradeHand(handTypeEnum, planetType = 0, _cardID = 0) {
    if (this.HandLevels[handTypeEnum] == null) return false;
    this.HandLevels[handTypeEnum] += 1;
    this.HandLevelsPlanetType = planetType;
    return true;
  }

  SellJokerByID(jokerID) {
    const idx = this.JokerSlots.findIndex((j) => j.JokerID === jokerID);
    return idx >= 0 ? this.SellJoker(idx) : [false, 0];
  }

  SellJoker(jokerIndex) {
    const joker = this.JokerSlots[jokerIndex];
    if (!joker || joker.IsEternal) return [false, 0];
    const sale = joker.GetSalePrice();
    joker.EmitOnRemoveFromHandEvents(this.LiveEventBus, this);
    this.JokerSlots.splice(jokerIndex, 1);
    this.RecalcMaxJokerSlots();
    for (const j of this.JokerSlots) j.EmitOnSomethingSellEvents(this.LiveEventBus, this);
    const oldMoney = this.CurrentMoney;
    this.CurrentMoney += sale;
    this.MoneyAtBlindPlaySell += sale;
    this.LiveEventBus.Emit({
      Type: LiveEventType.MoneyChanged,
      Source: { Kind: LiveEventSourceKind.System, Tag: 'SellJoker' },
      OldValue: oldMoney,
      NewValue: this.CurrentMoney,
      Delta: sale,
      Reason: 'SellJoker',
    });
    return [true, sale];
  }

  SellConsumable(slotIndex) {
    const item = this.ConsumableSlots[slotIndex];
    if (!item) return [false, 0];
    const sale = item.Data?.Sale ?? 0;
    this.ConsumableSlots.splice(slotIndex, 1);
    for (const j of this.JokerSlots) j.EmitOnSomethingSellEvents(this.LiveEventBus, this);
    const oldMoney = this.CurrentMoney;
    this.CurrentMoney += sale;
    this.MoneyAtBlindPlaySell += sale;
    this.LiveEventBus.Emit({
      Type: LiveEventType.MoneyChanged,
      Source: { Kind: LiveEventSourceKind.System, Tag: 'SellConsumable' },
      OldValue: oldMoney,
      NewValue: this.CurrentMoney,
      Delta: sale,
      Reason: 'SellConsumable',
    });
    return [true, sale];
  }

  SetCurrentMoney(addMoney, resource) {
    this.CurrentMoney += addMoney;
    if (resource === 'LuckyCard') {
      this.CalcBlindIgnoreMoney += addMoney;
    }
  }

  _BuildDeckDiff() {
    if (this.CustomDeckID && this.CustomDeckID > 0) return {};
    const fullSet = new Set(this.FullDeckCards);
    const seen = new Set();
    const added = [];
    const modified = [];
    for (const list of [this.DeckCards, this.HandCards, this.PlayedCards, this.DiscardPile]) {
      for (const c of list ?? []) {
        if (seen.has(c)) continue;
        seen.add(c);
        if (fullSet.has(c)) {
          if (isCardModified(c)) modified.push(serializeCard(c));
        } else {
          added.push(serializeCard(c));
        }
      }
    }
    const removed = [];
    for (const c of this.FullDeckCards) {
      if (!seen.has(c)) removed.push({ number: c.Number, suit: c.Suit });
    }
    return { added, removed, modified };
  }

  _BuildJokerMods() {
    return this.JokerSlots.map((j, idx) => ({
      slot_index: idx + 1,
      joker_id: j.JokerID ?? 0,
      chips: j.Chips ?? 0,
      mult: j.Mult ?? 0,
      mult_multiplier: Math.floor((j.MultMultiplier ?? 1) * 1000 + 0.5),
      money: j.Money ?? 0,
      custom_state: j.SerializeCustomState?.() ?? [],
    }));
  }

  BuildSnapshot() {
    const edition_cards = Object.entries(this.EditionCards).map(([ed, count]) => ({ edition: Number(ed), count }));
    const used_planet = Object.entries(this.UsedPlanetTypes).map(([type, count]) => ({ type: Number(type), count }));
    const hand_levels = Object.entries(this.HandLevels)
      .filter(([, lv]) => lv > 1)
      .map(([ht, level]) => ({ hand_type: Number(ht), level }));
    return {
      deck_diff: this._BuildDeckDiff(),
      joker_mods: this._BuildJokerMods(),
      hand_levels,
      played_hands: [...this.PlayedHands],
      edition_cards,
      max_hand_score: this.MaxHandScore,
      total_played: this.TotalCardsPlayed,
      total_discarded: this.TotalCardsDiscarded,
      used_planet,
    };
  }

  _ApplyDeckDiff(deckDiff) {
    if (!deckDiff) return;
    const deck = this.FormalDeckCards;
    for (const r of deckDiff.removed ?? []) {
      for (let i = deck.length - 1; i >= 0; i--) {
        if (deck[i].Number === r.number && deck[i].Suit === r.suit) {
          deck.splice(i, 1);
          break;
        }
      }
    }
    const pool = [...deck];
    for (const m of deckDiff.modified ?? []) {
      for (let i = 0; i < pool.length; i++) {
        const c = pool[i];
        if (c.Number === m.number && c.Suit === m.suit) {
          c.BuffType = (m.buff_type && m.buff_type !== 0) ? m.buff_type : null;
          c.BuffValue = m.buff_value ?? 0;
          c.Edition = m.edition ?? 0;
          c.Seal = m.seal ?? 0;
          c.ExtraBonus = m.extra_bonus ?? 0;
          pool.splice(i, 1);
          break;
        }
      }
    }
    for (const a of deckDiff.added ?? []) {
      const c = new Poker(a.number, a.suit);
      c.BuffType = (a.buff_type && a.buff_type !== 0) ? a.buff_type : null;
      c.BuffValue = a.buff_value ?? 0;
      c.Edition = a.edition ?? 0;
      c.Seal = a.seal ?? 0;
      c.ExtraBonus = a.extra_bonus ?? 0;
      deck.push(c);
    }
    if (!this.CustomDeckID || this.CustomDeckID <= 0) {
      this.DeckCards = deck;
    }
  }

  _ApplyJokerMods(jokerMods) {
    if (!jokerMods || jokerMods.length === 0) return;
    const byId = new Map();
    for (const j of this.JokerSlots) {
      const id = j.JokerID ?? 0;
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(j);
    }
    const sorted = [...jokerMods].sort((a, b) => (a.slot_index ?? 0) - (b.slot_index ?? 0));
    const rebuilt = [];
    for (const mod of sorted) {
      const list = byId.get(mod.joker_id ?? 0);
      const j = list?.shift();
      if (!j) continue;
      if (mod.chips) j.Chips = mod.chips;
      if (mod.mult) j.Mult = mod.mult;
      if (mod.mult_multiplier && mod.mult_multiplier !== 1000) j.MultMultiplier = mod.mult_multiplier / 1000;
      if (mod.money) j.Money = mod.money;
      if (mod.custom_state?.length && j.DeserializeCustomState) j.DeserializeCustomState(mod.custom_state);
      rebuilt.push(j);
    }
    for (const list of byId.values()) rebuilt.push(...list);
    this.JokerSlots = rebuilt;
  }

  ApplySnapshot(snap) {
    if (!snap) return;
    this._ApplyJokerMods(snap.joker_mods);
    this._ApplyDeckDiff(snap.deck_diff);
    for (const hl of snap.hand_levels ?? []) {
      if (hl.hand_type != null && hl.level != null) this.HandLevels[hl.hand_type] = hl.level;
    }
    this.PlayedHands = [...(snap.played_hands ?? [])];
    this.EditionCards = {};
    for (const ec of snap.edition_cards ?? []) {
      if (ec.edition != null && ec.count != null) this.EditionCards[ec.edition] = ec.count;
    }
    this.UsedPlanetTypes = {};
    for (const up of snap.used_planet ?? []) {
      if (up.type != null && up.count != null) this.UsedPlanetTypes[up.type] = up.count;
    }
    this.MaxHandScore = snap.max_hand_score ?? 0;
    this.TotalCardsPlayed = snap.total_played ?? 0;
    this.TotalCardsDiscarded = snap.total_discarded ?? 0;
  }
}
