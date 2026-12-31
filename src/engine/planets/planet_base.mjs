import { EBalatroJokerType } from '../../../data/enums.mjs';

export class PlanetBase {
  constructor(config) {
    this.Config = config;
    this.PlanetType = config.Type;
    this.Quality = config.Quality;
    this.Price = config.BuyPrice;
    this.Sale = config.SellPrice ?? 0;
    this.TargetHandType = config.TargetHandType ?? [];
  }
  MinumSelectedCardIndices() { return 0; }
  MaximumSelectedCardIndices() { return 0; }
  GetSalePrice() { return this.Sale ?? 0; }

  Use(_selectedCards, gm) {
    let anyUpgraded = false;
    for (const ht of this.TargetHandType) {
      if (gm.UpgradeHand(ht, this.PlanetType, this.Config.ID)) anyUpgraded = true;
    }
    if (!anyUpgraded) return false;
    if (gm.UsedPlanetTypes) {
      gm.UsedPlanetTypes[this.PlanetType] = (gm.UsedPlanetTypes[this.PlanetType] ?? 0) + 1;
    }
    for (const j of gm.JokerSlots ?? []) {
      if (j.JokerType === EBalatroJokerType.Constellation) {
        j.EmitOnPlanetUsedEvents(gm.LiveEventBus);
      }
    }
    return true;
  }
}
