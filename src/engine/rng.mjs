const LCG_A = 1103515245n;
const LCG_C = 12345n;
const LCG_M = 2147483647n;
const ROUND_SHUFFLE_MULT = 2654435761n;

export class LCGRandom {
  constructor(seed) {
    const init = seed == null ? Math.floor(Date.now() / 1000) : Number(seed);
    this.seed = init;
    this.Perturbation = Number(LCG_A);
    this.MaxmunInteger = Number(LCG_M);
  }

  _Next() {
    const next = (LCG_A * BigInt(Math.trunc(this.seed)) + LCG_C) % LCG_M;
    this.seed = Number(next);
    return this.seed;
  }

  random() {
    return this._Next() / this.MaxmunInteger;
  }

  randomInt(min, max) {
    if (max == null) {
      max = min;
      min = 1;
    }
    return Math.floor(this.random() * (max - min + 1)) + min;
  }
}

export function computeRoundShuffleSeed(baseSeed, currentRound) {
  const s = (BigInt(Math.trunc(baseSeed)) * ROUND_SHUFFLE_MULT + BigInt(Math.trunc(currentRound))) % LCG_M;
  return Number(s);
}
