import { EBalatroJokerEdition, EBalatroJokerType } from '../../../data/enums.mjs';
import { CalculateStepType, LiveEventSourceKind, LiveEventType } from '../constants.mjs';

const CARD_NAME_TO_NUM = { A: 1, J: 11, Q: 12, K: 13 };
function parseParamValue(v) {
  const s = String(v).trim();
  if (s !== '' && !Number.isNaN(Number(s))) return Number(s);
  return CARD_NAME_TO_NUM[s.toUpperCase()] ?? 0;
}
const JOKER_NAME_BY_TYPE = Object.fromEntries(Object.entries(EBalatroJokerType).map(([k, v]) => [v, k]));
const EDITION_NAME_BY_ID = Object.fromEntries(Object.entries(EBalatroJokerEdition).map(([k, v]) => [v, k]));

export class JokerBase {
  static _PickPriceByEdition(priceArray, edition) {
    if (priceArray == null) return 0;
    if (typeof priceArray === 'number') return priceArray;
    if (Array.isArray(priceArray)) {
      const idx = (edition || 1) - 1;
      return priceArray[idx] ?? priceArray[0] ?? 0;
    }
    return 0;
  }

  constructor(config, lcgRandom, edition) {
    this.JokerID = config.ID;
    this.JokerType = config.Type;
    this.Quality = config.Quality;
    this.Edition = edition || EBalatroJokerEdition.Normal;
    this.Price = JokerBase._PickPriceByEdition(config.BuyPrice, this.Edition);
    this.Config = config;
    this.LCGRandom = lcgRandom;
    this.SalePrice = JokerBase._PickPriceByEdition(config.SellPrice, this.Edition);
    this.Params = [];
    if (Array.isArray(config.Param)) for (const v of config.Param) this.Params.push(parseParamValue(v));
    if (Array.isArray(config.Param1)) for (const v of config.Param1) this.Params.push(parseParamValue(v));
    this.Chips = 0;
    this.Mult = 0;
    this.MultMultiplier = 1.0;
    this.Money = 0;
    this.IsEternal = false;
    this.InitializeByType();
  }

  InitializeByType() {}
  OnAddToHand(_gm) {}
  OnRemoveFromHand(_gm) {}
  OnPlanetUsed() {}
  OnItemUsed(_itemType, _gm, _data, _selectedCards) {}
  OnDiscard(_discardedCards, _gm) {}
  OnRoundStart(_gm) {}
  OnRoundEnd(_gm) {}
  OnBlindSettle(_gm, _opts) { return 0; }
  OnBeforeScore(cards, _gm, _ctx, _scoreSteps) { return cards; }
  OnSetup(_ctx) {}
  OnAfterScore(ctx) { return [ctx.score, ctx.scoreDetails]; }
  OnCardChips(ctx) { return ctx.currentChips; }
  OnCardMult(_ctx) { return 0; }
  OnCardMultMul(_ctx) { return 1; }
  OnHeldCardEffect(ctx) { return [ctx.totalChips, ctx.totalMult]; }
  OnJokerChips(_ctx) { return 0; }
  OnJokerMult(_ctx) { return 0; }
  OnJokerMultMul(_ctx) { return 1; }
  GetCardRetriggerCount(_card, _jokers) { return 0; }
  GetTrackedScoringAttributes() { return []; }
  OnSomethingSell(_gm) {}
  SerializeCustomState() { return null; }
  DeserializeCustomState(_kvList) {}
  GetHandLimitModifier() { return 0; }
  GetDiscardsPerRoundModifier() { return 0; }
  GetHandsPerRoundModifier() { return 0; }

  ContainsHandType(allHandTypes, targetHandType) {
    return Boolean(allHandTypes && allHandTypes.includes(targetHandType));
  }
  GetSalePrice() { return this.SalePrice; }
  ToDebugName() {
    const tn = JOKER_NAME_BY_TYPE[this.JokerType] ?? String(this.JokerType);
    const en = EDITION_NAME_BY_ID[this.Edition] ?? 'Normal';
    let sfx = '';
    if (this.Edition > 1) sfx += ` ${en}`;
    if (this.IsEternal) sfx += ' [永恒]';
    return `[${this.JokerType}] ${tn} (品质${this.Quality})${sfx}`;
  }
  TakeSnapshot() {
    const snap = {};
    for (const attr of this.GetTrackedScoringAttributes()) snap[attr] = this[attr];
    return snap;
  }
  GetAttributeDeltas(snap) {
    const deltas = [];
    for (const attr of this.GetTrackedScoringAttributes()) {
      if (this[attr] !== snap[attr]) {
        deltas.push({ AttributeName: attr, OldValue: snap[attr], NewValue: this[attr], Delta: (this[attr] ?? 0) - (snap[attr] ?? 0) });
      }
    }
    return deltas;
  }
  _EmitAttrDeltas(scoreSteps, snap, jokerIndex, card, cardIndex) {
    if (!scoreSteps) return;
    for (const d of this.GetAttributeDeltas(snap)) {
      scoreSteps.Push({
        Type: CalculateStepType.JokerGrowUP, Joker: this, JokerIndex: jokerIndex, Card: card, CardIndex: cardIndex,
        AttributeName: d.AttributeName, OldValue: d.OldValue, NewValue: d.NewValue, Delta: d.Delta,
        ChipsDelta: 0, MultDelta: 0, MultFactor: 1.0,
        Label: `小丑[${jokerIndex}]${this.ToDebugName()} → 属性累积: ${d.AttributeName}: ${d.OldValue} → ${d.NewValue}`,
      });
    }
  }
  EmitOnBeforeScoreSteps(ctx, scoreSteps, cards) { return this.OnBeforeScore(cards, ctx.gameManager, ctx, scoreSteps); }
  EmitOnSetupSteps(ctx, _scoreSteps) { this.OnSetup(ctx); }
  EmitOnCardChipsSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnCardChips(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, ctx.card, ctx.cardIndex);
    if (res !== ctx.currentChips) {
      const delta = res - ctx.currentChips;
      scoreSteps?.Push({
        Type: CalculateStepType.JokerCardChips, Card: ctx.card, CardIndex: ctx.cardIndex, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: delta, MultDelta: 0, MultFactor: 1.0,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} → ${ctx.card.GetFullName()} +${delta} chips`,
      });
    }
    return res;
  }
  EmitOnCardMultSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnCardMult(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, ctx.card, ctx.cardIndex);
    if (res !== 0) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerCardMult, Card: ctx.card, CardIndex: ctx.cardIndex, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: 0, MultDelta: res, MultFactor: 1.0,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} → ${ctx.card.GetFullName()} +${res} mult`,
      });
    }
    return res;
  }
  EmitOnCardMultMulSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnCardMultMul(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, ctx.card, ctx.cardIndex);
    if (res !== 1) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerCardMultMul, Card: ctx.card, CardIndex: ctx.cardIndex, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: 0, MultDelta: 0, MultFactor: res,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} → ${ctx.card.GetFullName()} ×${res} mult`,
      });
    }
    return res;
  }
  EmitOnHeldCardEffectSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const [pc, pm] = [ctx.totalChips, ctx.totalMult];
    const [nc, nm] = this.OnHeldCardEffect(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, null, null);
    if (nc !== pc || nm !== pm) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerHeldEffect, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: nc - pc, MultDelta: nm - pm, MultFactor: 1.0,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} 手牌效果`,
      });
    }
    return [nc, nm];
  }
  EmitOnJokerChipsSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnJokerChips(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, null, null);
    if (res !== 0) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerChips, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: res, MultDelta: 0, MultFactor: 1.0,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} +${res} chips`,
      });
    }
    return res;
  }
  EmitOnJokerMultSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnJokerMult(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, null, null);
    if (res !== 0) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerMult, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: 0, MultDelta: res, MultFactor: 1.0,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} +${res} mult`,
      });
    }
    return res;
  }
  EmitOnJokerMultMulSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const res = this.OnJokerMultMul(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, null, null);
    if (res !== 1) {
      scoreSteps?.Push({
        Type: CalculateStepType.JokerMultMul, Joker: this, JokerIndex: ctx.jokerIndex,
        ChipsDelta: 0, MultDelta: 0, MultFactor: res,
        Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} ×${res} mult`,
      });
    }
    return res;
  }
  EmitEditionSteps(ctx, scoreSteps) {
    const ed = this.Edition || EBalatroJokerEdition.Normal;
    const gc = ctx.config?.GameConstants ?? {};
    let chips = ctx.totalChips;
    let mult = ctx.totalMult;
    const ji = ctx.jokerIndex;
    if (ed === EBalatroJokerEdition.Foil) {
      const fc = gc.FoilChips ?? 50;
      chips += fc;
      scoreSteps?.Push({ Type: CalculateStepType.JokerEditionChips, Joker: this, JokerIndex: ji, ChipsDelta: fc, MultDelta: 0, MultFactor: 1.0, Label: `小丑[${ji}]${this.ToDebugName()} Edition Foil +${fc} chips` });
    } else if (ed === EBalatroJokerEdition.Holographic) {
      const hm = gc.HolographicMult ?? 10;
      mult += hm;
      scoreSteps?.Push({ Type: CalculateStepType.JokerEditionMult, Joker: this, JokerIndex: ji, ChipsDelta: 0, MultDelta: hm, MultFactor: 1.0, Label: `小丑[${ji}]${this.ToDebugName()} Edition Holo +${hm} mult` });
    } else if (ed === EBalatroJokerEdition.Polychrome) {
      const pm = gc.PolychromeMult ?? 1.5;
      mult *= pm;
      scoreSteps?.Push({ Type: CalculateStepType.JokerEditionMultMul, Joker: this, JokerIndex: ji, ChipsDelta: 0, MultDelta: 0, MultFactor: pm, Label: `小丑[${ji}]${this.ToDebugName()} Edition Polychrome ×${pm.toFixed(2)} mult` });
    }
    return [chips, mult];
  }
  EmitOnAfterScoreSteps(ctx, scoreSteps) {
    const snap = this.TakeSnapshot();
    const ps = ctx.score;
    const [ns, nd] = this.OnAfterScore(ctx);
    this._EmitAttrDeltas(scoreSteps, snap, ctx.jokerIndex, null, null);
    if (ns !== ps) {
      const d = ns - ps;
      scoreSteps?.Push({ Type: CalculateStepType.JokerAfterScore, Joker: this, JokerIndex: ctx.jokerIndex, ChipsDelta: d, MultDelta: 0, MultFactor: 1.0, Label: `小丑[${ctx.jokerIndex}]${this.ToDebugName()} OnAfterScore +${d} chips` });
    }
    return [ns, nd];
  }
  _AutoEmitAttrChanges(emitter, snap, triggerName, jokerIndex) {
    if (!emitter) return;
    for (const d of this.GetAttributeDeltas(snap)) {
      emitter.Emit({ Type: LiveEventType.JokerAttrChanged, Source: { Kind: LiveEventSourceKind.Joker, Joker: this, JokerIndex: jokerIndex }, AttributeName: d.AttributeName, OldValue: d.OldValue, NewValue: d.NewValue, Delta: d.Delta, Trigger: triggerName, JokerIndex: jokerIndex });
    }
  }
  EmitOnDiscardEvents(emitter, dc, gm) { const s = this.TakeSnapshot(); this.OnDiscard(dc, gm); this._AutoEmitAttrChanges(emitter, s, 'OnDiscard'); }
  EmitOnRoundStartEvents(emitter, gm) { const s = this.TakeSnapshot(); this.OnRoundStart(gm); this._AutoEmitAttrChanges(emitter, s, 'OnRoundStart'); }
  EmitOnRoundEndEvents(emitter, gm, ji) { const s = this.TakeSnapshot(); this.OnRoundEnd(gm); this._AutoEmitAttrChanges(emitter, s, 'OnRoundEnd', ji); }
  EmitOnPlanetUsedEvents(emitter) { const s = this.TakeSnapshot(); this.OnPlanetUsed(); this._AutoEmitAttrChanges(emitter, s, 'OnPlanetUsed'); }
  EmitOnCardAddedToDeckEvents(emitter) { const s = this.TakeSnapshot(); this.OnCardAddedToDeck?.(); this._AutoEmitAttrChanges(emitter, s, 'OnCardAddedToDeck'); }
  EmitOnAddToHandEvents(emitter, gm) { const s = this.TakeSnapshot(); this.OnAddToHand(gm); this._AutoEmitAttrChanges(emitter, s, 'OnAddToHand'); }
  EmitOnRemoveFromHandEvents(emitter, gm) { const s = this.TakeSnapshot(); this.OnRemoveFromHand(gm); this._AutoEmitAttrChanges(emitter, s, 'OnRemoveFromHand'); }
  EmitOnItemUsedEvents(emitter, it, gm, data, sc) { const s = this.TakeSnapshot(); this.OnItemUsed(it, gm, data, sc); this._AutoEmitAttrChanges(emitter, s, 'OnItemUsed'); }
  EmitOnSomethingSellEvents(emitter, gm) { const s = this.TakeSnapshot(); this.OnSomethingSell(gm); this._AutoEmitAttrChanges(emitter, s, 'OnSomethingSell'); }
}
