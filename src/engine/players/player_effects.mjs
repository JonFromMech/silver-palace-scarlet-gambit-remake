import { EBalatroPorkerSuit } from '../../../data/enums.mjs';
import { Poker } from '../poker.mjs';

const CARD_NAME_TO_NUM = { A: 1, J: 11, Q: 12, K: 13 };
function parseParam(v) {
  const s = String(v).trim();
  if (s !== '' && !Number.isNaN(Number(s))) return Number(s);
  return CARD_NAME_TO_NUM[s.toUpperCase()] ?? 0;
}

export class PlayerEffectBase {
  constructor(config, lcgRandom) {
    this.PlayerID = config.ID;
    this.Config = config;
    this.LCGRandom = lcgRandom;
    this.Params = [];
    if (Array.isArray(config.EffectParam)) {
      for (const v of config.EffectParam) this.Params.push(parseParam(v));
    }
    this.InitializePlayerEffect();
  }

  InitializePlayerEffect() {}
  OnRoundStart(_gm) {}
  OnRoundEnd(_gm) {}
  InitializeDeckModifier(_gm) { return [false, null]; }
  GetJokerSlotLimitModifier() { return 0; }
  GetHandLimitModifier() { return 0; }
  GetDiscardsPerRoundModifier() { return 0; }
  GetHandsPerRoundModifier() { return 0; }
  OnBlindSettle(_gm) { return 0; }
  EmitOnRoundStartEvents(_emitter, gm) { this.OnRoundStart(gm); }
  EmitOnRoundEndEvents(_emitter, gm, _ji) { this.OnRoundEnd(gm); }
  OnBlindAwardCalcMoneyProfit() { return true; }
}

export class RosyPlayerEffect extends PlayerEffectBase {
  InitializePlayerEffect() {
    this.IncreaseMoney = this.Params[0] ?? 10;
    this.bRoundStartIncrease = false;
  }
  OnRoundStart(_gm) {} // no-op in disassembled lc_B_RosyPlayerEffect
}

export class AlfPlayerEffect extends PlayerEffectBase {
  InitializePlayerEffect() {
    this.IncreaseJokerSlotCount = this.Params[0] ?? 1;
    this.DecreaseHandsCountCount = -(this.Params[1] ?? 1);
  }
  GetJokerSlotLimitModifier() { return this.IncreaseJokerSlotCount; }
  GetHandsPerRoundModifier() { return this.DecreaseHandsCountCount; }
}

export class LorinPlayerEffect extends PlayerEffectBase {
  InitializeDeckModifier(gm) {
    const gc = gm.Config.GameConstants;
    const cards = [];
    for (let suit = 1; suit <= gc.PokerSuitCount; suit++) {
      for (let num = 1; num <= gc.PokerNumberCount - 3; num++) {
        cards.push(new Poker(num, suit));
      }
    }
    return [true, cards];
  }
}

export class BenthamPlayerEffect extends PlayerEffectBase {
  InitializePlayerEffect() {
    this.HandsRemainingMultiMoney = this.Params[0] ?? 0;
    this.DiscardsRemainingMultiMoney = this.Params[1] ?? 0;
  }
  OnBlindSettle(gm) {
    if (!gm) return 0;
    return gm.HandsRemaining * this.HandsRemainingMultiMoney + gm.DiscardsRemaining * this.DiscardsRemainingMultiMoney;
  }
  OnBlindAwardCalcMoneyProfit() { return false; }
}

export class ArgosPlayerEffect extends PlayerEffectBase {
  InitializePlayerEffect() {
    this.IncreaseHandLimitCount = this.Params[0] ?? 2;
    this.DecreaseJokerSlotCount = -(this.Params[1] ?? 1);
  }
  GetJokerSlotLimitModifier() { return this.DecreaseJokerSlotCount; }
  GetHandLimitModifier() { return this.IncreaseHandLimitCount; }
}

export class GratiaPlayerEffect extends PlayerEffectBase {
  InitializeDeckModifier(gm) {
    const gc = gm.Config.GameConstants;
    const suits = [EBalatroPorkerSuit.Spades, EBalatroPorkerSuit.Spades, EBalatroPorkerSuit.Clubs, EBalatroPorkerSuit.Clubs];
    const cards = [];
    for (const suit of suits) {
      for (let num = 1; num <= gc.PokerNumberCount; num++) {
        cards.push(new Poker(num, suit));
      }
    }
    return [true, cards];
  }
}
