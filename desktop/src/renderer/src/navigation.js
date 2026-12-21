// Rail groups and the section each page belongs to (suite §Shell §2.1–2.2).
export const NAV_GROUPS = [
    { label: 'navigation.overview', ids: ['dashboard'] },
    { label: 'navigation.people', ids: ['members', 'register', 'volunteers', 'attendance', 'data-review'] },
    { label: 'navigation.activities', ids: ['activities', 'events'] },
    { label: 'navigation.administration', ids: ['fiscal', 'budget', 'balance', 'inventory', 'coupons'] },
    { label: 'navigation.governance', ids: ['assemblies', 'certificates', 'communications'] },
    { label: 'navigation.support', ids: ['manual', 'settings'] },
];

/** The rail group label key of a page, or null when the group is the page itself. */
export function sectionOf(pageId) {
    const group = NAV_GROUPS.find(g => g.ids.includes(pageId));
    return group && group.ids.length > 1 ? group.label : null;
}
