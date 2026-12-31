import {
  EBalatroJokerEdition,
  EBalatroPorkerBuff,
} from '../../data/enums.mjs';
import { CalculateStepType } from './constants.mjs';

const NUMBER_NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT_NAMES = ['黑桃', '红桃', '方块', '梅花'];

export class Poker {
  constructor(number, suit = 1) {
    this.Number = number;
    this.Suit = suit ?? 1;
    this.BuffType = null;
    this.BuffValue = 0;
    this.IsSelected = false;
    this.IsBroken = false;
    this.ExtraBonus = 0;
    this.Edition = 0;
    this.Seal = 0;
  }

  GetNumberName() {
    return NUMBER_NAMES[(this.Number ?? 0) - 1] ?? '?';
  }

  GetSuitName() {
    if (this.BuffType === EBalatroPorkerBuff.WildCard) {
      return '万能牌';
    }
    return SUIT_NAMES[(this.Suit ?? 0) - 1] ?? '?';
  }

  SuitDismissed() {
    return this.BuffType === EBalatroPorkerBuff.WildCard;
  }

  GetCardChipValue() {
    const n = this.Number;
    if (n === 1) return 11;
    if (n >= 2 && n <= 10) return n;
    if (n) return 10;
    return 0;
  }

  IsFaceCard() {
    return this.Number != null && this.Number >= 11 && this.Number <= 13;
  }

  GetFullName() {
    return `${this.GetSuitName()}${this.GetNumberName()}`;
  }

  ApplyBuff(buffType, buffValue = 0) {
    this.BuffType = buffType ?? null;
    this.BuffValue = buffValue ?? 0;
  }

  GetBuff() {
    return [this.BuffType, this.BuffValue];
  }

  RemoveBuff() {
    this.BuffType = null;
    this.BuffValue = 0;
  }

  IsStoneCard() {
    return this.BuffType === EBalatroPorkerBuff.StoneCard;
  }

  GetBuffConfig(config, buffType) {
    return config?.ById?.PokerBuffByType?.get(buffType) ?? null;
  }

  GetChipContribution(config) {
    if (this.BuffType === EBalatroPorkerBuff.BonusCard) {
      const bonus = config?.GameConstants?.BonusCardChips ?? 30;
      return [this.GetCardChipValue() + bonus, 'BonusCard'];
    }
    if (this.BuffType === EBalatroPorkerBuff.StoneCard) {
      const cfg = this.GetBuffConfig(config, EBalatroPorkerBuff.StoneCard);
      const param0 = cfg?.Param?.[0] != null ? Number(cfg.Param[0]) : null;
      const chips = (param0 != null && !Number.isNaN(param0)) ? param0 : 50;
      return [chips, 'StoneCard'];
    }
    return [this.GetCardChipValue(), 'Normal'];
  }

  GetMultContribution(config, currentMult, lcgRandom) {
    const cfg = this.GetBuffConfig(config, this.BuffType);

    if (this.BuffType === EBalatroPorkerBuff.MultCard) {
      const p0 = cfg?.Param?.[0] != null ? Number(cfg.Param[0]) : null;
      const add = (p0 != null && !Number.isNaN(p0)) ? p0 : 5;
      return [currentMult + add, add, 1, 'MultCard', null];
    }

    if (this.BuffType === EBalatroPorkerBuff.GlassCard) {
      const p0 = cfg?.Param?.[0] != null ? Number(cfg.Param[0]) : null;
      const p1 = cfg?.Param?.[1] != null ? Number(cfg.Param[1]) : null;
      const mul = (p0 != null && !Number.isNaN(p0)) ? p0 : 2;
      const breakChance = (p1 != null && !Number.isNaN(p1)) ? p1 : 25;
      if (lcgRandom.randomInt(100) <= breakChance) {
        this.IsBroken = true;
      }
      return [currentMult * mul, 0, mul, 'GlassCard', null];
    }

    if (this.BuffType === EBalatroPorkerBuff.LuckyCard) {
      const s0 = String(cfg?.Param?.[0] ?? '2000=20');
      const s1 = String(cfg?.Param?.[1] ?? '700=20');
      const m0a = s0.match(/^(\d+)/);
      const m0b = s0.match(/=(\d+)/);
      const m1a = s1.match(/^(\d+)/);
      const m1b = s1.match(/=(\d+)/);

      const multChance = m0a ? Number(m0a[1]) : 2000;
      const multBonus = m0b ? Number(m0b[1]) : 20;
      const moneyChance = m1a ? Number(m1a[1]) : 700;
      const moneyBonus = m1b ? Number(m1b[1]) : 20;

      let triggeredMult = 0;
      let triggeredMoney = 0;
      if (lcgRandom.randomInt(10000) <= multChance) {
        triggeredMult = multBonus;
      }
      if (lcgRandom.randomInt(10000) <= moneyChance) {
        triggeredMoney = moneyBonus;
      }
      if (triggeredMult > 0 || triggeredMoney > 0) {
        return [currentMult + triggeredMult, triggeredMult, 1, 'LuckyCard', triggeredMoney];
      }
      return [currentMult, 0, 1, null, null];
    }

    return [currentMult, 0, 1, null, null];
  }

  static _ChipContribStepType(contribType) {
    if (contribType === 'BonusCard') return CalculateStepType.CardBonusBuff;
    if (contribType === 'StoneCard') return CalculateStepType.CardStoneBuff;
    return CalculateStepType.CardChips;
  }

  static _MultContribStepType(contribType) {
    if (contribType === 'MultCard') return CalculateStepType.CardMultBuff;
    if (contribType === 'GlassCard') return CalculateStepType.CardGlassMult;
    if (contribType === 'SteelCard') return CalculateStepType.CardSteelMult;
    if (contribType === 'LuckyCard') return CalculateStepType.CardLuckyMult;
    return null;
  }

  EmitChipContributionSteps(ctx, scoreSteps) {
    const [chips, contribType] = this.GetChipContribution(ctx.config);
    const stepType = Poker._ChipContribStepType(contribType);
    scoreSteps?.Push({
      Type: stepType,
      Card: this,
      CardIndex: ctx.cardIndex,
      ChipsDelta: chips,
      MultDelta: 0,
      MultFactor: 1.0,
      Label: `${this.GetFullName()} +${chips} chips`,
    });
    return [chips, contribType];
  }

  _EmitGlassMultSteps(ctx, scoreSteps, newMult, multFactor) {
    scoreSteps?.Push({
      Type: CalculateStepType.CardGlassMult,
      Card: this,
      CardIndex: ctx.cardIndex,
      ChipsDelta: 0,
      MultDelta: 0,
      MultFactor: multFactor,
      Label: `${this.GetFullName()} mult→${newMult}`,
    });
  }

  _EmitLuckyMultMoneySteps(ctx, scoreSteps, multDelta, moneyBonus) {
    ctx.luckyTriggerCount = ctx.luckyTriggerCount ?? 0;
    if (multDelta && multDelta > 0) {
      ctx.luckyTriggerCount += 1;
      scoreSteps?.Push({
        Type: CalculateStepType.CardLuckyMult,
        Card: this,
        CardIndex: ctx.cardIndex,
        ChipsDelta: 0,
        MultDelta: multDelta,
        MultFactor: 1.0,
        Label: `${this.GetFullName()} 幸运 +${multDelta} mult`,
      });
    }
    if (moneyBonus && moneyBonus > 0) {
      ctx.luckyTriggerCount += 1;
      scoreSteps?.Push({
        Type: CalculateStepType.CardLuckyMoney,
        Card: this,
        CardIndex: ctx.cardIndex,
        ChipsDelta: 0,
        MultDelta: 0,
        MultFactor: 1.0,
        MoneyBonus: moneyBonus,
        Label: `${this.GetFullName()} 幸运 +$${moneyBonus}`,
      });
    }
  }

  EmitMultContributionSteps(ctx, scoreSteps) {
    const [newMult, multDelta, multFactor, contribType, moneyBonus] = this.GetMultContribution(
      ctx.config,
      ctx.totalMult,
      ctx.LCGRandom
    );
    if (!contribType) {
      return [newMult, 0, 1, null, null];
    }
    if (this.BuffType === EBalatroPorkerBuff.GlassCard) {
      this._EmitGlassMultSteps(ctx, scoreSteps, newMult, multFactor);
    } else if (this.BuffType === EBalatroPorkerBuff.LuckyCard) {
      this._EmitLuckyMultMoneySteps(ctx, scoreSteps, multDelta, moneyBonus);
    } else {
      const stepType = Poker._MultContribStepType(contribType);
      scoreSteps?.Push({
        Type: stepType,
        Card: this,
        CardIndex: ctx.cardIndex,
        IsBroken: this.IsBroken,
        ChipsDelta: 0,
        MultDelta: multDelta,
        MultFactor: multFactor,
        MoneyBonus: moneyBonus ?? 0,
        Label: `${this.GetFullName()} mult→${newMult}${this.IsBroken ? ' [破碎]' : ''}`,
      });
    }
    return [newMult, multDelta, multFactor, contribType, moneyBonus];
  }

  EmitEditionSteps(ctx, scoreSteps) {
    const edition = this.Edition || EBalatroJokerEdition.Normal;
    const gc = ctx.config?.GameConstants ?? {};
    let chips = ctx.currentChips;
    let mult = ctx.totalMult;
    const cardIndex = ctx.cardIndex;

    if (edition === EBalatroJokerEdition.Foil) {
      const foilChips = gc.FoilChips ?? 50;
      chips += foilChips;
      scoreSteps?.Push({
        Type: CalculateStepType.CardEditionChips,
        Card: this,
        CardIndex: cardIndex,
        ChipsDelta: foilChips,
        MultDelta: 0,
        MultFactor: 1.0,
        Label: `手牌[${cardIndex}]${this.GetFullName()} Edition Foil +${foilChips} chips`,
      });
    } else if (edition === EBalatroJokerEdition.Holographic) {
      const holoMult = gc.HolographicMult ?? 10;
      mult += holoMult;
      scoreSteps?.Push({
        Type: CalculateStepType.CardEditionMult,
        Card: this,
        CardIndex: cardIndex,
        ChipsDelta: 0,
        MultDelta: holoMult,
        MultFactor: 1.0,
        Label: `手牌[${cardIndex}]${this.GetFullName()} Edition Holo +${holoMult} mult`,
      });
    } else if (edition === EBalatroJokerEdition.Polychrome) {
      const polyMul = gc.PolychromeMult ?? 1.5;
      mult *= polyMul;
      scoreSteps?.Push({
        Type: CalculateStepType.CardEditionMultMul,
        Card: this,
        CardIndex: cardIndex,
        ChipsDelta: 0,
        MultDelta: 0,
        MultFactor: polyMul,
        Label: `手牌[${cardIndex}]${this.GetFullName()} Edition Polychrome ×${polyMul.toFixed(2)} mult`,
      });
    }

    if (this.IsBroken) {
      scoreSteps?.Push({
        Type: CalculateStepType.CardGlassShatter,
        Card: this,
        CardIndex: cardIndex,
        ChipsDelta: 0,
        MultDelta: 0,
        MultFactor: 1.0,
        IsBroken: true,
        Label: `${this.GetFullName()} [破碎]`,
      });
    }

    return [chips, mult];
  }

  EmitHeldEffectSteps(ctx, scoreSteps) {
    if (this.BuffType !== EBalatroPorkerBuff.SteelCard) {
      return 1;
    }
    const cfg = this.GetBuffConfig(ctx.config, EBalatroPorkerBuff.SteelCard);
    const p0 = cfg?.Param?.[0] != null ? Number(cfg.Param[0]) : null;
    const mul = (p0 != null && !Number.isNaN(p0)) ? p0 : 1.5;
    scoreSteps?.Push({
      Type: CalculateStepType.HeldCardEffect,
      Card: this,
      CardIndex: ctx.cardIndex,
      ChipsDelta: 0,
      MultDelta: 0,
      MultFactor: mul,
      Label: `手牌 ${this.GetFullName()} (钢制) ×${mul} mult`,
    });
    return mul;
  }
}
