/**
 * Cloudflare Worker entrypoint for SINX PHOTO.
 *
 * - All HTML, CSS, JS, and photos are served directly as free, unlimited
 *   Cloudflare Static Assets (this Worker is NEVER invoked for them).
 * - `/api/contact` sends booking & gallery selection emails directly via
 *   Cloudflare Email Service (`env.EMAIL`) to `sinx.photo@gmail.com`.
 * - `/assets/videos/*` serves proper HTTP 206 Partial Content / Accept-Ranges
 *   byte-range responses so iOS Safari plays inline MP4 videos smoothly.
 */

const RECIPIENT_EMAIL = "sinx.photo@gmail.com";
const SENDER_EMAIL = "noreply@sinxphoto.com";
const SENDER_NAME = "SINX PHOTO Website";
const ALLOWED_ORIGINS = new Set([
  "https://sinxphoto.com",
  "https://www.sinxphoto.com",
  "https://sinxphoto.sinx-photo.workers.dev",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
]);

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

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handleContact(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ success: false, error: "Method Not Allowed" }, 405);
  }

  const origin = request.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin) && !origin.endsWith(".sinx-photo.workers.dev")) {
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") {
      return handleContact(request, env);
    }
    if (url.pathname.startsWith("/assets/videos/")) {
      return handleVideoRange(request, env, url);
    }
    return env.ASSETS.fetch(request);
  },
};
