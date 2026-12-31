export const SortMode = Object.freeze({
  SuitPriority: 1,
  NumberPriority: 2,
});

export const CalculateStepType = Object.freeze({
  HandRecognized: 'HandRecognized',
  CardPopUp: 'CardPopUp',
  CardChips: 'CardChips',
  CardBonusBuff: 'CardBonusBuff',
  CardStoneBuff: 'CardStoneBuff',
  CardEditionChips: 'CardEditionChips',
  CardEditionMult: 'CardEditionMult',
  CardEditionMultMul: 'CardEditionMultMul',
  JokerCardChips: 'JokerCardChips',
  JokerCardMult: 'JokerCardMult',
  JokerCardMultMul: 'JokerCardMultMul',
  CardMultBuff: 'CardMultBuff',
  CardGlassMult: 'CardGlassMult',
  CardSteelMult: 'CardSteelMult',
  CardLuckyMult: 'CardLuckyMult',
  CardRetrigger: 'CardRetrigger',
  HeldCardEffect: 'HeldCardEffect',
  JokerHeldEffect: 'JokerHeldEffect',
  JokerChips: 'JokerChips',
  JokerMult: 'JokerMult',
  JokerMultMul: 'JokerMultMul',
  JokerEditionChips: 'JokerEditionChips',
  JokerEditionMult: 'JokerEditionMult',
  JokerEditionMultMul: 'JokerEditionMultMul',
  JokerSelfModify: 'JokerSelfModify',
  JokerAfterScore: 'JokerAfterScore',
  FinalScore: 'FinalScore',
  CardGlassShatter: 'CardGlassShatter',
  CardLuckyMoney: 'CardLuckyMoney',
  JokerVampireDevour: 'JokerVampireDevour',
  JokerVampireGainMult: 'JokerVampireGainMult',
  JokerVampireDevourAnim: 'JokerVampireDevourAnim',
  HandLevelUp: 'HandLevelUp',
  JokerGrowUP: 'JokerGrowUP',
  JokerChipsAccum: 'JokerChipsAccum',
  SameHandMoney: 'SameHandMoney',
  JokerShake: 'JokerShake',
  CardAddBuff: 'CardAddBuff',
});

export const LiveEventType = Object.freeze({
  JokerAttrChanged: 'JokerAttrChanged',
  GmFieldChanged: 'GmFieldChanged',
  MoneyChanged: 'MoneyChanged',
  DeckChanged: 'DeckChanged',
});

export const LiveEventSourceKind = Object.freeze({
  Joker: 'Joker',
  Buff: 'Buff',
  System: 'System',
});

export const DEFAULT_GAME_CONSTANTS = Object.freeze({
  PokerSuitCount: 4,
  PokerNumberCount: 13,
  HandTypeCount: 12,
  BonusCardChips: 30,
  StoneCardChips: 50,
  MultCardBonus: 4,
  GlassCardMultiplier: 2.0,
  SteelCardMultiplier: 1.5,
  FamiliarAddCount: 3,
  GrimAddCount: 2,
  IncantationAddCount: 4,
  ImmolateDestroyCount: 5,
  ImmolateMoney: 20,
  InitialMoney: 400,
  InitialTargetScore: 300,
  InitialHands: 4,
  InitialDiscards: 3,
  HandLimit: 8,
  MaxJokerSlots: 5,
  MaxConsumableSlots: 2,
  ShopRefreshCost: 2,
  ShopItemCount: 10,
  PokerBasePrice: 3,
  TargetScoreMultiplier: 1.5,
});

export const SPECTRALS_TABLE = Object.freeze([
  Object.freeze({ ID: 1, Type: 1, Quality: 3, Price: 4, Sale: 2 }),  // Familiar
  Object.freeze({ ID: 2, Type: 2, Quality: 3, Price: 4, Sale: 2 }),  // Grim
  Object.freeze({ ID: 3, Type: 3, Quality: 3, Price: 4, Sale: 2 }),  // Incantation
  Object.freeze({ ID: 4, Type: 4, Quality: 3, Price: 4, Sale: 2 }),  // Immolate
  Object.freeze({ ID: 5, Type: 13, Quality: 4, Price: 4, Sale: 2 }), // Wraith
  Object.freeze({ ID: 6, Type: 18, Quality: 4, Price: 6, Sale: 3 }), // BlackHole
]);
