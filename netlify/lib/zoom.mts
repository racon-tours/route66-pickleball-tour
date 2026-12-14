/** Zoom API for the site: Server-to-Server OAuth app "Pickle Dot Tours site" (1Password "Zoom Signup Embed API"),
 *  keys in Netlify env ZOOM_ACCOUNT_ID / ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET. Shared by webinar and webinar-test-cleanup. */
let token: { value: string; until: number } | null = null;

export async function zoomToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const id = Netlify.env.get("ZOOM_CLIENT_ID"), secret = Netlify.env.get("ZOOM_CLIENT_SECRET"), acct = Netlify.env.get("ZOOM_ACCOUNT_ID");
  if (!id || !secret || !acct) throw new Error("Zoom keys not set");
  const res = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(acct)}`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${id}:${secret}`) },
  });
  if (!res.ok) throw new Error(`Zoom token ${res.status} ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  token = { value: j.access_token, until: Date.now() + (j.expires_in - 120) * 1000 };
  return token.value;
}

export async function zoom(path: string, init: RequestInit = {}) {
  const res = await fetch("https://api.zoom.us/v2" + path, {
    ...init,
    headers: { Authorization: "Bearer " + (await zoomToken()), "Content-Type": "application/json" },
  });
  const text = await res.text();
  let body: any = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = { message: text }; }
  return { ok: res.ok, status: res.status, body };
}

