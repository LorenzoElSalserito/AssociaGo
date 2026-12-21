/**
 * Where an associago:// link leads inside the app (contract §3.2). The main process has already checked the
 * type against the closed list and the id against ^[A-Za-z0-9-]{1,64}$.
 * Returns { page, target } to navigate, { page: null } for "home" (the window only comes forward), or null when
 * this kind of record cannot be opened yet.
 */
const RECORDS = {
    member: (id) => ({ page: 'members', target: { membershipId: id } }),
    event: (id) => ({ page: 'events', target: { eventId: id } }),
};
const PAGES = {
    volunteer: 'volunteers', activity: 'activities', assembly: 'assemblies', resolution: 'assemblies',
    transaction: 'fiscal', budget_line: 'budget', certificate: 'certificates', inventory_item: 'inventory',
};

export function suiteLinkDestination(link) {
    if (!link || typeof link.type !== 'string') return null;
    if (link.type === 'home') return { page: null, target: null };
    if (RECORDS[link.type]) return RECORDS[link.type](link.id);
    if (PAGES[link.type]) return { page: PAGES[link.type], target: null };
    return null;
}
