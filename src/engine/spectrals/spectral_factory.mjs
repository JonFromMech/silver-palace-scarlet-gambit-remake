import { EBalatroSpectralCards } from '../../../data/enums.mjs';
import * as Sp from './spectrals.mjs';

const S = EBalatroSpectralCards;

export const SPECTRAL_TYPE_TO_CLASS = {
  [S.Familiar]: Sp.FamiliarSpectral,
  [S.Grim]: Sp.GrimSpectral,
  [S.Incantation]: Sp.IncantationSpectral,
  [S.Immolate]: Sp.ImmolateSpectral,
  [S.Wraith]: Sp.WraithSpectral,
  [S.BlackHole]: Sp.BlackHoleSpectral,
};

export class SpectralFactory {
  GetSpectralClass(spectralType) { return SPECTRAL_TYPE_TO_CLASS[spectralType] ?? null; }
  CreateSpectral(spectralData) {
    const Cls = this.GetSpectralClass(spectralData?.SpectralType);
    return Cls ? new Cls(spectralData) : null;
  }
}
