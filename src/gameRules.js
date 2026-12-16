export function isUpgradeAffordable(balance, cost) {
  return balance >= cost;
}

export function getEffectiveSellPrice(baseSell, sellMod, hasExpressDelivery) {
  const modded = Math.floor(baseSell * sellMod);
  return hasExpressDelivery ? Math.floor(modded * 1.25) : modded;
}

export function getDailyRent(baseRent, hasEfficientLighting) {
  return hasEfficientLighting ? Math.floor(baseRent * 0.6) : baseRent;
}

export function getMaxLoan(difficulty, hasVipBanking) {
  const baseLimit = difficulty === 'hard' ? 150 : 500;
  return baseLimit + (hasVipBanking ? 500 : 0);
}

export function getDeliveryDelayMaxQuantity(eventType) {
  return eventType === 'delay' || eventType === 'delivery_delay' ? 2 : Infinity;
}

export function getCustomerCount({
  baseCustomers,
  difficulty,
  hasBiggerStore,
  advertisingBonus,
  reputation,
  eventType,
}) {
  let count = baseCustomers;
  if (difficulty === 'easy') count += 3;
  if (difficulty === 'hard') count -= 1;
  if (hasBiggerStore) count += 4;
  if (advertisingBonus > 0) count += advertisingBonus;

  let tierMult = reputation >= 90 ? 1.2 : reputation >= 75 ? 1.1 : 1.0;
  if (eventType === 'festival') {
    tierMult *= 1.5;
  }

  return Math.max(1, Math.floor(count * tierMult));
}

export function calculateHardModeWealthTax(difficulty, money) {
  if (difficulty !== 'hard' || money <= 1000) {
    return 0;
  }
  return Math.floor((money - 1000) * 0.05);
}

export function clampBlackMarketHeat(heat) {
  return Math.max(0, Math.min(5, heat));
}

export function resolvePoliceRaid({
  blackMarketHeat,
  randomValue,
  inventory,
  hasSecurity,
  reputation,
  money,
}) {
  if (blackMarketHeat < 4 || randomValue >= 0.4) {
    return {
      raided: false,
      repelled: false,
      fine: 0,
      confiscatedCount: 0,
      money,
      reputation,
      inventory,
      blackMarketHeat,
    };
  }

  if (hasSecurity) {
    return {
      raided: true,
      repelled: true,
      fine: 0,
      confiscatedCount: 0,
      money,
      reputation,
      inventory,
      blackMarketHeat: 0,
    };
  }

  const illegalItems = inventory.filter((item) => item.illegal);
  if (illegalItems.length > 0) {
    const fine = illegalItems.length * 50;
    return {
      raided: true,
      repelled: false,
      fine,
      confiscatedCount: illegalItems.length,
      money: money - fine,
      reputation: Math.max(0, reputation - 15),
      inventory: inventory.filter((item) => !item.illegal),
      blackMarketHeat: 0,
    };
  }

  return {
    raided: true,
    repelled: true,
    fine: 0,
    confiscatedCount: 0,
    money,
    reputation,
    inventory,
    blackMarketHeat: 0,
  };
}
