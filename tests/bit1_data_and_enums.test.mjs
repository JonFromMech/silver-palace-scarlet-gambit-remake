import test from 'node:test';
import assert from 'node:assert/strict';
import * as Enums from '../data/enums.mjs';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { LCGRandom, computeRoundShuffleSeed } from '../src/engine/rng.mjs';
import { Poker } from '../src/engine/poker.mjs';
import { CalculateStepType } from '../src/engine/constants.mjs';

test('Bit 1: tables & P_BalatroConst overrides load accurately', () => {
  const cfg = getDefaultConfig();
  assert.equal(cfg.Tables.P_BalatroJokersTable.length, 72);
  assert.equal(cfg.Tables.P_BalatroTarotsTable.length, 18);
  assert.equal(cfg.Tables.P_BalatroPlanetsTable.length, 9);
  assert.equal(cfg.Tables.P_BalatroPlayerTable.length, 6);
  assert.equal(cfg.Tables.C_BalatroHandsTable.length, 9);
  assert.equal(cfg.Tables.C_BalatroPokerBuffTable.length, 8);

  const gc = cfg.GameConstants;
  assert.equal(gc.InitialMoney, 5);
  assert.equal(gc.InitialHands, 4);
  assert.equal(gc.InitialDiscards, 4);
  assert.equal(gc.HandLimit, 8);
  assert.equal(gc.MaxJokerSlots, 5);
  assert.equal(gc.MaxConsumableSlots, 2);
  assert.equal(gc.ShopRefreshCost, 4);
  assert.equal(gc.ShopRefreshCostAdd, 1);
  assert.equal(gc.MoneyProfit, 5);
  assert.equal(gc.MoneyPointMax, 5);
  assert.equal(gc.LeftHandsReward, 1);
  assert.equal(gc.GoldCardMoney, 3);
  assert.equal(gc.MultCardBonus, 4);
  assert.equal(gc.BonusCardChips, 30);
  assert.equal(gc.StoneCardChips, 50);
  assert.equal(gc.GlassCardMultiplier, 2);
  assert.equal(gc.GlassCardBreakChance, 25);
  assert.equal(gc.SteelCardMultiplier, 1.5);
  assert.equal(gc.LuckyCardMultChance, 2000);
  assert.equal(gc.LuckyCardMultBonus, 20);
  assert.equal(gc.LuckyCardMoneyChance, 700);
  assert.equal(gc.LuckyCardMoneyBonus, 20);
  assert.equal(gc.HandTypeCount, 9);
});

test('Bit 1: LCGRandom matches 64-bit integer LCG without float53 drift', () => {
  const rng = new LCGRandom(2147483646);
  // (1103515245 * 2147483646 + 12345) % 2147483647 = 1043980747
  assert.equal(rng._Next(), 1043980747);
  // (1103515245 * 1043980747 + 12345) % 2147483647 = 160582728
  assert.equal(rng._Next(), Number((1103515245n * 1043980747n + 12345n) % 2147483647n));

  const rng2 = new LCGRandom(42);
  for (let i = 0; i < 50; i++) {
    const v = rng2.randomInt(2, 10);
    assert.ok(v >= 2 && v <= 10);
  }
  assert.equal(
    computeRoundShuffleSeed(2147483646, 24),
    Number((2147483646n * 2654435761n + 24n) % 2147483647n)
  );
});

test('Bit 1: Poker chip values, buffs, editions, and LuckyCard dual roll', () => {
  const cfg = getDefaultConfig();
  const ace = new Poker(1, Enums.EBalatroPorkerSuit.Spades);
  const ten = new Poker(10, Enums.EBalatroPorkerSuit.Hearts);
  const king = new Poker(13, Enums.EBalatroPorkerSuit.Clubs);
  assert.equal(ace.GetCardChipValue(), 11);
  assert.equal(ten.GetCardChipValue(), 10);
  assert.equal(king.GetCardChipValue(), 10);
  assert.equal(king.IsFaceCard(), true);
  assert.equal(ace.IsFaceCard(), false);

  ace.ApplyBuff(Enums.EBalatroPorkerBuff.BonusCard);
  assert.deepEqual(ace.GetChipContribution(cfg), [41, 'BonusCard']);

  const stone = new Poker(7, Enums.EBalatroPorkerSuit.Diamonds);
  stone.ApplyBuff(Enums.EBalatroPorkerBuff.StoneCard);
  assert.equal(stone.IsStoneCard(), true);
  assert.deepEqual(stone.GetChipContribution(cfg), [50, 'StoneCard']);

  const wild = new Poker(5, Enums.EBalatroPorkerSuit.Hearts);
  wild.ApplyBuff(Enums.EBalatroPorkerBuff.WildCard);
  assert.equal(wild.SuitDismissed(), true);

  // LuckyCard always consumes 2 randomInt(10000) calls
  const lucky = new Poker(11, Enums.EBalatroPorkerSuit.Diamonds);
  lucky.ApplyBuff(Enums.EBalatroPorkerBuff.LuckyCard);
  let calls = 0;
  const fakeRng = {
    randomInt(n) {
      assert.equal(n, 10000);
      calls += 1;
      return calls === 1 ? 1500 : 500; // both hit
    },
  };
  const steps = { items: [], Push(s) { this.items.push(s); } };
  const res = lucky.EmitMultContributionSteps(
    { config: cfg, totalMult: 2, LCGRandom: fakeRng, cardIndex: 1 },
    steps
  );
  assert.equal(calls, 2);
  assert.deepEqual(res, [22, 20, 1, 'LuckyCard', 20]);
  assert.equal(steps.items[0].Type, CalculateStepType.CardLuckyMult);
  assert.equal(steps.items[1].Type, CalculateStepType.CardLuckyMoney);

  // GlassCard break check
  const glass = new Poker(8, Enums.EBalatroPorkerSuit.Spades);
  glass.ApplyBuff(Enums.EBalatroPorkerBuff.GlassCard);
  glass.GetMultContribution(cfg, 4, { randomInt: () => 25 });
  assert.equal(glass.IsBroken, true);

  // Editions
  ten.Edition = Enums.EBalatroJokerEdition.Polychrome;
  const edSteps = { items: [], Push(s) { this.items.push(s); } };
  const [cOut, mOut] = ten.EmitEditionSteps({ config: cfg, currentChips: 10, totalMult: 4, cardIndex: 2 }, edSteps);
  assert.equal(cOut, 10);
  assert.equal(mOut, 6);
});

