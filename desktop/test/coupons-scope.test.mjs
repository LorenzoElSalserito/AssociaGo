import test from 'node:test';
import assert from 'node:assert/strict';
import { couponAppliesTo } from '../src/renderer/src/utils/coupons.js';

test('a coupon with no activities or events selected is valid everywhere', () => {
  const coupon = { applicableActivities: [], applicableEvents: [] };
  assert.equal(couponAppliesTo(coupon, { activityId: 1 }), true);
  assert.equal(couponAppliesTo(coupon, { eventId: 9 }), true);
  assert.equal(couponAppliesTo({}, { activityId: 1 }), true);
});

test('a restricted coupon is valid only for what was selected', () => {
  const coupon = { applicableActivities: [{ id: 1 }], applicableEvents: [{ id: 7 }] };
  assert.equal(couponAppliesTo(coupon, { activityId: 1 }), true);
  assert.equal(couponAppliesTo(coupon, { activityId: '1' }), true);
  assert.equal(couponAppliesTo(coupon, { activityId: 2 }), false);
  assert.equal(couponAppliesTo(coupon, { eventId: 7 }), true);
  assert.equal(couponAppliesTo(coupon, { eventId: 8 }), false);
  assert.equal(couponAppliesTo({ applicableEvents: [{ id: 7 }] }, { activityId: 1 }), false, 'an event-only coupon is not valid for activities');
});
