const ids = (list) => (list || []).map((item) => Number(item?.id ?? item));

/**
 * Whether a coupon can be used for an activity or an event. A coupon with no activities and no
 * events selected is valid everywhere; otherwise only for the ones selected (same rule as the server).
 */
export function couponAppliesTo(coupon, { activityId, eventId } = {}) {
    const activities = ids(coupon.applicableActivities);
    const events = ids(coupon.applicableEvents);
    if (activities.length === 0 && events.length === 0) return true;
    if (activityId != null) return activities.includes(Number(activityId));
    if (eventId != null) return events.includes(Number(eventId));
    return true;
}
