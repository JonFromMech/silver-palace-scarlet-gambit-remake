import { EBalatroShopItemType } from '../../data/enums.mjs';
import { PlanetBase } from './planets/planet_base.mjs';
import { SpectralFactory } from './spectrals/spectral_factory.mjs';
import { TarotFactory } from './tarots/tarot_factory.mjs';

export class ConsumableFactory {
  constructor(config) {
    this.Config = config;
    this._tarotFactory = new TarotFactory();
    this._spectralFactory = new SpectralFactory();
  }

  CreateConsumable(consumableType, data) {
    if (consumableType === EBalatroShopItemType.Tarot) {
      return this._tarotFactory.CreateTarot(data);
    }
    if (consumableType === EBalatroShopItemType.Planet) {
      return new PlanetBase(data);
    }
    if (consumableType === EBalatroShopItemType.Spectral) {
      return this._spectralFactory.CreateSpectral(data);
    }
    return null;
  }
}
