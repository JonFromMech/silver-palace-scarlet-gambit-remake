import {
  EBalatroJokerEdition,
  EBalatroJokerType,
  EBalatroPlanetType,
  EBalatroPlayerEffect,
  EBalatroPorkerBuff,
  EBalatroPorkerHand,
  EBalatroPorkerSuit,
  EBalatroSpectralCards,
  EBalatroTarotType,
} from '../../data/enums.mjs';

export const JOKER_NAMES = Object.fromEntries(Object.entries(EBalatroJokerType).map(([k, v]) => [v, k]));
export const TAROT_NAMES = Object.fromEntries(Object.entries(EBalatroTarotType).map(([k, v]) => [v, k]));
export const PLANET_NAMES = Object.fromEntries(Object.entries(EBalatroPlanetType).map(([k, v]) => [v, k]));
export const SPECTRAL_NAMES = Object.fromEntries(Object.entries(EBalatroSpectralCards).map(([k, v]) => [v, k]));
export const PLAYER_NAMES = Object.fromEntries(Object.entries(EBalatroPlayerEffect).map(([k, v]) => [v, k]));
export const HAND_NAMES = Object.fromEntries(Object.entries(EBalatroPorkerHand).map(([k, v]) => [v, k]));
export const BUFF_NAMES = Object.fromEntries(Object.entries(EBalatroPorkerBuff).map(([k, v]) => [v, k]));
export const EDITION_NAMES = Object.fromEntries(Object.entries(EBalatroJokerEdition).map(([k, v]) => [v, k]));

export const SUIT_SYMBOLS = {
  [EBalatroPorkerSuit.Spades]: '♠',
  [EBalatroPorkerSuit.Hearts]: '♥',
  [EBalatroPorkerSuit.Diamonds]: '♦',
  [EBalatroPorkerSuit.Clubs]: '♣',
};

export const SUIT_DISPLAY = {
  [EBalatroPorkerSuit.Spades]: 'Moon',
  [EBalatroPorkerSuit.Hearts]: 'Rose',
  [EBalatroPorkerSuit.Diamonds]: 'Snowflake',
  [EBalatroPorkerSuit.Clubs]: 'Feather',
};

export const RANK_NAMES = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
};

// Official Scarlet Gambit names mapped by P_BalatroJokersTable ID (distinguishes FailedStandUp ID 26 vs 27)
export const JOKER_DISPLAY_BY_ID = {
  1: 'Frost Crown', 2: 'Bloodrose Crown', 3: 'Crescent Crown', 4: 'Windswept Crown',
  5: 'Pair Crown', 6: 'Trio Crown', 7: 'Mirror Crown', 8: 'Flow Crown', 9: 'Family Crown',
  10: 'Gemini Crown', 11: 'Triple Crown', 12: 'Synergy Crown', 13: 'Consecutive Crown', 14: 'Lineage Crown',
  15: 'Radiatio', 16: 'Wax Collector', 17: 'Silverium Insight', 18: 'Clemency', 19: 'Family Ties',
  20: 'Alliance', 21: 'The Deal', 22: 'Betrayal', 23: 'Austerity', 24: 'Frugality',
  25: "Commoner's Chronicle", 26: 'Odd Supremacy', 27: 'Even Supremacy', 28: 'Rhythm Crown',
  29: 'Leap of Faith', 30: 'Straight and Narrow', 31: 'Ensemble', 32: 'Elite Privilege',
  33: 'Grand Debut', 34: 'Encore', 35: 'Coronation', 36: 'Cornered Crown',
  37: 'Chaos Crown', 38: 'The Benevolent', 39: 'Chaos Summoner', 40: 'Acquaintances',
  41: 'Fortune Crown', 42: 'Final Throes', 43: 'Professional Quaffer', 44: 'The Lurker',
  45: 'Convergence Crown', 46: 'Wonder Crown', 47: 'Devouring Crown', 48: 'The Privileged',
  49: 'The Fastidious', 50: 'Ouroboros Crown', 51: 'Goodwill Crown', 52: 'Favoured Crown',
  53: 'Streak Crown', 54: 'Twin Crown', 55: 'Double Dealer', 56: 'Solitary Crown',
  57: 'Horned Crown', 58: 'Refreshing Approach', 59: 'Higher Education', 60: 'Diversity Set',
  61: 'Cajoling', 62: 'Complete Set', 63: 'Duality Crown', 64: 'Sacrificial Crown',
  65: 'Thief', 66: 'Spy', 67: 'Assassin', 68: 'Speculator', 69: 'Collector',
  70: 'Miser', 71: 'High Stability', 72: 'Heir Crown',
};

export const TAROT_DISPLAY_BY_TYPE = {
  [EBalatroTarotType.TheEmpress]: 'Empowerment',
  [EBalatroTarotType.TheHierophant]: 'Ascension',
  [EBalatroTarotType.TheLovers]: 'Alchemy',
  [EBalatroTarotType.TheHermit]: 'Data Leak',
  [EBalatroTarotType.TheStar]: 'Frost Over',
  [EBalatroTarotType.TheMoon]: 'Spout Wings',
  [EBalatroTarotType.TheSun]: 'Verdant Growth',
  [EBalatroTarotType.TheWorld]: 'Moonlight Fervour',
  [EBalatroTarotType.TheTower]: 'Transformation',
  [EBalatroTarotType.TheChariot]: 'Disappearance',
  [EBalatroTarotType.TheJustice]: 'Offering',
  [EBalatroTarotType.Devil]: 'Chains',
  [EBalatroTarotType.TheMagic]: 'Opportunity',
  [EBalatroTarotType.TheFoil]: 'Deterrence',
  [EBalatroTarotType.TheHolographic]: 'Affectation',
  [EBalatroTarotType.ThePolychrome]: 'Ingratiation',
  [EBalatroTarotType.TheCopy]: 'Fission',
  [EBalatroTarotType.TheDestruct]: 'Decay',
};

export const PLANET_DISPLAY_BY_TYPE = {
  [EBalatroPlanetType.Mercury]: 'Golden Lager',
  [EBalatroPlanetType.Venus]: 'Triple Brew Lager',
  [EBalatroPlanetType.Earth]: 'Smokey Lager',
  [EBalatroPlanetType.Mars]: 'Quadra Lager',
  [EBalatroPlanetType.Jupiter]: 'Unity Lager',
  [EBalatroPlanetType.Saturn]: 'Five Moons Lager',
  [EBalatroPlanetType.Uranus]: 'Double Strength Lager',
  [EBalatroPlanetType.Neptune]: 'Ambrosia Lager',
  [EBalatroPlanetType.Pluto]: 'Solo Lager',
};

export const STAGE_LOUNGE_NAMES = {
  101: "Outsiders' Hall",
  102: 'Public Parlour',
  103: 'Silent Corridor',
  104: 'Contender Lounge',
  105: 'Round Table Hall',
  106: 'Velvet Chamber', 201: 'Velvet Chamber', 301: 'Velvet Chamber', 401: 'Velvet Chamber', 501: 'Velvet Chamber', 601: 'Velvet Chamber',
  107: 'Candlelit Dais', 202: 'Candlelit Dais', 302: 'Candlelit Dais', 402: 'Candlelit Dais', 502: 'Candlelit Dais', 602: 'Candlelit Dais',
  108: 'Scarlet Depths', 203: 'Scarlet Depths', 303: 'Scarlet Depths', 403: 'Scarlet Depths', 503: 'Scarlet Depths', 603: 'Scarlet Depths',
};

export const PLAYER_DECK_NAMES = {
  1: 'Lone Thorn',
  2: 'Unsated Curiosity',
  3: 'The Crownless',
  4: 'Flowing Source',
  5: 'Hearty Banquet',
  6: 'Pure of Heart',
};

export const PLAYER_DESCS = {
  1: 'Red Rose / Rosy: Balanced 52-card deck (stages 101–108; note OnRoundStart is a no-op in disassembled source)',
  2: 'Alf: +1 Informant slot, -1 Play per round',
  3: 'Lorin: 40-card deck (no face cards J, Q, K)',
  4: 'Bentham: +$1 Insider Info per unused Play & Discard; no interest',
  5: 'Argos: +2 Hand limit, -1 Informant slot',
  6: 'Gratia: 52 cards (26 Moon ♠ + 26 Feather ♣)',
};

export const BUFF_META = {
  [EBalatroPorkerBuff.MultCard]: { cls: 'buff-mult', short: 'Bellow +4I', icon: '✦', tip: 'Bellow (MultCard): +4 Integrity when scored' },
  [EBalatroPorkerBuff.BonusCard]: { cls: 'buff-bonus', short: 'Seize +30C', icon: '▲', tip: 'Seize (BonusCard): +30 Chips when scored' },
  [EBalatroPorkerBuff.WildCard]: { cls: 'buff-wild', short: 'Morph', icon: '★', tip: 'Morph (WildCard): Counts as any suit' },
  [EBalatroPorkerBuff.GlassCard]: { cls: 'buff-glass', short: 'Sacrifice ×2', icon: '◇', tip: 'Sacrifice (GlassCard): ×2 Integrity when scored (25% break chance)' },
  [EBalatroPorkerBuff.SteelCard]: { cls: 'buff-steel', short: 'Lurk ×1.5', icon: '⚙', tip: 'Lurk (SteelCard): ×1.5 Integrity while held in hand' },
  [EBalatroPorkerBuff.GoldCard]: { cls: 'buff-gold', short: 'Bind +$3', icon: '●', tip: 'Bind (GoldCard): +3 Insider Info if held at round end (counts toward interest)' },
  [EBalatroPorkerBuff.LuckyCard]: { cls: 'buff-lucky', short: 'Chance', icon: '♣', tip: 'Opportune Chance (LuckyCard): 20% +20 Integrity, 7% +20 Insider Info' },
  [EBalatroPorkerBuff.StoneCard]: { cls: 'buff-stone', short: 'Chaos +50C', icon: '◆', tip: 'Chaos (StoneCard): +50 Chips, always scores, no rank or suit' },
};

export const EDITION_META = {
  [EBalatroJokerEdition.Foil]: { cls: 'ed-foil', short: 'Fear +50C', tip: 'Fear (Foil): +50 Chips' },
  [EBalatroJokerEdition.Holographic]: { cls: 'ed-holo', short: 'Cunning +10I', tip: 'Cunning (Holographic): +10 Integrity' },
  [EBalatroJokerEdition.Polychrome]: { cls: 'ed-poly', short: 'Delight ×1.5', tip: 'Delight (Polychrome): ×1.5 Integrity' },
  [EBalatroJokerEdition.Negative]: { cls: 'ed-neg', short: 'Fervour +1', tip: 'Fervour (Negative): +1 Informant slot' },
};

const J = EBalatroJokerType;
const hand = (id) => HAND_NAMES[Number(id)] ?? `Hand#${id}`;
const buffName = (id) => BUFF_META[Number(id)]?.short?.split(' ')[0] ?? BUFF_NAMES[Number(id)] ?? `Buff#${id}`;

export function getJokerDisplayName(jokerID, jokerType) {
  return JOKER_DISPLAY_BY_ID[jokerID] ?? JOKER_NAMES[jokerType] ?? `Informant#${jokerID ?? jokerType}`;
}

export function describeJokerRule(jokerType, rawParam = [], rawParam1 = []) {
  const p = [...(rawParam ?? []), ...(rawParam1 ?? [])];
  const last = p[p.length - 1];
  const listStr = p.length > 1 ? p.slice(0, -1).join(',') : '';
  switch (jokerType) {
    case J.GreedJoker: return `+${p[0] ?? 3} Integrity per Snowflake (♦) scored`;
    case J.LustJoker: return `+${p[0] ?? 3} Integrity per Rose (♥) scored`;
    case J.WrathJoker: return `+${p[0] ?? 3} Integrity per Moon (♠) scored`;
    case J.GluttonyJoker: return `+${p[0] ?? 3} Integrity per Feather (♣) scored`;
    case J.JoyousJoker: return `+${p[0] ?? 8} Integrity if hand contains Pair`;
    case J.EccentricJoker: return `+${p[0] ?? 12} Integrity if hand contains ThreeOfAKind`;
    case J.LunaticJoker: return `+${p[0] ?? 10} Integrity if hand contains TwoPair`;
    case J.WildJoker: return `+${p[0] ?? 12} Integrity if hand contains Straight`;
    case J.ZanyJoker: return `+${p[0] ?? 10} Integrity if hand contains Flush`;
    case J.TreacherousJoker: return `+${p[0] ?? 50} Chips if hand contains Pair`;
    case J.CunningJoker: return `+${p[0] ?? 80} Chips if hand contains ThreeOfAKind`;
    case J.CleverJoker: return `+${p[0] ?? 60} Chips if hand contains TwoPair`;
    case J.InsidiousJoker: return `+${p[0] ?? 60} Chips if hand contains Straight`;
    case J.ShrewdJoker: return `+${p[0] ?? 60} Chips if hand contains Flush`;
    case J.Splash: return 'Every played card counts in scoring';
    case J.Constellation: return `+${p[1] ?? 0.1}× Integrity per ${p[0] ?? 1} Lager Shandy used`;
    case J.GoldenJoker: return `+${p[0] ?? 4} Insider Info at end of round`;
    case J.FourFinger: return 'Flushes & Straights can be made with 4 cards';
    case J.Tribe: return `×${p[1] ?? 2} Integrity if hand contains ${hand(p[0] ?? 7)}`;
    case J.BlurredJoker: return 'Moon (♠) & Rose (♥) share suit; Snowflake (♦) & Feather (♣) share suit';
    case J.HappyAndy: return `+${p[1] ?? 3} Discards, -${p[0] ?? 1} Hand limit`;
    case J.Castle: return `+${p[1] ?? 3} Chips per ${p[0] ?? 1} discarded target-suit card`;
    case J.Yorick: return `+${p[1] ?? 1}× Integrity every ${p[0] ?? 23} cards discarded`;
    case J.TheBanner: return `+${p[0] ?? 25} Chips per remaining Discard`;
    case J.FacelessJoker: return `+${p[1] ?? 5} Insider Info when discarding ${p[0] ?? 3}+ Face cards`;
    case J.Fibonacci: return `+${last ?? 8} Integrity per scored ${listStr || 'A,2,3,5,8'}`;
    case J.FailedStandUp: return `Retrigger ${listStr || '2,3,4,5'} (${last ?? 1}×)`;
    case J.TheRunner: return `+${p[1] ?? 15} Chips permanently if hand contains ${hand(p[0] ?? 8)}`;
    case J.Shortcut: return 'Straights allow 1-rank gaps (e.g. 2-4-6-7-9)';
    case J.Order: return `×${p[1] ?? 3} Integrity if hand contains ${hand(p[0] ?? 8)}`;
    case J.Vision: return 'All cards count as Face cards';
    case J.HorrorFace: return `+${p[0] ?? 30} Chips per Face card scored`;
    case J.Photograph: return `First scored Face card gives ×${p[0] ?? 2} Integrity`;
    case J.ComedyAndTragedy: return `Retrigger Face cards (${p[0] ?? 1}×)`;
    case J.Triboulet: return `Scored ${listStr || 'K,Q'} give ×${last ?? 2} Integrity`;
    case J.MysticSummit: return `+${p[0] ?? 15} Integrity when 0 Discards remain`;
    case J.StoneJoker: return `+${p[1] ?? 25} Chips per ${buffName(p[0] ?? 8)} card in full deck`;
    case J.Hologram: return `+${p[1] ?? 0.2}× Integrity per ${p[0] ?? 1} card added to deck`;
    case J.MarbleJoker: return 'Add 1 Chaos card to deck at round start';
    case J.AbstractJoker: return `+${p[0] ?? 3} Integrity per Informant owned`;
    case J.SpaceJoker: return `${(Number(p[0] ?? 2500) / 100).toFixed(0)}% chance to level up played hand before scoring`;
    case J.Acrobat: return `×${p[0] ?? 3} Integrity on final Play of round`;
    case J.Satellite: return `+${p[0] ?? 1} Insider Info at blind end per Lager Shandy used`;
    case J.SteelJoker: return `+${p[1] ?? 0.15}× Integrity per ${p[0] ?? 2} Insignia cards in full deck`;
    case J.EvenSteven: return `+${p[0] ?? 4} Integrity per even card (2–10) scored`;
    case J.OddTodd: return `+${last ?? 31} Chips per ${listStr || 'A,9,7,5,3'} scored`;
    case J.Vampire: return `Strip Insignias from played cards (+${p[1] ?? 0.1}× Integrity per ${p[0] ?? 1})`;
    case J.Juggler: return `+${p[0] ?? 1} Hand limit`;
    case J.Drunkard: return `+${p[0] ?? 1} Discard per round`;
    case J.UseItem: return `+${p[2] ?? 0.1}× Integrity per ${p[1] ?? 1} Wax Seal used`;
    case J.King: return `+${p[1] ?? 5} Chips per ${p[0] ?? 1} Face card discarded`;
    case J.DiscordGrow: return `+${p[1] ?? 0.3}× Integrity at round end if ${p[0] ?? 3}+ Discards remain`;
    case J.DiscordMoney: return `+${p[1] ?? 5} Insider Info when discarding ${p[0] ?? 2}+ Insignia cards`;
    case J.JQKMult: return `+${p[0] ?? 6} Integrity per Face card scored`;
    case J.DiscordMult: return `+${p[1] ?? 15} Integrity if ${p[0] ?? 2}+ Discards remain`;
    case J.Doctor1: return `+${p[1] ?? 1} Discard every ${p[0] ?? 2} Insignia cards played`;
    case J.Doctor2: return `+${p[1] ?? 1} Play every ${p[0] ?? 2} Insignia cards played`;
    case J.Doctor3: return `+${p[1] ?? 1} Discard every ${p[0] ?? 2} Face cards played`;
    case J.Doctor4: return `+${p[1] ?? 1} Play every ${p[0] ?? 2} Face cards played`;
    case J.HandAllLevelChips: return `+${p[0] ?? 10} Chips × sum of all hand levels`;
    case J.HandAllLevelMult: return `+${p[0] ?? 2} Integrity × sum of all hand levels`;
    case J.HandLevelUp: return `Every ${p[0] ?? 4} ${hand(p[1])} played levels up ${hand(p[2])}`;
    case J.SameHand:
    case J.SameHandList: return `+${last ?? 7} Insider Info on consecutive ${hand(p[0])} plays`;
    case J.HandGrow: return `+${p[1] ?? 8} Integrity permanently if hand contains ${hand(p[0])}`;
    case J.OneTurnKill: return `+${p[1] ?? 0.1}× Integrity if won in ≤${p[0] ?? 1} play, else +$${p[3] ?? 3}`;
    case J.Poor1: return `+${p[1] ?? 10} Chips per ${p[0] ?? 1} unscored card`;
    case J.Poor2: return `+${p[1] ?? 4} Integrity permanently per ${p[0] ?? 1} unscored played card`;
    case J.Magic: return `On ${hand(p[0])}, add random Insignia to unbuffed scoring cards`;
    case J.RefreshStronger1: return `+${p[1] ?? 20}c & +${p[3] ?? 2}I per ${p[0] ?? 1} shop reroll`;
    case J.RefreshStronger2: return `+${p[1] ?? 20}c & +${p[3] ?? 0.1}×I per ${p[0] ?? 1} shop reroll after buy`;
    case J.HandLevelChips: return `+${p[1] ?? 15} Chips per ${p[0] ?? 1} level of played hand`;
    case J.UniqueRanks: return `+${p[0] ?? 60} Chips if all scoring cards have unique ranks (2+)`;
    case J.SuitStraight: return `+${p[1] ?? 50} Chips permanently if Straight has ${p[0] ?? 3}+ same suit`;
    case J.FullHand: return `+${p[1] ?? 4} Integrity permanently when ${p[0] ?? 5} cards score`;
    case J.TwoCrads: return `+${p[1] ?? 15} Integrity when ${p[0] ?? 2} cards score`;
    case J.SpareCards: return `+${p[0] ?? 20} Chips per unscored card played`;
    case J.CardDestruction: return `+${p[0] ?? 20} Chips per Sacrifice break or Decay target`;
    case J.FaceDestruction: return `+${p[0] ?? 0.3}× Integrity per Sacrifice break or destroyed Face card`;
    case J.ThinDeck: return `+${p[0] ?? 10} Integrity per card below 52 in deck`;
    case J.LuckyTrigger: return `+${p[0] ?? 0.2}× Integrity per Opportune Chance trigger`;
    case J.MarkVariety: return `+${p[0] ?? 0.3}× Integrity per distinct Insignia type in deck`;
    case J.LagreHand: return `+${p[0] ?? 2} Hand limit, -${p[1] ?? 1} Play per round`;
    case J.SparePair: return `+${p[1] ?? 10} Integrity permanently when ${p[0] ?? 2} played cards don't score`;
    case J.PlainCards: return `+${p[0] ?? 3} Chips & +${p[1] ?? 2} Integrity per unenhanced scoring card`;
    default: return p.length ? `Params: [${p.join(', ')}]` : 'Passive effect';
  }
}

export function describeJoker(joker) {
  const row = joker.Config ?? {};
  const name = getJokerDisplayName(joker.JokerID, joker.JokerType);
  const enumName = JOKER_NAMES[joker.JokerType] ?? String(joker.JokerType);
  const rule = describeJokerRule(joker.JokerType, row.Param, row.Param1);
  const live = [];
  if (joker.Chips) live.push(`Now: +${joker.Chips}c`);
  if (joker.Mult) live.push(`Now: +${joker.Mult}I`);
  if (joker.MultMultiplier && joker.MultMultiplier !== 1) live.push(`Now: ×${Number(joker.MultMultiplier.toFixed(2))}`);
  if (joker.TargetSuit) live.push(`Suit: ${SUIT_SYMBOLS[joker.TargetSuit] ?? ''} ${SUIT_DISPLAY[joker.TargetSuit] ?? joker.TargetSuit}`);
  if (joker.LastHandType) live.push(`Streak: ${HAND_NAMES[joker.LastHandType] ?? joker.LastHandType}`);
  if (joker.DestructCount) live.push(`Destroyed: ${joker.DestructCount}`);
  if (joker._useCount) live.push(`Used: ${joker._useCount}`);
  return { name, enumName, rule, live: live.join(' · ') };
}

export function describeTarot(data) {
  const t = data?.TarotType;
  const name = TAROT_DISPLAY_BY_TYPE[t] ?? TAROT_NAMES[t] ?? `WaxSeal#${t}`;
  const enumName = TAROT_NAMES[t] ?? String(t);
  const uc = data?.Cfg?.UseCount;
  const T = EBalatroTarotType;
  let effect = '';
  switch (t) {
    case T.TheEmpress: effect = `Apply Bellow (+4 Integrity) to 1–${uc ?? 2} cards`; break;
    case T.TheHierophant: effect = `Apply Seize (+30 Chips) to 1–${uc ?? 2} cards`; break;
    case T.TheLovers: effect = 'Apply Morph (any suit) to 1 card'; break;
    case T.TheHermit: effect = 'Double Insider Info (max +$20)'; break;
    case T.TheStar: effect = `Transform 1–${uc ?? 3} cards to Snowflake (♦)`; break;
    case T.TheMoon: effect = `Transform 1–${uc ?? 3} cards to Feather (♣)`; break;
    case T.TheSun: effect = `Transform 1–${uc ?? 3} cards to Rose (♥)`; break;
    case T.TheWorld: effect = `Transform 1–${uc ?? 3} cards to Moon (♠)`; break;
    case T.TheTower: effect = 'Apply Chaos (+50 Chips, no rank/suit) to 1 card'; break;
    case T.TheChariot: effect = 'Apply Lurk (×1.5 Integrity held) to 1 card'; break;
    case T.TheJustice: effect = 'Apply Sacrifice (×2 Integrity, 25% break) to 1 card'; break;
    case T.Devil: effect = 'Apply Bind (+3 Insider Info held) to 1 card'; break;
    case T.TheMagic: effect = 'Apply Opportune Chance (20% +20I / 7% +$20) to 1 card'; break;
    case T.TheFoil: effect = 'Apply Fear (+50 Chips) to 1 card'; break;
    case T.TheHolographic: effect = 'Apply Cunning (+10 Integrity) to 1 card'; break;
    case T.ThePolychrome: effect = 'Apply Delight (×1.5 Integrity) to 1 card'; break;
    case T.TheCopy: effect = 'Duplicate 1 selected card into your deck'; break;
    case T.TheDestruct: effect = `Destroy 1–${uc ?? 2} selected cards`; break;
    default: effect = uc ? `Select up to ${uc}` : 'Instant';
  }
  return { name, enumName, effect };
}

export function describePlanet(data) {
  const pt = data?.PlanetType ?? data?.Type;
  const name = PLANET_DISPLAY_BY_TYPE[pt] ?? PLANET_NAMES[pt] ?? 'Lager Shandy';
  const enumName = PLANET_NAMES[pt] ?? String(pt);
  const hts = (data?.TargetHandType ?? []).map((ht) => HAND_NAMES[ht] ?? ht).join(', ');
  return { name, enumName, effect: `Level up ${hts} (+1 Lv)` };
}
