import { EBalatroPorkerBuff, EBalatroPorkerSuit, EBalatroTarotType } from '../../../data/enums.mjs';

const B = EBalatroPorkerBuff;
const S = EBalatroPorkerSuit;
const T = EBalatroTarotType;

export class TarotBase {
  constructor(tarotData) {
    this.ID = tarotData.ID;
    this.Config = tarotData.Cfg;
    this.TarotType = tarotData.TarotType;
    this.Quality = tarotData.Quality ?? 1;
    this.Price = tarotData.Price ?? 0;
    this.Sale = tarotData.Sale ?? 0;
  }
  MinumSelectedCardIndices() { return 1; }
  MaximumSelectedCardIndices() { return this.Config?.UseCount ?? 0; }
  Use(_selectedCards, _gm) { return false; }
  GetSalePrice() { return this.Sale ?? 0; }
}

export class EmpressTarot extends TarotBase {
  Use(selectedCards) {
    for (const c of selectedCards) { c.BuffType = B.MultCard; c.BuffValue = 4; }
    return true;
  }
}

export class HierophantTarot extends TarotBase {
  Use(selectedCards) {
    for (const c of selectedCards) c.ApplyBuff(B.BonusCard);
    return true;
  }
}

export class LoversTarot extends TarotBase {
  Use(selectedCards) {
    selectedCards[0]?.ApplyBuff(B.WildCard);
    return true;
  }
}

export class HermitTarot extends TarotBase {
  MinumSelectedCardIndices() { return 0; }
  Use(_selectedCards, gm) {
    gm.CurrentMoney += Math.min(gm.CurrentMoney, 20);
    return true;
  }
}

const SUIT_MAP = {
  [T.TheStar]: S.Diamonds,
  [T.TheMoon]: S.Clubs,
  [T.TheSun]: S.Hearts,
  [T.TheWorld]: S.Spades,
};
export class SuitTarot extends TarotBase {
  Use(selectedCards, gm) {
    const targetSuit = SUIT_MAP[this.TarotType];
    if (!targetSuit) return false;
    for (const c of selectedCards) c.Suit = targetSuit;
    gm?.SortHandCards?.();
    return true;
  }
}

export class TheTowerTarot extends TarotBase {
  Use(selectedCards) { for (const c of selectedCards) c.ApplyBuff(B.StoneCard); return true; }
}

export class TheChariotTarot extends TarotBase {
  Use(selectedCards) { for (const c of selectedCards) c.ApplyBuff(B.SteelCard); return true; }
}

export class TheJusticeTarot extends TarotBase {
  Use(selectedCards) { for (const c of selectedCards) c.ApplyBuff(B.GlassCard); return true; }
}

export class DevilTarot extends TarotBase {
  Use(selectedCards) { for (const c of selectedCards) c.ApplyBuff(B.GoldCard); return true; }
}

export class TheEditionTarot extends TarotBase {
  Use(selectedCards) {
    const edition = this.Config?.Param ?? 2;
    for (const c of selectedCards) c.Edition = edition;
    return true;
  }
}

export class TheCopyTarot extends TarotBase {
  Use(selectedCards, gm) {
    for (const c of selectedCards) gm.CopyPokerToDeck(c);
    return true;
  }
}

export class TheMagicTarot extends TarotBase {
  Use(selectedCards) {
    const buff = this.Config?.Param ?? 1;
    for (const c of selectedCards) c.ApplyBuff(buff);
    return true;
  }
}

export class TheDestructTarot extends TarotBase {
  Use(selectedCards, gm) {
    if (!gm) return false;
    const n = selectedCards.length;
    if (n > this.MaximumSelectedCardIndices() || n < this.MinumSelectedCardIndices()) return false;
    return gm.DestroySpecifyHandCards(selectedCards);
  }
}
