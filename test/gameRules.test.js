import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateHardModeWealthTax,
  clampBlackMarketHeat,
  getCustomerCount,
  getDailyRent,
  getDeliveryDelayMaxQuantity,
  getEffectiveSellPrice,
  getMaxLoan,
  isUpgradeAffordable,
  resolvePoliceRaid,
} from '../src/gameRules.js';

test('an upgrade is affordable when the balance exactly covers its cost', () => {
  assert.equal(isUpgradeAffordable(200, 200), true);
});

test('an upgrade is not affordable when the balance is below its cost', () => {
  assert.equal(isUpgradeAffordable(199, 200), false);
});

test('an upgrade is affordable when the balance exceeds its cost', () => {
  assert.equal(isUpgradeAffordable(250, 200), true);
});

test('getEffectiveSellPrice applies sellMod and Prime Delivery bonus', () => {
  assert.equal(getEffectiveSellPrice(10, 1.0, false), 10);
  assert.equal(getEffectiveSellPrice(10, 1.05, false), 10);
  assert.equal(getEffectiveSellPrice(10, 1.0, true), 12);
  assert.equal(getEffectiveSellPrice(13, 1.05, true), 16);
});

test('getDailyRent reduces rent by 40% when LED Lights are active', () => {
  assert.equal(getDailyRent(20, false), 20);
  assert.equal(getDailyRent(20, true), 12);
  assert.equal(getDailyRent(18, true), 10);
});

test('getMaxLoan accounts for difficulty and VIP Banking', () => {
  assert.equal(getMaxLoan('normal', false), 500);
  assert.equal(getMaxLoan('normal', true), 1000);
  assert.equal(getMaxLoan('hard', false), 150);
  assert.equal(getMaxLoan('hard', true), 650);
});

test('getDeliveryDelayMaxQuantity caps bulk purchases during delivery delays', () => {
  assert.equal(getDeliveryDelayMaxQuantity('delay'), 2);
  assert.equal(getDeliveryDelayMaxQuantity('delivery_delay'), 2);
  assert.equal(getDeliveryDelayMaxQuantity('festival'), Infinity);
  assert.equal(getDeliveryDelayMaxQuantity(null), Infinity);
});

test('getCustomerCount boosts customer flow during festivals', () => {
  const normal = getCustomerCount({
    baseCustomers: 6,
    difficulty: 'normal',
    hasBiggerStore: false,
    advertisingBonus: 0,
    reputation: 50,
    eventType: null,
  });
  const festival = getCustomerCount({
    baseCustomers: 6,
    difficulty: 'normal',
    hasBiggerStore: false,
    advertisingBonus: 0,
    reputation: 50,
    eventType: 'festival',
  });
  assert.equal(normal, 6);
  assert.equal(festival, 9);
});

test('calculateHardModeWealthTax taxes surplus cash only on hard mode', () => {
  assert.equal(calculateHardModeWealthTax('normal', 2000), 0);
  assert.equal(calculateHardModeWealthTax('hard', 1000), 0);
  assert.equal(calculateHardModeWealthTax('hard', 1500), 25);
});

test('clampBlackMarketHeat keeps heat within 0..5', () => {
  assert.equal(clampBlackMarketHeat(-2), 0);
  assert.equal(clampBlackMarketHeat(3), 3);
  assert.equal(clampBlackMarketHeat(9), 5);
});

test('resolvePoliceRaid blocks confiscation and fines when Security is owned', () => {
  const inventory = [
    { name: 'apple', illegal: false },
    { name: 'cigarettes', illegal: true },
  ];
  const result = resolvePoliceRaid({
    blackMarketHeat: 5,
    randomValue: 0.1,
    inventory,
    hasSecurity: true,
    reputation: 60,
    money: 300,
  });

  assert.equal(result.raided, true);
  assert.equal(result.repelled, true);
  assert.equal(result.fine, 0);
  assert.equal(result.confiscatedCount, 0);
  assert.equal(result.money, 300);
  assert.equal(result.reputation, 60);
  assert.equal(result.inventory.length, 2);
  assert.equal(result.blackMarketHeat, 0);
});

test('resolvePoliceRaid confiscates illegal items and deducts fine and rep without Security', () => {
  const inventory = [
    { name: 'apple', illegal: false },
    { name: 'cigarettes', illegal: true },
    { name: 'fake_watch', illegal: true },
  ];
  const result = resolvePoliceRaid({
    blackMarketHeat: 4,
    randomValue: 0.2,
    inventory,
    hasSecurity: false,
    reputation: 60,
    money: 300,
  });

  assert.equal(result.raided, true);
  assert.equal(result.repelled, false);
  assert.equal(result.fine, 100);
  assert.equal(result.confiscatedCount, 2);
  assert.equal(result.money, 200);
  assert.equal(result.reputation, 45);
  assert.deepEqual(result.inventory, [{ name: 'apple', illegal: false }]);
  assert.equal(result.blackMarketHeat, 0);
});
