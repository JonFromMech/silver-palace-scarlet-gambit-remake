import test from 'node:test';
import assert from 'node:assert/strict';
import { EBalatroJokerEdition, EBalatroJokerType, EBalatroPorkerBuff, EBalatroPorkerSuit } from '../data/enums.mjs';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { LCGRandom } from '../src/engine/rng.mjs';
import { Poker } from '../src/engine/poker.mjs';
import { ScoreCalculator } from '../src/engine/score_calculator.mjs';
import { JokerBase } from '../src/engine/jokers/joker_base.mjs';
import { JokerFactory } from '../src/engine/jokers/joker_factory.mjs';
import { CalculateStepType } from '../src/engine/constants.mjs';

const S = EBalatroPorkerSuit;
const B = EBalatroPorkerBuff;
const J = EBalatroJokerType;
const E = EBalatroJokerEdition;
const cfg = getDefaultConfig();

const card = (suit, num, buff = null, edition = 0) => {
  const c = new Poker(num, suit);
  if (buff != null) c.ApplyBuff(buff);
  if (edition) c.Edition = edition;
  return c;
};

const defaultLevels = () => Object.fromEntries(cfg.Tables.C_BalatroHandsTable.map((r) => [r.Type, 1]));

const makeGm = (overrides = {}) => ({
  Config: cfg,
  HandLevels: defaultLevels(),
  JokerSlots: [], DeckCards: [], HandCards: [], DiscardPile: [], PlayedCards: [],
  UsedPlanetTypes: {}, CurrentMoney: 10, HandsRemaining: 4, DiscardsRemaining: 4, ShopRefreshCount: 0,
  UpgradeHand(ht) { this.HandLevels[ht] = (this.HandLevels[ht] ?? 1) + 1; return true; },
  SetCurrentMoney(add) { this.CurrentMoney += add; },
  GetAllDeckCardsCount() { return this.DeckCards.length + this.HandCards.length + this.PlayedCards.length + this.DiscardPile.length; },
  ...overrides,
});

const runCalc = (cards, jokers = [], levels = null, heldCards = [], heldOrig = null, gm = null, seed = 42) => {
  const rng = new LCGRandom(seed);
  const calc = new ScoreCalculator(rng, false);
  const g = gm ?? makeGm({ JokerSlots: jokers, HandLevels: levels ?? defaultLevels() });
  return calc.CalculateWithSteps(g, cfg, cards, jokers, levels ?? g.HandLevels, heldCards, heldOrig);
};

test('Bit 3: ScoreCalculator base hands, enhancements, held Steel, origIndices, StoneCard isolation', () => {
  let [score] = runCalc([card(S.Spades, 5), card(S.Hearts, 5)]);
  assert.equal(score, 80);

  [score] = runCalc([card(S.Spades, 10), card(S.Hearts, 10), card(S.Diamonds, 10)]);
  assert.equal(score, 210);

  [score] = runCalc([card(S.Hearts, 5), card(S.Hearts, 6), card(S.Hearts, 7), card(S.Hearts, 8), card(S.Hearts, 9)]);
  assert.equal(score, 1350);

  [score] = runCalc([card(S.Spades, 5, B.BonusCard), card(S.Hearts, 5)]);
  assert.equal(score, (30 + 5 + 30 + 5) * 2);

  [score] = runCalc([card(S.Spades, 7, B.MultCard), card(S.Hearts, 7)]);
  assert.equal(score, (30 + 14) * (2 + 4));

  [score] = runCalc([card(S.Spades, 8, B.GlassCard), card(S.Hearts, 8)], [], null, [], null, null, 1);
  assert.equal(score, (30 + 16) * 4);

  const factory = new JokerFactory(new LCGRandom(42), cfg);
  const jokers = [J.OddTodd, J.EvenSteven, J.GreedJoker, J.Vision, J.JQKMult, J.ComedyAndTragedy].map((t) => factory.CreateJokerByType(t));
  const [, , , steps] = runCalc([card(S.Spades, 5), card(S.Hearts, 5), card(S.Diamonds, 3, B.StoneCard)], jokers);
  const stoneJokerSteps = steps.filter((s) => s.CardIndex === 3 && (s.Type.startsWith('JokerCard') || s.Type === CalculateStepType.CardRetrigger));
  assert.equal(stoneJokerSteps.length, 0);
  const stoneBuff = steps.filter((s) => s.Type === CalculateStepType.CardStoneBuff && s.CardIndex === 3);
  assert.equal(stoneBuff.length, 1);
  assert.equal(stoneBuff[0].ChipsDelta, 50);

  const [, , , heldSteps] = runCalc([card(S.Spades, 5), card(S.Hearts, 5)], [], null, [card(S.Diamonds, 9, B.SteelCard)], [4]);
  const heldEff = heldSteps.filter((s) => s.Type === CalculateStepType.HeldCardEffect);
  assert.equal(heldEff.length, 1);
  assert.equal(heldEff[0].CardIndex, 4);
  assert.equal(heldEff[0].MultFactor, 1.5);

  const [, , , pairSteps] = runCalc([card(S.Spades, 2), card(S.Clubs, 5), card(S.Hearts, 5), card(S.Diamonds, 4), card(S.Spades, 9)]);
  assert.deepEqual(pairSteps.filter((s) => s.Type === CalculateStepType.CardChips).map((s) => s.CardIndex), [2, 3]);
});

test('Bit 3: All 72 P_BalatroJokersTable rows & all 85 EBalatroJokerType enums instantiate cleanly', () => {
  const factory = new JokerFactory(new LCGRandom(42), cfg);
  for (const row of cfg.Tables.P_BalatroJokersTable) {
    const j = factory.CreateJoker(row.ID, E.Normal);
    assert.ok(j, `Failed Joker ID=${row.ID}`);
  }
  for (const [name, t] of Object.entries(J)) {
    const j = factory.CreateJokerByType(t, E.Normal);
    assert.ok(j, `Failed JokerType ${name}=${t}`);
  }
  assert.equal(JokerBase._PickPriceByEdition([5, 7, 8, 10, 10], 1), 5);
  assert.equal(JokerBase._PickPriceByEdition([5, 7, 8, 10, 10], 3), 8);
  assert.equal(JokerBase._PickPriceByEdition([5, 7, 8, 10, 10], 6), 5);
  assert.equal(JokerBase._PickPriceByEdition(null, 1), 0);
});

test('Bit 3: SetupPhase (Space/SameHand), CardModify (Vampire), Editions, Comedy, Steel, RefreshStronger2, LuckyTrigger', () => {
  const factory = new JokerFactory(new LCGRandom(42), cfg);

  const space = factory.CreateJokerByType(J.SpaceJoker);
  space.Params[0] = 10000;
  const gm1 = makeGm({ JokerSlots: [space] });
  const [spScore, , , spSteps] = runCalc([card(S.Clubs, 7), card(S.Hearts, 7), card(S.Diamonds, 3)], [space], null, [], null, gm1);
  assert.equal(spSteps.find((s) => s.Type === CalculateStepType.HandLevelUp)?.NewLevel, 2);
  assert.equal(spSteps.find((s) => s.Type === CalculateStepType.HandRecognized)?.HandLevel, 2);
  assert.equal(spScore, (30 + 15 + 14) * (2 + 2));

  const sameHand = factory.CreateJokerByType(J.SameHand);
  const gm2 = makeGm({ JokerSlots: [sameHand], CurrentMoney: 5 });
  runCalc([card(S.Clubs, 2), card(S.Hearts, 5)], [sameHand], null, [], null, gm2);
  assert.equal(gm2.CurrentMoney, 5);
  const [, , , shSteps] = runCalc([card(S.Clubs, 4), card(S.Hearts, 9)], [sameHand], null, [], null, gm2);
  assert.equal(gm2.CurrentMoney, 12);
  assert.ok(shSteps.some((s) => s.Type === CalculateStepType.SameHandMoney && s.NewMoney === 12));

  const vamp = factory.CreateJokerByType(J.Vampire);
  const glassAce = card(S.Spades, 1, B.GlassCard);
  const bonusAce = card(S.Hearts, 1, B.BonusCard);
  const [, , , vSteps] = runCalc([glassAce, bonusAce], [vamp]);
  assert.equal(glassAce.BuffType, null);
  assert.equal(bonusAce.BuffType, null);
  assert.equal(vamp.EnhancedCardCount, 2);
  assert.ok(Math.abs(vamp.MultMultiplier - 1.2) < 1e-6);
  assert.ok(vSteps.some((s) => s.Type === CalculateStepType.JokerVampireDevour && s.Phase === 'CardModify'));

  assert.equal(runCalc([card(S.Spades, 5), card(S.Hearts, 5)], [factory.CreateJokerByType(J.GreedJoker, E.Foil)])[0], 90 * 2);
  assert.equal(runCalc([card(S.Spades, 5), card(S.Hearts, 5)], [factory.CreateJokerByType(J.GreedJoker, E.Holographic)])[0], 40 * 12);
  assert.equal(runCalc([card(S.Spades, 5), card(S.Hearts, 5)], [factory.CreateJokerByType(J.GreedJoker, E.Polychrome)])[0], 40 * 3);

  assert.equal(runCalc([card(S.Spades, 11), card(S.Hearts, 11)], [factory.CreateJokerByType(J.ComedyAndTragedy)])[0], (30 + 20 + 20) * 2);

  const steelJ = factory.CreateJokerByType(J.SteelJoker);
  const gm3 = makeGm({
    JokerSlots: [steelJ],
    DeckCards: [card(S.Spades, 2, B.SteelCard)],
    HandCards: [card(S.Hearts, 3, B.MultCard), card(S.Clubs, 4, B.BonusCard)],
    DiscardPile: [card(S.Diamonds, 5, B.GoldCard)],
    PlayedCards: [card(S.Spades, 6, B.LuckyCard)],
  });
  assert.ok(Math.abs(steelJ.OnJokerMultMul({ gameManager: gm3 }) - 1.3) < 1e-6);

  const rs2 = factory.CreateJokerByType(J.RefreshStronger2);
  const gm4 = makeGm({ ShopRefreshCount: 5 });
  rs2.OnAddToHand(gm4);
  gm4.ShopRefreshCount = 7;
  assert.equal(rs2.OnJokerChips({ gameManager: gm4 }), 60);
  assert.ok(Math.abs(rs2.OnJokerMultMul({ gameManager: gm4 }) - 1.2) < 1e-6);
  rs2.OnRoundEnd(gm4);
  assert.equal(rs2.SavedRefreshCount, 7);
  assert.equal(rs2.RefreshCountAfterBuy, 0);

  const castle = factory.CreateJokerByType(J.Castle);
  castle.TargetSuit = S.Hearts;
  const castle2 = factory.CreateJokerByType(J.Castle);
  castle2.DeserializeCustomState(castle.SerializeCustomState());
  assert.equal(castle2.TargetSuit, S.Hearts);

  const luckyTrigger = factory.CreateJokerByType(J.LuckyTrigger);
  let seed = 1;
  while (seed < 100000) {
    const r = new LCGRandom(seed);
    if (r.randomInt(10000) <= 2000 && r.randomInt(10000) <= 700) break;
    seed += 1;
  }
  const gmLucky = makeGm({ JokerSlots: [luckyTrigger], CurrentMoney: 0 });
  const [, , , lSteps] = runCalc([card(S.Diamonds, 11, B.LuckyCard), card(S.Spades, 11)], [luckyTrigger], null, [], null, gmLucky, seed);
  assert.equal(gmLucky.CurrentMoney, 20);
  assert.equal(luckyTrigger.LuckyTriggerCount, 2);
  assert.ok(lSteps.some((s) => s.Type === CalculateStepType.CardLuckyMoney && s.MoneyBonus === 20));
});
