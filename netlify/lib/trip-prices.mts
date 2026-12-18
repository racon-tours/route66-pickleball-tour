/**
 * "From $X pp" beside each Book button on the home page (Mike, 18 Dec 2026: "is there a way we can display the
 * 'from $x pp' price next to each button on the r66 homepage?").
 *
 * WeTravel is the only price source (Mike, 10 and 14 Dec 2026), so nothing here holds a price. Each departure's trip is
 * read from the same public JSON WeTravel's own checkout reads on book.pickle.tours (no key needed):
 *   GET /v1/bookings/trips/<uuid>           packages (price per traveler, in cents) and seasonal adjustments
 *   GET /v2/bookings/trips/<uuid>/overview  the dates still on sale
 * The "from" price is the lowest package a traveler can pick. On a one-time trip WeTravel's package prices already
 * carry the trip's adjustment (checked 18 Dec 2026: Mar 23 E reads $6,495 / $8,995 / $6,295, same as its checkout).
 * On a recurring trip (Mar 14 W and Aug 8 W could not be switched to one-time) the adjustment is applied per date, as
 * WeTravel's checkout does once a date is picked (Mar 14 W: $8,495 base, $6,495 after the -$2,000 March adjustment).
 * Anything unexpected (other organizer, not public, nothing on sale, an adjustment type we don't know, an odd number)
 * gives null, and the page then shows no price for that row.
 */
const WT = "https://book.pickle.tours";
const ORG = 2730022;                         // Pickle Dot Tours on WeTravel
export const UUID = /^\d{10}$/;

const getJson = async (path: string): Promise<any> => {
  const r = await fetch(WT + path, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${path} answered ${r.status}`);
  return r.json();
};

/** Lowest per-person price in whole dollars for one trip, or null. */
export async function fromPrice(uuid: string): Promise<number | null> {
  if (!UUID.test(uuid)) return null;
  const [t, o] = await Promise.all([getJson(`/v1/bookings/trips/${uuid}`), getJson(`/v2/bookings/trips/${uuid}/overview`)]);
  if (t?.organizer_id !== ORG || t.deactivated || t.archived || t.listing_status !== "public") return null;
  const cents = (t.options || [])
    .filter((x: any) => x?.type === "package" && !x.hidden_from_travelers && Number.isFinite(x.price) && x.price > 0)
    .map((x: any) => x.price as number);
  const dates: string[] = (o?.available || []).filter((d: any) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)));
  if (!cents.length || !dates.length) return null;
  let base = Math.min(...cents);
  if (t.recurring) {
    const adj = t.seasonal_adjustments || [];
    if (adj.some((a: any) => a?.type !== "amount" || !Number.isFinite(a.amount) || ![1, -1].includes(a.price_change))) return null;
    base = Math.min(...dates.map((d) => base + adj
      .filter((a: any) => String(a.start_date) <= d && d <= String(a.end_date))
      .reduce((s: number, a: any) => s + a.price_change * a.amount, 0)));
  }
  const dollars = Math.round(base / 100);
  return dollars >= 1000 && dollars <= 50000 ? dollars : null;
}

/** Prices for several trips; a trip that can't be read is null. */
export async function fromPrices(uuids: string[]): Promise<Record<string, number | null>> {
  const out: Record<string, number | null> = {};
  await Promise.all(uuids.map(async (u) => { out[u] = await fromPrice(u).catch(() => null); }));
  return out;
}
