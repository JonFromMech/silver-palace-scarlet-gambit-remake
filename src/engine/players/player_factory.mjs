import { EBalatroPlayerEffect } from '../../../data/enums.mjs';
import {
  AlfPlayerEffect, ArgosPlayerEffect, BenthamPlayerEffect,
  GratiaPlayerEffect, LorinPlayerEffect, RosyPlayerEffect,
} from './player_effects.mjs';

const PLAYER_EFFECT_CLASS_MAP = {
  [EBalatroPlayerEffect.Rosy]: RosyPlayerEffect,
  [EBalatroPlayerEffect.Alf]: AlfPlayerEffect,
  [EBalatroPlayerEffect.Lorin]: LorinPlayerEffect,
  [EBalatroPlayerEffect.Bentham]: BenthamPlayerEffect,
  [EBalatroPlayerEffect.Argos]: ArgosPlayerEffect,
  [EBalatroPlayerEffect.Gratia]: GratiaPlayerEffect,
};

export class PlayerFactory {
  constructor(lcgRandom, config) {
    this.LCGRandom = lcgRandom;
    this.Config = config;
  }
  GetPlayerEffectClass(effectID) { return PLAYER_EFFECT_CLASS_MAP[effectID] ?? null; }
  CreatePlayerEffect(playerID) {
    const row = this.Config?.ById?.Players?.get(playerID);
    if (!row) return null;
    const Cls = this.GetPlayerEffectClass(row.Effect);
    return Cls ? new Cls(row, this.LCGRandom) : null;
  }
}
