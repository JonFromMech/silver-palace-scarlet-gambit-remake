import { EBalatroPorkerBuff, EBalatroPorkerHand } from '../../data/enums.mjs';
import { DEFAULT_GAME_CONSTANTS, SPECTRALS_TABLE } from './constants.mjs';

export const TABLE_NAMES = [
  'C_BalatroConstConfig',
  'C_BalatroDeckTable',
  'C_BalatroEditionConstConfig',
  'C_BalatroHandsTable',
  'C_BalatroPlayerDisplayTable',
  'C_BalatroPokerBuffTable',
  'P_BalatroCardPackgeTable',
  'P_BalatroConst',
  'P_BalatroJokersTable',
  'P_BalatroPlanetsTable',
  'P_BalatroPlayerTable',
  'P_BalatroPVEFieldTable',
  'P_BalatroPVELevelTable',
  'P_BalatroShopDropTable',
  'P_BalatroShopTable',
  'P_BalatroTarotsTable',
];

export function buildConfigFromTables(rawTables) {
  const tables = structuredClone(rawTables);
  const constants = { ...DEFAULT_GAME_CONSTANTS };

  for (const row of tables.P_BalatroConst ?? []) {
    if (!row.Key) continue;
    const num = Number(row.Value);
    constants[row.Key] = row.Value !== '' && !Number.isNaN(num) ? num : row.Value;
  }

  for (const row of tables.C_BalatroPokerBuffTable ?? []) {
    const first = row.Param?.[0];
    if (first == null) continue;
    const val = Number(first);
    switch (row.Type) {
      case EBalatroPorkerBuff.MultCard: constants.MultCardBonus = val; break;
      case EBalatroPorkerBuff.BonusCard: constants.BonusCardChips = val; break;
      case EBalatroPorkerBuff.GlassCard: constants.GlassCardMultiplier = val; break;
      case EBalatroPorkerBuff.SteelCard: constants.SteelCardMultiplier = val; break;
      case EBalatroPorkerBuff.StoneCard: constants.StoneCardChips = val; break;
      case EBalatroPorkerBuff.GoldCard: constants.GoldCardMoney = val; break;
      case EBalatroPorkerBuff.LuckyCard: {
        if (row.Param?.[0] != null) {
          const m1 = String(row.Param[0]).match(/(\d+)=(\d+)/);
          constants.LuckyCardMultChance = m1 ? Number(m1[1]) : 2000;
          constants.LuckyCardMultBonus = m1 ? Number(m1[2]) : 20;
        }
        if (row.Param?.[1] != null) {
          const m2 = String(row.Param[1]).match(/(\d+)=(\d+)/);
          constants.LuckyCardMoneyChance = m2 ? Number(m2[1]) : 700;
          constants.LuckyCardMoneyBonus = m2 ? Number(m2[2]) : 20;
        }
        break;
      }
      default: break;
    }
  }

  const handNameById = Object.fromEntries(Object.entries(EBalatroPorkerHand).map(([k, v]) => [v, k]));
  const handsRows = tables.C_BalatroHandsTable ?? [];
  for (const row of handsRows) {
    if (row.TypeName == null || row.TypeName === 0 || row.TypeName === '') {
      row.TypeName = handNameById[row.Type] ?? String(row.Type);
    }
  }
  constants.HandTypeCount = handsRows.length;

  const byId = (arr, key = 'ID') => {
    const map = new Map();
    for (const row of arr ?? []) map.set(row[key], row);
    return map;
  };

  return {
    GameConstants: constants,
    SpectralsTable: SPECTRALS_TABLE,
    Tables: tables,
    ById: {
      Hands: byId(tables.C_BalatroHandsTable),
      HandsByType: byId(tables.C_BalatroHandsTable, 'Type'),
      PokerBuff: byId(tables.C_BalatroPokerBuffTable),
      PokerBuffByType: byId(tables.C_BalatroPokerBuffTable, 'Type'),
      Jokers: byId(tables.P_BalatroJokersTable),
      Planets: byId(tables.P_BalatroPlanetsTable),
      Tarots: byId(tables.P_BalatroTarotsTable),
      Players: byId(tables.P_BalatroPlayerTable),
      PVELevels: byId(tables.P_BalatroPVELevelTable),
      Shop: byId(tables.P_BalatroShopTable, 'ShopID'),
      Packages: byId(tables.P_BalatroCardPackgeTable, 'CardID'),
    },
  };
}
