/**
 * Minimal Cloudflare Worker entrypoint for SINX PHOTO.
 *
 * All HTML, CSS, JS, and photos are served directly as free, unlimited
 * Cloudflare Static Assets (this Worker is NEVER invoked for them).
 * Only `/assets/videos/*` routes here so iOS Safari receives proper
 * HTTP 206 Partial Content / Accept-Ranges byte-range responses for MP4 playback.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/assets/videos/")) {
      return env.ASSETS.fetch(request);
    }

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
  },
};
