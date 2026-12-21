/**
 * Suite deep links (contract §3.2): associago://open/<type>/<id>, plus associago://open alone ("home": just bring
 * AssociaGo up). The handler only navigates. Types come from the closed vocabulary of the suite contract, the id
 * must match ^[A-Za-z0-9-]{1,64}$, and query strings or fragments are never used. Anything else is rejected.
 */
export const SCHEME = "associago";
const TYPES = new Set(["person", "organization", "member", "volunteer", "donor", "sponsor", "transaction", "restricted_fund",
    "funding_source", "grant_call", "application", "budget_line", "resolution", "assembly", "document", "certificate",
    "inventory_item", "event", "activity"]);
const ID = /^[A-Za-z0-9-]{1,64}$/;

export function parseDeepLink(raw) {
    if (typeof raw !== "string" || raw.length > 256) return null;
    let url;
    try { url = new URL(raw); } catch { return null; }
    if (url.protocol !== `${SCHEME}:` || url.hostname !== "open" || url.username || url.password || url.port) return null;
    if (url.pathname === "" || url.pathname === "/") return { type: "home", id: null };
    const parts = url.pathname.split("/");
    if (parts.length !== 3 || parts[0] !== "") return null;
    const [, type, id] = parts;
    if (!TYPES.has(type) || !ID.test(id)) return null;
    return { type, id };
}

/** The first argument that looks like a suite link (Linux and Windows pass it on the command line). */
export function findDeepLink(argv) {
    return (Array.isArray(argv) ? argv : []).find((arg) => typeof arg === "string" && arg.toLowerCase().startsWith(`${SCHEME}:`)) ?? null;
}
