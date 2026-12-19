/**
 * Cloudflare Worker entrypoint for SINX PHOTO.
 *
 * - All public HTML, CSS, JS, and bundled photos are served directly as free,
 *   unlimited Cloudflare Static Assets (this Worker is NEVER invoked for them).
 * - `/api/site-data` serves live CMS overrides stored in R2 (`site-data.json`).
 * - `/api/admin/*` provides password-protected (HMAC-SHA256 HttpOnly cookie)
 *   endpoints for uploading optimized photos/videos to R2 (`sinx-media`) and
 *   saving portfolio/content updates without touching GitHub or code.
 * - `/api/contact` sends booking & client selection emails directly via
 *   Cloudflare Email Service (`env.EMAIL`) to `sinx.photo@gmail.com`.
 * - `/assets/videos/*` serves HTTP 206 Partial Content / Accept-Ranges
 *   byte-range responses so iOS Safari plays inline MP4 videos smoothly.
 */

const RECIPIENT_EMAIL = "sinx.photo@gmail.com";
const SENDER_EMAIL = "noreply@sinxphoto.com";
const SENDER_NAME = "SINX PHOTO Website";
const MEDIA_ORIGIN = "/media";
const SITE_DATA_KEY = "site-data.json";
const ADMIN_COOKIE_NAME = "sinx_admin";
const ADMIN_PERSISTENT_TTL_SEC = 30 * 24 * 60 * 60; // 30 days when "Remember me" is checked
const ADMIN_TEMP_TTL_SEC = 12 * 60 * 60; // 12 hours max cap for non-remembered session cookie
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB per file
const MAX_JSON_BYTES = 5 * 1024 * 1024; // 5 MB site-data.json

const ALLOWED_ORIGINS = new Set([
  "https://sinxphoto.com",
  "https://www.sinxphoto.com",
  "https://sinxphoto.sinx-photo.workers.dev",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
]);

const ALLOWED_UPLOAD_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "video/mp4",
]);

const SAFE_MEDIA_KEY_RE = /^(photos|videos)\/[a-z0-9][a-z0-9._/-]{1,160}\.(webp|jpg|jpeg|png|mp4)$/i;

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanField(val, maxLen = 400) {
  return String(val || "").replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

function isValidEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(val || "").trim());
}

function isAllowedOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    if (origin === new URL(request.url).origin) return true;
  } catch {
    // ignore
  }
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (origin.endsWith(".sinx-photo.workers.dev")) return true;
  return false;
}

function isSafeMediaKey(key) {
  if (typeof key !== "string" || key.includes("..") || key.includes("//")) return false;
  return SAFE_MEDIA_KEY_RE.test(key);
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

/* ==========================================================================
   Admin Session Crypto (Web Crypto HMAC-SHA256 + Constant-Time Compare)
   ========================================================================== */

const encoder = new TextEncoder();

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(String(text || "")));
  return toHex(digest);
}

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(`sinx-admin-v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toHex(sig);
}

function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return "";
}

async function getAdminSession(request, env) {
  const secret = env && env.ADMIN_PASSWORD ? String(env.ADMIN_PASSWORD).trim() : "";
  if (!secret) return { authenticated: false, remember: false };
  const token = getCookie(request, ADMIN_COOKIE_NAME);
  if (!token) return { authenticated: false, remember: false };
  const parts = token.split(".");
  if (parts.length !== 3) return { authenticated: false, remember: false };
  const [mode, expStr, sig] = parts;
  if (mode !== "p" && mode !== "s") return { authenticated: false, remember: false };
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp < Date.now()) return { authenticated: false, remember: false };
  const expected = await hmacSign(secret, `session-v2:${mode}:${expStr}`);
  if (!timingSafeEqualHex(sig, expected)) return { authenticated: false, remember: false };
  return { authenticated: true, remember: mode === "p" };
}

async function verifyAdminSession(request, env) {
  const session = await getAdminSession(request, env);
  return session.authenticated;
}

async function buildAdminCookie(request, env, remember = false) {
  const secret = String(env.ADMIN_PASSWORD || "").trim();
  const mode = remember ? "p" : "s";
  const ttlSec = remember ? ADMIN_PERSISTENT_TTL_SEC : ADMIN_TEMP_TTL_SEC;
  const exp = String(Date.now() + ttlSec * 1000);
  const sig = await hmacSign(secret, `session-v2:${mode}:${exp}`);
  const isHttps = new URL(request.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  const maxAgePart = remember ? `; Max-Age=${ttlSec}` : "";
  return `${ADMIN_COOKIE_NAME}=${mode}.${exp}.${sig}; Path=/; HttpOnly; SameSite=Strict${maxAgePart}${secureFlag}`;
}

function clearAdminCookie(request) {
  const isHttps = new URL(request.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag}`;
}

/* ==========================================================================
   Public Live CMS Endpoint (`/api/site-data`)
   ========================================================================== */

async function handlePublicSiteData(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "Method Not Allowed" }, 405);
  }
  if (!env || !env.MEDIA) {
    return jsonResponse(
      { data: null },
      200,
      { "Cache-Control": "public, max-age=15, must-revalidate" },
    );
  }
  try {
    const obj = await env.MEDIA.get(SITE_DATA_KEY);
    if (!obj) {
      return jsonResponse(
        { data: null },
        200,
        { "Cache-Control": "public, max-age=15, must-revalidate" },
      );
    }
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=15, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    };
    if (obj.httpEtag) headers.ETag = obj.httpEtag;
    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }
    return new Response(obj.body, { status: 200, headers });
  } catch (err) {
    console.error("Failed reading site-data.json from R2:", err);
    return jsonResponse(
      { data: null },
      200,
      { "Cache-Control": "no-store" },
    );
  }
}

/* ==========================================================================
   Admin Studio API (`/api/admin/*`)
   ========================================================================== */

async function computeR2Usage(env) {
  if (!env || !env.MEDIA) return { files: 0, bytes: 0, limitBytes: 10 * 1024 * 1024 * 1024 };
  let files = 0;
  let bytes = 0;
  let cursor;
  let pages = 0;
  try {
    do {
      const list = await env.MEDIA.list({ limit: 1000, cursor });
      for (const obj of list.objects || []) {
        if (obj.key === SITE_DATA_KEY) continue;
        files += 1;
        bytes += obj.size || 0;
      }
      cursor = list.truncated ? list.cursor : undefined;
      pages += 1;
    } while (cursor && pages < 20);
  } catch (err) {
    console.error("R2 usage list failed:", err);
  }
  return { files, bytes, limitBytes: 10 * 1024 * 1024 * 1024 };
}

async function handleAdmin(request, env, url) {
  const path = url.pathname;

  if (path === "/api/admin/status" && request.method === "GET") {
    const configured = Boolean(env && env.ADMIN_PASSWORD && String(env.ADMIN_PASSWORD).trim());
    const r2Ready = Boolean(env && env.MEDIA);
    const session = configured ? await getAdminSession(request, env) : { authenticated: false, remember: false };
    return jsonResponse({
      configured,
      r2Ready,
      authenticated: session.authenticated,
      remember: session.remember,
      mediaOrigin: MEDIA_ORIGIN,
    });
  }

  if (!isAllowedOrigin(request)) {
    return jsonResponse({ success: false, error: "Forbidden origin" }, 403);
  }

  if (path === "/api/admin/login" && request.method === "POST") {
    const configuredPassword = env && env.ADMIN_PASSWORD ? String(env.ADMIN_PASSWORD).trim() : "";
    if (!configuredPassword) {
      return jsonResponse(
        {
          success: false,
          code: "ADMIN_NOT_CONFIGURED",
          error: "ADMIN_PASSWORD chưa được thiết lập trên Cloudflare.",
        },
        503,
      );
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: "Invalid JSON" }, 400);
    }
    const candidate = String((body && body.password) || "").trim();
    const remember = Boolean(body && body.remember);
    const [hashA, hashB] = await Promise.all([sha256Hex(candidate), sha256Hex(configuredPassword)]);
    if (!candidate || !timingSafeEqualHex(hashA, hashB)) {
      return jsonResponse({ success: false, error: "Mật khẩu không đúng." }, 401);
    }
    const cookie = await buildAdminCookie(request, env, remember);
    return jsonResponse({ success: true, remember }, 200, { "Set-Cookie": cookie });
  }

  if (path === "/api/admin/logout" && request.method === "POST") {
    return jsonResponse({ success: true }, 200, { "Set-Cookie": clearAdminCookie(request) });
  }

  // All endpoints below require authenticated admin session
  const authed = await verifyAdminSession(request, env);
  if (!authed) {
    return jsonResponse({ success: false, error: "Unauthorized" }, 401);
  }

  if (!env || !env.MEDIA) {
    return jsonResponse({ success: false, error: "R2 bucket MEDIA is not bound" }, 503);
  }

  if (path === "/api/admin/data" && request.method === "GET") {
    const [obj, usage] = await Promise.all([env.MEDIA.get(SITE_DATA_KEY), computeR2Usage(env)]);
    let saved = null;
    if (obj) {
      try {
        saved = await obj.json();
      } catch {
        saved = null;
      }
    }
    return jsonResponse({
      success: true,
      data: saved && saved.data ? saved.data : saved,
      updatedAt: saved && saved.updatedAt ? saved.updatedAt : null,
      mediaOrigin: MEDIA_ORIGIN,
      usage,
    });
  }

  if (path === "/api/admin/data" && request.method === "PUT") {
    const rawText = await request.text();
    if (rawText.length > MAX_JSON_BYTES) {
      return jsonResponse({ success: false, error: "Payload too large" }, 413);
    }
    let body;
    try {
      body = JSON.parse(rawText);
    } catch {
      return jsonResponse({ success: false, error: "Invalid JSON" }, 400);
    }
    const dataObj = body && typeof body.data === "object" && body.data !== null ? body.data : body;
    if (!dataObj || typeof dataObj !== "object" || Array.isArray(dataObj)) {
      return jsonResponse({ success: false, error: "Invalid site data structure" }, 400);
    }
    const updatedAt = new Date().toISOString();
    const wrapped = { version: 1, updatedAt, data: dataObj };
    await env.MEDIA.put(SITE_DATA_KEY, JSON.stringify(wrapped), {
      httpMetadata: {
        contentType: "application/json; charset=utf-8",
        cacheControl: "public, max-age=15, must-revalidate",
      },
    });
    return jsonResponse({ success: true, updatedAt });
  }

  if (path === "/api/admin/upload" && request.method === "POST") {
    const key = (url.searchParams.get("key") || "").trim();
    if (!isSafeMediaKey(key)) {
      return jsonResponse({ success: false, error: "Invalid media file key" }, 400);
    }
    const rawCt = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_UPLOAD_TYPES.has(rawCt)) {
      return jsonResponse({ success: false, error: "Unsupported media type" }, 415);
    }
    const contentLength = Number.parseInt(request.headers.get("Content-Length") || "0", 10);
    if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ success: false, error: "File exceeds 25 MB limit" }, 413);
    }
    const buf = await request.arrayBuffer();
    if (!buf.byteLength) {
      return jsonResponse({ success: false, error: "Empty file" }, 400);
    }
    if (buf.byteLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ success: false, error: "File exceeds 25 MB limit" }, 413);
    }
    await env.MEDIA.put(key, buf, {
      httpMetadata: {
        contentType: rawCt,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });
    return jsonResponse({
      success: true,
      key,
      bytes: buf.byteLength,
      url: `${MEDIA_ORIGIN}/${key}`,
    });
  }

  if (path === "/api/admin/delete-media" && request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: "Invalid JSON" }, 400);
    }
    const keys = Array.isArray(body && body.keys) ? body.keys.filter(isSafeMediaKey).slice(0, 100) : [];
    if (!keys.length) {
      return jsonResponse({ success: true, deleted: 0 });
    }
    await env.MEDIA.delete(keys);
    return jsonResponse({ success: true, deleted: keys.length });
  }

  return jsonResponse({ success: false, error: "Not Found" }, 404);
}

/* ==========================================================================
   Direct Email Contact Endpoint (`/api/contact`)
   ========================================================================== */

async function handleContact(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ success: false, error: "Method Not Allowed" }, 405);
  }

  if (!isAllowedOrigin(request)) {
    return jsonResponse({ success: false, error: "Forbidden origin" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ success: false, error: "Invalid JSON payload" }, 400);
  }

  // Silently accept honeypot bot submissions
  if (body && String(body._honey || "").trim() !== "") {
    return jsonResponse({ success: true, provider: "cloudflare" });
  }

  if (!env || !env.EMAIL || typeof env.EMAIL.send !== "function") {
    return jsonResponse(
      { success: false, code: "E_EMAIL_BINDING_MISSING", error: "Email binding is not configured" },
      503,
    );
  }

  const kind = cleanField(body.kind || "inquiry", 32);
  let subject = "";
  let replyTo;
  let rows = [];
  let messageBlock = "";

  if (kind === "client-selection") {
    const couple = cleanField(body.couple, 160);
    const code = cleanField(body.code, 64);
    const selected = Array.isArray(body.selected)
      ? body.selected.map((s) => cleanField(s, 80)).filter(Boolean).slice(0, 300)
      : [];
    if (!couple || !selected.length) {
      return jsonResponse({ success: false, error: "Missing couple or selected photos" }, 400);
    }
    subject = `[SINX PHOTO] Danh sách chọn ảnh — ${couple}${code ? ` (${code})` : ""}`;
    rows = [
      ["Cặp đôi / Couple", couple],
      ["Mã album / Code", code || "—"],
      ["Số lượng / Count", String(selected.length)],
    ];
    messageBlock = selected.join(", ");
  } else {
    const names = cleanField(body.names, 160);
    const email = cleanField(body.email, 160);
    const phone = cleanField(body.phone, 80) || "—";
    const date = cleanField(body.date, 80) || "—";
    const service = cleanField(body.service, 100) || "—";
    const msg = cleanField(body.message, 4000);

    if (!names || !isValidEmail(email) || !msg) {
      return jsonResponse({ success: false, error: "Please fill in name, valid email, and message" }, 400);
    }

    replyTo = email;
    subject = `[SINX PHOTO] Yêu cầu tư vấn từ ${names} — ${service}`;
    rows = [
      ["Tên hai bạn / Names", names],
      ["Email", email],
      ["WhatsApp / SĐT / Zalo", phone],
      ["Ngày dự kiến / Proposed Date", date],
      ["Dịch vụ / Service", service],
    ];
    messageBlock = msg;
  }

  const textLines = [
    "SINX PHOTO — NEW WEBSITE MESSAGE",
    "================================",
    ...rows.map(([label, val]) => `${label}: ${val}`),
    "",
    kind === "client-selection" ? "Ảnh đã chọn / Selected Photos:" : "Câu chuyện / Message:",
    messageBlock,
    "",
    "— Sent directly from https://sinxphoto.com",
  ];

  const tableRowsHtml = rows
    .map(
      ([label, val]) =>
        `<tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e7e4dc;color:#626b5e;font-size:13px;width:210px;vertical-align:top;">${escHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e7e4dc;color:#2c2f29;font-size:14px;font-weight:500;">${escHtml(val)}</td>
        </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f2ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2c2f29;">
    <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e4e0d6;">
      <div style="background:#364234;color:#f5f3ee;padding:22px 26px;">
        <div style="font-size:15px;letter-spacing:0.24em;font-weight:700;">SINX PHOTO</div>
        <div style="font-size:11px;letter-spacing:0.18em;opacity:0.78;margin-top:4px;">SAIGON · NEW INQUIRY FROM SINXPHOTO.COM</div>
      </div>
      <div style="padding:22px 26px;">
        <table style="width:100%;border-collapse:collapse;">
          ${tableRowsHtml}
        </table>
        <div style="margin-top:20px;padding:16px 18px;background:#f7f5f0;border-left:3px solid #364234;">
          <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#626b5e;margin-bottom:8px;">
            ${kind === "client-selection" ? "Selected Photos" : "Message / Vision"}
          </div>
          <div style="font-size:14px;line-height:1.65;color:#2c2f29;white-space:pre-wrap;">${escHtml(messageBlock)}</div>
        </div>
        ${
          replyTo
            ? `<p style="margin:18px 0 0;font-size:12px;color:#626b5e;">Bấm <strong>Reply / Trả lời</strong> trực tiếp trong Gmail để phản hồi cho khách hàng (${escHtml(replyTo)}).</p>`
            : ""
        }
      </div>
    </div>
  </body>
</html>`;

  const payload = {
    from: { email: SENDER_EMAIL, name: SENDER_NAME },
    to: RECIPIENT_EMAIL,
    subject,
    html,
    text: textLines.join("\n"),
  };
  if (replyTo) {
    payload.replyTo = replyTo;
  }

  try {
    const result = await env.EMAIL.send(payload);
    return jsonResponse({
      success: true,
      provider: "cloudflare",
      messageId: result && result.messageId ? result.messageId : undefined,
    });
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "E_SEND_FAILED";
    const message = err instanceof Error ? err.message : String(err);
    console.error("Cloudflare Email send failed:", code, message);
    return jsonResponse({ success: false, code, error: message }, 503);
  }
}

/* ==========================================================================
   iOS Safari MP4 Byte-Range Support (`/assets/videos/*`)
   ========================================================================== */

async function handleVideoRange(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const assetRes = await env.ASSETS.fetch(new Request(url.toString(), { method: "GET" }));
  if (!assetRes.ok) {
    return assetRes;
  }

  const data = await assetRes.arrayBuffer();
  const total = data.byteLength;
  const headers = new Headers();
  headers.set("Content-Type", assetRes.headers.get("Content-Type") || "video/mp4");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");

  const etag = assetRes.headers.get("ETag");
  if (etag) headers.set("ETag", etag);

  if (request.method === "HEAD") {
    headers.set("Content-Length", String(total));
    return new Response(null, { status: 200, headers });
  }

  const rangeHeader = request.headers.get("Range");
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const firstRange = rangeHeader.slice(6).split(",")[0].trim();
    const [startStr, endStr] = firstRange.split("-");
    let start;
    let end;

    if (startStr === "" && endStr !== "") {
      const suffix = Number.parseInt(endStr, 10);
      if (!Number.isFinite(suffix) || suffix <= 0) {
        headers.set("Content-Range", `bytes */${total}`);
        return new Response(null, { status: 416, headers });
      }
      start = Math.max(total - suffix, 0);
      end = total - 1;
    } else {
      start = Number.parseInt(startStr, 10);
      end = endStr ? Number.parseInt(endStr, 10) : total - 1;
    }

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start >= total ||
      end < start
    ) {
      headers.set("Content-Range", `bytes */${total}`);
      return new Response(null, { status: 416, headers });
    }

    end = Math.min(end, total - 1);
    const chunk = data.slice(start, end + 1);
    headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
    headers.set("Content-Length", String(chunk.byteLength));
    return new Response(chunk, { status: 206, headers });
  }

  headers.set("Content-Length", String(total));
  return new Response(data, { status: 200, headers });
}

/* ==========================================================================
   Same-Origin R2 Media Delivery (`/media/photos/*`, `/media/videos/*`)
   ========================================================================== */

function guessMediaContentType(key) {
  const lower = key.toLowerCase();
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".mp4")) return "video/mp4";
  return "application/octet-stream";
}

async function handleR2Media(request, env, url, ctx) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }
  if (!env || !env.MEDIA) {
    return new Response("Media storage unavailable", { status: 503 });
  }

  let key;
  try {
    key = decodeURIComponent(url.pathname.slice("/media/".length));
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  if (!isSafeMediaKey(key)) {
    return new Response("Not Found", { status: 404 });
  }

  const rangeHeader = request.headers.get("Range");
  const edgeCache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(url.toString(), { method: "GET" });

  if (edgeCache && request.method === "GET" && !rangeHeader) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) return cached;
  }

  const getOpts = {};
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    getOpts.range = request.headers;
  }

  const obj = await env.MEDIA.get(key, Object.keys(getOpts).length ? getOpts : undefined);
  if (!obj) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const headers = new Headers();
  const contentType = (obj.httpMetadata && obj.httpMetadata.contentType) || guessMediaContentType(key);
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");
  if (obj.httpEtag) {
    headers.set("ETag", obj.httpEtag);
    if (!rangeHeader && request.headers.get("If-None-Match") === obj.httpEtag) {
      return new Response(null, { status: 304, headers });
    }
  }

  if (request.method === "HEAD") {
    if (typeof obj.size === "number") headers.set("Content-Length", String(obj.size));
    return new Response(null, { status: 200, headers });
  }

  let status = 200;
  if (rangeHeader && obj.range && typeof obj.size === "number") {
    let start = 0;
    let len = obj.size;
    if (typeof obj.range.suffix === "number") {
      len = Math.min(obj.size, Math.max(0, obj.range.suffix));
      start = Math.max(0, obj.size - len);
    } else {
      start = typeof obj.range.offset === "number" ? obj.range.offset : 0;
      len = typeof obj.range.length === "number" ? obj.range.length : Math.max(0, obj.size - start);
    }
    const end = Math.max(start, start + len - 1);
    headers.set("Content-Range", `bytes ${start}-${end}/${obj.size}`);
    headers.set("Content-Length", String(len));
    status = 206;
  } else if (typeof obj.size === "number") {
    headers.set("Content-Length", String(obj.size));
  }

  const res = new Response(obj.body, { status, headers });
  if (edgeCache && status === 200 && !rangeHeader) {
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(edgeCache.put(cacheKey, res.clone()));
    } else {
      await edgeCache.put(cacheKey, res.clone());
    }
  }
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/about-me" || url.pathname === "/about-me/" || url.pathname === "/about-me/index.html") {
      return Response.redirect(new URL(`/about-us/${url.search}`, url), 301);
    }
    if (url.pathname === "/api/site-data") {
      return handlePublicSiteData(request, env);
    }
    if (url.pathname.startsWith("/api/admin/")) {
      return handleAdmin(request, env, url);
    }
    if (url.pathname === "/api/contact") {
      return handleContact(request, env);
    }
    if (url.pathname.startsWith("/media/")) {
      return handleR2Media(request, env, url, ctx);
    }
    if (url.pathname.startsWith("/assets/photos/") || url.pathname.startsWith("/assets/videos/")) {
      const rewritten = new URL(url.toString());
      rewritten.pathname = "/media/" + url.pathname.slice("/assets/".length);
      return handleR2Media(request, env, rewritten, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
