// Submits all URLs from sitemap.xml to the IndexNow API (Bing, Yahoo, DuckDuckGo,
// Microsoft Copilot / ChatGPT Search index, Yandex, Naver, Seznam, Yep).
// Usage: node scripts/ping-indexnow.js
const fs = require("fs");
const path = require("path");

const HOST = "sinxphoto.com";
const KEY = "8a4d2c9f1e7b45a6b30d9e8c7f21a5b4";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

async function main() {
  const xml = fs.readFileSync(path.join(__dirname, "..", "sitemap.xml"), "utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
  if (!urls.length) {
    console.error("No URLs found in sitemap.xml");
    process.exit(1);
  }

  const keyCheck = await fetch(KEY_LOCATION);
  const keyBody = (await keyCheck.text()).trim();
  if (!keyCheck.ok || keyBody !== KEY) {
    console.error(`IndexNow key verification failed at ${KEY_LOCATION} (status=${keyCheck.status})`);
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  };

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  console.log({
    endpoint: ENDPOINT,
    submittedUrls: urls.length,
    status: res.status,
    ok: res.status === 200 || res.status === 202,
    response: text.slice(0, 300),
  });
  if (res.status !== 200 && res.status !== 202) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
