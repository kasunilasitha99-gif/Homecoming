const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const validId = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const validShortId = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{10,16}$/.test(s);
async function digest(text) { const out = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return Array.from(new Uint8Array(out), n => n.toString(16).padStart(2, "0")).join(""); }
async function body(request) { try { return await request.json(); } catch { return null; } }
async function ensureInviteLinks(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS invitation_links (short_id TEXT PRIMARY KEY NOT NULL, invite_id TEXT NOT NULL, invite_data TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS invitation_links_by_invite ON invitation_links(invite_id)").run();
}
function newShortId() {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (!env.DB) return json({ error: "Invitation storage is not configured." }, 503);
      try {
        if (request.method === "POST" && url.pathname === "/api/create") {
          const data = await body(request);
          if (!validId(data?.inviteId) || typeof data?.invite !== "string" || data.invite.length > 24000 || data?.inviteId !== await digest(data.invite) || typeof data?.token !== "string" || data.token.length < 32 || data.token.length > 160) return json({ error: "Invalid invitation data." }, 400);
          await ensureInviteLinks(env);
          const tokenHash = await digest(data.token);
          const old = await env.DB.prepare("SELECT token_hash FROM invitation_owners WHERE invite_id = ?").bind(data.inviteId).first();
          if (old && old.token_hash !== tokenHash) return json({ error: "This invitation already has a different editor link." }, 409);
          await env.DB.prepare("INSERT OR IGNORE INTO invitation_owners (invite_id, token_hash) VALUES (?, ?)").bind(data.inviteId, tokenHash).run();
          let shortId = "";
          for (let i = 0; i < 4 && !shortId; i++) {
            const candidate = newShortId();
            try {
              await env.DB.prepare("INSERT INTO invitation_links (short_id, invite_id, invite_data) VALUES (?, ?, ?)").bind(candidate, data.inviteId, data.invite).run();
              shortId = candidate;
            } catch (error) {
              const collision = await env.DB.prepare("SELECT short_id FROM invitation_links WHERE short_id = ?").bind(candidate).first();
              if (!collision) throw error;
            }
          }
          if (!shortId) return json({ error: "Could not create a short invitation link. Please try again." }, 503);
          return json({ ok: true, shortId, inviteId: data.inviteId }, 201);
        }
        if (request.method === "GET" && url.pathname === "/api/invitation") {
          const shortId = url.searchParams.get("id");
          if (!validShortId(shortId)) return json({ error: "Invalid invitation link." }, 400);
          await ensureInviteLinks(env);
          const row = await env.DB.prepare("SELECT invite_id, invite_data FROM invitation_links WHERE short_id = ?").bind(shortId).first();
          if (!row) return json({ error: "This invitation link was not found." }, 404);
          return json({ inviteId: row.invite_id, invite: row.invite_data });
        }
        if (request.method === "POST" && url.pathname === "/api/register") {
          const data = await body(request);
          if (!validId(data?.inviteId) || typeof data?.token !== "string" || data.token.length < 32 || data.token.length > 160) return json({ error: "Invalid editor registration." }, 400);
          const tokenHash = await digest(data.token);
          const old = await env.DB.prepare("SELECT token_hash FROM invitation_owners WHERE invite_id = ?").bind(data.inviteId).first();
          if (old && old.token_hash !== tokenHash) return json({ error: "This invitation already has a different editor link." }, 409);
          await env.DB.prepare("INSERT OR IGNORE INTO invitation_owners (invite_id, token_hash) VALUES (?, ?)").bind(data.inviteId, tokenHash).run();
          return json({ ok: true });
        }
        if (request.method === "POST" && url.pathname === "/api/view") {
          const data = await body(request);
          if (!validId(data?.inviteId) || typeof data?.sessionId !== "string" || !/^[a-f0-9]{48}$/.test(data.sessionId)) return json({ error: "Invalid view record." }, 400);
          await env.DB.prepare("INSERT OR IGNORE INTO invitation_views (invite_id, session_id) VALUES (?, ?)").bind(data.inviteId, data.sessionId).run();
          return json({ ok: true }, 201);
        }
        if (request.method === "POST" && url.pathname === "/api/rsvp") {
          const data = await body(request);
          const name = String(data?.name || "").trim();
          const message = String(data?.message || "").trim();
          const guestCount = Number(data?.guestCount);
          if (!validId(data?.inviteId) || !name || name.length > 120 || typeof data?.attending !== "boolean" || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20 || message.length > 500) return json({ error: "Please check your RSVP details." }, 400);
          await env.DB.prepare("INSERT INTO invitation_rsvps (invite_id, guest_name, attending, guest_count, message) VALUES (?, ?, ?, ?, ?)").bind(data.inviteId, name, data.attending ? 1 : 0, guestCount, message).run();
          return json({ ok: true }, 201);
        }
        if (request.method === "GET" && url.pathname === "/api/dashboard") {
          const inviteId = url.searchParams.get("inviteId");
          const token = url.searchParams.get("token") || "";
          if (!validId(inviteId) || token.length < 32 || token.length > 160) return json({ error: "Invalid editor access." }, 400);
          const tokenHash = await digest(token);
          const owner = await env.DB.prepare("SELECT invite_id FROM invitation_owners WHERE invite_id = ? AND token_hash = ?").bind(inviteId, tokenHash).first();
          if (!owner) return json({ error: "Open the dashboard using your private editor link." }, 403);
          const scope = "invite_id IN (SELECT invite_id FROM invitation_owners WHERE token_hash = ?)";
          const views = await env.DB.prepare("SELECT COUNT(*) AS total FROM invitation_views WHERE " + scope).bind(tokenHash).first();
          const attending = await env.DB.prepare("SELECT COUNT(*) AS total FROM invitation_rsvps WHERE attending = 1 AND " + scope).bind(tokenHash).first();
          const declined = await env.DB.prepare("SELECT COUNT(*) AS total FROM invitation_rsvps WHERE attending = 0 AND " + scope).bind(tokenHash).first();
          const responses = await env.DB.prepare("SELECT guest_name, attending, guest_count, message, created_at FROM invitation_rsvps WHERE " + scope + " ORDER BY id DESC LIMIT 100").bind(tokenHash).all();
          return json({ views: views.total, attending: attending.total, declined: declined.total, responses: responses.results || [] });
        }
        return json({ error: "Not found." }, 404);
      } catch (error) {
        return json({ error: "The invitation data could not be saved right now." }, 500);
      }
    }
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/index.html")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  }
};
