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

const routeSeoVi = {
  "/": {
    title: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) & Việt Nam | SINX PHOTO",
    desc: trimMetaDesc(
      "SINX PHOTO — Chụp ảnh & quay phim phóng sự cưới tự nhiên, chụp cặp đôi, cầu hôn & Áo Dài tại Sài Gòn (TP.HCM), Đà Lạt, Đà Nẵng, Phú Quốc. Song ngữ Anh – Việt.",
      158
    ),
    mainHtml: `<section class="section"><h1>Chụp &amp; Quay Phóng Sự Cưới Tự Nhiên Tại Sài Gòn, Việt Nam — SINX PHOTO</h1><p>Ekip chụp ảnh và quay phim phóng sự cưới tự nhiên, chụp cặp đôi, cầu hôn bất ngờ, đính hôn, Áo Dài, pre-wedding &amp; elopement tại TP.HCM (Sài Gòn), Đà Lạt, Đà Nẵng, Hội An, Phú Quốc, Vũng Tàu và Hồ Tràm.</p><h2>Về Tịnh &amp; SINX PHOTO — Nhiếp Ảnh Gia Phóng Sự Cưới TP.HCM</h2><p>${esc(about.body1Vi)}</p><h2>Các Bộ Ảnh Phóng Sự Cưới &amp; Cặp Đôi Sài Gòn Tiêu Biểu</h2><ul>${storiesListHtmlVi}</ul><h2>Nhật Ký &amp; Cẩm Nang Chụp Phóng Sự Cưới Việt Nam</h2><ul>${blogsListHtmlVi}</ul><p><a href="/vi/portfolio/photography/?category=wedding">Album Phóng sự cưới</a> · <a href="/vi/portfolio/photography/?category=couple">Album Cặp đôi &amp; Cầu hôn</a> · <a href="/vi/services/">Dịch vụ &amp; Bảng giá</a> · <a href="/vi/international/">Cho Việt kiều &amp; Quốc tế</a> · <a href="/vi/contact/">Liên hệ đặt lịch</a></p></section>`,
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
    mainHtml: `<section class="section"><h1>Câu Hỏi Thường Gặp Về Chụp Ảnh &amp; Quay Phim Cưới — SINX PHOTO</h1><p>Mọi giải đáp rõ ràng về phong cách phóng sự tự nhiên, combo Chụp + Quay &amp; SDE, chụp Áo Dài &amp; cầu hôn Sài Gòn, đám cưới điểm đến, chính sách không phí ẩn, sao lưu dữ liệu và thời gian nhận ảnh/phim.</p>${faqHtmlVi}<p><a href="/vi/contact/#contact-pricing">Xem dịch vụ &amp; bảng giá</a> · <a href="/vi/contact/">Còn câu hỏi khác? Nhắn ngay cho SINX PHOTO</a></p></section>`,
    faqJsonLd: faqSchemaVi,
  },
  "/contact/": {
    title: "Liên Hệ & Đặt Lịch Chụp Ảnh Cưới Sài Gòn | SINX PHOTO",
    desc: trimMetaDesc(
      "Liên hệ SINX PHOTO để kiểm tra lịch trống và nhận tư vấn chụp phóng sự cưới, tiệc cưới thân mật, cặp đôi Áo Dài, pre-wedding tại Sài Gòn và khắp Việt Nam.",
      158
    ),
    mainHtml: `<section class="section"><h1>Liên Hệ &amp; Đặt Lịch Chụp Ảnh Cưới Tại Sài Gòn &amp; Việt Nam</h1><p>Kể cho SINX PHOTO nghe về ngày cưới, buổi chụp cặp đôi Áo Dài, pre-wedding hoặc elopement của hai bạn tại Sài Gòn, Đà Lạt, Đà Nẵng, Hội An, Phú Quốc.</p><ul><li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li><li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li><li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li><li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li><li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li><li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li><li>Thời gian phản hồi: ${esc(contact.responseTimeVi)}</li></ul><h2>Các Gói Chụp Tham Khảo</h2><p>* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.</p>${packagesHtmlVi}<p><a href="/vi/portfolio/photography/">Xem album ảnh</a> · <a href="/vi/faq/">Câu hỏi thường gặp</a></p></section>`,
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
        <p><a href="/portfolio/photography/?category=wedding">Vietnam Wedding Day Galleries</a> · <a href="/portfolio/photography/?category=couple">Ho Chi Minh City Couple &amp; Proposal Galleries</a> · <a href="/international/">For International Couples Visiting Vietnam</a> · <a href="/services/">Services &amp; Pricing</a> · <a href="/contact/">Contact &amp; Booking</a></p>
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
        <span class="eyebrow">CONTACT &amp; BOOKING · SAIGON, VIETNAM</span>
        <h1>Book Your Wedding, Couple, or Elopement Photographer in Vietnam</h1>
        <p>Tell us about your wedding day, Ao Dai couple session, pre-wedding shoot, or intimate elopement in Saigon, Da Lat, Hoi An, Da Nang, Phu Quoc, or anywhere worldwide. Bilingual English &amp; Vietnamese communication.</p>
        <p>Liên hệ đặt lịch chụp phóng sự ngày cưới, pre-wedding, cặp đôi Áo Dài hoặc elopement tại Sài Gòn và khắp Việt Nam.</p>
        <h2>Direct Contact Channels</h2>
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
        <h2>Indicative Starting Packages</h2>
        <p>* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        ${packagesHtmlEn}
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

  if (relPath === "faq/index.html") {
    const faqScript =
      `<!-- FAQ_SCHEMA:BEGIN -->\n    <script id="faq-jsonld" type="application/ld+json">\n${JSON.stringify(
        faqSchemaEn,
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

function imagesForSitemapUrl(enUrl) {
  if (enUrl === "https://sinxphoto.com/") return heroSitemapImages;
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
