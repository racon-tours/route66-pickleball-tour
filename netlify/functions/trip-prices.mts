import type { Config } from "@netlify/functions";
import { fromPrices, UUID } from "../lib/trip-prices.mts";

/**
 * GET /api/trip-prices?u=<uuid>,<uuid>…  →  { prices: { "<uuid>": 8295 | null, … } }
 * Read by the home page to show "from $X pp" beside each Book button. Prices come live from WeTravel
 * (lib/trip-prices.mts); the CDN keeps an answer for 10 minutes so WeTravel is read a few times an hour at most.
 */
export default async (req: Request) => {
  const u = [...new Set((new URL(req.url).searchParams.get("u") || "").split(",").map((s) => s.trim()).filter((s) => UUID.test(s)))].slice(0, 20);
  if (!u.length) return Response.json({ prices: {} }, { status: 400 });
  const prices = await fromPrices(u);
  const any = Object.values(prices).some((p) => p !== null);
  return Response.json({ prices }, {
    headers: any
      ? { "Cache-Control": "public, max-age=300", "Netlify-CDN-Cache-Control": "public, durable, s-maxage=600, stale-while-revalidate=3600" }
      : { "Cache-Control": "no-store" },   // WeTravel unreachable: don't keep the empty answer
  });
};

export const config: Config = { path: "/api/trip-prices", method: "GET" };
