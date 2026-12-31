import { EBalatroTarotType } from '../../../data/enums.mjs';
import * as T from './tarots.mjs';

const TT = EBalatroTarotType;

export const TAROT_TYPE_TO_CLASS = {
  [TT.TheEmpress]: T.EmpressTarot,
  [TT.TheHierophant]: T.HierophantTarot,
  [TT.TheLovers]: T.LoversTarot,
  [TT.TheHermit]: T.HermitTarot,
  [TT.TheStar]: T.SuitTarot,
  [TT.TheMoon]: T.SuitTarot,
  [TT.TheSun]: T.SuitTarot,
  [TT.TheWorld]: T.SuitTarot,
  [TT.TheTower]: T.TheTowerTarot,
  [TT.TheChariot]: T.TheChariotTarot,
  [TT.TheJustice]: T.TheJusticeTarot,
  [TT.Devil]: T.DevilTarot,
  [TT.TheMagic]: T.TheMagicTarot,
  [TT.TheFoil]: T.TheEditionTarot,
  [TT.TheHolographic]: T.TheEditionTarot,
  [TT.ThePolychrome]: T.TheEditionTarot,
  [TT.TheCopy]: T.TheCopyTarot,
  [TT.TheDestruct]: T.TheDestructTarot,
};

export class TarotFactory {
  GetTarotClass(tarotType) { return TAROT_TYPE_TO_CLASS[tarotType] ?? null; }
  CreateTarot(tarotData) {
    const Cls = this.GetTarotClass(tarotData?.TarotType);
    return Cls ? new Cls(tarotData) : null;
  }
}
