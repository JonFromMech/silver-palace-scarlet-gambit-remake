import { EBalatroShopItemType } from '../../data/enums.mjs';
import { JokerBase } from './jokers/joker_base.mjs';

const ST = EBalatroShopItemType;

export class ShopManager {
  constructor(lcgRandom, config) {
    this.LCGRandom = lcgRandom;
    this.Config = config;
    this.ShopItems = [];
    this.RefreshCost = config.GameConstants.ShopRefreshCost ?? 4;
    this.RefreshTimes = 0;
    this.CurrentShopID = 0;
    this.DropGroupCache = new Map();
    this._BuildDropGroupCache();
  }

  _BuildDropGroupCache() {
    const rows = this.Config?.Tables?.P_BalatroShopDropTable ?? [];
    for (const row of rows) {
      let group = this.DropGroupCache.get(row.DropID);
      if (!group) {
        group = { entries: [], totalWeight: 0 };
        this.DropGroupCache.set(row.DropID, group);
      }
      group.entries.push(row);
      group.totalWeight += row.Value ?? 0;
    }
  }

  _WeightedRandom(dropID) {
    const group = this.DropGroupCache.get(dropID);
    if (!group || group.totalWeight <= 0) return null;
    const roll = this.LCGRandom.randomInt(group.totalWeight);
    let acc = 0;
    for (const entry of group.entries) {
      acc += entry.Value ?? 0;
      if (roll <= acc) return entry;
    }
    return group.entries[group.entries.length - 1];
  }

  _RollEdition(editionValue) {
    if (!Array.isArray(editionValue) || editionValue.length === 0) return 1;
    let total = 0;
    for (const w of editionValue) total += w ?? 0;
    if (total <= 0) return 1;
    const roll = this.LCGRandom.randomInt(total);
    let acc = 0;
    for (let i = 0; i < editionValue.length; i++) {
      acc += editionValue[i] ?? 0;
      if (roll <= acc) return i + 1;
    }
    return 1;
  }

  _RollEternal(tagValue) {
    if (!Array.isArray(tagValue) || tagValue.length < 2) return false;
    const w0 = tagValue[0] ?? 0;
    const w1 = tagValue[1] ?? 0;
    const total = w0 + w1;
    if (total <= 0) return false;
    return this.LCGRandom.randomInt(total) > w0;
  }

  _FindShopConfig(shopID) {
    return this.Config?.ById?.Shop?.get(shopID) ?? null;
  }

  RefreshShop(shopID, gameManager) {
    this.ShopItems = [];
    const shopCfg = this._FindShopConfig(shopID);
    if (!shopCfg) return;
    this.CurrentShopID = shopID;

    const ownedJokerTypes = new Set();
    for (const j of gameManager?.JokerSlots ?? []) {
      ownedJokerTypes.add(j.JokerType);
    }
    const usedJokerTypes = new Set();

    const slotDrops = [shopCfg.Slot1DropId, shopCfg.Slot2DropId, shopCfg.Slot3DropId, shopCfg.Slot4DropId];
    for (let idx = 0; idx < slotDrops.length; idx++) {
      const dropID = slotDrops[idx];
      if (!dropID || dropID <= 0) continue;
      const item = this._GenerateFromDrop(dropID, ownedJokerTypes, usedJokerTypes, idx + 1);
      if (item) {
        if (item.Type === ST.Joker && item.Data?.JokerType) {
          usedJokerTypes.add(item.Data.JokerType);
        }
        this.ShopItems.push(item);
      }
    }
  }

  _GenerateFromDrop(dropID, ownedJokerTypes = new Set(), usedJokerTypes = new Set(), slotIdx = 0) {
    const group = this.DropGroupCache.get(dropID);
    if (!group) return null;

    const filtered = [];
    let filteredWeight = 0;
    for (const entry of group.entries) {
      let excluded = false;
      if (entry.Type === ST.Joker) {
        const jRow = this.Config?.ById?.Jokers?.get(entry.SkuID);
        if (jRow && (ownedJokerTypes.has(jRow.Type) || usedJokerTypes.has(jRow.Type))) {
          excluded = true;
        }
      }
      if (!excluded) {
        filtered.push(entry);
        filteredWeight += entry.Value ?? 0;
      }
    }

    if (filtered.length === 0) {
      return this._GenerateFallbackItem(slotIdx);
    }

    const roll = this.LCGRandom.randomInt(filteredWeight);
    let acc = 0;
    let chosen = filtered[filtered.length - 1];
    for (const entry of filtered) {
      acc += entry.Value ?? 0;
      if (roll <= acc) {
        chosen = entry;
        break;
      }
    }

    let edition = 1;
    let isEternal = false;
    if (chosen.Type === ST.Joker) {
      edition = this._RollEdition(chosen.EditionValue);
      isEternal = this._RollEternal(chosen.TagValue);
    }

    if (chosen.Type === ST.Joker) return this._GenerateJokerItem(chosen.SkuID, edition, isEternal);
    if (chosen.Type === ST.Planet) return this._GeneratePlanetItem(chosen.SkuID);
    if (chosen.Type === ST.Tarot) return this._GenerateTarotItem(chosen.SkuID);
    if (chosen.Type === ST.Package) return this._GeneratePackageItem(chosen.SkuID);
    if (chosen.Type === ST.Poker) return this._GeneratePokerItem(chosen.SkuID);
    return null;
  }

  _GenerateFallbackItem(_slotIdx) {
    const fallbackGroup = this.DropGroupCache.get(2);
    if (!fallbackGroup || fallbackGroup.entries.length === 0) return null;
    const chosen = this._WeightedRandom(2);
    if (!chosen) return null;
    if (chosen.Type === ST.Planet) return this._GeneratePlanetItem(chosen.SkuID);
    if (chosen.Type === ST.Tarot) return this._GenerateTarotItem(chosen.SkuID);
    return null;
  }

  _GenerateJokerItem(skuID, edition = 1, isEternal = false) {
    const row = this.Config?.ById?.Jokers?.get(skuID);
    if (!row) return null;
    return {
      Type: ST.Joker,
      Data: {
        ID: row.ID,
        JokerID: skuID,
        JokerType: row.Type,
        Quality: row.Quality,
        Price: JokerBase._PickPriceByEdition(row.BuyPrice, edition),
        Edition: edition,
        IsEternal: isEternal,
      },
    };
  }

  _GeneratePlanetItem(skuID) {
    const row = this.Config?.ById?.Planets?.get(skuID);
    if (!row) return null;
    return {
      Type: ST.Planet,
      Data: {
        ...row,
        ID: row.ID,
        PlanetType: row.Type,
        Quality: row.Quality,
        Price: row.BuyPrice,
        Sale: row.SellPrice ?? 0,
        TargetHandType: row.TargetHandType,
      },
    };
  }

  _GenerateTarotItem(skuID) {
    const row = this.Config?.ById?.Tarots?.get(skuID);
    if (!row) return null;
    return {
      Type: ST.Tarot,
      Data: {
        ID: row.ID,
        TarotType: row.Type,
        Quality: row.Quality,
        Price: row.BuyPrice,
        Sale: row.Sale ?? row.SellPrice ?? 0,
        Cfg: row,
      },
    };
  }

  _GeneratePackageItem(skuID) {
    const row = this.Config?.ById?.Packages?.get(skuID);
    if (!row) return null;
    return {
      Type: ST.Package,
      Data: { ...row },
    };
  }

  _GeneratePokerItem(_skuID) {
    const gc = this.Config.GameConstants;
    const suit = this.LCGRandom.randomInt(gc.PokerSuitCount);
    const num = this.LCGRandom.randomInt(gc.PokerNumberCount);
    return {
      Type: ST.Poker,
      Data: {
        Number: num,
        Suit: suit,
        BuffType: null,
        Price: gc.PokerBasePrice,
      },
    };
  }

  BuyItem(itemIndex, gameManager) {
    const item = this.ShopItems[itemIndex];
    if (!item) return false;
    const price = item.Data.Price ?? 0;
    if ((gameManager.CurrentMoney ?? 0) < price) return false;

    if (item.Type === ST.Joker) {
      const ok = gameManager.AddJoker(item.Data.JokerID ?? item.Data.JokerType, item.Data.Edition, item.Data.IsEternal);
      if (!ok) return false;
      gameManager.CurrentMoney -= price;
      this.ShopItems.splice(itemIndex, 1);
      return true;
    }

    if (item.Type === ST.Planet) {
      gameManager.CurrentMoney -= price;
      gameManager.PendingPlanets.push(item);
      this.ShopItems.splice(itemIndex, 1);
      return true;
    }

    if (item.Type === ST.Tarot || item.Type === ST.Spectral) {
      if (gameManager.ConsumableSlots.length >= gameManager.MaxConsumableSlots) {
        return false;
      }
      gameManager.CurrentMoney -= price;
      gameManager.ConsumableSlots.push(item);
      this.ShopItems.splice(itemIndex, 1);
      return true;
    }

    if (item.Type === ST.Poker) {
      gameManager.CurrentMoney -= price;
      gameManager.AddPokerToHand(item.Data.Number, item.Data.Suit, item.Data.BuffType);
      this.ShopItems.splice(itemIndex, 1);
      return true;
    }

    if (item.Type === ST.Package) {
      gameManager.CurrentMoney -= price;
      this.ShopItems.splice(itemIndex, 1);
      return true;
    }

    return false;
  }

  ResetForNewShop(gameManager) {
    this.RefreshCost = this.Config.GameConstants.ShopRefreshCost ?? 4;
    this.RefreshTimes = 0;
    if (gameManager) gameManager.ShopRefreshCount = 0;
  }

  RefreshShopManual(gameManager) {
    if ((gameManager.CurrentMoney ?? 0) < this.RefreshCost) return false;
    gameManager.CurrentMoney -= this.RefreshCost;
    this.RefreshTimes += 1;
    gameManager.ShopRefreshCount = (gameManager.ShopRefreshCount ?? 0) + 1;
    this.RefreshCost += (this.Config.GameConstants.ShopRefreshCostAdd ?? 1);
    this.RefreshShop(this.CurrentShopID || 100, gameManager);
    return true;
  }
}
