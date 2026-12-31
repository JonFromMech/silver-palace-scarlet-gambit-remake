import { EBalatroLevelEffect } from '../../../data/enums.mjs';
import { BlueNotesEffect } from './blue_notes.mjs';

const EFFECT_CLASS_MAP = {
  [EBalatroLevelEffect.BlueNotes]: BlueNotesEffect,
};

export class LevelEffectFactory {
  static CreateAll(effectIDs, gameManager = null) {
    const list = [];
    if (!Array.isArray(effectIDs)) return list;
    for (const eid of effectIDs) {
      if (!eid || eid === 0) continue;
      const Cls = EFFECT_CLASS_MAP[eid];
      if (Cls) list.push(new Cls(eid, gameManager));
    }
    return list;
  }
}
