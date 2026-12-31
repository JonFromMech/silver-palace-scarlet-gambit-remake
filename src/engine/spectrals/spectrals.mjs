import { EBalatroJokerType, EBalatroPorkerBuff } from '../../../data/enums.mjs';

const B = EBalatroPorkerBuff;
const ENHANCE_BUFFS = [B.MultCard, B.BonusCard, B.GlassCard, B.SteelCard];

export class SpectralBase {
  constructor(spectralData) {
    this.SpectralType = spectralData.SpectralType;
    this.Quality = spectralData.Quality ?? 1;
    this.Price = spectralData.Price ?? 0;
    this.Sale = spectralData.Sale ?? 0;
  }
  MinumSelectedCardIndices() { return 0; }
  MaximumSelectedCardIndices() { return 0; }
  Use(_selectedCards, _gm) { return false; }
  GetSalePrice() { return this.Sale ?? 0; }
}

export class FamiliarSpectral extends SpectralBase {
  Use(_sc, gm) {
    if (!gm.HandCards || gm.HandCards.length === 0) return false;
    const gc = gm.Config.GameConstants;
    gm.DestroyHandCards(1);
    const faceNums = [11, 12, 13];
    for (let i = 0; i < gc.FamiliarAddCount; i++) {
      const num = faceNums[gm.LCGRandom.randomInt(faceNums.length) - 1];
      const suit = gm.LCGRandom.randomInt(gc.PokerSuitCount);
      const buff = ENHANCE_BUFFS[gm.LCGRandom.randomInt(ENHANCE_BUFFS.length) - 1];
      gm.AddPokerToDeck(num, suit, buff);
    }
    return true;
  }
}

export class GrimSpectral extends SpectralBase {
  Use(_sc, gm) {
    if (!gm.HandCards || gm.HandCards.length === 0) return false;
    const gc = gm.Config.GameConstants;
    gm.DestroyHandCards(1);
    for (let i = 0; i < gc.GrimAddCount; i++) {
      const suit = gm.LCGRandom.randomInt(gc.PokerSuitCount);
      const buff = ENHANCE_BUFFS[gm.LCGRandom.randomInt(ENHANCE_BUFFS.length) - 1];
      gm.AddPokerToDeck(1, suit, buff);
    }
    return true;
  }
}

export class IncantationSpectral extends SpectralBase {
  Use(_sc, gm) {
    if (!gm.HandCards || gm.HandCards.length === 0) return false;
    const gc = gm.Config.GameConstants;
    gm.DestroyHandCards(1);
    for (let i = 0; i < gc.IncantationAddCount; i++) {
      const num = gm.LCGRandom.randomInt(2, 10);
      const suit = gm.LCGRandom.randomInt(gc.PokerSuitCount);
      const buff = ENHANCE_BUFFS[gm.LCGRandom.randomInt(ENHANCE_BUFFS.length) - 1];
      gm.AddPokerToDeck(num, suit, buff);
    }
    return true;
  }
}

export class ImmolateSpectral extends SpectralBase {
  Use(_sc, gm) {
    const gc = gm.Config.GameConstants;
    if (!gm.HandCards || gm.HandCards.length < gc.ImmolateDestroyCount) return false;
    gm.DestroyHandCards(gc.ImmolateDestroyCount);
    gm.CurrentMoney += gc.ImmolateMoney;
    return true;
  }
}

export class WraithSpectral extends SpectralBase {
  Use(_sc, gm) {
    if (gm.JokerSlots.length >= gm.MaxJokerSlots) return false;
    gm.CurrentMoney = 0;
    const rare = (gm.Config?.Tables?.P_BalatroJokersTable ?? []).filter((r) => r.Quality >= 2);
    if (rare.length === 0) return true;
    const chosen = rare[gm.LCGRandom.randomInt(rare.length) - 1];
    gm.AddJoker(chosen.ID);
    return true;
  }
}

export class BlackHoleSpectral extends SpectralBase {
  Use(_sc, gm) {
    for (const k of Object.keys(gm.HandLevels ?? {})) {
      gm.HandLevels[k] = (gm.HandLevels[k] ?? 1) + 1;
    }
    for (const j of gm.JokerSlots ?? []) {
      if (j.JokerType === EBalatroJokerType.Constellation) {
        j.EmitOnPlanetUsedEvents(gm.LiveEventBus);
      }
    }
    return true;
  }
}
