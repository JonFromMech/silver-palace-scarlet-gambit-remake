export class LevelEffectBase {
  constructor(effectType = 0, _gameManager = null) {
    this.EffectType = effectType ?? 0;
  }
  GetDiscardsModifier() { return 0; }
  GetHandsModifier() { return 0; }
  GetHandLimitModifier() { return 0; }
}

export class BlueNotesEffect extends LevelEffectBase {
  GetDiscardsModifier() { return -1; }
}
