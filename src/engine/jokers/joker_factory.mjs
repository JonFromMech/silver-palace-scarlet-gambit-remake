import { EBalatroJokerType } from '../../../data/enums.mjs';
import * as Jokers from './all_jokers.mjs';

const J = EBalatroJokerType;

export const JOKER_TYPE_TO_CLASS = {
  [J.GreedJoker]: Jokers.SuitJoker, [J.LustJoker]: Jokers.SuitJoker,
  [J.WrathJoker]: Jokers.SuitJoker, [J.GluttonyJoker]: Jokers.SuitJoker,
  [J.JoyousJoker]: Jokers.HandMultJoker, [J.EccentricJoker]: Jokers.HandMultJoker,
  [J.LunaticJoker]: Jokers.HandMultJoker, [J.WildJoker]: Jokers.HandMultJoker, [J.ZanyJoker]: Jokers.HandMultJoker,
  [J.TreacherousJoker]: Jokers.HandChipJoker, [J.CunningJoker]: Jokers.HandChipJoker,
  [J.CleverJoker]: Jokers.HandChipJoker, [J.InsidiousJoker]: Jokers.HandChipJoker, [J.ShrewdJoker]: Jokers.HandChipJoker,
  [J.Splash]: Jokers.MarkerJoker, [J.Constellation]: Jokers.ConstellationJoker,
  [J.GoldenJoker]: Jokers.GoldenJoker, [J.FourFinger]: Jokers.MarkerJoker,
  [J.Tribe]: Jokers.HandMultMulJoker, [J.BlurredJoker]: Jokers.MarkerJoker,
  [J.HappyAndy]: Jokers.HappyAndyJoker, [J.Castle]: Jokers.CastleJoker,
  [J.Yorick]: Jokers.YorickJoker, [J.TheBanner]: Jokers.TheBannerJoker,
  [J.FacelessJoker]: Jokers.FacelessJoker, [J.Fibonacci]: Jokers.FibonacciJoker,
  [J.FailedStandUp]: Jokers.FailedStandUpJoker, [J.TheRunner]: Jokers.TheRunnerJoker,
  [J.Shortcut]: Jokers.MarkerJoker, [J.Order]: Jokers.HandMultMulJoker,
  [J.Vision]: Jokers.MarkerJoker, [J.HorrorFace]: Jokers.HorrorFaceJoker,
  [J.Photograph]: Jokers.PhotographJoker, [J.ComedyAndTragedy]: Jokers.ComedyAndTragedyJoker,
  [J.Triboulet]: Jokers.TribouletJoker, [J.MysticSummit]: Jokers.MysticSummitJoker,
  [J.StoneJoker]: Jokers.StoneJoker, [J.Hologram]: Jokers.HologramJoker,
  [J.MarbleJoker]: Jokers.MarbleJoker, [J.AbstractJoker]: Jokers.AbstractJoker,
  [J.SpaceJoker]: Jokers.SpaceJoker, [J.Acrobat]: Jokers.AcrobatJoker,
  [J.Satellite]: Jokers.SatelliteJoker, [J.SteelJoker]: Jokers.SteelJoker,
  [J.EvenSteven]: Jokers.EvenStevenJoker, [J.OddTodd]: Jokers.OddToddJoker,
  [J.Vampire]: Jokers.VampireJoker, [J.Juggler]: Jokers.JugglerJoker,
  [J.Drunkard]: Jokers.DrunkardJoker, [J.UseItem]: Jokers.UseItemJoker,
  [J.King]: Jokers.KingJoker, [J.DiscordGrow]: Jokers.DiscordGrowJoker,
  [J.DiscordMoney]: Jokers.DiscordMoneyJoker, [J.JQKMult]: Jokers.JQKMultJoker,
  [J.DiscordMult]: Jokers.DiscordMultJoker, [J.Doctor1]: Jokers.Doctor1Joker,
  [J.Doctor2]: Jokers.Doctor2Joker, [J.Doctor3]: Jokers.Doctor3Joker,
  [J.Doctor4]: Jokers.Doctor4Joker, [J.HandAllLevelChips]: Jokers.HandAllLevelChipsJoker,
  [J.HandAllLevelMult]: Jokers.HandAllLevelMultJoker, [J.HandLevelUp]: Jokers.HandLevelUpJoker,
  [J.SameHand]: Jokers.SameHandJoker, [J.SameHandList]: Jokers.SameHandJoker,
  [J.HandGrow]: Jokers.HandGrowJoker, [J.OneTurnKill]: Jokers.OneTurnKillJoker,
  [J.Poor1]: Jokers.Poor1Joker, [J.Poor2]: Jokers.Poor2Joker,
  [J.Magic]: Jokers.MagicJoker, [J.RefreshStronger1]: Jokers.RefreshStronger1Joker,
  [J.RefreshStronger2]: Jokers.RefreshStronger2Joker, [J.HandLevelChips]: Jokers.HandLevelChipsJoker,
  [J.UniqueRanks]: Jokers.UniqueRanksJoker, [J.SuitStraight]: Jokers.SuitStraightJoker,
  [J.FullHand]: Jokers.FullHandJoker, [J.TwoCrads]: Jokers.TwoCradsJoker,
  [J.SpareCards]: Jokers.SpareCardsJoker, [J.CardDestruction]: Jokers.CardDestructionJoker,
  [J.FaceDestruction]: Jokers.FaceDestructionJoker, [J.ThinDeck]: Jokers.ThinDeckJoker,
  [J.LuckyTrigger]: Jokers.LuckyTriggerJoker, [J.MarkVariety]: Jokers.MarkVarietyJoker,
  [J.LagreHand]: Jokers.LagreHandJoker, [J.SparePair]: Jokers.SparePairJoker,
  [J.PlainCards]: Jokers.PlainCardsJoker,
};

export class JokerFactory {
  constructor(lcgRandom, config) {
    this.LCGRandom = lcgRandom;
    this.Config = config;
  }
  GetJokerClass(jokerType) { return JOKER_TYPE_TO_CLASS[jokerType] ?? null; }
  CreateJoker(jokerID, edition) {
    const row = this.Config?.ById?.Jokers?.get(jokerID);
    if (!row) return null;
    const Cls = this.GetJokerClass(row.Type);
    return Cls ? new Cls(row, this.LCGRandom, edition) : null;
  }
  CreateJokerByType(jokerType, edition) {
    const row = this.Config?.Tables?.P_BalatroJokersTable?.find((r) => r.Type === jokerType);
    if (row) return this.CreateJoker(row.ID, edition);
    const Cls = this.GetJokerClass(jokerType);
    if (!Cls) return null;
    return new Cls({ ID: jokerType, Type: jokerType, Quality: 1, BuyPrice: 4, SellPrice: 2, Param: null, Param1: null }, this.LCGRandom, edition);
  }
}
