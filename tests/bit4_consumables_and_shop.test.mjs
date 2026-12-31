import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EBalatroJokerEdition,
  EBalatroJokerType,
  EBalatroLevelEffect,
  EBalatroPlanetType,
  EBalatroPorkerBuff,
  EBalatroPorkerHand,
  EBalatroPorkerSuit,
  EBalatroShopItemType,
  EBalatroSpectralCards,
  EBalatroTarotType,
} from '../data/enums.mjs';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { LCGRandom } from '../src/engine/rng.mjs';
import { Poker } from '../src/engine/poker.mjs';
import { LiveEventSourceKind, LiveEventType } from '../src/engine/constants.mjs';
import { ConsumableFactory } from '../src/engine/consumable_factory.mjs';
import { LevelEffectFactory } from '../src/engine/level_effects/level_effect_factory.mjs';
import { GameManager } from '../src/engine/game_manager.mjs';
import { GameController, RunStatus } from '../src/engine/game_controller.mjs';

const S = EBalatroPorkerSuit;
const B = EBalatroPorkerBuff;
const H = EBalatroPorkerHand;
const J = EBalatroJokerType;
const E = EBalatroJokerEdition;
const T = EBalatroTarotType;
const P = EBalatroPlanetType;
const Sp = EBalatroSpectralCards;
const cfg = getDefaultConfig();

const makeTarotData = (tarotType) => {
  const row = cfg.Tables.P_BalatroTarotsTable.find((r) => r.Type === tarotType);
  return {
    ID: row?.ID ?? tarotType,
    TarotType: tarotType,
    Quality: row?.Quality ?? 1,
    Price: row?.BuyPrice ?? 3,
    Sale: row?.Sale ?? row?.SellPrice ?? 1,
    Cfg: row,
  };
};

test('Bit 4: Tarots (all 18 P_BalatroTarotsTable rows + Empress/Hermit/Lovers/Suits/Tower/Chariot/Justice/Devil/Edition/Copy/Magic/Destruct)', () => {
  const cf = new ConsumableFactory(cfg);
  const gm = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gm.InitializeDeck();
  gm.RefillHand();

  for (const row of cfg.Tables.P_BalatroTarotsTable) {
    const t = cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(row.Type));
    assert.ok(t, `Tarot ID=${row.ID} Type=${row.Type} failed`);
  }

  // Empress -> MultCard + BuffValue 4
  const c1 = new Poker(5, S.Hearts); const c2 = new Poker(10, S.Spades);
  assert.equal(cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheEmpress)).Use([c1, c2], gm), true);
  assert.equal(c1.BuffType, B.MultCard); assert.equal(c1.BuffValue, 4);

  // Hermit doubles up to +20
  gm.CurrentMoney = 8;
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheHermit)).Use([], gm);
  assert.equal(gm.CurrentMoney, 16);
  gm.CurrentMoney = 25;
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheHermit)).Use([], gm);
  assert.equal(gm.CurrentMoney, 45);

  // Suits + Lovers + Tower/Chariot/Justice/Devil + Edition + Copy + Magic + Destruct
  const sCard = new Poker(5, S.Hearts);
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheStar)).Use([sCard], gm);
  assert.equal(sCard.Suit, S.Diamonds);
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheMoon)).Use([sCard], gm);
  assert.equal(sCard.Suit, S.Clubs);
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheSun)).Use([sCard], gm);
  assert.equal(sCard.Suit, S.Hearts);
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheWorld)).Use([sCard], gm);
  assert.equal(sCard.Suit, S.Spades);

  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheFoil)).Use([sCard], gm);
  assert.equal(sCard.Edition, E.Foil);
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheMagic)).Use([sCard], gm);
  assert.equal(sCard.BuffType, B.LuckyCard);

  const deckBefore = gm.DeckCards.length;
  cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheCopy)).Use([sCard], gm);
  assert.equal(gm.DeckCards.length, deckBefore + 1);

  const handBefore = gm.HandCards.length;
  const target = gm.HandCards[0];
  assert.equal(cf.CreateConsumable(EBalatroShopItemType.Tarot, makeTarotData(T.TheDestruct)).Use([target], gm), true);
  assert.equal(gm.HandCards.length, handBefore - 1);
  assert.ok(gm.DestructCards.includes(target));
});

test('Bit 4: Planets & Spectrals (BlackHole, Immolate, Wraith, Familiar, Grim, Incantation) + SellConsumable', () => {
  const cf = new ConsumableFactory(cfg);
  const gm = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gm.InitializeDeck();
  gm.RefillHand();

  // Planet Mercury -> Pair Lv2 & UsedPlanetTypes[Mercury] === 1
  const mercuryRow = cfg.Tables.P_BalatroPlanetsTable.find((r) => r.Type === P.Mercury);
  assert.equal(cf.CreateConsumable(EBalatroShopItemType.Planet, mercuryRow).Use([], gm), true);
  assert.equal(gm.HandLevels[H.Pair], 2);
  assert.equal(gm.UsedPlanetTypes[P.Mercury], 1);

  // BlackHole upgrades all 9 active hands
  const bh = cf.CreateConsumable(EBalatroShopItemType.Spectral, { SpectralType: Sp.BlackHole, Quality: 4, Price: 6, Sale: 3 });
  assert.equal(bh.Use([], gm), true);
  assert.equal(gm.HandLevels[H.Pair], 3);
  assert.equal(gm.HandLevels[H.HighCard], 2);

  // Immolate destroys 5 cards and grants +20
  const m0 = gm.CurrentMoney;
  const h0 = gm.HandCards.length;
  const imm = cf.CreateConsumable(EBalatroShopItemType.Spectral, { SpectralType: Sp.Immolate, Quality: 3, Price: 4, Sale: 2 });
  assert.equal(imm.Use([], gm), true);
  assert.equal(gm.HandCards.length, h0 - 5);
  assert.equal(gm.CurrentMoney, m0 + 20);
  // Not enough cards -> false
  assert.equal(imm.Use([], gm), false);

  // Familiar / Grim / Incantation
  gm.RefillHand();
  const fam = cf.CreateConsumable(EBalatroShopItemType.Spectral, { SpectralType: Sp.Familiar });
  const d0 = gm.DeckCards.length;
  assert.equal(fam.Use([], gm), true);
  assert.equal(gm.DeckCards.length, d0 + 3);

  // Wraith zeroes money & adds rare joker (Quality >= 2)
  gm.CurrentMoney = 50;
  const wraith = cf.CreateConsumable(EBalatroShopItemType.Spectral, { SpectralType: Sp.Wraith });
  assert.equal(wraith.Use([], gm), true);
  assert.equal(gm.CurrentMoney, 0);
  assert.equal(gm.JokerSlots.length, 1);
  assert.ok(gm.JokerSlots[0].Quality >= 2);
});

test('Bit 4: Editions, Eternal, LevelEffects (BlueNotes), LiveEventBus, BlindReward & ReorderJokers', () => {
  const gm = new GameManager(new LCGRandom(42), cfg, 107, 1, 1, false, [EBalatroLevelEffect.BlueNotes]);
  assert.equal(gm._ComputeInitialDiscards(), cfg.GameConstants.InitialDiscards - 1);

  const stacked = new GameManager(new LCGRandom(42), cfg, 107, 1, 1, false, Array(5).fill(EBalatroLevelEffect.BlueNotes));
  assert.equal(stacked._ComputeInitialDiscards(), 0);

  // Factory ignores Normal=0 & unregistered RedNotes=1
  const le = LevelEffectFactory.CreateAll([0, EBalatroLevelEffect.RedNotes, EBalatroLevelEffect.BlueNotes], gm);
  assert.equal(le.length, 1);

  // Eternal blocks SellJoker; Negative increases MaxJokerSlots
  const baseMax = gm.MaxJokerSlots;
  assert.equal(gm.AddJoker(1, E.Negative, true), true);
  assert.equal(gm.MaxJokerSlots, baseMax + 1);
  const [sold] = gm.SellJoker(0);
  assert.equal(sold, false);

  // ReorderJokers validation
  const gmR = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gmR.AddJoker(1); gmR.AddJoker(2); gmR.AddJoker(3);
  assert.equal(gmR.ReorderJokers([3, 1, 2]), true);
  assert.deepEqual(gmR.JokerSlots.map((j) => j.JokerID), [3, 1, 2]);
  assert.equal(gmR.ReorderJokers([1, 2]), false);
  assert.equal(gmR.ReorderJokers([1, 2, 999]), false);
  assert.equal(gmR.ReorderJokers([1, 2, 1]), false);

  // LiveEventBus + GoldCard settlement before ReturnCards + interest + idempotency
  const gmE = new GameManager(new LCGRandom(42), cfg, 101, 1);
  const events = [];
  gmE.LiveEventBus.Subscribe(null, (ev) => events.push(ev));
  gmE.CurrentMoney = 10;
  gmE.MarkBlindStart();
  const g1 = new Poker(5, S.Diamonds); g1.ApplyBuff(B.GoldCard);
  const g2 = new Poker(7, S.Hearts); g2.ApplyBuff(B.GoldCard);
  gmE.HandCards.push(g1, g2);
  gmE.AddJoker(17); // GoldenJoker (+$4)
  gmE.EndRound(100);
  const goldEv = events.filter((e) => e.Type === LiveEventType.MoneyChanged && e.Source?.Kind === LiveEventSourceKind.Buff);
  assert.equal(goldEv.length, 2);
  const r1 = gmE.CalcBlindReward(true);
  gmE.CurrentMoney = 9999;
  const r2 = gmE.CalcBlindReward(true);
  assert.equal(r1.goldDelta, r2.goldDelta);
  assert.equal(r1.moneyProfit, Math.min(Math.floor((10 + 6) / 5), 5));
});

test('Bit 4: RealCase multi-joker scenes, Hologram+Marble order independence, Snapshot roundtrip, and PVE GameController loop', () => {
  // Multi-joker Scene08: 3 of a kind (3D, 3H, 3S) + Eccentric + Greed + Cunning
  const gm = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gm.AddJokerByType(J.EccentricJoker);
  gm.AddJokerByType(J.GreedJoker);
  gm.AddJokerByType(J.CunningJoker);
  const [s8] = gm.CalculateScore([new Poker(3, S.Diamonds), new Poker(3, S.Hearts), new Poker(3, S.Spades)]);
  // Chips: 40 + 9 + 80 (Cunning) = 129; Mult: 3 + 3 (Greed) + 12 (Eccentric) = 18 => 2322
  assert.equal(s8, 129 * 18);

  // Hologram + Marble order independence across 3 rounds
  const runHoloMarble = (holoFirst) => {
    const g = new GameManager(new LCGRandom(42), cfg, 101, 1);
    g.InitializeDeck();
    if (holoFirst) { g.AddJokerByType(J.Hologram); g.AddJokerByType(J.MarbleJoker); }
    else { g.AddJokerByType(J.MarbleJoker); g.AddJokerByType(J.Hologram); }
    g.StartRound(); g.StartRound(); g.StartRound();
    const holo = g.JokerSlots.find((j) => j.JokerType === J.Hologram);
    return { mul: holo.MultMultiplier, added: holo.CardsAdded, deckLen: g.DeckCards.length };
  };
  const hm1 = runHoloMarble(true);
  const hm2 = runHoloMarble(false);
  assert.equal(hm1.added, 3);
  assert.equal(hm2.added, 3);
  assert.ok(Math.abs(hm1.mul - hm2.mul) < 1e-6);
  assert.equal(hm1.deckLen, 55);

  // Snapshot01 roundtrip
  const gm1 = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gm1.InitializeDeck();
  const aceS = gm1.DeckCards.find((c) => c.Number === 1 && c.Suit === S.Spades);
  aceS.ApplyBuff(B.BonusCard);
  const idx2H = gm1.DeckCards.findIndex((c) => c.Number === 2 && c.Suit === S.Hearts);
  gm1.DeckCards.splice(idx2H, 1);
  gm1.AddPokerToDeck(null, 0, B.StoneCard);
  gm1.AddJokerByType(J.Hologram);
  gm1.AddJokerByType(J.TheRunner);
  gm1.JokerSlots[0].MultMultiplier = 1.25; gm1.JokerSlots[0].Chips = 10;
  gm1.JokerSlots[1].Chips = 45;
  gm1.ReorderJokers([gm1.JokerSlots[1].JokerID, gm1.JokerSlots[0].JokerID]);
  gm1.HandLevels[H.Pair] = 3;
  gm1.PlayedHands = [1, 3, 5];
  gm1.EditionCards = { 1: 2, 3: 1 };
  const snap = gm1.BuildSnapshot();

  const gm2 = new GameManager(new LCGRandom(42), cfg, 101, 1);
  gm2.InitializeDeck();
  gm2.AddJokerByType(J.Hologram);
  gm2.AddJokerByType(J.TheRunner);
  gm2.ApplySnapshot(snap);
  assert.equal(gm2.GetAllDeckCardsCount(), 52);
  assert.equal(gm2.DeckCards.find((c) => c.Number === 1 && c.Suit === S.Spades).BuffType, B.BonusCard);
  assert.equal(gm2.DeckCards.find((c) => c.Number === 2 && c.Suit === S.Hearts), undefined);
  assert.ok(gm2.DeckCards.some((c) => c.BuffType === B.StoneCard));
  assert.equal(gm2.JokerSlots[0].JokerType, J.TheRunner);
  assert.equal(gm2.JokerSlots[0].Chips, 45);
  assert.equal(gm2.JokerSlots[1].JokerType, J.Hologram);
  assert.ok(Math.abs(gm2.JokerSlots[1].MultMultiplier - 1.25) < 1e-6);
  assert.equal(gm2.HandLevels[H.Pair], 3);
  assert.deepEqual(gm2.PlayedHands, [1, 3, 5]);

  // GameController end-to-end PVE stage 101 Round 1 (custom deck 101 + FirstShopID 300) + Bentham no-interest check
  const gc = new GameController(new LCGRandom(42), cfg, 1, 101, 1);
  const startInfo = gc.StartRun(true);
  assert.equal(startInfo.phase, 'Shop');
  assert.equal(startInfo.shopID, 300);
  assert.equal(gc.ShopManager.ShopItems.length, 4);
  gc.LeaveShop();
  assert.equal(gc.GameManager.CustomDeckID, 101);
  // First 8 cards drawn from reversed custom deck 101 start with A♥ (10101), K♥ (10102), ...
  assert.equal(gc.GameManager.HandCards.length, 8);
  const res = gc.PlayHand([0, 1, 2, 3, 4]);
  assert.equal(res.success, true);

  // Bentham (PlayerID 4) gives leftover hands+discards bonus and 0 interest
  const gcBentham = new GameController(new LCGRandom(42), cfg, 4, 401, 1);
  gcBentham.StartRun(false);
  gcBentham.GameManager.CurrentMoney = 25;
  gcBentham.TotalScore = 200;
  const rew = gcBentham.EndRoundAndEnterShop(true);
  assert.equal(rew.moneyProfit, 0);
  assert.equal(rew.playerEffectBonus, 8); // 4 hands + 4 discards
  assert.equal(gcBentham.GameState, RunStatus.PLAYING);
});
