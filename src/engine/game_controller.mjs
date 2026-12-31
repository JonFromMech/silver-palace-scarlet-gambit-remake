import { ConsumableFactory } from './consumable_factory.mjs';
import { GameManager } from './game_manager.mjs';
import { ShopManager } from './shop_manager.mjs';
import { EBalatroShopItemType } from '../../data/enums.mjs';

export const RunStatus = Object.freeze({
  NONE: 0,
  PLAYING: 1,
  WIN: 2,
  LOSE: 3,
  HELL_GATEWAY: 4,
});

export const BlindStatus = Object.freeze({
  READY: 0,
  PLAYING: 1,
  SHOP: 2,
});

export class GameController {
  constructor(lcgRandom, config, playerID = 1, levelID = 101, roundIndex = 1, bEnableDebug = false) {
    this.Config = config;
    this.LCGRandom = lcgRandom;
    this.PlayerID = playerID;
    this.LevelId = levelID;
    const pveCfg = this._InitPVEConfig(levelID);
    this.FieldID = pveCfg.fieldID;
    this.EffectIDs = pveCfg.effectIDs;
    this.LevelCfg = pveCfg.row;

    this.GameManager = new GameManager(lcgRandom, config, this.FieldID, playerID, roundIndex, bEnableDebug, this.EffectIDs);
    this.ShopManager = new ShopManager(lcgRandom, config);
    this.ConsumableFactory = new ConsumableFactory(config);

    this.GameState = RunStatus.PLAYING;
    this.BlindState = BlindStatus.READY;
    this.TotalScore = 0;
    this.ScoreData = {};
  }

  _InitPVEConfig(levelID) {
    const row = this.Config?.ById?.PVELevels?.get(levelID) ?? null;
    return {
      fieldID: row?.FieldID ?? levelID ?? 0,
      effectIDs: row?.EffectID ?? [],
      row,
    };
  }

  StartRun(firstPlayRound = false) {
    this.GameManager.bFirstPlayRound = Boolean(firstPlayRound);
    this.GameManager.InitializeDeck();
    const fieldRow = this.GameManager.PVEFieldCache.get(this.FieldID)?.get(this.GameManager.CurrentRound);
    if (firstPlayRound && fieldRow?.FirstShopID) {
      this.BlindState = BlindStatus.SHOP;
      this.ShopManager.ResetForNewShop(this.GameManager);
      this.ShopManager.RefreshShop(fieldRow.FirstShopID, this.GameManager);
      return { phase: 'Shop', shopID: fieldRow.FirstShopID };
    }
    this.LeaveShop();
    return { phase: 'Playing' };
  }

  LeaveShop() {
    this.BlindState = BlindStatus.PLAYING;
    this.TotalScore = 0;
    this.GameManager.MarkBlindStart();
    this.GameManager.StartRound();
    this.GameManager.ShuffleDeck();
    this.GameManager.RefillHand();
  }

  PlayHand(cardIndices) {
    if (this.BlindState !== BlindStatus.PLAYING) {
      return { success: false, score: 0 };
    }
    const [ok, score, scoreDetails, calcuSteps] = this.GameManager.PlayCards(cardIndices);
    if (!ok) return { success: false, score: 0 };

    this.TotalScore += score;
    const isWin = this.TotalScore >= this.GameManager.TargetScore;
    const isLose = !isWin && (this.GameManager.HandsRemaining <= 0 || this.GameManager.GetHasDeckCardsCount() <= 0);

    let resultType = 'Normal';
    let roundResult = null;
    if (isWin) {
      resultType = 'Win';
      roundResult = { isWin: true, totalScore: this.TotalScore, targetScore: this.GameManager.TargetScore };
    } else if (isLose) {
      resultType = 'Lose';
      roundResult = { isWin: false, totalScore: this.TotalScore, targetScore: this.GameManager.TargetScore };
    } else if (this.GameManager.HandsRemaining > 0) {
      this.GameManager.RefillHand();
    }

    return {
      success: true,
      score,
      resultType,
      scoreDetails,
      calcuSteps,
      handCards: this.GameManager.HandCards,
      handsRemaining: this.GameManager.HandsRemaining,
      roundResult,
    };
  }

  DiscardCards(cardIndices) {
    if (this.BlindState !== BlindStatus.PLAYING) return false;
    return this.GameManager.DiscardCards(cardIndices);
  }

  EndRoundAndEnterShop(isWin) {
    const [, nextShopID] = this.GameManager.EndRound(this.TotalScore);
    const reward = this.GameManager.CalcBlindReward(isWin);
    if (isWin) {
      this.GameManager.CurrentMoney += reward.goldDelta;
      const lastRound = this.GetLastRound();
      const completedRound = this.GameManager.CurrentRound - 1;
      const hellStart = this.LevelCfg?.HellStartRoundIndex ?? 0;
      if (completedRound === lastRound && hellStart > 0) {
        this.GameState = RunStatus.HELL_GATEWAY;
      } else if (lastRound > 0 && completedRound >= lastRound && hellStart === 0) {
        this.GameState = RunStatus.WIN;
      }
      this.BlindState = BlindStatus.SHOP;
      const shopIdToUse = nextShopID || 100;
      this.ShopManager.ResetForNewShop(this.GameManager);
      this.ShopManager.RefreshShop(shopIdToUse, this.GameManager);
    } else {
      const completedRound = this.GameManager.CurrentRound;
      const hellStart = this.LevelCfg?.HellStartRoundIndex ?? 0;
      if (hellStart > 0 && completedRound >= hellStart) {
        this.GameState = RunStatus.WIN;
      } else {
        this.GameState = RunStatus.LOSE;
      }
    }
    return reward;
  }

  UseConsumable(consumableIndex, selectedCardIndices = []) {
    const item = this.GameManager.ConsumableSlots[consumableIndex];
    if (!item) return [false, {}];
    const consumable = this.ConsumableFactory.CreateConsumable(item.Type, item.Data);
    if (!consumable) return [false, {}];

    const minC = consumable.MinumSelectedCardIndices();
    const maxC = consumable.MaximumSelectedCardIndices();
    if (minC > 0 && (selectedCardIndices.length < minC || selectedCardIndices.length > maxC)) {
      return [false, { item_type: item.Type, item_id: item.Data?.ID }];
    }
    const selectedCards = [];
    for (const idx of selectedCardIndices) {
      const c = this.GameManager.HandCards[idx];
      if (c) selectedCards.push(c);
    }
    const ok = consumable.Use(selectedCards, this.GameManager);
    if (ok) {
      this.GameManager.ConsumableSlots.splice(consumableIndex, 1);
      for (const j of this.GameManager.JokerSlots) {
        j.EmitOnItemUsedEvents(this.GameManager.LiveEventBus, item.Type, this.GameManager, item.Data, selectedCards);
      }
    }
    return [ok, { item_type: item.Type, item_id: item.Data?.ID }];
  }

  UsePendingPlanets(count) {
    const pending = this.GameManager.PendingPlanets;
    const n = count ?? pending.length;
    const used = [];
    for (let i = 0; i < n; i++) {
      if (pending.length === 0) break;
      const item = pending[0];
      const p = this.ConsumableFactory.CreateConsumable(EBalatroShopItemType.Planet, item.Data);
      if (!p || !p.Use([], this.GameManager)) break;
      pending.shift();
      used.push({ item_type: EBalatroShopItemType.Planet, item_id: item.Data.ID });
    }
    return used;
  }

  BuyShopItem(itemIndex) {
    const item = this.ShopManager.ShopItems[itemIndex];
    if (!item) return false;
    const ok = this.ShopManager.BuyItem(itemIndex, this.GameManager);
    if (ok && item.Type === EBalatroShopItemType.Planet) {
      this.UsePendingPlanets(1);
    }
    return ok;
  }

  RefreshShopManual() {
    return this.ShopManager.RefreshShopManual(this.GameManager);
  }

  SellJoker(idx) { return this.GameManager.SellJoker(idx); }
  SellConsumable(idx) { return this.GameManager.SellConsumable(idx); }
  ReorderJokers(ids) { return this.GameManager.ReorderJokers(ids); }
  SortHandCards(mode) { this.GameManager.SetSortMode(mode); return this.GameManager.HandCards; }

  ContinueEndless() {
    this.GameState = RunStatus.PLAYING;
    this.BlindState = BlindStatus.SHOP;
  }

  GetLastRound() {
    const map = this.GameManager.PVEFieldCache.get(this.FieldID);
    if (!map || map.size === 0) return 0;
    let maxR = 0;
    for (const r of map.keys()) if (r > maxR) maxR = r;
    return maxR;
  }
}

