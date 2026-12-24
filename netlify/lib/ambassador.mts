import { leaderHookKey } from "./rally-code.mts";
import { SITE } from "./clubs.mts";

/** Signed Approve links for ambassador applications (Mike, 24 Dec 2026). The key is derived from LEADER_HOOK_KEY, so no
 *  new secret is needed. Anyone holding the link can approve that one application: it goes only to Mike and his board. */
async function sig(id: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`ambassador-approve:${leaderHookKey()}`),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(id)));
  return [...b].slice(0, 20).map((x) => x.toString(16).padStart(2, "0")).join("");
}
export async function approveUrl(id: string): Promise<string> {
  return leaderHookKey().length >= 16 ? `${SITE}/api/ambassador-approve?id=${encodeURIComponent(id)}&k=${await sig(id)}` : "";
}
export async function approveOk(id: string, k: string): Promise<boolean> {
  if (leaderHookKey().length < 16 || !id || k.length !== 40) return false;
  const want = await sig(id);
  let d = 0;
  for (let i = 0; i < 40; i++) d |= want.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
