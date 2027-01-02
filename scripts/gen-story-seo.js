// Regenerates:
// 1. STORY_SEO, BLOG_SEO & ROUTE_SEO_VI in worker.js (bilingual EN + VI SSR metadata & static <main> HTML)
// 2. Bilingual sitemap.xml (60 URLs = 30 EN + 30 VI with reciprocal xhtml:link hreflang annotations)
// 3. Unique og:title / og:description / og:url, reciprocal hreflang <link> tags, and rich static HTML inside <main id="main"> across all 13 public routes
// Usage: node scripts/gen-story-seo.js
const vm = require("vm");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(path.join(root, "js/config.js"), "utf8") +
    ';this.__C=(typeof SINX_CONFIG!=="undefined"?SINX_CONFIG:(typeof CONFIG!=="undefined"?CONFIG:Object.values(window)[0]));',
  ctx
);
const C = ctx.__C;

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const catNameEn = {
  wedding: "Wedding Day",
  couple: "Couple & Proposal",
  pre: "Pre-Wedding",
  film: "Analog Film",
};

const catNameVi = {
  wedding: "Phóng sự cưới",
  couple: "Cặp đôi & Cầu hôn",
  pre: "Pre-Wedding & Elopement",
  film: "Ảnh Film 35mm",
};

function trimMetaDesc(str, maxLen = 158) {
  const clean = String(str || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–—]+$/, "") + "…";
}

function resolvePhotoJpgUrl(photoKey) {
  const p = (C.photos && C.photos[photoKey]) || null;
  if (!p || !p.base) return "";
  const base = String(p.base).replace(/^\/assets\//, "/media/");
  if (base.startsWith("http://") || base.startsWith("https://")) return `${base}-1600.jpg`;
  return `https://sinxphoto.com${base.startsWith("/") ? base : "/" + base}-1600.jpg`;
}

function collectStorySeoImages(story, maxImages = 24) {
  const out = [];
  const seen = new Set();
  const setsById = new Map((story.sets || []).filter(Boolean).map((st) => [st.id, st]));
  const pushImg = (photoKey, setId, customEn, customVi) => {
    const url = resolvePhotoJpgUrl(photoKey);
    if (!url || seen.has(url)) return;
    seen.add(url);
    const setObj = setId ? setsById.get(setId) : null;
    const setEn = setObj ? setObj.en || "" : "";
    const setVi = setObj ? setObj.vi || setObj.en || "" : "";
    const en =
      customEn ||
      [story.en || story.vi, setEn, "SINX PHOTO"].filter(Boolean).join(" — ");
    const vi =
      customVi ||
      [story.vi || story.en, setVi, "SINX PHOTO"].filter(Boolean).join(" — ");
    out.push({ u: url.replace(/^https:\/\/sinxphoto\.com/, ""), en, vi });
  };
  if (story.img) pushImg(story.img, "", "", "");
  const list = Array.isArray(story.photos) ? story.photos : [];
  if (list.length) {
    const remaining = Math.max(0, maxImages - out.length);
    const step = list.length > remaining && remaining > 0 ? list.length / remaining : 1;
    for (let i = 0; out.length < maxImages && i < list.length; i += step) {
      const ph = list[Math.floor(i)];
      if (!ph || !ph.photo) continue;
      pushImg(ph.photo, ph.set || "", ph.en || "", ph.vi || "");
    }
  }
  return out;
}

function collectBlogSeoImages(b, coverUrl, titleEnBase, titleViBase) {
  const out = [];
  const seen = new Set();
  const pushImg = (url, en, vi) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    out.push({
      u: url.replace(/^https:\/\/sinxphoto\.com/, ""),
      en: en || `${titleEnBase} — SINX PHOTO`,
      vi: vi || `${titleViBase} — SINX PHOTO`,
    });
  };
  if (coverUrl) pushImg(coverUrl, `${titleEnBase} — SINX PHOTO`, `${titleViBase} — SINX PHOTO`);
  const scanHtml = (arr, isVi) => {
    if (!Array.isArray(arr)) return;
    for (const block of arr) {
      const s = String(block || "");
      const matches = s.matchAll(/<img\b[^>]*>/gi);
      for (const m of matches) {
        const tag = m[0];
        const srcM = tag.match(/\bsrc="([^"]+)"/i);
        if (!srcM) continue;
        const rawSrc = srcM[1].trim();
        if (!/^(\/(media|assets)\/|https:\/\/sinxphoto\.com\/)/i.test(rawSrc)) continue;
        const fullUrl = rawSrc.startsWith("http") ? rawSrc : `https://sinxphoto.com${rawSrc}`;
        const altM = tag.match(/\balt="([^"]*)"/i);
        const alt = altM ? altM[1].trim() : "";
        const existing = out.find((x) => `https://sinxphoto.com${x.u}` === fullUrl);
        if (existing) {
          if (isVi && alt) existing.vi = alt;
          if (!isVi && alt) existing.en = alt;
        } else {
          pushImg(fullUrl, isVi ? "" : alt, isVi ? alt : "");
        }
      }
    }
  };
  scanHtml(b.bodyEn, false);
  scanHtml(b.bodyVi, true);
  return out;
}

const storyMap = {};
for (const s of C.stories || []) {
  const p = (C.photos && C.photos[s.img]) || {};
  const base = String(p.base || "").replace(/^\/assets\//, "/media/");
  const title = `${s.en} — SINX PHOTO`;
  const titleVi = `${s.vi || s.en} — SINX PHOTO`;
  const descEnFull =
    String(s.de || "").trim() ||
    `${s.en} — ${catNameEn[s.cat] || "photo story"} by SINX PHOTO, documentary wedding photographer in ${s.dateEn || "Vietnam"}.`;
  const desc = trimMetaDesc(descEnFull, 158);
  const descViFull =
    String(s.dv || "").trim() ||
    `${s.vi || s.en} — ${catNameVi[s.cat] || "bộ ảnh"} thực hiện bởi SINX PHOTO tại ${s.dateVi || s.dateEn || "Việt Nam"}.`;
  const descVi = trimMetaDesc(descViFull, 158);
  const photosArr = Array.isArray(s.photos) ? s.photos : [];
  const setCounts = {};
  for (const ph of photosArr) {
    if (ph && ph.set) setCounts[ph.set] = (setCounts[ph.set] || 0) + 1;
  }
  const setsSummary = (Array.isArray(s.sets) ? s.sets : [])
    .filter((st) => st && st.id)
    .map((st) => ({
      en: st.en || st.id,
      vi: st.vi || st.en || st.id,
      count: st.id === "highlights" ? Math.min(photosArr.length, setCounts[st.id] || 20) : setCounts[st.id] || 0,
    }))
    .filter((st) => st.count > 0 || st.en);
  storyMap[s.slug] = {
    title,
    titleVi,
    desc,
    descFull: descEnFull.slice(0, 420),
    descVi,
    descViFull: descViFull.slice(0, 420),
    image: base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg",
    place: s.dateEn || "",
    placeVi: s.dateVi || s.dateEn || "",
    cat: s.cat || "wedding",
    category: catNameEn[s.cat] || "Story",
    categoryVi: catNameVi[s.cat] || "Câu chuyện ảnh",
    photoCount: photosArr.length,
    sets: setsSummary,
    images: collectStorySeoImages(s, 24),
  };
}

function renderBlogBlocksHtml(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .map((raw) => {
      const s = String(raw || "").trim();
      if (!s) return "";
      if (/^<(p|h3|h4|ul|ol|div|figure)\b/i.test(s)) return s;
      return `<p>${esc(s)}</p>`;
    })
    .filter(Boolean)
    .join("");
}

const blogMap = {};
for (const b of C.blogPosts || []) {
  if (!b.id) continue;
  const p = (C.photos && C.photos[b.img]) || {};
  const base = String(p.base || "").replace(/^\/assets\//, "/media/");
  const title = `${b.en} | SINX PHOTO Journal`;
  const titleVi = `${b.vi || b.en} | Cẩm nang SINX PHOTO`;
  const desc = trimMetaDesc(b.de || `${b.en} — photography guide & wedding stories by SINX PHOTO in Vietnam.`, 158);
  const descVi = trimMetaDesc(
    b.dv || `${b.vi || b.en} — cẩm nang chụp ảnh cưới và câu chuyện thực tế từ SINX PHOTO Sài Gòn.`,
    158
  );
  const bodyHtmlEn = renderBlogBlocksHtml(b.bodyEn);
  const bodyHtmlVi = renderBlogBlocksHtml(b.bodyVi);
  const coverImage = base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg";
  blogMap[b.id] = {
    title,
    titleVi,
    desc,
    descVi,
    image: coverImage,
    date: b.date || "",
    bodyHtml: bodyHtmlEn,
    bodyHtmlVi,
    images: collectBlogSeoImages(b, coverImage, b.en, b.vi || b.en),
  };
}

// Build rich, crawlable static HTML per route (EN & VI)
const storiesListHtmlEn = (C.stories || [])
  .map(
    (s) =>
      `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a>${s.vi ? ` · ${esc(s.vi)}` : ""} (${esc(
        catNameEn[s.cat] || s.cat
      )} · ${esc(s.dateEn)}) — ${esc(s.de)}</li>`
  )
  .join("\n          ");

const storiesListHtmlVi = (C.stories || [])
  .map(
    (s) =>
      `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> (${esc(
        catNameVi[s.cat] || s.cat
      )} · ${esc(s.dateVi || s.dateEn)}) — ${esc(s.dv || s.de)}</li>`
  )
  .join("");

const blogsListHtmlEn = (C.blogPosts || [])
  .map((b) => `<li><a href="/blog/${esc(b.id)}/">${esc(b.en)}</a> — ${esc(b.de)}</li>`)
  .join("\n          ");

const blogsListHtmlVi = (C.blogPosts || [])
  .map((b) => `<li><a href="/vi/blog/${esc(b.id)}/">${esc(b.vi || b.en)}</a> — ${esc(b.dv || b.de)}</li>`)
  .join("");

const packagesHtmlEn = (C.packages || [])
  .map((p) => {
    const inc = Array.isArray(p.includesEn) ? p.includesEn.map((x) => `<li>${esc(x)}</li>`).join("") : "";
    return `<article><h2>${esc(p.titleEn)} (${esc(p.tagEn)})</h2><p><strong>${esc(p.priceEn)}</strong> · ${esc(
      p.durationEn
    )}</p><p>${esc(p.descEn)}</p>${inc ? `<ul>${inc}</ul>` : ""}</article>`;
  })
  .join("\n        ");

const packagesHtmlVi = (C.packages || [])
  .map((p) => {
    const inc = Array.isArray(p.includesVi) ? p.includesVi.map((x) => `<li>${esc(x)}</li>`).join("") : "";
    return `<article><h2>${esc(p.titleVi || p.titleEn)} (${esc(p.tagVi || p.tagEn)})</h2><p><strong>${esc(
      p.priceVi || p.priceEn
    )}</strong> · ${esc(p.durationVi || p.durationEn)}</p><p>${esc(p.descVi || p.descEn)}</p>${
      inc ? `<ul>${inc}</ul>` : ""
    }</article>`;
  })
  .join("");

const faqHtmlEn = (C.faqItems || [])
  .map((f) => `<article><h2>${esc(f.qEn)}</h2><p>${esc(f.aEn)}</p><p>${esc(f.aVi)}</p></article>`)
  .join("\n        ");

const faqHtmlVi = (C.faqItems || [])
  .map((f) => `<article><h2>${esc(f.qVi || f.qEn)}</h2><p>${esc(f.aVi || f.aEn)}</p></article>`)
  .join("");

const filmsHtmlEn = (C.weddingFilms || [])
  .map((f) => `<article><h2>${esc(f.en)}</h2><p>${esc(f.tagEn)} · ${esc(f.duration)}</p><p>${esc(f.de)}</p></article>`)
  .join("\n        ");

const filmsHtmlVi = (C.weddingFilms || [])
  .map(
    (f) =>
      `<article><h2>${esc(f.vi || f.en)}</h2><p>${esc(f.tagVi || f.tagEn)} · ${esc(f.duration)}</p><p>${esc(
        f.dv || f.de
      )}</p></article>`
  )
  .join("");

const destHtmlEn = ((C.international && C.international.destinations) || [])
  .map((d) => `<li><strong>${esc(d.nameEn)}:</strong> ${esc(d.noteEn)}</li>`)
  .join("\n          ");

const destHtmlVi = ((C.international && C.international.destinations) || [])
  .map((d) => `<li><strong>${esc(d.nameVi || d.nameEn)}:</strong> ${esc(d.noteVi || d.noteEn)}</li>`)
  .join("");

const stepsHtmlEn = ((C.international && C.international.steps) || [])
  .map((s) => `<li><strong>${esc(s.titleEn)}:</strong> ${esc(s.descEn || s.bodyEn || "")}</li>`)
  .join("\n          ");

const stepsHtmlVi = ((C.international && C.international.steps) || [])
  .map((s) => `<li><strong>${esc(s.titleVi || s.titleEn)}:</strong> ${esc(s.descVi || s.descEn || "")}</li>`)
  .join("");

const pillarsHtmlEn = ((C.about && C.about.pillars) || [])
  .map((p) => `<article><h2>${esc(p.num)} · ${esc(p.titleEn)}</h2><p>${esc(p.bodyEn)}</p><p>${esc(p.bodyVi)}</p></article>`)
  .join("\n        ");

const pillarsHtmlVi = ((C.about && C.about.pillars) || [])
  .map((p) => `<article><h2>${esc(p.num)} · ${esc(p.titleVi || p.titleEn)}</h2><p>${esc(p.bodyVi || p.bodyEn)}</p></article>`)
  .join("");

const contact = C.contact || {};
const about = C.about || {};

const faqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: (C.faqItems || []).map((f) => ({
    "@type": "Question",
    name: String(f.qEn || "").trim(),
    acceptedAnswer: {
      "@type": "Answer",
      text: String(f.aEn || "").trim(),
    },
  })),
};

const faqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: (C.faqItems || []).map((f) => ({
    "@type": "Question",
    name: String(f.qVi || f.qEn || "").trim(),
    acceptedAnswer: {
      "@type": "Answer",
      text: String(f.aVi || f.aEn || "").trim(),
    },
  })),
};

const hcmcCoupleFaqItems = [
  {
    qEn: "How much does a couple or engagement photoshoot in Ho Chi Minh City cost?",
    aEn: "Our Saigon Couple & Engagement sessions start from $250 USD (6,500,000 VND) for 2 hours across 1–2 iconic Ho Chi Minh City locations, including all curated unedited photos, 35–50 hand-edited high-resolution images, a private online gallery, and 48-hour preview highlights. Extended half-day or full-day pre-wedding sessions start from $650 USD. Indicative starting prices; final quotes depend on concept, dates, and location.",
    qVi: "Chi phí chụp ảnh cặp đôi hoặc đính hôn tại TP.HCM (Sài Gòn) là bao nhiêu?",
    aVi: "Gói chụp Cặp đôi & Đính hôn Sài Gòn khởi điểm từ 6.500.000đ ($250 USD) cho 2 giờ chụp tại 1–2 địa điểm nổi bật ở TP.HCM, gồm toàn bộ ảnh gốc chọn lọc + 35–50 ảnh chỉnh sửa kỹ, thư viện ảnh riêng online và ảnh preview trong 48 giờ. Gói Pre-Wedding nửa ngày/trọn ngày từ 15.000.000đ ($650 USD). Mức giá khởi điểm mang tính tham khảo và tùy concept, ngày chụp, địa điểm.",
  },
  {
    qEn: "Where are the best places for couple photos in Ho Chi Minh City (Saigon)?",
    aEn: "Top Ho Chi Minh City couple photoshoot locations include the Saigon Opera House, Ho Chi Minh City Museum of Fine Arts, Ho Chi Minh City Museum neoclassical staircase, Ba Son Bridge and Thu Thiem Riverfront Park for skyline sunsets, Saigon Central Post Office, Book Street, and nostalgic old apartments or hidden cafes in District 1 and District 5. We customize a crowd-free 2-hour route to match your outfits and mood.",
    qVi: "Những địa điểm chụp ảnh cặp đôi đẹp nhất ở Sài Gòn (TP.HCM) là ở đâu?",
    aVi: "Các bối cảnh được yêu thích nhất gồm Nhà hát Thành phố, Bảo tàng Mỹ thuật TP.HCM, Bảo tàng TP.HCM, Cầu Ba Son & Công viên bờ sông Thủ Thiêm đón hoàng hôn, Bưu điện Thành phố, Đường sách và các chung cư xưa, góc cà phê hoài niệm tại Quận 1 – Quận 5. SINX PHOTO sẽ lên lộ trình 2 giờ gọn nhẹ, ít đông phù hợp trang phục của hai bạn.",
  },
  {
    qEn: "When is the best time of day and season for a Saigon couple photoshoot?",
    aEn: "For the softest light and quietest streets in Ho Chi Minh City, sunrise (06:15–08:15) is ideal for District 1 landmarks and Ao Dai sessions, while late afternoon golden hour (16:00–18:15) works beautifully along Ba Son Bridge, Thu Thiem riverfront, and glowing city lights at dusk. November through April brings dry, sunny weather; during the May–October rainy season, morning shoots usually stay clear with lush green foliage.",
    qVi: "Nên chụp ảnh cặp đôi ở Sài Gòn vào khung giờ và mùa nào đẹp nhất?",
    aVi: "Khung giờ lý tưởng nhất là bình minh 6:15–8:15 sáng (ánh nắng dịu, phố vắng người — rất hợp chụp Quận 1 và Áo Dài) hoặc hoàng hôn 16:00–18:15 chiều (đẹp nhất cho Cầu Ba Son, bờ sông Thủ Thiêm và ánh đèn phố lên). Mùa khô từ tháng 11 đến tháng 4 nắng đẹp; mùa mưa tháng 5–10 buổi sáng thường tạnh ráo và cây cối xanh mát.",
  },
  {
    qEn: "We are not models and feel shy in front of the camera — do you guide us?",
    aEn: "Yes — most of our couples have never done a professional photoshoot before. Instead of stiff poses, we give light, natural prompts (walking, talking, laughing, grabbing a Saigon iced coffee) and let real chemistry lead. Because our team is fluent in English and Vietnamese, communication feels effortless from the first message to the final frame.",
    qVi: "Hai đứa ít chụp ảnh, sợ bị đơ trước ống kính thì ekip có hướng dẫn không?",
    aVi: "Có — phần lớn cặp đôi chụp cùng SINX PHOTO đều là lần đầu chụp chuyên nghiệp. Thay vì bắt tạo dáng gượng gạo, tụi mình gợi ý những tương tác nhẹ nhàng (đi dạo, trò chuyện, uống cà phê vỉa hè) để cảm xúc tự nhiên dẫn dắt khung hình. Đội ngũ giao tiếp song ngữ Anh – Việt thoải mái cho cả khách Việt và khách quốc tế.",
  },
  {
    qEn: "Can you help with Ao Dai rentals, hair & makeup, or a surprise proposal in Saigon?",
    aEn: "Absolutely. We recommend trusted Saigon Ao Dai rental boutiques (for both local and international sizes), coordinate bilingual hair & makeup artists who come to your hotel, and help secretly plan surprise proposals in Ho Chi Minh City with exact pin locations, timing cues, and discreet undercover coverage.",
    qVi: "SINX PHOTO có hỗ trợ thuê Áo Dài, trang điểm hoặc lên kịch bản cầu hôn bất ngờ không?",
    aVi: "Có. Chúng tôi giới thiệu các tiệm thuê/may Áo Dài uy tín tại Sài Gòn (đủ size cho cả khách quốc tế), kết nối makeup artist song ngữ đến tận khách sạn, và hỗ trợ lên kế hoạch cầu hôn bí mật với tọa độ, khung giờ và ám hiệu kín đáo để giữ trọn bất ngờ.",
  },
  {
    qEn: "How fast will we receive our edited photos, and can we add 35mm analog film?",
    aEn: "You receive curated preview highlights within 48 hours so you can share your Saigon memories while still on your trip. Your full high-resolution private online gallery is delivered within 7–10 days. Optional 35mm color or black-and-white analog film rolls can also be added to any Ho Chi Minh City couple session.",
    qVi: "Bao lâu thì nhận được ảnh chỉnh sửa và có thể chụp kèm máy film 35mm không?",
    aVi: "Hai bạn nhận trước bộ ảnh preview chọn lọc trong vòng 48 giờ để kịp chia sẻ ngay trong chuyến đi, và nhận trọn bộ ảnh hoàn chỉnh độ phân giải cao qua thư viện online riêng sau 7–10 ngày. Bạn cũng có thể yêu cầu chụp thêm cuộn film 35mm màu hoặc đen trắng.",
  },
  {
    qEn: "What happens if it rains on our Ho Chi Minh City photoshoot day?",
    aEn: "Tropical showers in Saigon are usually brief (20–40 minutes). We monitor the forecast closely, keep a flexible morning/afternoon backup window when your itinerary allows, and know gorgeous covered heritage spots — such as museum colonnades, historic corridors, and atmospheric vintage cafes — so your session stays relaxed and memorable rain or shine.",
    qVi: "Nếu trời mưa đúng ngày chụp tại TP.HCM thì xử lý thế nào?",
    aVi: "Mưa Sài Gòn thường chỉ kéo dài 20–40 phút. Ekip luôn theo dõi thời tiết, linh hoạt dời khung giờ sáng/chiều theo lịch trình của bạn và luôn có sẵn phương án các bối cảnh có mái che cực đẹp như hành lang bảo tàng, kiến trúc Đông Dương và quán cà phê cổ.",
  },
];

const hcmcCoupleFaqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: hcmcCoupleFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qEn,
    acceptedAnswer: { "@type": "Answer", text: f.aEn },
  })),
};

const hcmcCoupleFaqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: hcmcCoupleFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qVi,
    acceptedAnswer: { "@type": "Answer", text: f.aVi },
  })),
};

const hcmcCoupleFaqHtmlEn = hcmcCoupleFaqItems
  .map((f) => `<article><h3>${esc(f.qEn)}</h3><p>${esc(f.aEn)}</p></article>`)
  .join("");
const hcmcCoupleFaqHtmlVi = hcmcCoupleFaqItems
  .map((f) => `<article><h3>${esc(f.qVi)}</h3><p>${esc(f.aVi)}</p></article>`)
  .join("");

const hcmcStorySlugs = [
  "michael-ivana-saigon",
  "harmuqri-erza-saigon",
  "bruno-nhung-saigon",
  "ben-lily-saigon",
  "bhuvan-chetna-saigon",
  "thanh-thao-saigon",
];
const hcmcStoriesListHtmlEn = hcmcStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a> — ${esc(s.de || "")}</li>`)
  .join("");
const hcmcStoriesListHtmlVi = hcmcStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> — ${esc(s.dv || s.de || "")}</li>`)
  .join("");

const vnProposalFaqItems = [
  {
    qEn: "How much does a surprise proposal photographer in Vietnam cost?",
    aEn: "Our Ho Chi Minh City (Saigon) surprise proposal packages start from $250 USD (6,500,000 VND) for up to 2 hours — covering secret WhatsApp planning, undercover photography of the proposal moment, a relaxed post-Yes engagement portrait walk, curated unedited photos + 35–50 edited high-resolution images, and 48-hour preview highlights. Destination proposals in Da Nang, Hoi An, Phu Quoc, Ho Tram, or Da Lat start from $650 USD. Indicative starting prices; final quotes depend on concept, dates, and location.",
    qVi: "Chi phí thuê nhiếp ảnh gia chụp cầu hôn bất ngờ tại Việt Nam là bao nhiêu?",
    aVi: "Gói chụp cầu hôn bất ngờ tại TP.HCM (Sài Gòn) khởi điểm từ 6.500.000đ ($250 USD) cho tối đa 2 giờ — gồm lên kịch bản bí mật qua WhatsApp/Zalo, chụp kín đáo khoảnh khắc ngỏ lời, dạo phố chụp ảnh đính hôn ngay sau đó, toàn bộ ảnh gốc chọn lọc + 35–50 ảnh chỉnh sửa kỹ và ảnh preview trong 48 giờ. Gói cầu hôn điểm đến tại Đà Nẵng, Hội An, Phú Quốc, Hồ Tràm, Đà Lạt khởi điểm từ 15.000.000đ ($650 USD). Mức giá khởi điểm mang tính tham khảo, báo giá chính thức tùy concept, ngày chụp và địa điểm.",
  },
  {
    qEn: "How do you stay completely hidden so my partner doesn't suspect anything?",
    aEn: "Before the big day, we send you exact Google Maps pins, reference photos of the angle and light, and a natural positioning cue. On the day, we arrive 30 minutes early dressed like casual tourists or cafe guests using silent-shutter cameras and telephoto lenses — no giant gear bags, no assistant crowding the scene, and zero eye contact until after you drop to one knee.",
    qVi: "Ekip làm sao để ẩn mình hoàn toàn mà nửa kia không nghi ngờ?",
    aVi: "Trước ngày cầu hôn, SINX PHOTO gửi sẵn định vị Google Maps, ảnh góc đứng và ám hiệu tự nhiên. Đến ngày chụp, ekip có mặt sớm 30 phút, ăn mặc bình thường như du khách hoặc khách quán cà phê, dùng máy ảnh màn trập im lặng và ống kính tele tầm xa — không mang đồ nghề cồng kềnh, không nhìn về phía bạn cho đến khi bạn quỳ xuống ngỏ lời.",
  },
  {
    qEn: "Can you shoot evening, sunset, or rooftop proposals without ruining the mood with flash?",
    aEn: "Yes. We specialize in low-light documentary photography using fast prime lenses (f/1.2–f/1.8) and high-ISO full-frame cameras, capturing candlelight dinners, Saigon rooftop skylines, lantern-lit Hoi An alleys, and beach twilight completely without harsh camera flash so the moment stays intimate and real.",
    qVi: "Ekip có chụp được cầu hôn buổi tối, hoàng hôn hay rooftop mà không đánh đèn flash chói mắt không?",
    aVi: "Có. Tụi mình chuyên chụp phóng sự thiếu sáng bằng ống kính khẩu độ lớn (f/1.2–f/1.8) và thân máy full-frame chịu ISO cao, bắt trọn khoảnh khắc bên ánh nến, rooftop Sài Gòn, phố đèn lồng Hội An hay biển lúc chạng vạng mà không cần đánh đèn flash làm mất tự nhiên.",
  },
  {
    qEn: "Where are the best places to propose in Vietnam (Saigon, Da Nang, Phu Quoc, Hoi An, Da Lat)?",
    aEn: "Favorite proposal spots include Ho Chi Minh City (Saigon riverfront & Ba Son Bridge at golden hour, Landmark 81 / District 1 private rooftops, hidden heritage courtyards), Da Nang & Hoi An (Son Tra Peninsula, InterContinental / private beachfronts, quiet riverside corners away from lantern crowds), Phu Quoc & Ho Tram (west-facing sunset beaches and resort jetties), and Da Lat (misty pine hills and lakeside golden hour). We match the spot to your partner's personality — public energy or total privacy.",
    qVi: "Những địa điểm cầu hôn đẹp và kín đáo nhất ở Việt Nam là ở đâu?",
    aVi: "Các tọa độ được chọn nhiều nhất gồm TP.HCM (bờ sông Thủ Thiêm & Cầu Ba Son lúc hoàng hôn, rooftop riêng Quận 1, khu vườn/kiến trúc Đông Dương yên tĩnh), Đà Nẵng & Hội An (bán đảo Sơn Trà, bãi biển resort riêng, góc sông thanh bình tránh đông), Phú Quốc & Hồ Tràm (bãi biển ngắm hoàng hôn, cầu gỗ hướng biển) và Đà Lạt (đồi thông sương sớm, hồ nước lúc chiều tà). Tụi mình sẽ gợi ý bối cảnh đúng tính cách của nửa kia.",
  },
  {
    qEn: "Do we get engagement portraits right after the proposal, and how fast are previews delivered?",
    aEn: "Yes! After giving you a few quiet minutes to breathe, cry, and celebrate, we step over to introduce ourselves and guide a relaxed 45–60 minute celebratory engagement walk around the area. You receive 15–20 hand-edited preview highlights within 48 hours so you can announce your engagement to family and friends immediately, followed by the full gallery in 7–10 days.",
    qVi: "Sau khi cầu hôn xong có chụp thêm ảnh đính hôn không và bao lâu có ảnh?",
    aVi: "Có! Sau khi để hai bạn có vài phút riêng tư tận hưởng cảm xúc vỡ òa, tụi mình sẽ bước tới chào hỏi và cùng hai bạn đi dạo chụp thêm 45–60 phút ảnh đính hôn tự nhiên ngay khu vực đó. Hai bạn nhận 15–20 ảnh preview chỉnh kỹ trong vòng 48 giờ để kịp báo tin vui cho gia đình, và nhận trọn bộ ảnh sau 7–10 ngày.",
  },
  {
    qEn: "Can you help with flowers, dinner setup, ring-box timing, or 35mm film add-ons?",
    aEn: "Yes. While we focus on discreet photography and optional documentary highlight video, we regularly coordinate with local Saigon, Da Nang, and Phu Quoc florists, hotel concierges, and private rooftop venues — plus share simple tips on hiding the ring box and syncing your live location via WhatsApp. Optional 35mm analog film rolls can also be added.",
    qVi: "SINX PHOTO có hỗ trợ kết nối hoa tươi, setup bàn tiệc hay chụp kèm film 35mm không?",
    aVi: "Có. Bên cạnh chụp ảnh kín đáo và tùy chọn quay clip highlight, ekip thường xuyên phối hợp cùng tiệm hoa địa phương, quản lý nhà hàng/rooftop và khách sạn tại Sài Gòn, Đà Nẵng, Phú Quốc — đồng thời chia sẻ mẹo giấu hộp nhẫn và chia sẻ định vị trực tiếp qua WhatsApp. Bạn cũng có thể yêu cầu chụp thêm cuộn film 35mm.",
  },
  {
    qEn: "What if it rains or our flight/dinner schedule shifts last minute?",
    aEn: "We watch the tropical weather radar hour-by-hour and always lock in a covered Plan B (private balcony, heritage colonnade, or atmospheric lounge) alongside your outdoor Plan A. If a sudden Saigon shower or flight delay happens, we stay flexible on the timing window so you never feel rushed before asking the biggest question of your life.",
    qVi: "Nếu trời bất ngờ mưa hoặc lịch bay/ăn tối thay đổi phút chót thì sao?",
    aVi: "Ekip luôn theo dõi radar thời tiết từng giờ và chuẩn bị sẵn Phương án B có mái che đẹp (ban công riêng, hành lang kiến trúc cổ hoặc lounge ấm cúng) song song với Phương án A ngoài trời. Nếu gặp mưa bất chợt hay trễ chuyến bay, tụi mình linh hoạt điều chỉnh khung giờ để bạn luôn bình tĩnh cho khoảnh khắc quan trọng nhất.",
  },
];

const vnProposalFaqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: vnProposalFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qEn,
    acceptedAnswer: { "@type": "Answer", text: f.aEn },
  })),
};

const vnProposalFaqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: vnProposalFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qVi,
    acceptedAnswer: { "@type": "Answer", text: f.aVi },
  })),
};

const vnProposalFaqHtmlEn = vnProposalFaqItems
  .map((f) => `<article><h3>${esc(f.qEn)}</h3><p>${esc(f.aEn)}</p></article>`)
  .join("");
const vnProposalFaqHtmlVi = vnProposalFaqItems
  .map((f) => `<article><h3>${esc(f.qVi)}</h3><p>${esc(f.aVi)}</p></article>`)
  .join("");

const vnProposalStorySlugs = [
  "bruno-nhung-saigon",
  "michael-ivana-saigon",
  "irfan-atikah-danang-hoian",
  "david-thao-ho-tram",
  "binh-ha-dalat",
  "huy-diu-dak-nong",
];
const vnProposalStoriesListHtmlEn = vnProposalStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a> — ${esc(s.de || "")}</li>`)
  .join("");
const vnProposalStoriesListHtmlVi = vnProposalStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> — ${esc(s.dv || s.de || "")}</li>`)
  .join("");

const aoDaiFaqItems = [
  {
    qEn: "How much does an Ao Dai photoshoot in Saigon (Ho Chi Minh City) cost?",
    aEn: "Our Saigon Ao Dai photoshoot sessions start from $250 USD (6,500,000 VND) for 2 hours across 1–2 heritage locations in Ho Chi Minh City, including all curated unedited photos, 35–50 hand-edited high-resolution images, a private online gallery, and 48-hour preview highlights. Extended half-day or full-day sessions (combining Ao Dai with contemporary outfits) start from $650 USD. Indicative starting prices; final quotes depend on concept, dates, and location.",
    qVi: "Chi phí chụp ảnh Áo Dài tại Sài Gòn (TP.HCM) là bao nhiêu?",
    aVi: "Gói chụp Áo Dài Sài Gòn khởi điểm từ 6.500.000đ ($250 USD) cho 2 giờ chụp tại 1–2 địa điểm di sản ở TP.HCM, gồm toàn bộ ảnh gốc chọn lọc + 35–50 ảnh chỉnh sửa kỹ, thư viện ảnh riêng online và ảnh preview sau 48 giờ. Gói nửa ngày/trọn ngày (kết hợp Áo Dài và trang phục hiện đại) khởi điểm từ 15.000.000đ ($650 USD). Mức giá khởi điểm mang tính tham khảo, báo giá chính thức tùy concept, ngày chụp và địa điểm.",
  },
  {
    qEn: "Where can we rent or buy an Ao Dai in Ho Chi Minh City for international sizes?",
    aEn: "We share our curated shortlist of trusted Saigon Ao Dai rental boutiques and express tailors (24–48 hour turnaround) in District 1 and District 3 that stock matching couples' sets and international sizes — from traditional silk and lace to modern minimalist linen silhouettes. We also advise on colors that complement Saigon's yellow colonial walls and greenery.",
    qVi: "Thuê hoặc may Áo Dài ở đâu tại TP.HCM đẹp và có đủ size cho cả khách quốc tế?",
    aVi: "SINX PHOTO gửi sẵn danh sách các tiệm thuê Áo Dài uy tín và tiệm may nhanh (24–48 giờ) tại Quận 1 – Quận 3 với đầy đủ phom dáng từ lụa truyền thống, gấm đến linen tối giản, có đủ size cho khách quốc tế và Áo Dài đôi. Ekip cũng tư vấn bảng màu ăn khớp nhất với tường vàng Đông Dương và cây xanh Sài Gòn.",
  },
  {
    qEn: "What are the best places for an Ao Dai photoshoot in Ho Chi Minh City?",
    aEn: "Our favorite Saigon heritage locations for Ao Dai photography include the Ho Chi Minh City Museum of Fine Arts (yellow Indochine arches and tiled corridors), Ho Chi Minh City Museum (neoclassical rotunda and grand staircase), Saigon Opera House and Central Post Office at sunrise, quiet vintage apartment courtyards in District 1, blossom-lined riverside paths, and serene traditional temples in District 5.",
    qVi: "Những địa điểm chụp ảnh Áo Dài đẹp nhất tại TP.HCM (Sài Gòn) là ở đâu?",
    aVi: "Những bối cảnh tôn dáng Áo Dài đẹp nhất Sài Gòn gồm Bảo tàng Mỹ thuật TP.HCM (vòm vàng và hành lang gạch bông Đông Dương), Bảo tàng TP.HCM (cầu thang và mái vòm tân cổ điển), Nhà hát Thành phố & Bưu điện lúc sáng sớm, chung cư cổ Quận 1, con đường hoa ven sông và các ngôi chùa cổ kính Quận 5.",
  },
  {
    qEn: "What time of day is best for an Ao Dai photoshoot in Saigon?",
    aEn: "Sunrise (06:15–08:15) is the absolute best window for outdoor District 1 Ao Dai shoots — cooler temperatures, gentle golden sunlight, and empty heritage sidewalks. For museums like the Fine Arts Museum or Ho Chi Minh City Museum (open from 08:00), 08:00–10:00 or 14:30–16:30 delivers soft window light and comfortable shade.",
    qVi: "Chụp ảnh Áo Dài ở Sài Gòn khung giờ nào đẹp và mát mẻ nhất?",
    aVi: "Khung giờ vàng đẹp nhất cho phố cổ Quận 1 là bình minh 6:15–8:15 sáng — trời mát dịu, nắng xiên nhẹ và vỉa hè vắng người. Với Bảo tàng Mỹ thuật hay Bảo tàng TP.HCM (mở cửa từ 8:00), khung 8:00–10:00 sáng hoặc 14:30–16:30 chiều có ánh sáng cửa sổ cực mềm và râm mát.",
  },
  {
    qEn: "Can you arrange bilingual hair & makeup at our hotel and a conical hat (Non La) or fresh lotus flowers?",
    aEn: "Yes. We connect you with vetted English-speaking hair & makeup artists who arrive right at your hotel before sunrise (ideal for classic sleek buns or soft romantic waves with Ao Dai), and we can help source fresh seasonal lotus bouquets, white lilies, or traditional conical hats (Nón Lá) to keep the styling authentic and effortless.",
    qVi: "SINX PHOTO có hỗ trợ kết nối trang điểm tận khách sạn và chuẩn bị hoa sen/nón lá không?",
    aVi: "Có. Tụi mình kết nối các chuyên viên trang điểm (giao tiếp Anh – Việt) đến tận khách sạn từ sáng sớm — rất rành kiểu tóc búi gọn thanh lịch hoặc uốn lơi hợp Áo Dài — đồng thời gợi ý chỗ đặt bó hoa sen tươi, hoa loa kèn hoặc nón lá truyền thống tinh tế.",
  },
  {
    qEn: "Is it respectful for foreign travelers and overseas couples to wear Ao Dai for photos?",
    aEn: "Yes — Vietnamese locals warmly appreciate seeing visitors wear Ao Dai with respect and care. Whether you are a visiting couple, honeymooners, Viet Kieu reconnecting with heritage, or celebrating an engagement or tea ceremony, we guide natural, graceful movement so the portraits feel timeless rather than costume-like.",
    qVi: "Khách nước ngoài hoặc cặp đôi Việt kiều mặc Áo Dài chụp ảnh tại Sài Gòn có phù hợp không?",
    aVi: "Rất được yêu thích và trân trọng! Người Sài Gòn luôn vui khi thấy du khách quốc tế và các cặp đôi Việt kiều diện Áo Dài một cách tinh tế. Ekip sẽ hướng dẫn từng bước di chuyển và tương tác tự nhiên để bộ ảnh mang vẻ đẹp văn hóa trang nhã, hoàn toàn không bị cảm giác 'hóa trang'.",
  },
  {
    qEn: "Can we shoot Ao Dai on 35mm analog film and how fast do we get our photos?",
    aEn: "Definitely! Classic Indochine heritage and flowing silk Ao Dai pair beautifully with Kodak Portra or black-and-white 35mm analog film (available as an add-on). You receive 15–20 curated digital preview highlights within 48 hours and your complete high-resolution online gallery within 7–10 days.",
    qVi: "Có thể chụp Áo Dài kèm máy film 35mm không và bao lâu thì nhận ảnh?",
    aVi: "Hoàn toàn được! Kiến trúc Đông Dương và tà Áo Dài lụa cực kỳ hợp chất màu hoài niệm của film 35mm (Kodak Portra hoặc đen trắng). Hai bạn nhận trước 15–20 ảnh digital preview trong vòng 48 giờ và nhận trọn bộ thư viện ảnh độ phân giải cao sau 7–10 ngày.",
  },
];

const aoDaiFaqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: aoDaiFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qEn,
    acceptedAnswer: { "@type": "Answer", text: f.aEn },
  })),
};

const aoDaiFaqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: aoDaiFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qVi,
    acceptedAnswer: { "@type": "Answer", text: f.aVi },
  })),
};

const aoDaiFaqHtmlEn = aoDaiFaqItems
  .map((f) => `<article><h3>${esc(f.qEn)}</h3><p>${esc(f.aEn)}</p></article>`)
  .join("");
const aoDaiFaqHtmlVi = aoDaiFaqItems
  .map((f) => `<article><h3>${esc(f.qVi)}</h3><p>${esc(f.aVi)}</p></article>`)
  .join("");

const aoDaiStorySlugs = [
  "ben-lily-saigon",
  "ngoc-nguyet-saigon",
  "thanh-nhi-saigon",
  "harmuqri-erza-saigon",
  "michael-ivana-saigon",
  "viet-trinh-saigon",
];
const aoDaiStoriesListHtmlEn = aoDaiStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a> — ${esc(s.de || "")}</li>`)
  .join("");
const aoDaiStoriesListHtmlVi = aoDaiStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> — ${esc(s.dv || s.de || "")}</li>`)
  .join("");

const saigonWeddingFaqItems = [
  {
    qEn: "How much does a documentary wedding photographer in Saigon (Ho Chi Minh City) cost?",
    aEn: "Our Ho Chi Minh City documentary wedding day photography packages start from $1,000 USD (20,000,000 VND) for full-day coverage (Tea Ceremony / Lễ Gia Tiên, getting ready, ceremony & evening reception), and intimate weddings/elopements start from $750 USD (18,000,000 VND). Unified Photo + Documentary Film + Same Day Edit (SDE) combos are custom quoted with zero hidden fees. Indicative starting prices; final quotes depend on concept, dates, and location.",
    qVi: "Chi phí chụp ảnh phóng sự cưới tại Sài Gòn (TP.HCM) là bao nhiêu?",
    aVi: "Gói chụp phóng sự cưới trọn ngày tại TP.HCM (Lễ Gia Tiên, chuẩn bị, nghi thức & tiệc tối) khởi điểm từ 20.000.000đ ($1.000 USD), và tiệc cưới thân mật / elopement từ 18.000.000đ ($750 USD). Combo Chụp + Quay Phim Phóng Sự và dựng nhanh SDE chiếu tiệc được báo giá trọn gói minh bạch, không phí ẩn. Mức giá khởi điểm mang tính tham khảo và tùy concept, ngày cưới, địa điểm.",
  },
  {
    qEn: "What is the difference between documentary wedding photography (phóng sự cưới) and traditional Vietnamese wedding photography?",
    aEn: "Traditional photography asks everyone to pause, line up, and smile at the camera repeatedly. Documentary wedding reportage observes quietly from two complementary angles — capturing your parents' proud tears during Lễ Gia Tiên, real laughter during tea pouring, unscripted vows, and energetic dancefloor moments while still taking a concise, graceful set of formal family portraits.",
    qVi: "Chụp phóng sự cưới khác gì so với chụp ảnh cưới truyền thống?",
    aVi: "Chụp truyền thống thường yêu cầu cô dâu chú rể và hai họ dừng lại xếp hàng nhìn thẳng ống kính. Phóng sự cưới tại SINX PHOTO quan sát tinh tế từ 2 góc máy song song — bắt trọn giọt nước mắt của ba mẹ trong Lễ Gia Tiên, nụ cười tự nhiên khi rót trà, lời thề nguyện và không khí tiệc tối sôi động, đồng thời vẫn chụp gọn gàng, chỉn chu các khung hình gia đình hai bên.",
  },
  {
    qEn: "Do you photograph Vietnamese Tea Ceremonies (Lễ Gia Tiên) and cross-cultural / Viet Kieu weddings in Saigon?",
    aEn: "Yes — Tea Ceremonies and cross-cultural Vietnamese–international weddings are our specialty. Because our team is fluent in both English and Vietnamese, we smoothly bridge both families, respect every ancestral altar and incense protocol, explain cues gently to overseas guests, and move seamlessly between both family homes and the evening venue.",
    qVi: "SINX PHOTO có kinh nghiệm chụp Lễ Gia Tiên và đám cưới Việt kiều / đa văn hóa tại TP.HCM không?",
    aVi: "Có — Lễ Gia Tiên và đám cưới Việt kiều / cô dâu chú rể quốc tế là thế mạnh lớn nhất của tụi mình. Nhờ giao tiếp song ngữ Anh – Việt tự nhiên, ekip kết nối nhịp nhàng cả hai gia đình, nắm rõ từng nghi thức bàn thờ gia tiên – dâng trà – trao sính lễ, đồng thời hướng dẫn nhẹ nhàng cho khách nước ngoài hiểu và hòa nhịp.",
  },
  {
    qEn: "Which Ho Chi Minh City wedding venues have you photographed before?",
    aEn: "We have photographed real weddings across Saigon's premier venues including GEM Center, Chloe Gallery, The Myst Dong Khoi, Rex Hotel Saigon, White Palace, Asiana Plaza, SOFÉ Coffee riverside garden, Park Hyatt, and private Thao Dien villas — meaning we already know each ballroom's lighting color temperature, bridal suite spots, and best portrait corners.",
    qVi: "SINX PHOTO từng chụp thực tế tại những địa điểm cưới nào ở TP.HCM?",
    aVi: "Ekip đã thực hiện nhiều bộ ảnh phóng sự cưới thực tế tại GEM Center, Chloe Gallery, The Myst Đồng Khởi, Rex Hotel, White Palace, Asiana Plaza, SOFÉ Coffee ven sông và các biệt thự Thảo Điền — nên rất quen thuộc với hệ thống ánh sáng sảnh tiệc, góc phòng cô dâu và khu vực chụp chân dung đẹp nhất của từng nơi.",
  },
  {
    qEn: "Can we book both photography and documentary wedding videography (including Same Day Edit / SDE) with one unified team?",
    aEn: "Yes! Booking our unified Photo + Film team keeps color grading, storytelling pace, and unobtrusive movement completely aligned — no photographers blocking videographers during emotional speeches. We record live vows and parent blessings, and offer Same Day Edit (SDE) highlight films screened right at your evening reception.",
    qVi: "Chúng tôi có thể đặt trọn gói Combo Chụp + Quay Phim Phóng Sự và SDE chiếu tiệc cùng một ekip không?",
    aVi: "Có! Đặt combo Chụp & Quay cùng một ekip giúp đồng nhất hoàn toàn màu sắc, nhịp kể chuyện và cách di chuyển tinh tế không che góc máy của nhau. Tụi mình thu âm trực tiếp lời chúc phúc của ba mẹ, lời thề nguyện và cung cấp tùy chọn dựng nhanh SDE (Same Day Edit) chiếu ngay trong tiệc tối.",
  },
  {
    qEn: "How do you protect our wedding photos and how fast do we receive previews & the full gallery?",
    aEn: "Every camera shoots simultaneously to dual memory cards throughout your wedding day, followed by triple-redundancy backup (local RAID + offsite SSD + cloud) the very same night. You receive 30–50 curated preview highlights within 48 hours so you can share with family right away, and your complete high-resolution online gallery within 3–4 weeks.",
    qVi: "Ekip sao lưu dữ liệu ảnh cưới như thế nào và bao lâu thì nhận ảnh?",
    aVi: "Mọi máy ảnh đều ghi song song trên 2 thẻ nhớ trong suốt ngày cưới và được sao lưu 3 lớp (ổ cứng RAID + SSD rời + đám mây) ngay trong đêm tiệc. Hai bạn nhận trước 30–50 ảnh preview chọn lọc trong vòng 48 giờ để kịp chia sẻ với gia đình, và nhận trọn bộ ảnh hoàn chỉnh độ phân giải cao sau 3–4 tuần.",
  },
  {
    qEn: "How far in advance should we reserve our Saigon wedding date, and how does remote booking work?",
    aEn: "For peak Saigon wedding season (October through April and auspicious weekend dates), we recommend inquiring 4–9 months in advance. Everything — video call consultation, bilingual contract, timeline review, and deposit — can be completed smoothly online from Vietnam or overseas.",
    qVi: "Nên đặt lịch chụp phóng sự cưới Sài Gòn trước bao lâu và khách ở xa đặt lịch thế nào?",
    aVi: "Với mùa cưới cao điểm tại Sài Gòn (tháng 10 đến tháng 4 và các ngày cuối tuần đẹp), hai bạn nên liên hệ trước 4–9 tháng để giữ lịch ekip chính. Toàn bộ quy trình từ tư vấn video call, hợp đồng song ngữ, rà soát timeline đến đặt cọc đều thực hiện online nhanh gọn cho cả cặp đôi ở TP.HCM lẫn nước ngoài.",
  },
];

const saigonWeddingFaqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: saigonWeddingFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qEn,
    acceptedAnswer: { "@type": "Answer", text: f.aEn },
  })),
};

const saigonWeddingFaqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: saigonWeddingFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qVi,
    acceptedAnswer: { "@type": "Answer", text: f.aVi },
  })),
};

const saigonWeddingFaqHtmlEn = saigonWeddingFaqItems
  .map((f) => `<article><h3>${esc(f.qEn)}</h3><p>${esc(f.aEn)}</p></article>`)
  .join("");
const saigonWeddingFaqHtmlVi = saigonWeddingFaqItems
  .map((f) => `<article><h3>${esc(f.qVi)}</h3><p>${esc(f.aVi)}</p></article>`)
  .join("");

const saigonWeddingStorySlugs = [
  "phong-thanh-saigon",
  "henry-kathy-saigon",
  "ngoc-nguyet-saigon",
  "minh-uyen-saigon",
  "binh-ha-saigon",
  "quan-thuy-saigon",
];
const saigonWeddingStoriesListHtmlEn = saigonWeddingStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a> — ${esc(s.de || "")}</li>`)
  .join("");
const saigonWeddingStoriesListHtmlVi = saigonWeddingStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> — ${esc(s.dv || s.de || "")}</li>`)
  .join("");

const vnDestWeddingFaqItems = [
  {
    qEn: "How much does a Vietnam destination wedding photographer cost, and how do travel fees work?",
    aEn: "Our destination full-day wedding photography across Vietnam starts from $1,000 USD (20,000,000 VND) and intimate destination elopements start from $750 USD (18,000,000 VND). For locations outside Ho Chi Minh City (Da Nang, Hoi An, Phu Quoc, Ho Tram, Da Lat), travel and accommodation are quoted transparently upfront at cost — zero surprise markups or hidden fees. Indicative starting prices; final quotes depend on concept, dates, and location.",
    qVi: "Chi phí chụp phóng sự đám cưới điểm đến (Destination Wedding) tại Việt Nam và phụ phí di chuyển tính như thế nào?",
    aVi: "Gói chụp phóng sự ngày cưới điểm đến khởi điểm từ 20.000.000đ ($1.000 USD) và tiệc cưới thân mật / elopement từ 18.000.000đ ($750 USD). Với các địa điểm ngoài TP.HCM (Đà Nẵng, Hội An, Phú Quốc, Hồ Tràm, Đà Lạt), chi phí vé máy bay và lưu trú của ekip được báo rõ ngay từ đầu theo chi phí thực tế — tuyệt đối không phí ẩn. Mức giá khởi điểm mang tính tham khảo và tùy concept, ngày cưới, địa điểm.",
  },
  {
    qEn: "Which Vietnam destination wedding venues and resorts have you photographed?",
    aEn: "We regularly photograph coastal and highland celebrations across Vietnam — including InterContinental Danang Sun Peninsula Resort, Meliá Ho Tram Beach Resort, The Grand Ho Tram, Hoi An riverside resorts, Phu Quoc beachfront villas, Da Lat pine-forest estates, and dramatic Central Highlands waterfall elopements in Dak Nong.",
    qVi: "SINX PHOTO đã chụp thực tế tại những resort và điểm đến cưới nào khắp Việt Nam?",
    aVi: "Ekip thường xuyên đồng hành tại các resort biển và cao nguyên hàng đầu Việt Nam như InterContinental Đà Nẵng Sun Peninsula, Meliá Hồ Tràm, The Grand Hồ Tràm, các khu nghỉ dưỡng ven sông Hội An, biệt thự biển Phú Quốc, đồi thông Đà Lạt và elopement giữa thiên nhiên Đắk Nông.",
  },
  {
    qEn: "When is the best season for a destination beach or highland wedding in Vietnam?",
    aEn: "Because Vietnam spans three distinct climates, there is always a great window: Da Nang & Hoi An shine brightest from February through August (calm turquoise sea and dry skies); Phu Quoc, Ho Tram & Southern beaches are ideal from November through April; and Da Lat offers crisp, romantic highland weather from November through May.",
    qVi: "Mùa nào đẹp nhất để tổ chức đám cưới biển hoặc cao nguyên tại Việt Nam?",
    aVi: "Việt Nam có 3 vùng khí hậu nên quanh năm đều có mùa đẹp: Đà Nẵng & Hội An nắng trong biển lặng nhất từ tháng 2 đến tháng 8; Phú Quốc, Hồ Tràm & biển phía Nam lý tưởng từ tháng 11 đến tháng 4; còn Đà Lạt se lạnh, ít mưa đẹp nhất từ tháng 11 đến tháng 5.",
  },
  {
    qEn: "Do you cover multi-day destination weddings (Welcome Dinner, Tea Ceremony, Sangeet/Mehndi & Beach Reception)?",
    aEn: "Yes! Many of our overseas and cross-cultural couples host 2–3 day celebrations — combining a welcome sunset cocktail, Vietnamese Tea Ceremony (Lễ Gia Tiên) or Indian ceremonies, beach vows, and farewell brunch. We tailor seamless multi-day Photo + Documentary Film coverage so every chapter feels cohesive.",
    qVi: "Ekip có nhận chụp đám cưới điểm đến kéo dài 2–3 ngày (Welcome Dinner, Lễ Gia Tiên & Tiệc biển) không?",
    aVi: "Có! Phần lớn các cặp đôi quốc tế và Việt kiều tổ chức lịch trình 2–3 ngày kết hợp tiệc chào đón hoàng hôn, Lễ Gia Tiên (hoặc nghi thức đa văn hóa), lễ thề nguyện bên biển và tiệc tối. Ekip thiết kế lịch trình Chụp + Quay xuyên suốt để toàn bộ câu chuyện liền mạch và giàu cảm xúc.",
  },
  {
    qEn: "Can you bring a unified Photo + Documentary Film team (plus Same Day Edit / SDE) to Da Nang, Phu Quoc, or Da Lat?",
    aEn: "Yes. Traveling together as one unified Saigon-based Photo + Film team guarantees cohesive color grading, crisp wireless audio for ocean-breeze vows and speeches, and optional Same Day Edit (SDE) highlight films screened right at your resort reception.",
    qVi: "Ekip có hỗ trợ mang trọn gói Combo Chụp + Quay Phim Phóng Sự & SDE ra Đà Nẵng, Phú Quốc hay Đà Lạt không?",
    aVi: "Có. Di chuyển đồng bộ cùng một ekip Chụp + Quay từ Sài Gòn giúp đồng nhất tuyệt đối màu sắc, thu âm không dây trong trẻo lời thề nguyện giữa gió biển và có thể dựng nhanh phim SDE chiếu ngay tối tiệc tại resort.",
  },
  {
    qEn: "How early do you arrive at the destination, and how do you handle sudden beach weather?",
    aEn: "For flights to Da Nang, Phu Quoc, or Da Lat, our team arrives at least 1 day early to scout the resort's exact sunset angle, wind direction, and indoor/covered rain backup spaces alongside your wedding planner — zero flight-delay risk on your wedding morning.",
    qVi: "Ekip có mặt trước ngày cưới bao lâu và xử lý thế nào nếu trời biển bất chợt đổi thời tiết?",
    aVi: "Với các điểm đến cần bay như Đà Nẵng, Phú Quốc hay Đà Lạt, ekip luôn có mặt trước ít nhất 1 ngày để khảo sát trực tiếp góc hoàng hôn, hướng gió và không gian dự phòng có mái che cùng wedding planner — đảm bảo an toàn tuyệt đối, không lo rủi ro trễ chuyến bay.",
  },
  {
    qEn: "How do you back up files on the road and how fast will we receive our destination wedding gallery?",
    aEn: "Every camera records simultaneously to dual memory cards, and we carry rugged travel SSDs to create 3-layer backups before leaving your resort. You receive 30–50 hand-edited preview highlights within 48 hours so your guests can relive the weekend while still traveling, followed by your complete gallery in 3–4 weeks.",
    qVi: "Khi đi chụp xa ở tỉnh/đảo, ekip bảo vệ dữ liệu thế nào và bao lâu nhận ảnh?",
    aVi: "Mọi máy đều ghi song song 2 thẻ nhớ và ekip mang theo ổ cứng SSD chuyên dụng để sao lưu 3 lớp ngay tại resort trước khi bay về. Hai bạn nhận 30–50 ảnh preview chỉnh kỹ trong vòng 48 giờ khi khách mời vẫn còn đang tận hưởng kỳ nghỉ, và nhận trọn bộ ảnh sau 3–4 tuần.",
  },
];

const vnDestWeddingFaqSchemaEn = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "en",
  mainEntity: vnDestWeddingFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qEn,
    acceptedAnswer: { "@type": "Answer", text: f.aEn },
  })),
};

const vnDestWeddingFaqSchemaVi = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "vi",
  mainEntity: vnDestWeddingFaqItems.map((f) => ({
    "@type": "Question",
    name: f.qVi,
    acceptedAnswer: { "@type": "Answer", text: f.aVi },
  })),
};

const vnDestWeddingFaqHtmlEn = vnDestWeddingFaqItems
  .map((f) => `<article><h3>${esc(f.qEn)}</h3><p>${esc(f.aEn)}</p></article>`)
  .join("");
const vnDestWeddingFaqHtmlVi = vnDestWeddingFaqItems
  .map((f) => `<article><h3>${esc(f.qVi)}</h3><p>${esc(f.aVi)}</p></article>`)
  .join("");

const vnDestWeddingStorySlugs = [
  "jack-jenna-danang",
  "david-thao-ho-tram",
  "irfan-atikah-danang-hoian",
  "binh-ha-dalat",
  "huy-diu-dak-nong",
  "edward-vicky-ho-tram",
];
const vnDestWeddingStoriesListHtmlEn = vnDestWeddingStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/portfolio/${esc(s.slug)}/">${esc(s.en)}</a> — ${esc(s.de || "")}</li>`)
  .join("");
const vnDestWeddingStoriesListHtmlVi = vnDestWeddingStorySlugs
  .map((slug) => (C.stories || []).find((s) => s.slug === slug))
  .filter(Boolean)
  .map((s) => `<li><a href="/vi/portfolio/${esc(s.slug)}/">${esc(s.vi || s.en)}</a> — ${esc(s.dv || s.de || "")}</li>`)
  .join("");

const routeSeoVi = {
  "/": {
    title: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) & Việt Nam | SINX PHOTO",
    desc: trimMetaDesc(
      "SINX PHOTO — Chụp ảnh & quay phim phóng sự cưới tự nhiên, chụp cặp đôi, cầu hôn & Áo Dài tại Sài Gòn (TP.HCM), Đà Lạt, Đà Nẵng, Phú Quốc. Song ngữ Anh – Việt.",
      158
    ),
    mainHtml: `<section class="section"><h1>Chụp &amp; Quay Phóng Sự Cưới Tự Nhiên Tại Sài Gòn, Việt Nam — SINX PHOTO</h1><p>Ekip chụp ảnh và quay phim phóng sự cưới tự nhiên, chụp cặp đôi, cầu hôn bất ngờ, đính hôn, Áo Dài, pre-wedding &amp; elopement tại TP.HCM (Sài Gòn), Đà Lạt, Đà Nẵng, Hội An, Phú Quốc, Vũng Tàu và Hồ Tràm.</p><h2>Về Tịnh &amp; SINX PHOTO — Nhiếp Ảnh Gia Phóng Sự Cưới TP.HCM</h2><p>${esc(about.body1Vi)}</p><h2>Các Bộ Ảnh Phóng Sự Cưới &amp; Cặp Đôi Sài Gòn Tiêu Biểu</h2><ul>${storiesListHtmlVi}</ul><h2>Nhật Ký &amp; Cẩm Nang Chụp Phóng Sự Cưới Việt Nam</h2><ul>${blogsListHtmlVi}</ul><p><a href="/vi/saigon-wedding-photographer/">Chụp phóng sự cưới Sài Gòn (TP.HCM)</a> · <a href="/vi/vietnam-destination-wedding-photographer/">Chụp phóng sự cưới điểm đến Việt Nam</a> · <a href="/vi/ho-chi-minh-city-couple-photographer/">Chụp ảnh cặp đôi &amp; đính hôn TP.HCM</a> · <a href="/vi/vietnam-surprise-proposal-photographer/">Chụp ảnh cầu hôn bất ngờ Việt Nam</a> · <a href="/vi/ao-dai-photoshoot-saigon/">Chụp ảnh Áo Dài Sài Gòn</a> · <a href="/vi/services/">Dịch vụ &amp; Bảng giá</a></p></section>`,
  },
  "/ho-chi-minh-city-couple-photographer/": {
    title: "Chụp Ảnh Cặp Đôi, Đính Hôn & Áo Dài TP.HCM (Sài Gòn) | SINX PHOTO",
    desc: trimMetaDesc(
      "Dịch vụ chụp ảnh cặp đôi, đính hôn, cầu hôn, trăng mật & Áo Dài tự nhiên tại TP.HCM (Sài Gòn) cùng SINX PHOTO. Lộ trình 2 giờ gọn nhẹ, trả ảnh preview sau 48h.",
      158
    ),
    mainHtml: `<section class="section"><nav aria-label="Breadcrumb"><a href="/vi/">Trang chủ</a> / <span>Chụp Ảnh Cặp Đôi TP.HCM</span></nav><h1>Chụp Ảnh Cặp Đôi, Đính Hôn &amp; Cầu Hôn Tại TP.HCM (Sài Gòn)</h1><p>SINX PHOTO mang đến các buổi chụp cặp đôi, đính hôn, trăng mật, cầu hôn bất ngờ và Áo Dài theo phong cách tự nhiên, không sắp đặt ngay tại TP.HCM (Sài Gòn). Giao tiếp song ngữ Anh – Việt, không phụ phí di chuyển nội thành và gửi trước ảnh preview trong vòng 48 giờ.</p><h2>Các Bộ Ảnh Cặp Đôi &amp; Đính Hôn Thực Tế Tại Sài Gòn</h2><ul>${hcmcStoriesListHtmlVi}</ul><h2>4 Lộ Trình 2 Giờ Chụp Ảnh Cặp Đôi Đẹp Nhất Sài Gòn</h2><ul><li><strong>Bình minh Quận 1 (06:15 – 08:15):</strong> Nhà hát Thành phố → Bưu điện → Đường sách → Cà phê sáng vắng người.</li><li><strong>Kiến trúc Đông Dương &amp; Bảo tàng (08:00 – 10:00 / 14:30 – 16:30):</strong> Bảo tàng Mỹ thuật TP.HCM → Bảo tàng TP.HCM cầu thang cổ điển.</li><li><strong>Hoàng hôn bờ sông &amp; Skyline (16:15 – 18:15):</strong> Cầu Ba Son → Công viên bờ sông Thủ Thiêm → Landmark 81 lúc lên đèn.</li><li><strong>Phố cũ &amp; Áo Dài Sài Gòn:</strong> Chung cư xưa, hẻm nhỏ, chợ hoa và góc chùa cổ kính.</li></ul><h2>Gói Chụp Tham Khảo &amp; Quy Trình Đặt Lịch</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p><p><strong>Gói Couple Sài Gòn (2 giờ):</strong> Từ 6.500.000đ ($250 USD) · 1–2 địa điểm · toàn bộ ảnh gốc chọn lọc + 35–50 ảnh chỉnh sửa · preview 48 giờ. <strong>Gói Pre-Wedding (nửa ngày / trọn ngày):</strong> Từ 15.000.000đ ($650 USD) · 250+ ảnh hoàn chỉnh.</p><h2>Câu Hỏi Thường Gặp Khi Chụp Ảnh Cặp Đôi Tại TP.HCM</h2>${hcmcCoupleFaqHtmlVi}<p><a href="/vi/contact/?service=Couple%20Session">Đặt lịch chụp cặp đôi Sài Gòn</a> · <a href="/vi/saigon-wedding-photographer/">Chụp phóng sự cưới Sài Gòn</a> · <a href="/vi/vietnam-surprise-proposal-photographer/">Chụp ảnh cầu hôn bất ngờ Việt Nam</a> · <a href="/vi/ao-dai-photoshoot-saigon/">Chụp ảnh Áo Dài Sài Gòn</a></p></section>`,
    faqJsonLd: hcmcCoupleFaqSchemaVi,
  },
  "/vietnam-surprise-proposal-photographer/": {
    title: "Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam (Sài Gòn, Đà Nẵng, Phú Quốc) | SINX PHOTO",
    desc: trimMetaDesc(
      "Dịch vụ chụp ảnh cầu hôn bất ngờ, kín đáo tại TP.HCM (Sài Gòn), Đà Nẵng, Hội An, Phú Quốc & Đà Lạt. Lên kịch bản bí mật, chụp tối không flash, ảnh preview sau 48h.",
      158
    ),
    mainHtml: `<section class="section"><nav aria-label="Breadcrumb"><a href="/vi/">Trang chủ</a> / <span>Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam</span></nav><h1>Chụp Ảnh Cầu Hôn Bất Ngờ &amp; Kín Đáo Tại Việt Nam (Sài Gòn, Đà Nẵng, Phú Quốc)</h1><p>SINX PHOTO đồng hành bí mật từ bước chọn địa điểm, canh ánh sáng, gửi định vị và ám hiệu tự nhiên cho đến khoảnh khắc bạn quỳ gối ngỏ lời — hoàn toàn ẩn mình, không đánh đèn flash chói mắt và gửi trước bộ ảnh preview trong vòng 48 giờ.</p><h2>Những Câu Chuyện Cầu Hôn &amp; Cặp Đôi Thực Tế Tại Việt Nam</h2><ul>${vnProposalStoriesListHtmlVi}</ul><h2>Quy Trình 4 Bước Giữ Trọn Bí Mật 100%</h2><ol><li><strong>Lên kịch bản bí mật qua WhatsApp/Zalo:</strong> Thống nhất thời điểm, định vị Google Maps chính xác, hướng nắng và ám hiệu tự nhiên.</li><li><strong>Ẩn mình hoàn toàn &amp; không flash:</strong> Ekip có mặt trước 30 phút, ăn mặc như khách tham quan, dùng màn trập im lặng và ống kính tele tầm xa.</li><li><strong>Bắt trọn giây phút "Đồng ý":</strong> Ghi lại ánh mắt bất ngờ, nụ cười, giọt nước mắt vỡ òa và chiếc nhẫn một cách chân thật nhất.</li><li><strong>Dạo phố chụp đính hôn &amp; Preview 48 giờ:</strong> Sau vài phút riêng tư, ekip cùng hai bạn chụp thêm 45–60 phút ảnh đính hôn và giao ảnh preview trong 48 giờ.</li></ol><h2>4 Điểm Đến Cầu Hôn Đẹp Nhất Việt Nam</h2><ul><li><strong>TP.HCM (Sài Gòn):</strong> Bờ sông Thủ Thiêm, Cầu Ba Son lúc hoàng hôn, rooftop riêng Quận 1 và không gian kiến trúc Đông Dương.</li><li><strong>Đà Nẵng &amp; Hội An:</strong> Bán đảo Sơn Trà, bãi biển riêng tư và góc phố cổ yên bình tránh đám đông.</li><li><strong>Phú Quốc &amp; Hồ Tràm:</strong> Bãi biển ngắm hoàng hôn hướng Tây và cầu gỗ resort lãng mạn.</li><li><strong>Đà Lạt &amp; Tây Nguyên:</strong> Đồi thông sương sớm, bờ hồ hoàng hôn và không khí se lạnh riêng tư.</li></ul><h2>Gói Chụp Cầu Hôn Tham Khảo</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p><p><strong>Gói Cầu Hôn Sài Gòn (tối đa 2 giờ):</strong> Từ 6.500.000đ ($250 USD) · lên kịch bản bí mật + chụp cầu hôn + chụp đính hôn sau đó + preview 48 giờ. <strong>Gói Cầu Hôn Điểm Đến (Đà Nẵng, Phú Quốc, Hội An, Đà Lạt):</strong> Từ 15.000.000đ ($650 USD).</p><h2>Câu Hỏi Thường Gặp Về Chụp Ảnh Cầu Hôn Bất Ngờ Tại Việt Nam</h2>${vnProposalFaqHtmlVi}<p><a href="/vi/contact/?service=Couple%20Session">Nhắn tin bí mật lên kịch bản cầu hôn</a> · <a href="/vi/saigon-wedding-photographer/">Chụp phóng sự cưới Sài Gòn</a> · <a href="/vi/ao-dai-photoshoot-saigon/">Chụp ảnh Áo Dài Sài Gòn</a></p></section>`,
    faqJsonLd: vnProposalFaqSchemaVi,
  },
  "/ao-dai-photoshoot-saigon/": {
    title: "Chụp Ảnh Áo Dài Sài Gòn (TP.HCM) — Cặp Đôi, Di Sản & Du Lịch | SINX PHOTO",
    desc: trimMetaDesc(
      "Dịch vụ chụp ảnh Áo Dài tự nhiên tại Sài Gòn (TP.HCM) cho cặp đôi, Việt kiều và du khách. Gợi ý thuê Áo Dài & makeup, lộ trình di sản sáng sớm, preview sau 48h.",
      158
    ),
    mainHtml: `<section class="section"><nav aria-label="Breadcrumb"><a href="/vi/">Trang chủ</a> / <span>Chụp Ảnh Áo Dài Sài Gòn</span></nav><h1>Chụp Ảnh Áo Dài Sài Gòn (TP.HCM) — Tự Nhiên, Tinh Tế &amp; Giàu Chất Di Sản</h1><p>Lưu giữ vẻ đẹp thanh lịch của tà Áo Dài giữa kiến trúc Đông Dương, những con phố rợp bóng cây và buổi sáng yên bình của Sài Gòn. SINX PHOTO đồng hành song ngữ Anh – Việt, gợi ý tiệm thuê/may Áo Dài uy tín (đủ size quốc tế), kết nối makeup tận khách sạn và gửi trước bộ ảnh preview trong vòng 48 giờ.</p><h2>Các Bộ Ảnh Áo Dài &amp; Di Sản Sài Gòn Thực Tế</h2><ul>${aoDaiStoriesListHtmlVi}</ul><h2>4 Cung Đường Chụp Ảnh Áo Dài Đẹp Nhất Sài Gòn</h2><ul><li><strong>Bảo tàng Mỹ thuật TP.HCM:</strong> Tường vàng Đông Dương, cửa chớp gỗ và hành lang gạch bông cổ điển — tuyệt đẹp cho Áo Dài lụa màu trắng, đỏ đô hoặc pastel.</li><li><strong>Bảo tàng TP.HCM (Dinh Gia Long):</strong> Cầu thang uốn lượn, mái vòm tân cổ điển và sân vườn râm mát.</li><li><strong>Bình minh Nhà hát Thành phố &amp; Bưu điện (06:15 – 08:15):</strong> Ánh nắng sớm dịu nhẹ, phố vắng người và cà phê sữa đá Sài Gòn.</li><li><strong>Con đường hoa, chung cư cũ &amp; chùa cổ Quận 1 – Quận 5:</strong> Chất Sài Gòn xưa hoài niệm, cực hợp chụp cùng máy film 35mm.</li></ul><h2>Gói Chụp Áo Dài Tham Khảo &amp; Chuẩn Bị Trọn Gói</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p><p><strong>Gói Chụp Áo Dài Cặp Đôi / Cá Nhân (2 giờ):</strong> Từ 6.500.000đ ($250 USD) · 1–2 địa điểm di sản · toàn bộ ảnh gốc chọn lọc + 35–50 ảnh chỉnh sửa kỹ · preview 48 giờ. <strong>Gói Pre-Wedding Áo Dài &amp; Hiện Đại (nửa ngày / trọn ngày):</strong> Từ 15.000.000đ ($650 USD).</p><h2>Câu Hỏi Thường Gặp Khi Chụp Ảnh Áo Dài Tại Sài Gòn</h2>${aoDaiFaqHtmlVi}<p><a href="/vi/contact/?service=Couple%20Session">Đặt lịch chụp Áo Dài Sài Gòn</a> · <a href="/vi/saigon-wedding-photographer/">Chụp phóng sự cưới Sài Gòn</a> · <a href="/vi/ho-chi-minh-city-couple-photographer/">Chụp ảnh cặp đôi TP.HCM</a></p></section>`,
    faqJsonLd: aoDaiFaqSchemaVi,
  },
  "/saigon-wedding-photographer/": {
    title: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) — Lễ Gia Tiên, Tiệc Cưới & SDE | SINX PHOTO",
    desc: trimMetaDesc(
      "Dịch vụ chụp ảnh & quay phim phóng sự cưới tự nhiên tại Sài Gòn (TP.HCM): Lễ Gia Tiên, tiệc thân mật, sảnh lớn (GEM Center, Chloe Gallery, The Myst) & SDE.",
      158
    ),
    mainHtml: `<section class="section"><nav aria-label="Breadcrumb"><a href="/vi/">Trang chủ</a> / <span>Chụp Phóng Sự Cưới Sài Gòn</span></nav><h1>Chụp &amp; Quay Phóng Sự Cưới Sài Gòn (TP.HCM) — Lễ Gia Tiên, Tiệc Thân Mật &amp; Sảnh Tiệc</h1><p>SINX PHOTO đồng hành lưu giữ trọn vẹn ngày trọng đại của hai bạn tại TP.HCM bằng ngôn ngữ phóng sự cưới tự nhiên, chân thật và không sắp đặt — từ những phút giây lắng đọng trong Lễ Gia Tiên sáng sớm, nghi thức trao nhẫn ngoài trời đến không khí bùng nổ của tiệc tối. Ekip song ngữ Anh – Việt, hỗ trợ combo Chụp + Quay đồng bộ &amp; dựng nhanh SDE chiếu tiệc, sao lưu 3 lớp và gửi ảnh preview trong 48 giờ.</p><h2>Các Bộ Ảnh Phóng Sự Cưới Thực Tế Tại TP.HCM</h2><ul>${saigonWeddingStoriesListHtmlVi}</ul><h2>4 Phong Cách &amp; Không Gian Cưới Tiêu Biểu Tại Sài Gòn</h2><ul><li><strong>Lễ Gia Tiên Truyền Thống &amp; Đa Văn Hóa:</strong> Bắt trọn từng nghi thức dâng hương, rót trà, trao sính lễ và giọt nước mắt của ba mẹ hai họ.</li><li><strong>Sảnh Tiệc Sang Trọng (GEM Center, White Palace, Rex Hotel, Asiana Plaza):</strong> Làm chủ ánh sáng sân khấu phức tạp, ghi lại trọn vẹn bài phát biểu và tương tác khách mời.</li><li><strong>Tiệc Cưới Thân Mật Boutique (The Myst Đồng Khởi, Park Hyatt, Villa Sông):</strong> Tinh tế, gần gũi, tôn trọng không gian riêng tư của những bữa tiệc 30–100 khách.</li><li><strong>Tiệc Cưới Sân Vườn &amp; Ven Sông (Chloe Gallery, SOFÉ Coffee, Thảo Điền):</strong> Ánh nắng hoàng hôn mềm mại, lời thề nguyện ngoài trời và điệu nhảy dưới ánh đèn dây.</li></ul><h2>Gói Chụp Phóng Sự Cưới Tham Khảo</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p><p><strong>Gói Phóng Sự Ngày Cưới Trọn Ngày:</strong> Từ 20.000.000đ ($1.000 USD) · Lễ Gia Tiên + Chuẩn bị + Tiệc tối · 2 máy ghi song song 2 thẻ nhớ · preview 48 giờ. <strong>Gói Tiệc Cưới Thân Mật / Elopement:</strong> Từ 18.000.000đ ($750 USD). Tùy chọn <strong>Combo Chụp + Quay Phóng Sự &amp; SDE chiếu tiệc</strong>.</p><h2>Câu Hỏi Thường Gặp Khi Đặt Chụp Phóng Sự Cưới Tại Sài Gòn</h2>${saigonWeddingFaqHtmlVi}<p><a href="/vi/contact/?service=Wedding%20day">Kiểm tra lịch trống &amp; nhận báo giá ngày cưới</a> · <a href="/vi/vietnam-destination-wedding-photographer/">Đám cưới điểm đến Đà Nẵng, Phú Quốc, Đà Lạt</a> · <a href="/vi/portfolio/videography/">Xem phim phóng sự cưới &amp; SDE</a></p></section>`,
    faqJsonLd: saigonWeddingFaqSchemaVi,
  },
  "/vietnam-destination-wedding-photographer/": {
    title: "Chụp Phóng Sự Đám Cưới Điểm Đến Việt Nam (Đà Nẵng, Phú Quốc, Đà Lạt) | SINX PHOTO",
    desc: trimMetaDesc(
      "Chụp ảnh & quay phim phóng sự đám cưới biển, resort & elopement tại Đà Nẵng, Hội An, Phú Quốc, Hồ Tràm & Đà Lạt. Báo phí di chuyển minh bạch, preview sau 48h.",
      158
    ),
    mainHtml: `<section class="section"><nav aria-label="Breadcrumb"><a href="/vi/">Trang chủ</a> / <span>Đám Cưới Điểm Đến Việt Nam</span></nav><h1>Chụp &amp; Quay Phóng Sự Đám Cưới Điểm Đến Việt Nam (Đà Nẵng, Phú Quốc, Hội An, Đà Lạt)</h1><p>Tổ chức đám cưới biển hoặc tiệc cưới cuối tuần tại InterContinental Đà Nẵng, Meliá Hồ Tràm, biệt thự biển Phú Quốc, phố cổ Hội An hay rừng thông Đà Lạt? SINX PHOTO đồng hành song ngữ Anh – Việt với ekip Chụp + Quay phóng sự đồng bộ, luôn đến trước 1 ngày khảo sát ánh sáng, báo chi phí di chuyển minh bạch không phí ẩn và giao ảnh preview trong vòng 48 giờ.</p><h2>Các Bộ Ảnh Đám Cưới Biển &amp; Elopement Thực Tế Khắp Việt Nam</h2><ul>${vnDestWeddingStoriesListHtmlVi}</ul><h2>4 Điểm Đến Đám Cưới &amp; Elopement Đẹp Nhất Việt Nam</h2><ul><li><strong>Đà Nẵng &amp; Hội An (Tháng 2 – Tháng 8):</strong> InterContinental Sun Peninsula, bãi biển bán đảo Sơn Trà và resort ven sông Hội An thanh bình.</li><li><strong>Hồ Tràm &amp; Phú Quốc (Tháng 11 – Tháng 4):</strong> Meliá Hồ Tràm, The Grand Hồ Tràm và bãi biển hoàng hôn hướng Tây riêng tư tại Phú Quốc.</li><li><strong>Đà Lạt &amp; Tây Nguyên (Tháng 11 – Tháng 5):</strong> Đồi thông sương sớm, biệt thự cao nguyên và elopement thác nước Đắk Nông đậm chất điện ảnh.</li><li><strong>Hành trình 2–3 ngày trọn vẹn:</strong> Tiệc chào đón hoàng hôn (Welcome Dinner), Lễ Gia Tiên, lễ thề nguyện bên biển &amp; tiệc tối dưới bầu trời sao.</li></ul><h2>Gói Chụp Đám Cưới Điểm Đến Tham Khảo</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p><p><strong>Gói Phóng Sự Ngày Cưới Điểm Đến:</strong> Từ 20.000.000đ ($1.000 USD) · <strong>Gói Elopement / Tiệc Thân Mật:</strong> Từ 18.000.000đ ($750 USD) · Tùy chọn <strong>Combo Chụp + Quay Phim &amp; SDE chiếu tiệc</strong> và lịch trình 2–3 ngày.</p><h2>Câu Hỏi Thường Gặp Về Đám Cưới Điểm Đến Tại Việt Nam</h2>${vnDestWeddingFaqHtmlVi}<p><a href="/vi/contact/?service=Wedding%20day">Nhận tư vấn &amp; báo giá đám cưới điểm đến</a> · <a href="/vi/saigon-wedding-photographer/">Chụp phóng sự cưới Sài Gòn</a> · <a href="/vi/blog/da-nang-beach-wedding-experience/">Kinh nghiệm tổ chức đám cưới biển Đà Nẵng</a></p></section>`,
    faqJsonLd: vnDestWeddingFaqSchemaVi,
  },
  "/portfolio/": {
    title: "Bộ Sưu Tập Ảnh & Phim Cưới Phóng Sự | SINX PHOTO",
    desc: trimMetaDesc(
      "Khám phá bộ sưu tập ảnh phóng sự cưới tại Sài Gòn, đám cưới biển Đà Nẵng, pre-wedding Đà Lạt, elopement Đắk Nông, ảnh film 35mm và phim cưới của SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Bộ Sưu Tập Ảnh &amp; Phim Cưới Phóng Sự — SINX PHOTO Sài Gòn</h1><p>Tuyển tập các bộ ảnh phóng sự ngày cưới, tiệc cưới thân mật tại GEM Center, The Myst Đồng Khởi, Asiana Plaza, Rex Hotel, SOFÉ Coffee, đám cưới biển InterContinental Đà Nẵng và chụp cặp đôi Áo Dài.</p><ul>${storiesListHtmlVi}</ul><p><a href="/vi/portfolio/photography/">Xem tất cả album ảnh</a> · <a href="/vi/portfolio/videography/">Xem phim cưới</a></p></section>`,
  },
  "/portfolio/photography/": {
    title: "Album Phóng Sự Cưới, Cặp Đôi & Cầu Hôn, Elopement | SINX PHOTO",
    desc: trimMetaDesc(
      `Xem trọn bộ ${(C.stories || []).length} album phóng sự cưới Sài Gòn, đám cưới biển Đà Nẵng, chụp cặp đôi, cầu hôn, đính hôn, Áo Dài, pre-wedding Đà Lạt, elopement và ảnh film 35mm từ SINX PHOTO.`,
      158
    ),
    mainHtml: `<section class="section"><h1>Album Ảnh Phóng Sự Cưới, Cặp Đôi &amp; Cầu Hôn, Elopement — SINX PHOTO</h1><p>Trọn bộ các câu chuyện ngày cưới, tiệc cưới sân vườn, lễ gia tiên truyền thống, chụp cặp đôi, cầu hôn &amp; đính hôn, Áo Dài Sài Gòn, Đà Nẵng – Hội An, pre-wedding Đà Lạt và ảnh film 35mm.</p><ul>${storiesListHtmlVi}</ul><p><a href="/vi/services/">Xem bảng giá dịch vụ</a> · <a href="/vi/contact/">Đặt lịch chụp cùng SINX PHOTO</a></p></section>`,
  },
  "/portfolio/videography/": {
    title: "Quay Phim Phóng Sự Cưới Sài Gòn & Việt Nam | SINX PHOTO",
    desc: trimMetaDesc(
      "Dịch vụ quay phim phóng sự cưới tự nhiên tại Sài Gòn (TP.HCM), Đà Nẵng, Đà Lạt, Phú Quốc — thu âm lời thề nguyện, combo Chụp + Quay đồng bộ và SDE chiếu tiệc.",
      158
    ),
    mainHtml: `<section class="section"><h1>Quay Phim Phóng Sự Cưới Sài Gòn &amp; Việt Nam — SINX PHOTO</h1><p>Những thước phim cưới phóng sự, pre-wedding, elopement và couple giàu cảm xúc tại TP.HCM (Sài Gòn), Đà Nẵng, Hội An, Đà Lạt và Phú Quốc — giữ trọn giọng nói thật, lời thề nguyện và nhịp thở tự nhiên của ngày cưới.</p>${filmsHtmlVi}<h2>Phong Cách Quay Phim Phóng Sự Cưới Tại SINX PHOTO</h2><article><h3>01 · Ekip Chụp &amp; Quay Đồng Bộ</h3><p>Đặt combo Chụp ảnh &amp; Quay phim cùng một ekip giúp đồng nhất màu sắc, nhịp kể chuyện và di chuyển tinh tế mà không che góc máy hay làm gián đoạn cảm xúc trong lễ gia tiên và tiệc tối.</p></article><article><h3>02 · Âm Thanh Thật &amp; Lời Thề Nguyện</h3><p>Thu âm trực tiếp lời chúc phúc của cha mẹ, lời thề nguyện riêng tư và bài phát biểu trong tiệc để mỗi thước phim đều lưu giữ giọng nói sống động nhiều năm về sau.</p></article><article><h3>03 · Phim Highlight, SDE Chiếu Tiệc &amp; Bản Full Phát Biểu</h3><p>Bàn giao phim phóng sự 5–8 phút chuẩn điện ảnh, tùy chọn dựng nhanh SDE (Same Day Edit) chiếu ngay tối tiệc và bản lưu trữ đầy đủ nghi lễ cùng các bài phát biểu.</p></article><p>Phục vụ tại TP.HCM (GEM Center, Rex Hotel, The Myst Đồng Khởi, Asiana Plaza, SOFÉ Coffee…) và đám cưới điểm đến tại Đà Nẵng, Hội An, Đà Lạt, Phú Quốc với báo giá trọn gói minh bạch không phí ẩn.</p><p><a href="/vi/portfolio/photography/">Xem album ảnh cưới</a> · <a href="/vi/services/">Xem bảng giá dịch vụ</a> · <a href="/vi/contact/?service=Videography">Tư vấn combo Chụp + Quay phim cưới</a></p></section>`,
  },
  "/international/": {
    title: "Chụp Ảnh Cưới, Cặp Đôi & Cầu Hôn Tại Việt Nam Cho Khách Quốc Tế | SINX PHOTO",
    desc: trimMetaDesc(
      "Nhiếp ảnh gia song ngữ Anh – Việt tại TP.HCM & khắp Việt Nam cho khách quốc tế và Việt kiều: chụp cặp đôi, cầu hôn bất ngờ, Áo Dài, Lễ Gia Tiên & đám cưới điểm đến.",
      158
    ),
    mainHtml: `<section class="section"><h1>Dành Cho Cặp Đôi Quốc Tế &amp; Việt Kiều Đến Việt Nam Chụp Ảnh</h1><p>SINX PHOTO đồng hành trọn gói song ngữ Anh – Việt cho các buổi chụp cặp đôi du lịch, cầu hôn bất ngờ, đính hôn, trăng mật, chụp Áo Dài, Lễ Gia Tiên và đám cưới điểm đến tại Sài Gòn (TP.HCM), Hội An, Đà Nẵng, Đà Lạt, Phú Quốc và Hồ Tràm.</p><h2>Các Điểm Đến Nổi Bật Tại Việt Nam</h2><ul>${destHtmlVi}</ul><h2>Quy Trình Đặt Lịch Từ Xa</h2><ol>${stepsHtmlVi}</ol><h2>Cẩm Nang Lên Kế Hoạch Chụp Ảnh Tại Việt Nam</h2><ul><li><a href="/vi/blog/ho-chi-minh-city-couple-engagement-photoshoot/">8 Địa Điểm Chụp Ảnh Cặp Đôi, Đính Hôn &amp; Trăng Mật Đẹp Nhất TP.HCM (Sài Gòn)</a></li><li><a href="/vi/blog/how-to-plan-a-surprise-proposal-in-vietnam/">Kinh Nghiệm Lên Kế Hoạch Cầu Hôn Bất Ngờ Tại Việt Nam</a></li><li><a href="/vi/blog/vietnamese-tea-ceremony-guide/">Trình Tự Nghi Thức Lễ Gia Tiên Cho Cặp Đôi &amp; Việt Kiều</a></li><li><a href="/vi/blog/da-nang-beach-wedding-experience/">Kinh Nghiệm Tổ Chức Đám Cưới Biển Đà Nẵng</a></li></ul><p><a href="/vi/portfolio/photography/?category=couple">Xem album Cặp đôi &amp; Cầu hôn</a> · <a href="/vi/services/">Xem gói dịch vụ</a> · <a href="/vi/contact/">Liên hệ lên kế hoạch</a></p></section>`,
  },
  "/services/": {
    title: "Dịch Vụ & Bảng Giá Chụp Ảnh Phóng Sự Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Bảng giá tham khảo rõ ràng cho dịch vụ chụp ảnh phóng sự cưới, tiệc cưới thân mật, chụp cặp đôi Áo Dài Sài Gòn, pre-wedding và elopement của SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Dịch Vụ &amp; Bảng Giá Chụp Ảnh Cưới, Cặp Đôi &amp; Elopement</h1><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p>${packagesHtmlVi}<p><a href="/vi/contact/">Nhận báo giá chi tiết theo lịch trình</a> · <a href="/vi/faq/">Câu hỏi thường gặp</a></p></section>`,
  },
  "/blog/": {
    title: "Nhật Ký & Cẩm Nang Chụp Ảnh Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Nơi chia sẻ kinh nghiệm chụp & quay phóng sự cưới Sài Gòn, câu chuyện ngày cưới của các cặp đôi, hướng dẫn Lễ Gia Tiên, cầu hôn, Áo Dài và ảnh film 35mm.",
      158
    ),
    mainHtml: `<section class="section"><h1>Nhật Ký &amp; Cẩm Nang Chụp Ảnh Cưới — SINX PHOTO</h1><p>Nơi chia sẻ kinh nghiệm thực tế và những câu chuyện riêng của từng cặp đôi — từ chụp &amp; quay phóng sự cưới tại Sài Gòn, đám cưới biển Đà Nẵng, Lễ Gia Tiên, chụp cầu hôn &amp; film 35mm cho đến Áo Dài và elopement khắp Việt Nam.</p><ul>${blogsListHtmlVi}</ul></section>`,
  },
  "/info/": {
    title: "Thông Tin & Hướng Dẫn Chụp Ảnh | SINX PHOTO",
    desc: trimMetaDesc(
      "Tổng hợp thông tin về SINX PHOTO Sài Gòn: giới thiệu nhiếp ảnh gia, bảng giá dịch vụ, cẩm nang khách quốc tế, câu hỏi thường gặp và kênh đặt lịch.",
      158
    ),
    mainHtml: `<section class="section"><h1>Thông Tin &amp; Liên Kết Nhanh — SINX PHOTO Sài Gòn</h1><p>Mọi thông tin cần thiết để chuẩn bị cho ngày cưới, buổi chụp cặp đôi hoặc elopement của bạn tại Việt Nam.</p><ul><li><a href="/vi/about-us/">Về chúng tôi — Giới thiệu Tịnh &amp; SINX PHOTO</a></li><li><a href="/vi/services/">Dịch vụ &amp; Bảng giá</a></li><li><a href="/vi/international/">Hướng dẫn cho cặp đôi Việt kiều &amp; quốc tế</a></li><li><a href="/vi/faq/">Câu hỏi thường gặp</a></li><li><a href="/vi/contact/">Liên hệ &amp; Đặt lịch</a></li></ul></section>`,
  },
  "/about-us/": {
    title: "Về Chúng Tôi — Nhiếp Ảnh Gia Phóng Sự Cưới Sài Gòn | SINX PHOTO",
    desc: trimMetaDesc(
      "Tìm hiểu về Tịnh và SINX PHOTO — phong cách nhiếp ảnh phóng sự cưới tự nhiên, tinh tế và giàu cảm xúc tại Sài Gòn (TP.HCM) và khắp Việt Nam.",
      158
    ),
    mainHtml: `<section class="section"><h1>${esc(about.titleVi || "Về Chúng Tôi — SINX PHOTO")}</h1><p>${esc(about.body1Vi)}</p><p>${esc(about.body2Vi)}</p><blockquote>${esc(about.quote1Vi)}</blockquote><blockquote>${esc(about.quote2Vi)}</blockquote>${pillarsHtmlVi}<p><a href="/vi/contact/">Đặt lịch cùng SINX PHOTO</a> · <a href="/vi/portfolio/photography/">Xem bộ sưu tập ảnh cưới</a></p></section>`,
  },
  "/faq/": {
    title: "Câu Hỏi Thường Gặp Về Chụp Ảnh & Quay Phim Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Giải đáp chi tiết về chụp ảnh & quay phim phóng sự cưới Sài Gòn, combo Chụp + Quay, không phí ẩn, thuê Áo Dài, cầu hôn, film 35mm, sao lưu và bàn giao ảnh.",
      158
    ),
    mainHtml: `<section class="section"><h1>Câu Hỏi Thường Gặp Về Chụp Ảnh &amp; Quay Phim Cưới — SINX PHOTO</h1><p>Mọi giải đáp rõ ràng về phong cách phóng sự tự nhiên, combo Chụp + Quay &amp; SDE, chụp Áo Dài &amp; cầu hôn Sài Gòn, đám cưới điểm đến, chính sách không phí ẩn, sao lưu dữ liệu và thời gian nhận ảnh/phim.</p>${faqHtmlVi}<p><a href="/vi/services/">Xem dịch vụ &amp; bảng giá</a> · <a href="/vi/contact/">Còn câu hỏi khác? Nhắn ngay cho SINX PHOTO</a></p></section>`,
    faqJsonLd: faqSchemaVi,
  },
  "/contact/": {
    title: "Liên Hệ & Đặt Lịch Chụp Ảnh Cưới Sài Gòn | SINX PHOTO",
    desc: trimMetaDesc(
      "Liên hệ SINX PHOTO để kiểm tra lịch trống và nhận tư vấn chụp phóng sự cưới, tiệc cưới thân mật, cặp đôi Áo Dài, pre-wedding tại Sài Gòn và khắp Việt Nam.",
      158
    ),
    mainHtml: `<section class="section"><h1>Các Gói Chụp Tham Khảo &amp; Đặt Lịch Chụp Ảnh Cưới — SINX PHOTO</h1><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p>${packagesHtmlVi}<h2>Liên Hệ &amp; Đặt Lịch Chụp Ảnh Cưới Tại Sài Gòn &amp; Việt Nam</h2><p>Kể cho SINX PHOTO nghe về ngày cưới, buổi chụp cặp đôi Áo Dài, pre-wedding hoặc elopement của hai bạn tại Sài Gòn, Đà Lạt, Đà Nẵng, Hội An, Phú Quốc.</p><ul><li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li><li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li><li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li><li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li><li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li><li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li><li>Thời gian phản hồi: ${esc(contact.responseTimeVi)}</li></ul><p><a href="/vi/portfolio/photography/">Xem album ảnh</a> · <a href="/vi/faq/">Câu hỏi thường gặp</a></p></section>`,
  },
  "/follow/": {
    title: "Theo Dõi SINX PHOTO — Album Cưới Mới Nhất",
    desc: trimMetaDesc(
      "Theo dõi những bộ ảnh phóng sự cưới, cặp đôi Áo Dài Sài Gòn và ảnh film 35mm mới nhất của SINX PHOTO trên Instagram, Facebook và WhatsApp.",
      158
    ),
    mainHtml: `<section class="section"><h1>Theo Dõi SINX PHOTO — Những Câu Chuyện Ảnh Mới Nhất</h1><p>Cập nhật các bộ ảnh phóng sự cưới, cặp đôi Sài Gòn và khung hình film mới nhất trên Instagram và Facebook.</p><ul><li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li><li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li><li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li><li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li><li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li><li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li></ul></section>`,
  },
  "/privacy/": {
    title: "Chính Sách Bảo Mật | SINX PHOTO",
    desc: trimMetaDesc(
      "Chính sách bảo mật thông tin liên hệ, thư viện ảnh khách hàng riêng tư và quyền sử dụng hình ảnh tại SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Chính Sách Bảo Mật — SINX PHOTO</h1><p>Thông tin liên hệ đặt lịch, thư viện ảnh riêng tư của khách hàng và quyền đồng ý sử dụng hình ảnh tại SINX PHOTO. Mọi yêu cầu hỗ trợ vui lòng gửi về <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>.</p></section>`,
  },
};

const block =
  `// STORY_SEO:BEGIN (auto-generated by scripts/gen-story-seo.js)\n` +
  `const STORY_SEO = ${JSON.stringify(storyMap, null, 2)};\n` +
  `const BLOG_SEO = ${JSON.stringify(blogMap, null, 2)};\n` +
  `const ROUTE_SEO_VI = ${JSON.stringify(routeSeoVi, null, 2)};\n` +
  `// STORY_SEO:END`;

const wp = path.join(root, "worker.js");
let w = fs.readFileSync(wp, "utf8");
w = /\/\/ STORY_SEO:BEGIN[\s\S]*?\/\/ STORY_SEO:END/.test(w)
  ? w.replace(/\/\/ STORY_SEO:BEGIN[\s\S]*?\/\/ STORY_SEO:END/, block)
  : w.replace(/(const SAFE_MEDIA_KEY_RE[^\n]*\n)/, `$1\n${block}\n`);
fs.writeFileSync(wp, w);

const routeStaticMain = {
  "index.html": `
      <section class="section">
        <h1>Vietnam Wedding Photographer &amp; Ho Chi Minh City Couple Photographer — SINX PHOTO</h1>
        <p>English-speaking Vietnam wedding photographer and Ho Chi Minh City couple photographer specializing in documentary wedding day reportage, Saigon engagement, surprise proposal, honeymoon, Ao Dai, pre-wedding, and destination elopement photography &amp; videography across Ho Chi Minh City (Saigon), Da Nang, Hoi An, Phu Quoc, Da Lat, Vung Tau, and Ho Tram.</p>
        <h2>About Tinh &amp; SINX PHOTO — Vietnam Documentary Wedding Photographer</h2>
        <p>${esc(about.body1En)}</p>
        <p>${esc(about.body1Vi)}</p>
        <h2>Vietnam Wedding &amp; Ho Chi Minh City Couple Photography Stories</h2>
        <ul>
          ${storiesListHtmlEn}
        </ul>
        <h2>Vietnam Wedding &amp; Ho Chi Minh City Photoshoot Guides</h2>
        <ul>
          ${blogsListHtmlEn}
        </ul>
        <p><a href="/saigon-wedding-photographer/">Saigon Wedding Photographer</a> · <a href="/vietnam-destination-wedding-photographer/">Vietnam Destination Wedding Photographer</a> · <a href="/ho-chi-minh-city-couple-photographer/">Ho Chi Minh City Couple Photographer</a> · <a href="/vietnam-surprise-proposal-photographer/">Vietnam Surprise Proposal Photographer</a> · <a href="/ao-dai-photoshoot-saigon/">Ao Dai Photoshoot Saigon</a> · <a href="/international/">For International Couples Visiting Vietnam</a> · <a href="/services/">Services &amp; Pricing</a> · <a href="/contact/">Contact &amp; Booking</a></p>
      </section>`,

  "ho-chi-minh-city-couple-photographer/index.html": `
      <section class="section">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Ho Chi Minh City Couple Photographer</span></nav>
        <span class="eyebrow">HO CHI MINH CITY (SAIGON) · COUPLE, ENGAGEMENT &amp; HONEYMOON</span>
        <h1>Ho Chi Minh City Couple &amp; Engagement Photographer</h1>
        <p>Looking for an English-speaking Ho Chi Minh City couple photographer who captures honest, unposed moments instead of stiff studio poses? Based right in Saigon with zero local travel fees, SINX PHOTO photographs visiting couples, engagements, honeymoons, secret surprise proposals, heritage Ao Dai portraits, and 35mm analog film walks across Ho Chi Minh City — with curated previews delivered within 48 hours.</p>
        <h2>Featured Ho Chi Minh City Couple &amp; Engagement Stories</h2>
        <ul>
          ${hcmcStoriesListHtmlEn}
        </ul>
        <h2>Who Our Saigon Couple Sessions Are Designed For</h2>
        <ul>
          <li><strong>Visiting &amp; Honeymoon Couples:</strong> Relaxed 2-hour walks across District 1 and the riverfront that fit smoothly into your Vietnam travel itinerary.</li>
          <li><strong>Saigon Engagement &amp; Pre-Wedding Shoots:</strong> Story-led frames blending French-Indochine architecture, historic museums, and skyline sunset views.</li>
          <li><strong>Secret Surprise Proposals in Ho Chi Minh City:</strong> Discreet undercover planning via WhatsApp with exact coordinates, light cues, and immediate celebratory portraits.</li>
          <li><strong>Heritage Ao Dai &amp; 35mm Analog Film:</strong> Curated Ao Dai rental recommendations, hotel hair &amp; makeup referrals, and optional 35mm color or monochrome film rolls.</li>
        </ul>
        <h2>4 Signature 2-Hour Couple Photoshoot Routes in Ho Chi Minh City</h2>
        <ul>
          <li><strong>Heritage District 1 Sunrise Walk (06:15 – 08:15):</strong> Saigon Opera House → Central Post Office → Book Street → authentic morning iced coffee before the traffic arrives.</li>
          <li><strong>Indochine Architecture &amp; Museums (08:00 – 10:00 or 14:30 – 16:30):</strong> Ho Chi Minh City Museum of Fine Arts yellow arches &amp; spiral staircase → Ho Chi Minh City Museum domed rotunda.</li>
          <li><strong>Ba Son Bridge &amp; Saigon Riverfront Sunset (16:15 – 18:15):</strong> Golden-hour breezes beside Ba Son Bridge, Thu Thiem Riverfront Park, and glowing Landmark 81 skyline at blue hour.</li>
          <li><strong>Old Saigon &amp; Ao Dai Heritage Walk:</strong> Vintage apartment courtyards, blossom-lined riverside paths, lantern alleys, and quiet temple architecture.</li>
        </ul>
        <h2>Indicative Starting Packages &amp; Remote Booking</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        <ul>
          <li><strong>Saigon Couple &amp; Engagement Session (2 hours · From $250 / 6,500,000 VND):</strong> 1–2 iconic Ho Chi Minh City spots, all curated unedited photos + 35–50 hand-edited high-resolution images, private online gallery, and 48-hour preview highlights.</li>
          <li><strong>Before the Vows Pre-Wedding (Half-day or full-day · From $650 / 15,000,000 VND):</strong> Multiple Saigon neighborhoods or destination route, 250+ edited color &amp; monochrome photographs, full lighting and outfit timeline guidance.</li>
        </ul>
        <h2>Ho Chi Minh City Couple Photoshoot FAQ</h2>
        ${hcmcCoupleFaqHtmlEn}
        <h2>Related Saigon Planning Guides</h2>
        <ul>
          <li><a href="/saigon-wedding-photographer/">Saigon Wedding Photographer (Documentary, Tea Ceremony &amp; SDE)</a></li>
          <li><a href="/vietnam-surprise-proposal-photographer/">Vietnam Surprise Proposal Photographer (Saigon, Da Nang, Phu Quoc &amp; Hoi An)</a></li>
          <li><a href="/ao-dai-photoshoot-saigon/">Ao Dai Photoshoot Saigon (Ho Chi Minh City Heritage &amp; Couple Guide)</a></li>
          <li><a href="/blog/ho-chi-minh-city-couple-engagement-photoshoot/">Best Places for a Couple, Engagement or Honeymoon Photoshoot in Ho Chi Minh City (Saigon)</a></li>
        </ul>
        <p><a href="/contact/?service=Couple%20Session">Check Availability &amp; Book Your Saigon Session</a> · <a href="/international/">Guide for International Couples Visiting Vietnam</a> · <a href="/services/">View All Services &amp; Pricing</a></p>
      </section>`,

  "vietnam-surprise-proposal-photographer/index.html": `
      <section class="section">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Vietnam Surprise Proposal Photographer</span></nav>
        <span class="eyebrow">VIETNAM SURPRISE PROPOSAL · SAIGON, DA NANG, HOI AN &amp; PHU QUOC</span>
        <h1>Vietnam Surprise Proposal Photographer — Discreet, Undercover &amp; Unposed</h1>
        <p>Planning to ask the biggest question of your life in Vietnam? SINX PHOTO is an English-speaking surprise proposal photographer based in Ho Chi Minh City (Saigon) and available across Da Nang, Hoi An, Phu Quoc, Ho Tram, and Da Lat. We help you secretly plan the exact spot, light, and cue over WhatsApp, blend in completely with silent-shutter cameras and zero intrusive flash, capture the raw "Yes!", and guide a relaxed celebratory engagement walk — with curated preview highlights delivered within 48 hours.</p>
        <h2>Real Vietnam Proposal, Engagement &amp; Couple Stories</h2>
        <ul>
          ${vnProposalStoriesListHtmlEn}
        </ul>
        <h2>How We Keep Your Proposal 100% Secret — 4-Step Undercover Playbook</h2>
        <ol>
          <li><strong>Secret WhatsApp Planning &amp; Exact Pin Drop:</strong> Share your dates and city; we send Google Maps pins, golden-hour timing, angle diagrams, and a simple natural cue so nothing feels scripted.</li>
          <li><strong>Undercover Positioning &amp; Zero Harsh Flash:</strong> We arrive 30 minutes early dressed like casual tourists or cafe guests using silent shutters, telephoto glass, and fast low-light lenses.</li>
          <li><strong>The Unrehearsed "Yes!" Moment:</strong> Every heartbeat — the pause, the drop to one knee, the gasp, happy tears, and embrace — captured candidly without interrupting your privacy.</li>
          <li><strong>Celebratory Engagement Walk &amp; 48h Previews:</strong> After giving you a few quiet minutes together, we step over for a relaxed 45–60 minute engagement portrait walk and deliver 15–20 edited sneak peeks within 48 hours.</li>
        </ol>
        <h2>4 Iconic Vietnam Surprise Proposal Destinations</h2>
        <ul>
          <li><strong>Ho Chi Minh City (Saigon):</strong> Thu Thiem riverfront and Ba Son Bridge at golden hour, private District 1 rooftops overlooking the skyline, or quiet French-Indochine courtyards.</li>
          <li><strong>Da Nang &amp; Hoi An:</strong> Dramatic Son Tra Peninsula viewpoints, secluded resort beaches, and serene lantern-lit riverside corners away from tourist crowds.</li>
          <li><strong>Phu Quoc &amp; Ho Tram:</strong> West-facing sunset beaches, quiet coastal jetties, and luxury beachfront villas designed for total privacy.</li>
          <li><strong>Da Lat &amp; Central Highlands:</strong> Misty pine forests at sunrise, tranquil lakeside docks, and cool highland twilight.</li>
        </ul>
        <h2>Indicative Starting Proposal Packages</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        <ul>
          <li><strong>Ho Chi Minh City (Saigon) Surprise Proposal (Up to 2 hours · From $250 / 6,500,000 VND):</strong> Secret planning via WhatsApp, discreet proposal coverage, post-Yes engagement portrait walk, all curated unedited photos + 35–50 edited high-resolution images, and 48-hour preview highlights.</li>
          <li><strong>Vietnam Destination Surprise Proposal (Da Nang, Phu Quoc, Hoi An, Da Lat · From $650 / 15,000,000 VND):</strong> On-location scouting, secret planning, discreet proposal &amp; extended engagement session, 250+ edited color &amp; monochrome photographs, and 48-hour sneak peeks.</li>
        </ul>
        <h2>Vietnam Surprise Proposal FAQ</h2>
        ${vnProposalFaqHtmlEn}
        <h2>Related Proposal &amp; Saigon Guides</h2>
        <ul>
          <li><a href="/blog/how-to-plan-a-surprise-proposal-in-vietnam/">How to Plan a Surprise Proposal in Vietnam (Saigon, Da Nang, Phu Quoc &amp; Hoi An)</a></li>
          <li><a href="/blog/saigon-proposal-35mm-film-guide/">Saigon Surprise Proposal &amp; 35mm Analog Film Guide</a></li>
          <li><a href="/ho-chi-minh-city-couple-photographer/">Ho Chi Minh City Couple &amp; Engagement Photographer</a></li>
          <li><a href="/ao-dai-photoshoot-saigon/">Ao Dai Photoshoot Saigon (Ho Chi Minh City)</a></li>
        </ul>
        <p><a href="/contact/?service=Couple%20Session">Message Secretly to Plan Your Proposal</a> · <a href="/international/">Guide for International Couples Visiting Vietnam</a> · <a href="/services/">View All Services &amp; Pricing</a></p>
      </section>`,

  "ao-dai-photoshoot-saigon/index.html": `
      <section class="section">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Ao Dai Photoshoot Saigon</span></nav>
        <span class="eyebrow">SAIGON (HO CHI MINH CITY) · AO DAI HERITAGE &amp; COUPLE PORTRAITS</span>
        <h1>Ao Dai Photoshoot Saigon (Ho Chi Minh City) — Editorial, Authentic &amp; Unposed</h1>
        <p>Celebrate Vietnamese elegance in Ho Chi Minh City with a relaxed, documentary-style Ao Dai photoshoot. Whether you are a visiting couple, Viet Kieu reconnecting with family roots, celebrating an engagement or tea ceremony, or traveling solo, SINX PHOTO guides you through trusted Saigon Ao Dai rentals (including international sizes), bilingual hotel hair &amp; makeup referrals, crowd-free sunrise Indochine routes, and curated preview highlights delivered within 48 hours.</p>
        <h2>Real Saigon Ao Dai &amp; Heritage Stories</h2>
        <ul>
          ${aoDaiStoriesListHtmlEn}
        </ul>
        <h2>4 Iconic Saigon Ao Dai Photoshoot Locations &amp; Routes</h2>
        <ul>
          <li><strong>Ho Chi Minh City Museum of Fine Arts (08:00 – 10:00):</strong> Yellow French-Indochine colonnades, louvered timber shutters, spiral staircase, and vintage floor tiles — flattering white, crimson, and pastel silk Ao Dai.</li>
          <li><strong>Ho Chi Minh City Museum / Gia Long Palace (08:00 – 10:00 or 14:30 – 16:30):</strong> Sweeping neoclassical marble staircase, domed rotunda, and shaded garden paths.</li>
          <li><strong>Saigon Opera House &amp; Central Post Office Sunrise (06:15 – 08:15):</strong> Soft golden morning light, peaceful District 1 boulevards, and a candid iced coffee stop.</li>
          <li><strong>Blossom Paths, Old Saigon Apartments &amp; District 5 Temples:</strong> Nostalgic wooden balconies, riverside flowers, and tranquil incense-lit courtyards — ideal for optional 35mm analog film.</li>
        </ul>
        <h2>Effortless Preparation — Rentals, Styling &amp; 35mm Film</h2>
        <ol>
          <li><strong>Curated Ao Dai Rental &amp; Tailor List:</strong> Vetted District 1 &amp; District 3 boutiques carrying matching couple sets and international sizing, plus color advice for Saigon architecture.</li>
          <li><strong>Hotel Hair &amp; Makeup Referrals:</strong> Bilingual artists who arrive right at your hotel before sunrise for timeless buns or soft waves.</li>
          <li><strong>Graceful, Unposed Direction:</strong> Natural walking, conversation, and gentle prompts so your Ao Dai flows authentically — never stiff or costume-like.</li>
          <li><strong>48-Hour Preview Highlights:</strong> Receive 15–20 hand-edited digital highlights within 48 hours (plus optional 35mm film rolls) and full gallery in 7–10 days.</li>
        </ol>
        <h2>Indicative Starting Ao Dai Photoshoot Packages</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        <ul>
          <li><strong>Saigon Ao Dai Couple or Portrait Session (2 hours · From $250 / 6,500,000 VND):</strong> 1–2 heritage locations in Ho Chi Minh City, all curated unedited photos + 35–50 hand-edited high-resolution images, private online gallery, rental referrals, and 48-hour previews.</li>
          <li><strong>Extended Ao Dai &amp; Contemporary Pre-Wedding (Half-day / full-day · From $650 / 15,000,000 VND):</strong> Pair classic Ao Dai heritage stops with modern outfits at Ba Son Bridge and Thu Thiem sunset, 250+ edited photos.</li>
        </ul>
        <h2>Ao Dai Photoshoot Saigon FAQ</h2>
        ${aoDaiFaqHtmlEn}
        <h2>Related Saigon Heritage &amp; Couple Guides</h2>
        <ul>
          <li><a href="/blog/ao-dai-saigon-guide/">Top 10 Saigon Photoshoot Locations for Couples &amp; Ao Dai</a></li>
          <li><a href="/blog/vietnamese-tea-ceremony-guide/">Vietnamese Tea Ceremony (Lễ Gia Tiên) Photography Guide</a></li>
          <li><a href="/saigon-wedding-photographer/">Saigon Documentary Wedding Photographer</a></li>
          <li><a href="/ho-chi-minh-city-couple-photographer/">Ho Chi Minh City Couple &amp; Engagement Photographer</a></li>
        </ul>
        <p><a href="/contact/?service=Couple%20Session">Book Your Saigon Ao Dai Photoshoot</a> · <a href="/international/">Guide for International Couples Visiting Vietnam</a> · <a href="/services/">View All Services &amp; Pricing</a></p>
      </section>`,

  "saigon-wedding-photographer/index.html": `
      <section class="section">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Saigon Wedding Photographer</span></nav>
        <span class="eyebrow">HO CHI MINH CITY (SAIGON) · DOCUMENTARY WEDDING PHOTOGRAPHY &amp; FILMS</span>
        <h1>Saigon Wedding Photographer — Honest Documentary Reportage, Tea Ceremonies &amp; SDE Films</h1>
        <p>Your wedding day in Ho Chi Minh City shouldn't feel like a rehearsed photoshoot. SINX PHOTO is an English-speaking Saigon wedding photographer and unified documentary film team specializing in Vietnamese Tea Ceremonies (Lễ Gia Tiên), intimate boutique hotel weddings, riverside garden vows, and grand ballroom celebrations at GEM Center, Chloe Gallery, The Myst Dong Khoi, Rex Hotel, White Palace, and Asiana Plaza — with dual-card redundancy, optional Same Day Edit (SDE), and 48-hour preview highlights.</p>
        <h2>Real Saigon Documentary Wedding Galleries</h2>
        <ul>
          ${saigonWeddingStoriesListHtmlEn}
        </ul>
        <h2>4 Saigon Wedding Styles &amp; Premier Venues We Know Inside-Out</h2>
        <ul>
          <li><strong>Vietnamese Tea Ceremonies (Lễ Gia Tiên) &amp; Cross-Cultural Weddings:</strong> Bilingual English–Vietnamese guidance bridging both families with sensitivity to every ancestral ritual, tea pour, and proud parental tear.</li>
          <li><strong>Grand Ballrooms &amp; Heritage Hotels (GEM Center, White Palace, Rex Hotel, Asiana Plaza):</strong> Confident mixed-lighting mastery for crisp speeches, entrance choreography, and authentic guest energy.</li>
          <li><strong>Intimate Boutique Weddings (The Myst Dong Khoi, Park Hyatt, Villa Song):</strong> Quiet, unobtrusive presence designed for meaningful 30–100 guest gatherings.</li>
          <li><strong>Garden &amp; Riverside Celebrations (Chloe Gallery, SOFÉ Coffee, Thao Dien):</strong> Golden-hour outdoor vows, string-light dinners, and joyful dancefloor storytelling.</li>
        </ul>
        <h2>How We Document Your Saigon Wedding Day</h2>
        <ol>
          <li><strong>Pre-Wedding Timeline &amp; Venue Consultation:</strong> We review your Lễ Gia Tiên timing, portrait window, and lighting flow ahead of time so the day breathes naturally.</li>
          <li><strong>Two Complementary Documentary Angles:</strong> While one frame stays close to your vows and parents' hands, the second catches wide atmosphere and candid guest reactions.</li>
          <li><strong>Unified Photo + Documentary Film &amp; SDE:</strong> Optional synchronized videography capturing live vows and parent blessings — plus Same Day Edit (SDE) screened at your reception.</li>
          <li><strong>Triple-Backup Security &amp; 48h Previews:</strong> Dual-card recording on every camera, 3-layer same-night backup, 30–50 sneak peeks in 48 hours, and full high-resolution gallery in 3–4 weeks.</li>
        </ol>
        <h2>Indicative Starting Wedding Day Packages</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        <ul>
          <li><strong>Full Documentary Wedding Day (From $1,000 / 20,000,000 VND):</strong> Complete coverage from Tea Ceremony (Lễ Gia Tiên) &amp; getting ready through evening reception, dual-card backup, private online gallery, and 48-hour previews.</li>
          <li><strong>Intimate Wedding &amp; Elopement (From $750 / 18,000,000 VND):</strong> Tailored for boutique celebrations, garden vows, and multi-cultural gatherings — with optional unified Photo + Film &amp; Same Day Edit (SDE).</li>
        </ul>
        <h2>Saigon Wedding Photography FAQ</h2>
        ${saigonWeddingFaqHtmlEn}
        <h2>Related Saigon Wedding Guides</h2>
        <ul>
          <li><a href="/vietnam-destination-wedding-photographer/">Vietnam Destination Wedding Photographer (Da Nang, Phu Quoc, Hoi An &amp; Da Lat)</a></li>
          <li><a href="/blog/vietnamese-tea-ceremony-guide/">Vietnamese Tea Ceremony (Lễ Gia Tiên) Guide for Couples &amp; Viet Kieu</a></li>
          <li><a href="/blog/phong-su-cuoi-vs-truyen-thong/">Documentary Wedding Photography vs. Traditional Photography in Vietnam</a></li>
          <li><a href="/portfolio/videography/">Documentary Wedding Films &amp; Same Day Edit (SDE)</a></li>
        </ul>
        <p><a href="/contact/?service=Wedding%20day">Check Availability for Your Wedding Date</a> · <a href="/portfolio/photography/?category=wedding">View All Wedding Day Galleries</a> · <a href="/services/">View All Services &amp; Pricing</a></p>
      </section>`,

  "vietnam-destination-wedding-photographer/index.html": `
      <section class="section">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Vietnam Destination Wedding Photographer</span></nav>
        <span class="eyebrow">VIETNAM DESTINATION WEDDINGS · DA NANG, HOI AN, PHU QUOC, HO TRAM &amp; DA LAT</span>
        <h1>Vietnam Destination Wedding Photographer — Beach Resorts, Elopements &amp; Multi-Day Stories</h1>
        <p>Planning a destination beach wedding or multi-day resort celebration in Vietnam? Based in Ho Chi Minh City and traveling nationwide, SINX PHOTO photographs luxury resort weddings and adventurous elopements at InterContinental Da Nang, Meliá Ho Tram, Phu Quoc sunset beaches, Hoi An riverside estates, Da Lat pine forests, and Central Highlands waterfalls — with unified Photo + Documentary Film &amp; SDE, transparent travel logistics, early scouting, and 48-hour preview highlights.</p>
        <h2>Real Vietnam Destination Weddings &amp; Elopements</h2>
        <ul>
          ${vnDestWeddingStoriesListHtmlEn}
        </ul>
        <h2>4 Premier Destination Wedding Regions in Vietnam</h2>
        <ul>
          <li><strong>Da Nang &amp; Hoi An (Best Feb – Aug):</strong> InterContinental Danang Sun Peninsula, private oceanfront resorts, Son Tra cliffs, and lantern-lit riverside dinners.</li>
          <li><strong>Ho Tram &amp; Phu Quoc (Best Nov – Apr):</strong> Meliá Ho Tram, The Grand Ho Tram, and west-facing Phu Quoc sunset beaches ideal for barefoot vows and ocean-breeze receptions.</li>
          <li><strong>Da Lat &amp; Central Highlands (Best Nov – May):</strong> Cool pine-forest estates, misty lakefront vows, and cinematic waterfall elopements in Dak Nong.</li>
          <li><strong>Multi-Day Celebrations (2–3 Days):</strong> Seamless documentary coverage across Welcome Dinners, Vietnamese Tea Ceremonies or Indian ceremonies, beach vows, and farewell brunches.</li>
        </ul>
        <h2>Stress-Free Destination Wedding Logistics</h2>
        <ol>
          <li><strong>Early Arrival &amp; Venue Scouting:</strong> We arrive at least 1 day early to walk the resort with your planner, test sunset angles, and confirm covered rain backup spaces.</li>
          <li><strong>Transparent At-Cost Travel Quotes:</strong> Clear upfront USD / VND pricing with exact flight and hotel costs listed — zero hidden destination surcharges.</li>
          <li><strong>Unified Photo + Documentary Film &amp; SDE:</strong> Cohesive color, wind-clean vow audio, and optional Same Day Edit (SDE) screened right at your resort dinner.</li>
          <li><strong>On-the-Road 3-Layer Backup &amp; 48h Previews:</strong> Dual-card recording + travel SSD redundancy on-site, plus 30–50 sneak peeks in 48 hours while guests are still celebrating.</li>
        </ol>
        <h2>Indicative Starting Destination Wedding Packages</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        <ul>
          <li><strong>Destination Full Wedding Day (From $1,000 / 20,000,000 VND + travel at cost):</strong> Complete documentary coverage across Da Nang, Hoi An, Phu Quoc, Ho Tram, or Da Lat with 48-hour previews.</li>
          <li><strong>Destination Elopement &amp; Intimate Celebration (From $750 / 18,000,000 VND + travel at cost):</strong> Coastal or highland vows for 2–50 guests, with optional 2–3 day coverage, 35mm analog film, and unified Photo + Film.</li>
        </ul>
        <h2>Vietnam Destination Wedding FAQ</h2>
        ${vnDestWeddingFaqHtmlEn}
        <h2>Related Vietnam Wedding Guides</h2>
        <ul>
          <li><a href="/blog/da-nang-beach-wedding-experience/">Da Nang Beach Wedding Photography Experience &amp; Planning Guide</a></li>
          <li><a href="/blog/intimate-elopement/">Intimate Elopement Photography in Vietnam</a></li>
          <li><a href="/saigon-wedding-photographer/">Saigon (Ho Chi Minh City) Documentary Wedding Photographer</a></li>
          <li><a href="/vietnam-surprise-proposal-photographer/">Vietnam Surprise Proposal Photographer</a></li>
        </ul>
        <p><a href="/contact/?service=Wedding%20day">Check Destination Availability &amp; Travel Quote</a> · <a href="/international/">Guide for International Couples Visiting Vietnam</a> · <a href="/services/">View All Services &amp; Pricing</a></p>
      </section>`,

  "about-us/index.html": `
      <section class="section">
        <span class="eyebrow">${esc(about.eyebrowPageEn || "ABOUT US · SINX PHOTO")}</span>
        <h1>${esc(about.titleEn)}</h1>
        <p>${esc(about.body1En)}</p>
        <p>${esc(about.body2En)}</p>
        <blockquote>${esc(about.quote1En)}</blockquote>
        <blockquote>${esc(about.quote2En)}</blockquote>
        <p>${esc(about.body1Vi)} ${esc(about.body2Vi)}</p>
        ${pillarsHtmlEn}
        <p><a href="/contact/">Book a session with SINX PHOTO</a> · <a href="/portfolio/photography/">Explore our wedding photography portfolio</a></p>
      </section>`,

  "contact/index.html": `
      <section class="section">
        <span class="eyebrow">SERVICES &amp; PRICING · CONTACT &amp; BOOKING</span>
        <h1>Indicative Starting Packages &amp; Booking — SINX PHOTO Vietnam</h1>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        ${packagesHtmlEn}
        <h2>Direct Contact Channels</h2>
        <p>Tell us about your wedding day, Ao Dai couple session, pre-wedding shoot, or intimate elopement in Saigon, Da Lat, Hoi An, Da Nang, Phu Quoc, or anywhere worldwide. Bilingual English &amp; Vietnamese communication.</p>
        <ul>
          <li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>
          <li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li>
          <li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li>
          <li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li>
          <li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li>
          <li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li>
          <li>Location: Ho Chi Minh City (Saigon), Vietnam — available nationwide &amp; worldwide</li>
          <li>Response time: ${esc(contact.responseTimeEn)} (${esc(contact.responseTimeVi)})</li>
        </ul>
        <p><a href="/portfolio/photography/">View Photography Stories</a> · <a href="/faq/">Read FAQ</a></p>
      </section>`,

  "services/index.html": `
      <section class="section">
        <span class="eyebrow">SERVICES &amp; PRICING · VIETNAM WEDDING PHOTOGRAPHER</span>
        <h1>Wedding, Couple, Ao Dai &amp; Elopement Photography Packages</h1>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        ${packagesHtmlEn}
        <p><a href="/contact/">Inquire for availability &amp; custom quotes</a> · <a href="/international/">Guide for International Couples</a></p>
      </section>`,

  "portfolio/index.html": `
      <section class="section">
        <h1>Portfolio — Documentary Wedding Photography &amp; Films in Vietnam</h1>
        <p>Explore wedding day reportage, Saigon &amp; Hoi An couple stories, Da Lat pre-wedding shoots, analog film series, and documentary wedding films by SINX PHOTO.</p>
        <ul>
          ${storiesListHtmlEn}
        </ul>
        <p><a href="/portfolio/photography/">All Photography Galleries</a> · <a href="/portfolio/videography/">Wedding Films</a></p>
      </section>`,

  "portfolio/photography/index.html": `
      <section class="section">
        <h1>Wedding, Couple, Proposal &amp; Pre-Wedding Photography Galleries — SINX PHOTO Vietnam</h1>
        <p>Full documentary wedding day stories, couple, engagement &amp; surprise proposal sessions, Saigon Ao Dai portraits, Da Nang &amp; Hoi An coastal shoots, Da Lat pre-wedding stories, and 35mm analog film galleries.</p>
        <ul>
          ${storiesListHtmlEn}
        </ul>
        <p><a href="/services/">Services &amp; Pricing</a> · <a href="/contact/">Book Your Session</a></p>
      </section>`,

  "portfolio/videography/index.html": `
      <section class="section">
        <h1>Vietnam Documentary Wedding Videographer — SINX PHOTO Saigon</h1>
        <p>Story-led documentary wedding, elopement, pre-wedding, and couple films in Ho Chi Minh City (Saigon), Da Nang, Hoi An, Da Lat, and Phu Quoc — crafted around real voices, heartfelt vows, and natural emotion.</p>
        ${filmsHtmlEn}
        <h2>Our Documentary Wedding Filmmaking Approach</h2>
        <article>
          <h3>01 · Unified Photo &amp; Film Team</h3>
          <p>Booking wedding photography and videography together with SINX PHOTO ensures one cohesive color palette, quiet choreography, and a single bilingual English–Vietnamese point of contact across tea ceremonies and hotel receptions.</p>
        </article>
        <article>
          <h3>02 · Real Voices, Vows &amp; Natural Audio</h3>
          <p>Discreet lapel and ambient sound recording preserves parents’ Vietnamese tea-ceremony blessings, private handwritten vows, and heartfelt dinner speeches clearly.</p>
        </article>
        <article>
          <h3>03 · Documentary Highlight Film, Same Day Edit (SDE) &amp; Full Speeches</h3>
          <p>Signature 5–8 minute 4K documentary highlight film, optional Same Day Edit (SDE) screened at your evening reception, and optional full ceremony and speeches archive.</p>
        </article>
        <p>Serving Ho Chi Minh City venues (GEM Center, Rex Hotel, The Myst Dong Khoi, Asiana Plaza, SOFÉ Coffee) and destination weddings across Da Nang, Hoi An, Da Lat, and Phu Quoc with transparent upfront pricing and zero hidden fees.</p>
        <p><a href="/portfolio/photography/">Explore Photography Stories</a> · <a href="/services/">Services &amp; Pricing</a> · <a href="/contact/?service=Videography">Inquire for Wedding Film &amp; Photo+Video Combos</a></p>
      </section>`,

  "international/index.html": `
      <section class="section">
        <h1>English-Speaking Couple, Proposal &amp; Destination Wedding Photographer in Vietnam — SINX PHOTO</h1>
        <p>Visiting Ho Chi Minh City on vacation or honeymoon, planning a secret surprise proposal, celebrating a heritage Ao Dai engagement shoot, or hosting a destination wedding in Vietnam? SINX PHOTO offers fluent bilingual English–Vietnamese guidance, remote planning, Ao Dai &amp; makeup coordination, and fast online gallery delivery.</p>
        <h2>Popular Vietnam Destinations</h2>
        <ul>
          ${destHtmlEn}
        </ul>
        <h2>How Remote Booking Works</h2>
        <ol>
          ${stepsHtmlEn}
        </ol>
        <h2>Essential Planning Guides for Overseas Couples</h2>
        <ul>
          <li><a href="/blog/ho-chi-minh-city-couple-engagement-photoshoot/">Best Places for a Couple, Engagement or Honeymoon Photoshoot in Ho Chi Minh City (Saigon)</a></li>
          <li><a href="/blog/how-to-plan-a-surprise-proposal-in-vietnam/">How to Plan a Surprise Proposal in Vietnam</a></li>
          <li><a href="/blog/vietnamese-tea-ceremony-guide/">Vietnamese Tea Ceremony (Le Gia Tien) Guide for Overseas Couples</a></li>
          <li><a href="/blog/da-nang-beach-wedding-experience/">Da Nang Beach Wedding &amp; Sunset Planning Guide</a></li>
        </ul>
        <p><a href="/portfolio/photography/?category=couple">View Couple &amp; Proposal Galleries</a> · <a href="/services/">View Packages in USD</a> · <a href="/contact/?service=Couple%20%26%20Proposal">Start Planning Your Vietnam Shoot</a></p>
      </section>`,

  "blog/index.html": `
      <section class="section">
        <h1>Journal &amp; Vietnam Wedding Photography Guides — SINX PHOTO</h1>
        <p>Practical guides and real stories for couples visiting Vietnam — Ho Chi Minh City couple, engagement &amp; honeymoon photoshoots, surprise proposals, Saigon Ao Dai sessions, Da Nang beach weddings, Vietnamese Tea Ceremonies (Le Gia Tien), 35mm analog film, and intimate elopements.</p>
        <ul>
          ${blogsListHtmlEn}
        </ul>
      </section>`,

  "info/index.html": `
      <section class="section">
        <h1>Information &amp; Quick Links — SINX PHOTO</h1>
        <p>Everything you need to plan your wedding or couple photography session in Saigon and across Vietnam.</p>
        <ul>
          <li><a href="/about-us/">About Us — Meet Tinh &amp; SINX PHOTO</a></li>
          <li><a href="/services/">Services &amp; Pricing (USD / VND)</a></li>
          <li><a href="/international/">Guide for International Couples in Vietnam</a></li>
          <li><a href="/faq/">Frequently Asked Questions</a></li>
          <li><a href="/contact/">Contact &amp; Booking</a></li>
        </ul>
      </section>`,

  "faq/index.html": `
      <section class="section">
        <h1>Wedding Photography &amp; Film FAQ — SINX PHOTO Vietnam</h1>
        <p>Clear answers on documentary photography and wedding videography in Saigon and across Vietnam — unified Photo + Film teams, Ao Dai &amp; makeup referrals, surprise proposals, 35mm analog film, transparent pricing with zero hidden fees, dual-card backup, and delivery timelines.</p>
        ${faqHtmlEn}
        <p><a href="/services/">View Services &amp; Pricing</a> · <a href="/contact/">Still have questions? Contact SINX PHOTO</a></p>
      </section>`,

  "follow/index.html": `
      <section class="section">
        <h1>Follow SINX PHOTO — Recent Wedding &amp; Couple Stories</h1>
        <p>Follow our latest documentary wedding stories, Saigon couple shoots, and analog film frames on Instagram and Facebook, or reach out directly on WhatsApp.</p>
        <ul>
          <li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li>
          <li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li>
          <li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li>
          <li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li>
          <li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li>
          <li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>
        </ul>
      </section>`,

  "privacy/index.html": `
      <section class="section">
        <h1>Privacy Policy — SINX PHOTO</h1>
        <p>How SINX PHOTO handles inquiry contact details, client photo galleries, image usage consent, and data privacy requests. For privacy inquiries or photo removal requests, email <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>.</p>
      </section>`,
};

// Update privacy description so it isn't duplicate of homepage
const privacyPath = path.join(root, "privacy/index.html");
let privHtml = fs.readFileSync(privacyPath, "utf8");
privHtml = privHtml.replace(
  /<meta\s+name="description"\s+content="[^"]*"\s*\/>/s,
  '<meta name="description" content="Privacy policy for SINX PHOTO — how we handle booking inquiries, private client photo galleries, and client image consent." />'
);
fs.writeFileSync(privacyPath, privHtml);

let updatedHtmlCount = 0;
for (const [relPath, staticInner] of Object.entries(routeStaticMain)) {
  const fullPath = path.join(root, relPath);
  if (!fs.existsSync(fullPath)) continue;
  let html = fs.readFileSync(fullPath, "utf8");

  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/s);
  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);

  if (titleMatch) {
    html = html.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/s,
      `<meta property="og:title" content="${titleMatch[1]}" />`
    );
  }
  if (descMatch) {
    html = html.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/s,
      `<meta property="og:description" content="${descMatch[1]}" />`
    );
  }
  if (canonMatch) {
    const enUrl = canonMatch[1];
    const viUrl = enUrl.replace(/^https:\/\/sinxphoto\.com(\/|$)/, "https://sinxphoto.com/vi/");
    html = html.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/s,
      `<meta property="og:url" content="${enUrl}" />`
    );
    // Strip any previously generated hreflang block so updates are idempotent
    html = html.replace(/\n?[ \t]*<link\s+rel="alternate"\s+hreflang="(?:en|vi|x-default)"\s+href="[^"]*"\s*\/>/g, "");
    const hreflangBlock =
      `\n    <link rel="alternate" hreflang="en" href="${enUrl}" />` +
      `\n    <link rel="alternate" hreflang="vi" href="${viUrl}" />` +
      `\n    <link rel="alternate" hreflang="x-default" href="${enUrl}" />`;
    html = html.replace(
      /(<link\s+rel="canonical"\s+href="[^"]*"\s*\/>)/,
      `$1${hreflangBlock}`
    );
  }

  const mainContent = `<main id="main"><!-- SEO_STATIC:BEGIN -->${staticInner}\n    <!-- SEO_STATIC:END --></main>`;
  if (/<main id="main">[\s\S]*?<\/main>/.test(html)) {
    html = html.replace(/<main id="main">[\s\S]*?<\/main>/, mainContent);
  }

  const faqSchemaMap = {
    "faq/index.html": faqSchemaEn,
    "ho-chi-minh-city-couple-photographer/index.html": hcmcCoupleFaqSchemaEn,
    "vietnam-surprise-proposal-photographer/index.html": vnProposalFaqSchemaEn,
    "ao-dai-photoshoot-saigon/index.html": aoDaiFaqSchemaEn,
    "saigon-wedding-photographer/index.html": saigonWeddingFaqSchemaEn,
    "vietnam-destination-wedding-photographer/index.html": vnDestWeddingFaqSchemaEn,
  };
  if (faqSchemaMap[relPath]) {
    const schemaObj = faqSchemaMap[relPath];
    const faqScript =
      `<!-- FAQ_SCHEMA:BEGIN -->\n    <script id="faq-jsonld" type="application/ld+json">\n${JSON.stringify(
        schemaObj,
        null,
        2
      ).replace(/</g, "\\u003c")}\n    </script>\n    <!-- FAQ_SCHEMA:END -->`;
    if (/<!-- FAQ_SCHEMA:BEGIN -->[\s\S]*?<!-- FAQ_SCHEMA:END -->/.test(html)) {
      html = html.replace(/<!-- FAQ_SCHEMA:BEGIN -->[\s\S]*?<!-- FAQ_SCHEMA:END -->/, faqScript);
    } else {
      html = html.replace(/([ \t]*<\/head>)/, `    ${faqScript}\n$1`);
    }
  }

  fs.writeFileSync(fullPath, html);
  updatedHtmlCount++;
}

// Rebuild bilingual sitemap.xml with clean /vi/ URLs and reciprocal xhtml:link hreflang tags
const today = new Date().toISOString().slice(0, 10);
const staticRoutes = [
  "https://sinxphoto.com/",
  "https://sinxphoto.com/saigon-wedding-photographer/",
  "https://sinxphoto.com/vietnam-destination-wedding-photographer/",
  "https://sinxphoto.com/ho-chi-minh-city-couple-photographer/",
  "https://sinxphoto.com/vietnam-surprise-proposal-photographer/",
  "https://sinxphoto.com/ao-dai-photoshoot-saigon/",
  "https://sinxphoto.com/portfolio/",
  "https://sinxphoto.com/portfolio/photography/",
  "https://sinxphoto.com/portfolio/videography/",
  "https://sinxphoto.com/international/",
  "https://sinxphoto.com/services/",
  "https://sinxphoto.com/blog/",
  "https://sinxphoto.com/info/",
  "https://sinxphoto.com/about-us/",
  "https://sinxphoto.com/faq/",
  "https://sinxphoto.com/contact/",
  "https://sinxphoto.com/follow/",
  "https://sinxphoto.com/privacy/",
];
const storyUrls = Object.keys(storyMap).map((k) => `https://sinxphoto.com/portfolio/${k}/`);
const blogUrls = Object.keys(blogMap).map((k) => `https://sinxphoto.com/blog/${k}/`);
const baseUrls = [...staticRoutes, ...storyUrls, ...blogUrls];

function xmlEsc(u) {
  return String(u || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const heroSitemapImages = (C.featuredPhotos || [])
  .map((f) => {
    const u = resolvePhotoJpgUrl(f && f.photo);
    if (!u) return null;
    return {
      u: u.replace(/^https:\/\/sinxphoto\.com/, ""),
      en: (f && f.en) || "Vietnam Documentary Wedding & Couple Photography — SINX PHOTO Saigon",
      vi: (f && f.vi) || "Chụp ảnh phóng sự cưới & cặp đôi tại Sài Gòn, Việt Nam — SINX PHOTO",
    };
  })
  .filter(Boolean);

const landingPageSitemapImages = {
  "https://sinxphoto.com/saigon-wedding-photographer/": [
    { u: "/media/photos/phong-thanh-50-1600.jpg", en: "Intimate Wedding at GEM Center Saigon — SINX PHOTO", vi: "Tiệc cưới thân mật tại GEM Center Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/henry-kathy-chloe-gallery-049-1600.jpg", en: "Garden & Ballroom Wedding at Chloe Gallery Saigon — SINX PHOTO", vi: "Tiệc cưới sân vườn Chloe Gallery Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/ngoc-nguyet-085-1600.jpg", en: "Vietnamese Tea Ceremony & Rex Hotel Wedding Ho Chi Minh City — SINX PHOTO", vi: "Lễ Gia Tiên & Tiệc cưới Rex Hotel TP.HCM — SINX PHOTO" },
    { u: "/media/photos/minh-uyen-20-1600.jpg", en: "Intimate Boutique Wedding at The Myst Dong Khoi Saigon — SINX PHOTO", vi: "Tiệc cưới ấm cúng tại The Myst Đồng Khởi Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/binh-ha-white-palace-053-1600.jpg", en: "Ballroom Documentary Wedding at White Palace Saigon — SINX PHOTO", vi: "Phóng sự cưới sảnh tiệc White Palace Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/quan-thuy-105-1600.jpg", en: "Riverside Garden Wedding at SOFÉ Coffee Saigon — SINX PHOTO", vi: "Tiệc cưới sân vườn ven sông SOFÉ Coffee Sài Gòn — SINX PHOTO" },
  ],
  "https://sinxphoto.com/vietnam-destination-wedding-photographer/": [
    { u: "/media/photos/jack-jenna-14-1600.jpg", en: "Beach Wedding at InterContinental Da Nang Vietnam — SINX PHOTO", vi: "Đám cưới biển InterContinental Đà Nẵng — SINX PHOTO" },
    { u: "/media/photos/david-thao-melia-ho-tram-071-1600.jpg", en: "Destination Beach Wedding at Melia Ho Tram Vietnam — SINX PHOTO", vi: "Đám cưới biển Meliá Hồ Tràm — SINX PHOTO" },
    { u: "/media/photos/irfan-atikah-90-1600.jpg", en: "Da Nang & Hoi An Destination Couple Photography — SINX PHOTO", vi: "Chụp ảnh cặp đôi điểm đến Đà Nẵng & Hội An — SINX PHOTO" },
    { u: "/media/photos/binh-ha-06-1600.jpg", en: "Highland Pre-Wedding & Elopement in Da Lat Vietnam — SINX PHOTO", vi: "Ảnh cưới & Elopement tại đồi thông Đà Lạt — SINX PHOTO" },
    { u: "/media/photos/huy-diu-40-1600.jpg", en: "Waterfall Elopement in Dak Nong Central Highlands Vietnam — SINX PHOTO", vi: "Elopement thác Liêng Nung Đắk Nông — SINX PHOTO" },
    { u: "/media/photos/edward-vicky-35mm-film-ho-tram-09-1600.jpg", en: "35mm Analog Film Destination Wedding at Ho Tram Vietnam — SINX PHOTO", vi: "Ảnh cưới Film 35mm tại Hồ Tràm — SINX PHOTO" },
  ],
  "https://sinxphoto.com/ho-chi-minh-city-couple-photographer/": [
    { u: "/media/photos/saigon-couple-michael-ivana-01-1600.jpg", en: "Saigon Opera House Couple Photoshoot Ho Chi Minh City — SINX PHOTO", vi: "Chụp ảnh cặp đôi Nhà hát Thành phố Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/harmuqri-erza-couple-saigon-01-1600.jpg", en: "Ho Chi Minh City Museum Couple & Engagement Session — SINX PHOTO", vi: "Chụp ảnh cặp đôi Bảo tàng TP.HCM — SINX PHOTO" },
    { u: "/media/photos/thanh-thao-saigon-prewedding-02-1600.jpg", en: "Ba Son Bridge & Saigon Riverfront Sunset Couple Photos — SINX PHOTO", vi: "Hoàng hôn Cầu Ba Son & Bờ sông Thủ Thiêm — SINX PHOTO" },
    { u: "/media/photos/bruno-nhung-proposal-saigon-01-1600.jpg", en: "Surprise Proposal & Engagement Photoshoot in Ho Chi Minh City — SINX PHOTO", vi: "Chụp ảnh cầu hôn & đính hôn tại TP.HCM — SINX PHOTO" },
    { u: "/media/photos/ben-lily-03-1600.jpg", en: "Saigon Ao Dai Couple Photoshoot — SINX PHOTO", vi: "Chụp ảnh cặp đôi Áo Dài Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/bhuvan-chetna-03-1600.jpg", en: "International Couple Photoshoot in Ho Chi Minh City — SINX PHOTO", vi: "Chụp ảnh cặp đôi quốc tế tại Sài Gòn — SINX PHOTO" },
  ],
  "https://sinxphoto.com/vietnam-surprise-proposal-photographer/": [
    { u: "/media/photos/bruno-nhung-proposal-saigon-01-1600.jpg", en: "Undercover Surprise Proposal in Ho Chi Minh City Saigon — SINX PHOTO", vi: "Chụp ảnh cầu hôn bất ngờ kín đáo tại Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/bruno-nhung-proposal-saigon-05-1600.jpg", en: "Emotional Yes Moment Surprise Proposal Saigon — SINX PHOTO", vi: "Khoảnh khắc đồng ý cầu hôn bất ngờ tại TP.HCM — SINX PHOTO" },
    { u: "/media/photos/irfan-atikah-90-1600.jpg", en: "Da Nang & Hoi An Proposal & Engagement Photography — SINX PHOTO", vi: "Chụp ảnh cầu hôn & đính hôn Đà Nẵng Hội An — SINX PHOTO" },
    { u: "/media/photos/david-thao-melia-ho-tram-002-1600.jpg", en: "Beach Sunset Proposal Setting in Phu Quoc & Ho Tram Vietnam — SINX PHOTO", vi: "Bối cảnh cầu hôn bãi biển hoàng hôn Phú Quốc & Hồ Tràm — SINX PHOTO" },
    { u: "/media/photos/binh-ha-06-1600.jpg", en: "Misty Pine Forest Proposal & Engagement in Da Lat — SINX PHOTO", vi: "Cầu hôn & đính hôn giữa rừng thông Đà Lạt — SINX PHOTO" },
    { u: "/media/photos/saigon-couple-michael-ivana-01-1600.jpg", en: "Post-Proposal Engagement Walk in District 1 Saigon — SINX PHOTO", vi: "Dạo phố chụp ảnh đính hôn Quận 1 sau khi cầu hôn — SINX PHOTO" },
  ],
  "https://sinxphoto.com/ao-dai-photoshoot-saigon/": [
    { u: "/media/photos/ben-lily-03-1600.jpg", en: "Saigon Ao Dai Couple Photoshoot in Ho Chi Minh City — SINX PHOTO", vi: "Chụp ảnh cặp đôi Áo Dài tại Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/saigon-blossoms-1600.jpg", en: "Couple in Red and Silver Ao Dai Along Saigon Blossom Path — SINX PHOTO", vi: "Cặp đôi diện Áo Dài dạo bước trên con đường hoa Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/thanh-nhi-prewedding-saigon-03-1600.jpg", en: "Ao Dai & Heritage Photoshoot at Fine Arts Museum Ho Chi Minh City — SINX PHOTO", vi: "Chụp ảnh Áo Dài tại Bảo tàng Mỹ thuật TP.HCM — SINX PHOTO" },
    { u: "/media/photos/harmuqri-erza-couple-saigon-01-1600.jpg", en: "Indochine Heritage Portraits at Ho Chi Minh City Museum — SINX PHOTO", vi: "Chụp ảnh di sản Đông Dương tại Bảo tàng TP.HCM — SINX PHOTO" },
    { u: "/media/photos/saigon-couple-michael-ivana-01-1600.jpg", en: "Sunrise Heritage Photoshoot at Saigon Opera House — SINX PHOTO", vi: "Chụp ảnh bình minh Nhà hát Thành phố Sài Gòn — SINX PHOTO" },
    { u: "/media/photos/ngoc-nguyet-085-1600.jpg", en: "Traditional Vietnamese Ao Dai & Tea Ceremony in Saigon — SINX PHOTO", vi: "Áo Dài truyền thống & Lễ Gia Tiên tại Sài Gòn — SINX PHOTO" },
  ],
};

function imagesForSitemapUrl(enUrl) {
  if (enUrl === "https://sinxphoto.com/") return heroSitemapImages;
  if (landingPageSitemapImages[enUrl]) return landingPageSitemapImages[enUrl];
  const sm = enUrl.match(/^https:\/\/sinxphoto\.com\/portfolio\/([^/]+)\/$/);
  if (sm && storyMap[sm[1]]) return storyMap[sm[1]].images || [];
  const bm = enUrl.match(/^https:\/\/sinxphoto\.com\/blog\/([^/]+)\/$/);
  if (bm && blogMap[bm[1]]) return blogMap[bm[1]].images || [];
  return [];
}

function buildUrlEntry(loc, enUrl, viUrl, isVi) {
  const imgs = imagesForSitemapUrl(enUrl);
  const imgLines = imgs.map((im) => {
    const fullUrl = im.u.startsWith("http") ? im.u : `https://sinxphoto.com${im.u}`;
    const label = (isVi ? im.vi || im.en : im.en || im.vi) || "SINX PHOTO";
    return [
      "    <image:image>",
      `      <image:loc>${xmlEsc(fullUrl)}</image:loc>`,
      `      <image:title>${xmlEsc(label)}</image:title>`,
      `      <image:caption>${xmlEsc(label)}</image:caption>`,
      "    </image:image>",
    ].join("\n");
  });
  return [
    "  <url>",
    `    <loc>${xmlEsc(loc)}</loc>`,
    `    <lastmod>${today}</lastmod>`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${xmlEsc(enUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="vi" href="${xmlEsc(viUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(enUrl)}" />`,
    ...imgLines,
    "  </url>",
  ].join("\n");
}

const sitemapEntries = [];
for (const enUrl of baseUrls) {
  const viUrl = enUrl.replace(/^https:\/\/sinxphoto\.com(\/|$)/, "https://sinxphoto.com/vi/");
  sitemapEntries.push(buildUrlEntry(enUrl, enUrl, viUrl, false));
  sitemapEntries.push(buildUrlEntry(viUrl, enUrl, viUrl, true));
}

const sitemapXml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
  `        xmlns:xhtml="http://www.w3.org/1999/xhtml"\n` +
  `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
  sitemapEntries.join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(root, "sitemap.xml"), sitemapXml);

// Generate /llms.txt following the llmstxt.org specification for AI search engines
const llmsPackages = (C.packages || [])
  .map(
    (p) =>
      `- **${p.titleEn}** (${p.titleVi || p.titleEn}): Starting from ${p.priceEn} (${p.priceVi || p.priceEn}) · ${p.durationEn}. ${p.descEn}`
  )
  .join("\n");

const llmsStories = (C.stories || [])
  .map(
    (s) =>
      `- [${s.en}](https://sinxphoto.com/portfolio/${s.slug}/) ([Tiếng Việt](https://sinxphoto.com/vi/portfolio/${s.slug}/)) — ${
        catNameEn[s.cat] || s.cat
      } · ${s.dateEn || "Vietnam"} · ${Array.isArray(s.photos) ? s.photos.length : 0} photos. ${s.de}`
  )
  .join("\n");

const llmsBlogs = (C.blogPosts || [])
  .map(
    (b) =>
      `- [${b.en}](https://sinxphoto.com/blog/${b.id}/) ([Tiếng Việt](https://sinxphoto.com/vi/blog/${b.id}/)): ${b.de}`
  )
  .join("\n");

const llmsFaq = (C.faqItems || [])
  .map((f) => `- **${f.qEn}** ${f.aEn}`)
  .join("\n");

const llmsTxt = `# SINX PHOTO — Vietnam Wedding Photographer & Ho Chi Minh City Couple Photographer

> SINX PHOTO (founded by Tinh / Tịnh) is a Vietnam wedding photographer, Ho Chi Minh City couple photographer, and documentary videography studio based in Ho Chi Minh City (Saigon), Vietnam. Specializing in candid wedding day reportage, Vietnamese Tea Ceremonies (Lễ Gia Tiên), destination beach & resort weddings (Da Nang, Phu Quoc, Hoi An, Da Lat, Dak Nong, Ha Long), Indian & cross-cultural weddings, Ao Dai couple shoots, surprise proposals, 35mm analog film photography, and sound-driven documentary wedding films (including Same Day Edit / SDE and unified Photo + Film teams). Fluent English & Vietnamese communication with transparent upfront pricing and zero hidden fees.

## Core Pages (English & Vietnamese)
- [Home](https://sinxphoto.com/) · [Trang chủ (Tiếng Việt)](https://sinxphoto.com/vi/): Overview of SINX PHOTO documentary wedding photography & films.
- [Saigon Wedding Photographer](https://sinxphoto.com/saigon-wedding-photographer/) · [Chụp Phóng Sự Cưới Sài Gòn (VI)](https://sinxphoto.com/vi/saigon-wedding-photographer/): Candid documentary wedding photography, Vietnamese Tea Ceremonies (Lễ Gia Tiên), intimate & ballroom celebrations (GEM Center, Chloe Gallery, The Myst, Rex Hotel, White Palace), unified Photo + Film & SDE.
- [Vietnam Destination Wedding Photographer](https://sinxphoto.com/vietnam-destination-wedding-photographer/) · [Chụp Phóng Sự Đám Cưới Điểm Đến Việt Nam (VI)](https://sinxphoto.com/vi/vietnam-destination-wedding-photographer/): Beach, resort & highland destination wedding photography and documentary films across Da Nang, Hoi An, Phu Quoc, Ho Tram & Da Lat with transparent travel quotes, early scouting, and 48h previews.
- [Ho Chi Minh City Couple & Engagement Photographer](https://sinxphoto.com/ho-chi-minh-city-couple-photographer/) · [Chụp Ảnh Cặp Đôi TP.HCM (VI)](https://sinxphoto.com/vi/ho-chi-minh-city-couple-photographer/): Dedicated Saigon couple, engagement, honeymoon, surprise proposal & Ao Dai photoshoot guide, 2-hour routes, galleries, indicative starting rates, and FAQ.
- [Vietnam Surprise Proposal Photographer](https://sinxphoto.com/vietnam-surprise-proposal-photographer/) · [Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam (VI)](https://sinxphoto.com/vi/vietnam-surprise-proposal-photographer/): Discreet undercover surprise proposal photography across Saigon, Da Nang, Hoi An, Phu Quoc & Da Lat — 4-step secret playbook, zero-flash low-light coverage, indicative rates, and FAQ.
- [Ao Dai Photoshoot Saigon](https://sinxphoto.com/ao-dai-photoshoot-saigon/) · [Chụp Ảnh Áo Dài Sài Gòn (VI)](https://sinxphoto.com/vi/ao-dai-photoshoot-saigon/): Authentic Saigon Ao Dai photography for couples, travelers & Viet Kieu — curated rental & hotel makeup referrals, 4 Indochine heritage routes, indicative rates, and FAQ.
- [Photography Portfolio](https://sinxphoto.com/portfolio/photography/) · [Album Ảnh (VI)](https://sinxphoto.com/vi/portfolio/photography/): All ${(C.stories || []).length} curated wedding, couple, proposal, engagement, Ao Dai, pre-wedding, elopement & 35mm film galleries.
- [Documentary Wedding Films (Videography)](https://sinxphoto.com/portfolio/videography/) · [Quay Phim Phóng Sự Cưới (VI)](https://sinxphoto.com/vi/portfolio/videography/): Story-led wedding & elopement films with real voices/vows, unified Photo + Film teams, Same Day Edit (SDE), and full ceremony/speeches archival edits across Saigon, Da Nang, Da Lat & Phu Quoc.
- [Services & Pricing](https://sinxphoto.com/services/) · [Dịch vụ & Bảng giá (VI)](https://sinxphoto.com/vi/services/): Transparent starting packages in USD and VND with zero hidden fees.
- [For International Couples](https://sinxphoto.com/international/) · [Cho Việt Kiều & Quốc Tế (VI)](https://sinxphoto.com/vi/international/): Remote planning, Ao Dai rental & makeup tips, surprise proposals, and destination wedding guidance in Vietnam.
- [About Us](https://sinxphoto.com/about-us/) · [Về Chúng Tôi (VI)](https://sinxphoto.com/vi/about-us/): Meet founder Tinh and our reportage-cinematic philosophy.
- [FAQ](https://sinxphoto.com/faq/) · [Hỏi Đáp (VI)](https://sinxphoto.com/vi/faq/): Frequently asked questions on style, booking, travel, and delivery.
- [Contact & Booking](https://sinxphoto.com/contact/) · [Liên Hệ (VI)](https://sinxphoto.com/vi/contact/): Direct booking inquiry form and contact channels.

## Services & Starting Rates
${llmsPackages}

## Featured Wedding & Couple Galleries (by Venue & Destination)
${llmsStories}

## Journal & Planning Guides
${llmsBlogs}

## Key FAQ Highlights
${llmsFaq}

## Contact & Official Channels
- Website: https://sinxphoto.com/ (English default & https://sinxphoto.com/vi/ Vietnamese)
- Email: ${contact.email || "sinx.photo@gmail.com"}
- WhatsApp: ${contact.whatsappDisplay || "+84 358 969 306"} (https://wa.me/${contact.whatsapp || "84358969306"})
- Instagram: ${contact.instagramUrl || "https://www.instagram.com/sinx.photo/"} (${contact.instagramHandle || "@sinx.photo"})
- Facebook: ${contact.facebookUrl || "https://www.facebook.com/share/1HGpPk5Zco/?mibextid=wwXIfr"}
- Pinterest: ${contact.pinterestUrl || "https://www.pinterest.com/sinxphoto/"} (${contact.pinterestHandle || "@sinxphoto"})
- YouTube: ${contact.youtubeUrl || "https://www.youtube.com/@sinxphoto"} (${contact.youtubeHandle || "@sinxphoto"})
- MyWed: https://mywed.com/vi/photographer/sinxphotographer/ (SINX PHOTO official directory profile)
- Google Business Profile (Maps): https://share.google/XdDh0ZQTr8DTIEKj3 (SINX PHOTO verified local business listing)
- Location: Ho Chi Minh City (Saigon), Vietnam — available nationwide & worldwide
- Languages: English, Vietnamese
- Response Time: ${contact.responseTimeEn || "Usually replies within 24 hours (ICT · GMT+7)"}
`;
fs.writeFileSync(path.join(root, "llms.txt"), llmsTxt, "utf8");

// Generate RSS 2.0 feed (/rss.xml) for Naver Search Advisor, Pinterest RSS, and aggregators
const rfcNow = new Date().toUTCString();
const rssItems = [
  ...(C.blogPosts || []).map((b) => {
    const p = (C.photos && C.photos[b.img]) || {};
    const base = String(p.base || "").replace(/^\/assets\//, "/media/");
    const imgUrl = base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg";
    const link = `https://sinxphoto.com/blog/${b.id}/`;
    return [
      "    <item>",
      `      <title>${esc(b.en)}</title>`,
      `      <link>${xmlEsc(link)}</link>`,
      `      <guid isPermaLink="true">${xmlEsc(link)}</guid>`,
      `      <description>${esc(b.de || b.en)}</description>`,
      `      <enclosure url="${xmlEsc(imgUrl)}" type="image/jpeg" />`,
      `      <pubDate>${rfcNow}</pubDate>`,
      "    </item>",
    ].join("\n");
  }),
  ...(C.stories || []).map((s) => {
    const p = (C.photos && C.photos[s.img]) || {};
    const base = String(p.base || "").replace(/^\/assets\//, "/media/");
    const imgUrl = base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg";
    const link = `https://sinxphoto.com/portfolio/${s.slug}/`;
    return [
      "    <item>",
      `      <title>${esc(s.en)}</title>`,
      `      <link>${xmlEsc(link)}</link>`,
      `      <guid isPermaLink="true">${xmlEsc(link)}</guid>`,
      `      <description>${esc(s.de || s.en)}</description>`,
      `      <enclosure url="${xmlEsc(imgUrl)}" type="image/jpeg" />`,
      `      <pubDate>${rfcNow}</pubDate>`,
      "    </item>",
    ].join("\n");
  }),
];

const rssXml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
  `  <channel>\n` +
  `    <title>SINX PHOTO — Vietnam Wedding Photography &amp; Films</title>\n` +
  `    <link>https://sinxphoto.com/</link>\n` +
  `    <atom:link href="https://sinxphoto.com/rss.xml" rel="self" type="application/rss+xml" />\n` +
  `    <description>Documentary wedding stories, Ao Dai couple sessions, destination weddings across Vietnam, and planning guides by SINX PHOTO Saigon.</description>\n` +
  `    <language>en-us</language>\n` +
  `    <lastBuildDate>${rfcNow}</lastBuildDate>\n` +
  rssItems.join("\n") +
  `\n  </channel>\n` +
  `</rss>\n`;
fs.writeFileSync(path.join(root, "rss.xml"), rssXml, "utf8");

console.log({
  updatedHtmlCount,
  stories: Object.keys(storyMap).length,
  blogs: Object.keys(blogMap).length,
  viRoutes: Object.keys(routeSeoVi).length,
  faqCount: (C.faqItems || []).length,
  sitemapTotal: sitemapEntries.length,
  rssItemCount: rssItems.length,
  llmsTxtBytes: Buffer.byteLength(llmsTxt, "utf8"),
});
