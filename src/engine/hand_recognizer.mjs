import {
  EBalatroJokerType,
  EBalatroPorkerHand,
  EBalatroPorkerSuit,
} from '../../data/enums.mjs';

function getNumber(card) {
  if (!card) return 0;
  if (!card.Number || card.IsStoneCard?.()) return -1;
  if (card.Number === 0) return -1;
  return card.Number;
}

export function getMinCardNum(config, handType, fallback) {
  return config?.ById?.HandsByType?.get(handType)?.MinumCardNum ?? fallback;
}

export function hasVisionJoker(jokers) {
  if (!jokers || jokers.length === 0) return false;
  return jokers.some((j) => j.JokerType === EBalatroJokerType.Vision);
}

export function isCardConsideredFace(card, jokers) {
  if (card?.IsFaceCard?.()) return true;
  return hasVisionJoker(jokers);
}

export function hasSplashJoker(jokers) {
  if (!jokers || jokers.length === 0) return false;
  return jokers.some((j) => j.JokerType === EBalatroJokerType.Splash);
}

export function getModifiedRules(jokers) {
  const rules = {
    fourFingerFlush: false,
    blurredSuits: false,
    shortcut: false,
  };
  if (!jokers || jokers.length === 0) return rules;
  for (const j of jokers) {
    if (j.JokerType === EBalatroJokerType.FourFinger) {
      rules.fourFingerFlush = true;
    } else if (j.JokerType === EBalatroJokerType.BlurredJoker) {
      rules.blurredSuits = true;
    } else if (j.JokerType === EBalatroJokerType.Shortcut) {
      rules.shortcut = true;
    }
  }
  return rules;
}

export function getNumberCountMap(cards) {
  const counts = new Map();
  for (const c of cards) {
    const n = getNumber(c);
    if (n != null && n > 0) {
      counts.set(n, Math.min((counts.get(n) ?? 0) + 1, 5));
    }
  }
  return counts;
}

export function getCardsWithNumber(cards, number, maxCount) {
  const out = [];
  for (const c of cards) {
    if (getNumber(c) === number) {
      out.push(c);
      if (maxCount && out.length >= maxCount) break;
    }
  }
  return out;
}

export function isSameSuit(cards, rules, minCount) {
  if (!cards || cards.length === 0) return [false, []];
  const groups = new Map();
  const wildCards = [];
  let nonWildCount = 0;

  for (const c of cards) {
    if (c.IsStoneCard?.()) continue;
    if (c.Suit === 0 || c.SuitDismissed?.()) {
      wildCards.push(c);
      continue;
    }
    let suitKey;
    if (rules.blurredSuits) {
      suitKey = (c.Suit === EBalatroPorkerSuit.Hearts || c.Suit === EBalatroPorkerSuit.Spades) ? 1 : 2;
    } else {
      suitKey = c.Suit;
    }
    if (!groups.has(suitKey)) groups.set(suitKey, []);
    groups.get(suitKey).push(c);
    nonWildCount += 1;
  }

  let bestGroup = null;
  let bestCount = 0;
  for (const g of groups.values()) {
    if (g.length > bestCount) {
      bestGroup = g;
      bestCount = g.length;
    }
  }

  const combine = () => {
    const out = [];
    if (bestGroup) out.push(...bestGroup);
    out.push(...wildCards);
    return out;
  };

  if (minCount != null) {
    if (bestCount + wildCards.length >= minCount) {
      return [true, combine()];
    }
    return [false, []];
  }

  if (bestCount === nonWildCount) {
    if (nonWildCount === 0) return [true, wildCards];
    return [true, combine()];
  }
  return [false, []];
}

function greedyScan(sortedCards, minCards, maxGap, rankFn = getNumber) {
  if (sortedCards.length < minCards) return [false, []];
  let run = [sortedCards[0]];
  let best = run;
  for (let i = 1; i < sortedCards.length; i++) {
    const prev = run[run.length - 1];
    const curr = sortedCards[i];
    const diff = rankFn(curr) - rankFn(prev);
    if (diff >= 1 && diff <= maxGap) {
      run.push(curr);
      if (run.length > best.length) best = run;
    } else if (diff > maxGap) {
      run = [curr];
    }
  }
  if (best.length >= minCards) {
    return [true, [...best]];
  }
  return [false, []];
}

export function checkIsStraight(config, cards, rules) {
  let minCards = getMinCardNum(config, EBalatroPorkerHand.Straight, 5);
  if (rules.fourFingerFlush) minCards = Math.min(minCards, 4);
  if (cards.length < minCards) return [false, []];

  const maxGap = rules.shortcut ? 2 : 1;

  const sortedLow = [...cards].sort((a, b) => getNumber(a) - getNumber(b));
  const [okLow, runLow] = greedyScan(sortedLow, minCards, maxGap, getNumber);

  const hasAce = cards.some((c) => getNumber(c) === 1);
  let okHigh = false;
  let runHigh = [];
  if (hasAce) {
    const highRank = (c) => {
      const n = getNumber(c);
      return n === 1 ? 14 : n;
    };
    const sortedHigh = [...cards].sort((a, b) => highRank(a) - highRank(b));
    [okHigh, runHigh] = greedyScan(sortedHigh, minCards, maxGap, highRank);
  }

  let chosen = null;
  if (okLow && okHigh) {
    chosen = runLow.length >= runHigh.length ? runLow : runHigh;
  } else if (okLow) {
    chosen = runLow;
  } else if (okHigh) {
    chosen = runHigh;
  }
  if (!chosen) return [false, []];

  if (rules.fourFingerFlush) {
    const cardSuitKey = new Map();
    const suitCounts = new Map();
    for (const c of cards) {
      if (c.IsStoneCard?.()) {
        cardSuitKey.set(c, -1);
        continue;
      }
      if (c.Suit === 0 || c.SuitDismissed?.()) {
        cardSuitKey.set(c, Infinity);
        continue;
      }
      const sk = rules.blurredSuits
        ? ((c.Suit === EBalatroPorkerSuit.Hearts || c.Suit === EBalatroPorkerSuit.Spades) ? 1 : 2)
        : c.Suit;
      cardSuitKey.set(c, sk);
      suitCounts.set(sk, (suitCounts.get(sk) ?? 0) + 1);
    }

    const inChosen = new Set(chosen);
    for (const c of cards) {
      if (inChosen.has(c)) continue;
      for (let j = 0; j < chosen.length; j++) {
        if (getNumber(chosen[j]) === getNumber(c)) {
          const skNew = cardSuitKey.get(c);
          const skOld = cardSuitKey.get(chosen[j]);
          const cntNew = suitCounts.get(skNew) ?? skNew;
          const cntOld = suitCounts.get(skOld) ?? skOld;
          if (cntNew > cntOld) {
            inChosen.delete(chosen[j]);
            inChosen.add(c);
            chosen[j] = c;
          }
          break;
        }
      }
    }
  }

  return [true, chosen];
}

export function checkFlushFive(config, cards, rules) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.FlushFive, 5);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  for (const [num, cnt] of counts) {
    if (cnt >= minCards) {
      const matched = getCardsWithNumber(cards, num, minCards);
      const [same] = isSameSuit(matched, rules);
      if (same) return [EBalatroPorkerHand.FlushFive, matched];
    }
  }
  return [null, []];
}

export function checkFlushHouse(config, cards, rules) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.FlushHouse, 5);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  let three = null;
  let two = null;
  for (const [num, cnt] of counts) {
    if (cnt === 3) three = num;
    if (cnt === 2) two = num;
  }
  if (three != null && two != null) {
    const matched = cards.filter((c) => getNumber(c) === three || getNumber(c) === two);
    if (matched.length >= minCards) {
      const [same] = isSameSuit(matched, rules);
      if (same) return [EBalatroPorkerHand.FlushHouse, matched];
    }
  }
  return [null, []];
}

export function checkFiveOfAKind(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.FiveOfAKind, 5);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  for (const [num, cnt] of counts) {
    if (cnt >= minCards) {
      return [EBalatroPorkerHand.FiveOfAKind, getCardsWithNumber(cards, num, minCards)];
    }
  }
  return [null, []];
}

export function checkRoyalFlush(config, cards, rules) {
  let minCards = getMinCardNum(config, EBalatroPorkerHand.RoyalFlush, 5);
  if (rules.fourFingerFlush) minCards = Math.min(minCards, 4);
  if (cards.length < minCards) return [null, []];
  const [isStr, strCards] = checkIsStraight(config, cards, rules);
  if (isStr) {
    const [same] = isSameSuit(strCards, rules, minCards);
    if (same) {
      const hasAce = strCards.some((c) => getNumber(c) === 1);
      const hasTen = strCards.some((c) => getNumber(c) === 10);
      if (hasAce && hasTen) return [EBalatroPorkerHand.RoyalFlush, strCards];
    }
  }
  return [null, []];
}

export function checkStraightFlush(config, cards, rules) {
  let minCards = getMinCardNum(config, EBalatroPorkerHand.StraightFlush, 5);
  if (rules.fourFingerFlush) minCards = Math.min(minCards, 4);
  if (cards.length < minCards) return [null, []];
  const [isStr, strCards] = checkIsStraight(config, cards, rules);
  if (isStr) {
    const [same] = isSameSuit(strCards, rules, minCards);
    if (same) return [EBalatroPorkerHand.StraightFlush, strCards];
  }
  return [null, []];
}

export function checkFourOfAKind(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.FourOfAKind, 4);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  for (const [num, cnt] of counts) {
    if (cnt >= minCards) {
      return [EBalatroPorkerHand.FourOfAKind, getCardsWithNumber(cards, num, minCards)];
    }
  }
  return [null, []];
}

export function checkFullHouse(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.FullHouse, 5);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  let three = null;
  let two = null;
  for (const [num, cnt] of counts) {
    if (cnt === 3) three = num;
    if (cnt === 2) two = num;
  }
  if (three != null && two != null) {
    const matched = cards.filter((c) => getNumber(c) === three || getNumber(c) === two);
    return [EBalatroPorkerHand.FullHouse, matched];
  }
  return [null, []];
}

export function checkFlush(config, cards, rules) {
  let minCards = getMinCardNum(config, EBalatroPorkerHand.Flush, 5);
  if (rules.fourFingerFlush) minCards = Math.min(minCards, 4);
  if (cards.length < minCards) return [null, []];
  const [same, flushCards] = isSameSuit(cards, rules, minCards);
  if (same) return [EBalatroPorkerHand.Flush, flushCards];
  return [null, []];
}

export function checkStraight(config, cards, rules) {
  let minCards = getMinCardNum(config, EBalatroPorkerHand.Straight, 5);
  if (rules.fourFingerFlush) minCards = Math.min(minCards, 4);
  if (cards.length < minCards) return [null, []];
  const [isStr, strCards] = checkIsStraight(config, cards, rules);
  if (isStr) return [EBalatroPorkerHand.Straight, strCards];
  return [null, []];
}

export function checkThreeOfAKind(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.ThreeOfAKind, 3);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  for (const [num, cnt] of counts) {
    if (cnt >= minCards) {
      return [EBalatroPorkerHand.ThreeOfAKind, getCardsWithNumber(cards, num, minCards)];
    }
  }
  return [null, []];
}

export function checkTwoPair(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.TwoPair, 4);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  const pairs = [];
  for (const [num, cnt] of counts) {
    if (cnt >= 2) pairs.push(num);
  }
  if (pairs.length >= 2) {
    const out = [
      ...getCardsWithNumber(cards, pairs[0], 2),
      ...getCardsWithNumber(cards, pairs[1], 2),
    ];
    return [EBalatroPorkerHand.TwoPair, out];
  }
  return [null, []];
}

export function checkPair(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.Pair, 2);
  if (cards.length < minCards) return [null, []];
  const counts = getNumberCountMap(cards);
  for (const [num, cnt] of counts) {
    if (cnt >= minCards) {
      return [EBalatroPorkerHand.Pair, getCardsWithNumber(cards, num, minCards)];
    }
  }
  return [null, []];
}

export function checkHighCard(config, cards) {
  const minCards = getMinCardNum(config, EBalatroPorkerHand.HighCard, 1);
  if (cards.length < minCards) return [null, []];
  let best = cards[0];
  for (const c of cards) {
    const n = getNumber(c);
    if (n === 1) {
      best = c;
      break;
    }
    if (n > getNumber(best)) {
      best = c;
    }
  }
  return [EBalatroPorkerHand.HighCard, [best]];
}

export function detectPrimaryHand(config, cards, rules) {
  const checks = [
    checkStraightFlush,
    checkFourOfAKind,
    checkFullHouse,
    checkFlush,
    checkStraight,
    checkThreeOfAKind,
    checkTwoPair,
    checkPair,
  ];
  for (const fn of checks) {
    const [ht, sc] = fn(config, cards, rules);
    if (ht != null) return [ht, sc];
  }
  return checkHighCard(config, cards);
}

export function getAllContainedHandTypes(config, scoringCards, rules) {
  const out = [];
  const checks = [
    checkStraightFlush,
    checkFourOfAKind,
    checkFullHouse,
    checkFlush,
    checkStraight,
    checkThreeOfAKind,
    checkTwoPair,
    checkPair,
  ];
  for (const fn of checks) {
    const [ht] = fn(config, scoringCards, rules);
    if (ht != null) out.push(ht);
  }
  return out;
}

export function recognizeHand(config, cards, jokers = []) {
  if (!cards || cards.length === 0) {
    return { handType: null, scoringCards: [], allHandTypes: [], origIndices: [] };
  }
  const rules = getModifiedRules(jokers);
  const [handType, primaryScoring] = detectPrimaryHand(config, cards, rules);
  if (handType == null) {
    return { handType: null, scoringCards: [], allHandTypes: [], origIndices: [] };
  }
  let allHandTypes = getAllContainedHandTypes(config, primaryScoring, rules);
  if (allHandTypes.length === 0) allHandTypes = [handType];

  const cardToOrig = new Map();
  for (let i = 0; i < cards.length; i++) {
    cardToOrig.set(cards[i], i + 1);
  }

  let scoringCards;
  if (hasSplashJoker(jokers)) {
    scoringCards = [...cards];
  } else {
    const scoringSet = new Set(primaryScoring);
    for (const c of cards) {
      if (c.IsStoneCard?.()) scoringSet.add(c);
    }
    scoringCards = cards.filter((c) => scoringSet.has(c));
  }

  const origIndices = scoringCards.map((c) => cardToOrig.get(c));
  return { handType, scoringCards, allHandTypes, origIndices };
}
