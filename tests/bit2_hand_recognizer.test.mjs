import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EBalatroJokerType,
  EBalatroPorkerBuff,
  EBalatroPorkerHand,
  EBalatroPorkerSuit,
} from '../data/enums.mjs';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { Poker } from '../src/engine/poker.mjs';
import {
  checkFiveOfAKind,
  checkFlushFive,
  checkFlushHouse,
  checkRoyalFlush,
  recognizeHand,
} from '../src/engine/hand_recognizer.mjs';

const S = EBalatroPorkerSuit;
const H = EBalatroPorkerHand;
const B = EBalatroPorkerBuff;
const J = EBalatroJokerType;
const cfg = getDefaultConfig();

const card = (suit, num, buff = null) => {
  const c = new Poker(num, suit);
  if (buff != null) c.ApplyBuff(buff);
  return c;
};
const joker = (type) => ({ JokerType: type });

test('Bit 2: all 9 primary hand types + empty + 3-card + >5-card', () => {
  assert.equal(recognizeHand(cfg, []).handType, null);
  assert.equal(recognizeHand(cfg, [card(S.Diamonds, 5), card(S.Diamonds, 6), card(S.Diamonds, 7), card(S.Diamonds, 8), card(S.Diamonds, 9)]).handType, H.StraightFlush);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 3), card(S.Hearts, 3), card(S.Diamonds, 3), card(S.Clubs, 3), card(S.Spades, 8)]).handType, H.FourOfAKind);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 11), card(S.Hearts, 11), card(S.Diamonds, 11), card(S.Clubs, 4), card(S.Spades, 4)]).handType, H.FullHouse);
  assert.equal(recognizeHand(cfg, [card(S.Clubs, 2), card(S.Clubs, 5), card(S.Clubs, 8), card(S.Clubs, 10), card(S.Clubs, 13)]).handType, H.Flush);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 9), card(S.Hearts, 10), card(S.Diamonds, 11), card(S.Clubs, 12), card(S.Spades, 13)]).handType, H.Straight);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 6), card(S.Hearts, 6), card(S.Diamonds, 6), card(S.Clubs, 2), card(S.Spades, 9)]).handType, H.ThreeOfAKind);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 8), card(S.Hearts, 8), card(S.Diamonds, 3), card(S.Clubs, 3), card(S.Spades, 13)]).handType, H.TwoPair);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 1), card(S.Hearts, 1), card(S.Diamonds, 5), card(S.Clubs, 9), card(S.Spades, 13)]).handType, H.Pair);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 2), card(S.Hearts, 5), card(S.Diamonds, 8), card(S.Clubs, 10), card(S.Spades, 13)]).handType, H.HighCard);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 7), card(S.Hearts, 7), card(S.Diamonds, 2)]).handType, H.Pair);
  assert.equal(recognizeHand(cfg, [card(0, 0), card(S.Hearts, 1), card(S.Diamonds, 2), card(S.Clubs, 3), card(S.Spades, 4)]).handType, H.HighCard);
  assert.equal(recognizeHand(cfg, Array.from({ length: 7 }, () => card(S.Spades, 5))).handType, H.FourOfAKind);
});

test('Bit 2: helper checks (FlushFive, FlushHouse, FiveOfAKind, RoyalFlush)', () => {
  const noRules = { fourFingerFlush: false, blurredSuits: false, shortcut: false };
  assert.equal(checkFlushFive(cfg, Array.from({ length: 5 }, () => card(S.Spades, 10)), noRules)[0], H.FlushFive);
  assert.equal(checkFlushHouse(cfg, [card(S.Hearts, 10), card(S.Hearts, 10), card(S.Hearts, 10), card(S.Hearts, 5), card(S.Hearts, 5)], noRules)[0], H.FlushHouse);
  assert.equal(checkFiveOfAKind(cfg, [card(S.Spades, 7), card(S.Hearts, 7), card(S.Diamonds, 7), card(S.Clubs, 7), card(S.Spades, 7)])[0], H.FiveOfAKind);
  assert.equal(checkRoyalFlush(cfg, [card(S.Hearts, 10), card(S.Hearts, 11), card(S.Hearts, 12), card(S.Hearts, 13), card(S.Hearts, 1)], noRules)[0], H.RoyalFlush);
});

test('Bit 2: Straights (Ace-low, Ace-high, Shortcut, FourFinger, duplicate-rank suit pick)', () => {
  assert.equal(recognizeHand(cfg, [card(S.Spades, 1), card(S.Hearts, 2), card(S.Diamonds, 3), card(S.Clubs, 4), card(S.Spades, 5)]).handType, H.Straight);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 10), card(S.Hearts, 11), card(S.Diamonds, 12), card(S.Clubs, 13), card(S.Spades, 1)]).handType, H.Straight);

  assert.equal(recognizeHand(cfg, [card(S.Spades, 8), card(S.Hearts, 10), card(S.Diamonds, 12), card(S.Clubs, 1), card(S.Spades, 13)], [joker(J.Shortcut)]).handType, H.Straight);
  assert.equal(recognizeHand(cfg, [card(S.Spades, 1), card(S.Hearts, 3), card(S.Diamonds, 4), card(S.Clubs, 6), card(S.Spades, 7)], [joker(J.Shortcut)]).handType, H.Straight);

  const ff4 = recognizeHand(cfg, [card(S.Spades, 3), card(S.Hearts, 4), card(S.Diamonds, 5), card(S.Clubs, 6)], [joker(J.FourFinger)]);
  assert.equal(ff4.handType, H.Straight);
  assert.equal(ff4.scoringCards.length, 4);

  const ffOutlier = recognizeHand(cfg, [card(S.Spades, 3), card(S.Hearts, 4), card(S.Diamonds, 5), card(S.Clubs, 6), card(S.Spades, 9)], [joker(J.FourFinger)]);
  assert.equal(ffOutlier.handType, H.Straight);
  assert.equal(ffOutlier.scoringCards.length, 4);

  const ffFlush = recognizeHand(cfg, [card(S.Hearts, 2), card(S.Hearts, 5), card(S.Hearts, 7), card(S.Hearts, 9), card(S.Hearts, 11)], [joker(J.FourFinger)]);
  assert.equal(ffFlush.handType, H.Flush);
  assert.equal(ffFlush.scoringCards.length, 5);

  const ffDup1 = recognizeHand(cfg, [card(S.Spades, 7), card(S.Spades, 6), card(S.Spades, 5), card(S.Spades, 4), card(S.Hearts, 4)], [joker(J.FourFinger)]);
  assert.equal(ffDup1.handType, H.StraightFlush);
  assert.deepEqual(ffDup1.origIndices, [1, 2, 3, 4]);

  const ffDup2 = recognizeHand(cfg, [card(S.Spades, 4), card(S.Hearts, 7), card(S.Hearts, 6), card(S.Hearts, 5), card(S.Hearts, 4)], [joker(J.FourFinger)]);
  assert.equal(ffDup2.handType, H.StraightFlush);
  assert.deepEqual(ffDup2.origIndices, [2, 3, 4, 5]);
});

test('Bit 2: origIndices, Splash, BlurredJoker, WildCard, and StoneCard ordering', () => {
  // Normal subset
  const pairSub = recognizeHand(cfg, [card(S.Spades, 2), card(S.Clubs, 3), card(S.Hearts, 3), card(S.Diamonds, 4), card(S.Spades, 5)]);
  assert.equal(pairSub.handType, H.Pair);
  assert.deepEqual(pairSub.origIndices, [2, 3]);

  // Splash includes all 5
  const splash = recognizeHand(cfg, [card(S.Spades, 2), card(S.Clubs, 3), card(S.Hearts, 3), card(S.Diamonds, 4), card(S.Spades, 5)], [joker(J.Splash)]);
  assert.deepEqual(splash.origIndices, [1, 2, 3, 4, 5]);

  // BlurredJoker merges Spades+Hearts and Diamonds+Clubs
  const blurred = recognizeHand(cfg, [card(S.Spades, 2), card(S.Hearts, 5), card(S.Spades, 8), card(S.Hearts, 10), card(S.Spades, 13)], [joker(J.BlurredJoker)]);
  assert.equal(blurred.handType, H.Flush);

  // WildCard counts as any suit
  const wildFlush = recognizeHand(cfg, [card(S.Clubs, 2), card(S.Clubs, 5), card(S.Clubs, 8), card(S.Clubs, 10), card(S.Hearts, 13, B.WildCard)]);
  assert.equal(wildFlush.handType, H.Flush);

  // StoneCard always scores and preserves original input order (matching lc_B_HandRecognizer.Proto#6 bytecode)
  const stonePair = recognizeHand(cfg, [card(S.Spades, 5), card(S.Hearts, 5), card(S.Diamonds, 9), card(S.Spades, 7, B.StoneCard), card(S.Clubs, 11)]);
  assert.equal(stonePair.handType, H.Pair);
  assert.deepEqual(stonePair.origIndices, [1, 2, 4]);

  // 5 cards with 1 StoneCard (no FourFinger) only has 4 non-stone ranks -> HighCard
  const stone4Rank = recognizeHand(cfg, [card(S.Spades, 3), card(S.Clubs, 4), card(S.Hearts, 7, B.StoneCard), card(S.Diamonds, 5), card(S.Spades, 6)]);
  assert.equal(stone4Rank.handType, H.HighCard);

  // With FourFinger (min 4) or 6 cards (Proto#26), StoneCard joins scoringCards in original order
  const stoneFF = recognizeHand(cfg, [card(S.Spades, 3), card(S.Clubs, 4), card(S.Hearts, 7, B.StoneCard), card(S.Diamonds, 5), card(S.Spades, 6)], [joker(J.FourFinger)]);
  assert.equal(stoneFF.handType, H.Straight);
  assert.deepEqual(stoneFF.origIndices, [1, 2, 3, 4, 5]);

  const stone6 = recognizeHand(cfg, [card(S.Spades, 3), card(S.Clubs, 4), card(S.Hearts, 0, B.StoneCard), card(S.Diamonds, 5), card(S.Spades, 6), card(S.Spades, 7)]);
  assert.equal(stone6.handType, H.Straight);
  assert.deepEqual(stone6.origIndices, [1, 2, 3, 4, 5, 6]);
});

