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
  couple: "Couple Session",
  pre: "Pre-Wedding",
  film: "Analog Film",
};

const catNameVi = {
  wedding: "Phóng sự cưới",
  couple: "Chụp cặp đôi",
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

const storyMap = {};
for (const s of C.stories || []) {
  const p = (C.photos && C.photos[s.img]) || {};
  const base = String(p.base || "").replace(/^\/assets\//, "/media/");
  const title = `${s.en} — SINX PHOTO`;
  const titleVi = `${s.vi || s.en} — SINX PHOTO`;
  const desc = trimMetaDesc(
    s.de ||
      `${s.en} — ${catNameEn[s.cat] || "photo story"} by SINX PHOTO, documentary wedding photographer in ${s.dateEn || "Vietnam"}.`,
    158
  );
  const descViFull =
    String(s.dv || "").trim() ||
    `${s.vi || s.en} — ${catNameVi[s.cat] || "bộ ảnh"} thực hiện bởi SINX PHOTO tại ${s.dateVi || s.dateEn || "Việt Nam"}.`;
  const descVi = trimMetaDesc(descViFull, 158);
  storyMap[s.slug] = {
    title,
    titleVi,
    desc,
    descVi,
    descViFull: descViFull.slice(0, 320),
    image: base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg",
    place: s.dateEn || "",
    placeVi: s.dateVi || s.dateEn || "",
    category: catNameEn[s.cat] || "Story",
    categoryVi: catNameVi[s.cat] || "Câu chuyện ảnh",
    photoCount: Array.isArray(s.photos) ? s.photos.length : 0,
  };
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
  const paras = Array.isArray(b.bodyEn) ? b.bodyEn.map((x) => String(x || "").trim()).filter(Boolean) : [];
  const parasVi = Array.isArray(b.bodyVi) ? b.bodyVi.map((x) => String(x || "").trim()).filter(Boolean) : [];
  blogMap[b.id] = {
    title,
    titleVi,
    desc,
    descVi,
    image: base ? `https://sinxphoto.com${base}-1600.jpg` : "https://sinxphoto.com/assets/og-cover.jpg",
    date: b.date || "",
    paragraphs: paras.slice(0, 6),
    paragraphsVi: parasVi.slice(0, 6),
  };
}

// Build rich, crawlable static HTML per route (EN & VI)
const storiesListHtmlEn = (C.stories || [])
  .map(
    (s) =>
      `<li><a href="/portfolio/story/?id=${esc(s.slug)}">${esc(s.en)}</a>${s.vi ? ` · ${esc(s.vi)}` : ""} (${esc(
        catNameEn[s.cat] || s.cat
      )} · ${esc(s.dateEn)}) — ${esc(s.de)}</li>`
  )
  .join("\n          ");

const storiesListHtmlVi = (C.stories || [])
  .map(
    (s) =>
      `<li><a href="/portfolio/story/?id=${esc(s.slug)}&amp;lang=vi">${esc(s.vi || s.en)}</a> (${esc(
        catNameVi[s.cat] || s.cat
      )} · ${esc(s.dateVi || s.dateEn)}) — ${esc(s.dv || s.de)}</li>`
  )
  .join("");

const blogsListHtmlEn = (C.blogPosts || [])
  .map((b) => `<li><a href="/blog/?post=${esc(b.id)}">${esc(b.en)}</a> — ${esc(b.de)}</li>`)
  .join("\n          ");

const blogsListHtmlVi = (C.blogPosts || [])
  .map((b) => `<li><a href="/blog/?post=${esc(b.id)}&amp;lang=vi">${esc(b.vi || b.en)}</a> — ${esc(b.dv || b.de)}</li>`)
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
    title: "SINX PHOTO | Chụp Ảnh Phóng Sự Cưới & Cặp Đôi Sài Gòn",
    desc: trimMetaDesc(
      "SINX PHOTO — Nhiếp ảnh gia phóng sự cưới, chụp cặp đôi Áo Dài, pre-wedding, elopement và ảnh film 35mm tại Sài Gòn (TP.HCM), Đà Lạt, Đà Nẵng, Hội An.",
      158
    ),
    mainHtml: `<section class="section"><h1>SINX PHOTO — Chụp Ảnh Phóng Sự Cưới &amp; Cặp Đôi Tự Nhiên Tại Sài Gòn</h1><p>Khoảnh khắc không kịch bản, cảm xúc chân thật. Chuyên chụp phóng sự ngày cưới, tiệc cưới thân mật, chụp cặp đôi Áo Dài, pre-wedding, elopement và quay phim cưới phóng sự tại TP.HCM (Sài Gòn), Đà Lạt, Đà Nẵng, Hội An, Phú Quốc.</p><h2>Về Tịnh &amp; SINX PHOTO</h2><p>${esc(about.body1Vi)}</p><h2>Các Bộ Ảnh Phóng Sự Cưới &amp; Cặp Đôi Tiêu Biểu</h2><ul>${storiesListHtmlVi}</ul><h2>Nhật Ký &amp; Cẩm Nang Cưới</h2><ul>${blogsListHtmlVi}</ul><p><a href="/about-us/?lang=vi">Về chúng tôi</a> · <a href="/services/?lang=vi">Dịch vụ &amp; Bảng giá</a> · <a href="/contact/?lang=vi">Liên hệ đặt lịch</a></p></section>`,
  },
  "/portfolio/": {
    title: "Bộ Sưu Tập Ảnh & Phim Cưới Phóng Sự | SINX PHOTO",
    desc: trimMetaDesc(
      "Khám phá bộ sưu tập ảnh phóng sự cưới tại Sài Gòn, đám cưới biển Đà Nẵng, pre-wedding Đà Lạt, elopement Đắk Nông, ảnh film 35mm và phim cưới của SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Bộ Sưu Tập Ảnh &amp; Phim Cưới Phóng Sự — SINX PHOTO Sài Gòn</h1><p>Tuyển tập các bộ ảnh phóng sự ngày cưới, tiệc cưới thân mật tại GEM Center, The Myst Đồng Khởi, Asiana Plaza, Rex Hotel, SOFÉ Coffee, đám cưới biển InterContinental Đà Nẵng và chụp cặp đôi Áo Dài.</p><ul>${storiesListHtmlVi}</ul><p><a href="/portfolio/photography/?lang=vi">Xem tất cả album ảnh</a> · <a href="/portfolio/videography/?lang=vi">Xem phim cưới</a></p></section>`,
  },
  "/portfolio/photography/": {
    title: "Album Phóng Sự Cưới, Cặp Đôi & Elopement | SINX PHOTO",
    desc: trimMetaDesc(
      "Xem trọn bộ 13 album phóng sự cưới Sài Gòn, đám cưới biển Đà Nẵng, chụp cặp đôi Áo Dài, pre-wedding Đà Lạt, elopement và ảnh film 35mm từ SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Album Ảnh Phóng Sự Cưới, Cặp Đôi &amp; Elopement — SINX PHOTO</h1><p>Trọn bộ các câu chuyện ngày cưới, tiệc cưới sân vườn, lễ gia tiên truyền thống, chụp cặp đôi Áo Dài Sài Gòn, Đà Nẵng – Hội An, pre-wedding Đà Lạt và ảnh film 35mm.</p><ul>${storiesListHtmlVi}</ul><p><a href="/services/?lang=vi">Xem bảng giá dịch vụ</a> · <a href="/contact/?lang=vi">Đặt lịch chụp cùng SINX PHOTO</a></p></section>`,
  },
  "/portfolio/videography/": {
    title: "Phim Cưới Phóng Sự Sài Gòn & Việt Nam | SINX PHOTO",
    desc: trimMetaDesc(
      "Quay phim cưới phóng sự tự nhiên tại Sài Gòn và khắp Việt Nam — ghi lại giọng nói thật, lời thề nguyện và cảm xúc chân thành của hai bạn.",
      158
    ),
    mainHtml: `<section class="section"><h1>Phim Cưới Phóng Sự — SINX PHOTO Sài Gòn</h1><p>Những thước phim cưới và elopement kể chuyện theo cảm xúc thật, giữ trọn âm thanh, lời thề nguyện và khoảnh khắc không sắp đặt.</p>${filmsHtmlVi}<p><a href="/portfolio/photography/?lang=vi">Xem album ảnh cưới</a> · <a href="/contact/?lang=vi">Tư vấn quay phim cưới</a></p></section>`,
  },
  "/international/": {
    title: "Chụp Ảnh Cưới & Áo Dài Tại Việt Nam Cho Việt Kiều | SINX PHOTO",
    desc: trimMetaDesc(
      "Hướng dẫn chụp ảnh cặp đôi Áo Dài, lễ gia tiên và đám cưới điểm đến tại Sài Gòn, Hội An, Đà Nẵng, Đà Lạt dành cho cặp đôi Việt kiều và quốc tế.",
      158
    ),
    mainHtml: `<section class="section"><h1>Dành Cho Cặp Đôi Việt Kiều &amp; Quốc Tế Về Việt Nam Chụp Ảnh</h1><p>SINX PHOTO đồng hành trọn gói song ngữ Anh – Việt, hỗ trợ tư vấn lịch trình từ xa, gợi ý địa điểm thuê Áo Dài, makeup và bàn giao thư viện ảnh online nhanh chóng.</p><h2>Các Điểm Đến Nổi Bật Tại Việt Nam</h2><ul>${destHtmlVi}</ul><h2>Quy Trình Đặt Lịch Từ Xa</h2><ol>${stepsHtmlVi}</ol><p><a href="/services/?lang=vi">Xem gói dịch vụ</a> · <a href="/contact/?lang=vi">Liên hệ lên kế hoạch</a></p></section>`,
  },
  "/services/": {
    title: "Dịch Vụ & Bảng Giá Chụp Ảnh Phóng Sự Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Bảng giá tham khảo rõ ràng cho dịch vụ chụp ảnh phóng sự cưới, tiệc cưới thân mật, chụp cặp đôi Áo Dài Sài Gòn, pre-wedding và elopement của SINX PHOTO.",
      158
    ),
    mainHtml: `<section class="section"><h1>Dịch Vụ &amp; Bảng Giá Chụp Ảnh Cưới, Cặp Đôi &amp; Elopement</h1><p>Mức giá khởi điểm minh bạch bằng VND và USD cho các gói phóng sự ngày cưới, chụp cặp đôi Áo Dài Sài Gòn, pre-wedding và đám cưới điểm đến khắp Việt Nam.</p>${packagesHtmlVi}<p><a href="/contact/?lang=vi">Nhận báo giá chi tiết theo lịch trình</a> · <a href="/faq/?lang=vi">Câu hỏi thường gặp</a></p></section>`,
  },
  "/blog/": {
    title: "Nhật Ký & Cẩm Nang Chụp Ảnh Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Kinh nghiệm thực tế về chụp ảnh phóng sự cưới tự nhiên, chọn giờ ánh sáng đẹp chụp Áo Dài Sài Gòn, tổ chức elopement và ảnh đen trắng.",
      158
    ),
    mainHtml: `<section class="section"><h1>Nhật Ký &amp; Cẩm Nang Chụp Ảnh Cưới — SINX PHOTO</h1><p>Những chia sẻ thực tế về ánh sáng, lịch trình ngày cưới, chụp ảnh cặp đôi Áo Dài tại Sài Gòn và cách tổ chức một buổi elopement trọn vẹn cảm xúc.</p><ul>${blogsListHtmlVi}</ul></section>`,
  },
  "/info/": {
    title: "Thông Tin & Hướng Dẫn Chụp Ảnh | SINX PHOTO",
    desc: trimMetaDesc(
      "Tổng hợp thông tin về SINX PHOTO Sài Gòn: giới thiệu nhiếp ảnh gia, bảng giá dịch vụ, cẩm nang khách quốc tế, câu hỏi thường gặp và kênh đặt lịch.",
      158
    ),
    mainHtml: `<section class="section"><h1>Thông Tin &amp; Liên Kết Nhanh — SINX PHOTO Sài Gòn</h1><p>Mọi thông tin cần thiết để chuẩn bị cho ngày cưới, buổi chụp cặp đôi hoặc elopement của bạn tại Việt Nam.</p><ul><li><a href="/about-us/?lang=vi">Về chúng tôi — Giới thiệu Tịnh &amp; SINX PHOTO</a></li><li><a href="/services/?lang=vi">Dịch vụ &amp; Bảng giá</a></li><li><a href="/international/?lang=vi">Hướng dẫn cho cặp đôi Việt kiều &amp; quốc tế</a></li><li><a href="/faq/?lang=vi">Câu hỏi thường gặp</a></li><li><a href="/contact/?lang=vi">Liên hệ &amp; Đặt lịch</a></li></ul></section>`,
  },
  "/about-us/": {
    title: "Về Chúng Tôi — Nhiếp Ảnh Gia Phóng Sự Cưới Sài Gòn | SINX PHOTO",
    desc: trimMetaDesc(
      "Tìm hiểu về Tịnh và SINX PHOTO — phong cách nhiếp ảnh phóng sự cưới tự nhiên, tinh tế và giàu cảm xúc tại Sài Gòn (TP.HCM) và khắp Việt Nam.",
      158
    ),
    mainHtml: `<section class="section"><h1>${esc(about.titleVi || "Về Chúng Tôi — SINX PHOTO")}</h1><p>${esc(about.body1Vi)}</p><p>${esc(about.body2Vi)}</p><blockquote>${esc(about.quote1Vi)}</blockquote><blockquote>${esc(about.quote2Vi)}</blockquote>${pillarsHtmlVi}<p><a href="/contact/?lang=vi">Đặt lịch cùng SINX PHOTO</a> · <a href="/portfolio/photography/?lang=vi">Xem bộ sưu tập ảnh cưới</a></p></section>`,
  },
  "/faq/": {
    title: "Câu Hỏi Thường Gặp Về Chụp Ảnh Cưới | SINX PHOTO",
    desc: trimMetaDesc(
      "Giải đáp các câu hỏi thường gặp khi đặt chụp phóng sự cưới, chụp cặp đôi Áo Dài Sài Gòn, chi phí di chuyển ngoại tỉnh và thời gian nhận ảnh.",
      158
    ),
    mainHtml: `<section class="section"><h1>Câu Hỏi Thường Gặp — SINX PHOTO</h1><p>Những giải đáp rõ ràng về phong cách phóng sự tự nhiên, hướng dẫn tạo dáng nhẹ nhàng, chụp Áo Dài Sài Gòn, lịch trình ngoại tỉnh và bàn giao ảnh.</p>${faqHtmlVi}<p><a href="/contact/?lang=vi">Còn câu hỏi khác? Nhắn ngay cho SINX PHOTO</a></p></section>`,
    faqJsonLd: faqSchemaVi,
  },
  "/contact/": {
    title: "Liên Hệ & Đặt Lịch Chụp Ảnh Cưới Sài Gòn | SINX PHOTO",
    desc: trimMetaDesc(
      "Liên hệ SINX PHOTO để kiểm tra lịch trống và nhận tư vấn chụp phóng sự cưới, tiệc cưới thân mật, cặp đôi Áo Dài, pre-wedding tại Sài Gòn và khắp Việt Nam.",
      158
    ),
    mainHtml: `<section class="section"><h1>Liên Hệ &amp; Đặt Lịch Chụp Ảnh Cưới Tại Sài Gòn &amp; Việt Nam</h1><p>Kể cho SINX PHOTO nghe về ngày cưới, buổi chụp cặp đôi Áo Dài, pre-wedding hoặc elopement của hai bạn tại Sài Gòn, Đà Lạt, Đà Nẵng, Hội An, Phú Quốc.</p><ul><li>Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li><li>WhatsApp: <a href="https://wa.me/${esc(contact.whatsapp)}">${esc(contact.whatsappDisplay)}</a></li><li>Instagram: <a href="${esc(contact.instagramUrl)}">${esc(contact.instagramHandle)}</a></li><li>Facebook: <a href="${esc(contact.facebookUrl)}">${esc(contact.facebookHandle)}</a></li><li>Pinterest: <a href="${esc(contact.pinterestUrl)}">${esc(contact.pinterestHandle)}</a></li><li>YouTube: <a href="${esc(contact.youtubeUrl)}">${esc(contact.youtubeHandle)}</a></li><li>Thời gian phản hồi: ${esc(contact.responseTimeVi)}</li></ul><p><a href="/services/?lang=vi">Xem dịch vụ &amp; bảng giá</a> · <a href="/portfolio/photography/?lang=vi">Xem album ảnh</a></p></section>`,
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
        <h1>SINX PHOTO — Documentary Wedding &amp; Couple Photographer in Saigon, Vietnam</h1>
        <p>Unscripted moments, honest emotions. Documentary wedding day, Ao Dai couple, pre-wedding, and intimate elopement photography &amp; wedding films based in Ho Chi Minh City (Saigon), available across Vietnam (Da Lat, Hoi An, Da Nang, Phu Quoc, Ha Long) and worldwide.</p>
        <h2>About Tinh &amp; SINX PHOTO</h2>
        <p>${esc(about.body1En)}</p>
        <p>${esc(about.body1Vi)}</p>
        <h2>Selected Photography Stories</h2>
        <ul>
          ${storiesListHtmlEn}
        </ul>
        <h2>Journal &amp; Guides</h2>
        <ul>
          ${blogsListHtmlEn}
        </ul>
        <p><a href="/about-us/">About Us</a> · <a href="/services/">Services &amp; Pricing</a> · <a href="/international/">For International Couples</a> · <a href="/contact/">Contact &amp; Booking</a></p>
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
        <p><a href="/services/">View Services &amp; Starting Rates</a> · <a href="/portfolio/photography/">View Photography Stories</a> · <a href="/faq/">Read FAQ</a></p>
      </section>`,

  "services/index.html": `
      <section class="section">
        <span class="eyebrow">SERVICES &amp; PRICING · VIETNAM WEDDING PHOTOGRAPHER</span>
        <h1>Wedding, Couple, Ao Dai &amp; Elopement Photography Packages</h1>
        <p>Transparent starting rates in USD and VND for documentary wedding photography, pre-wedding shoots, Saigon Ao Dai couple sessions, and destination elopements across Vietnam.</p>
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
        <h1>Wedding &amp; Couple Photography Galleries — SINX PHOTO Vietnam</h1>
        <p>Full documentary wedding day stories, Saigon Ao Dai couple sessions, Da Nang &amp; Hoi An coastal shoots, Da Lat pre-wedding stories, and 35mm analog film galleries.</p>
        <ul>
          ${storiesListHtmlEn}
        </ul>
        <p><a href="/services/">Services &amp; Pricing</a> · <a href="/contact/">Book Your Session</a></p>
      </section>`,

  "portfolio/videography/index.html": `
      <section class="section">
        <h1>Documentary Wedding Films — SINX PHOTO Saigon</h1>
        <p>Story-led wedding and elopement films crafted around real voices, heartfelt vows, and natural emotion in Saigon and across Vietnam.</p>
        ${filmsHtmlEn}
        <p><a href="/portfolio/photography/">Explore Photography Stories</a> · <a href="/contact/">Inquire for Wedding Film</a></p>
      </section>`,

  "international/index.html": `
      <section class="section">
        <h1>For International Couples Visiting Vietnam — SINX PHOTO</h1>
        <p>Planning a couple photoshoot, Saigon Ao Dai session, engagement, or destination wedding in Vietnam from abroad? SINX PHOTO offers fluent bilingual English–Vietnamese guidance, remote planning, Ao Dai &amp; makeup coordination, and fast online gallery delivery.</p>
        <h2>Popular Vietnam Destinations</h2>
        <ul>
          ${destHtmlEn}
        </ul>
        <h2>How Remote Booking Works</h2>
        <ol>
          ${stepsHtmlEn}
        </ol>
        <p><a href="/services/">View Packages in USD</a> · <a href="/contact/">Start Planning Your Vietnam Shoot</a></p>
      </section>`,

  "blog/index.html": `
      <section class="section">
        <h1>Journal &amp; Guides — SINX PHOTO Vietnam</h1>
        <p>Practical guides for planning a Saigon Ao Dai couple session, documentary wedding photography notes, black &amp; white film reflections, and intimate elopement tips in Vietnam.</p>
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
        <h1>Frequently Asked Questions — SINX PHOTO</h1>
        <p>Common questions about documentary wedding photography, posing, Saigon Ao Dai couple sessions, travel across Vietnam, booking, and photo delivery.</p>
        ${faqHtmlEn}
        <p><a href="/contact/">Still have questions? Contact SINX PHOTO</a></p>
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
    const viUrl = `${enUrl}${enUrl.includes("?") ? "&" : "?"}lang=vi`;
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

// Rebuild bilingual sitemap.xml with reciprocal xhtml:link hreflang tags (30 EN + 30 VI = 60 URLs)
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
const storyUrls = Object.keys(storyMap).map((k) => `https://sinxphoto.com/portfolio/story/?id=${k}`);
const blogUrls = Object.keys(blogMap).map((k) => `https://sinxphoto.com/blog/?post=${k}`);
const baseUrls = [...staticRoutes, ...storyUrls, ...blogUrls];

function xmlEsc(u) {
  return u.replace(/&/g, "&amp;");
}

function buildUrlEntry(loc, enUrl, viUrl) {
  return [
    "  <url>",
    `    <loc>${xmlEsc(loc)}</loc>`,
    `    <lastmod>${today}</lastmod>`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${xmlEsc(enUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="vi" href="${xmlEsc(viUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(enUrl)}" />`,
    "  </url>",
  ].join("\n");
}

const sitemapEntries = [];
for (const enUrl of baseUrls) {
  const viUrl = `${enUrl}${enUrl.includes("?") ? "&" : "?"}lang=vi`;
  sitemapEntries.push(buildUrlEntry(enUrl, enUrl, viUrl));
  sitemapEntries.push(buildUrlEntry(viUrl, enUrl, viUrl));
}

const sitemapXml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
  `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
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
      `- [${s.en}](https://sinxphoto.com/portfolio/story/?id=${s.slug}) ([Tiếng Việt](https://sinxphoto.com/portfolio/story/?id=${s.slug}&lang=vi)) — ${
        catNameEn[s.cat] || s.cat
      } · ${s.dateEn || "Vietnam"} · ${Array.isArray(s.photos) ? s.photos.length : 0} photos. ${s.de}`
  )
  .join("\n");

const llmsBlogs = (C.blogPosts || [])
  .map(
    (b) =>
      `- [${b.en}](https://sinxphoto.com/blog/?post=${b.id}) ([Tiếng Việt](https://sinxphoto.com/blog/?post=${b.id}&lang=vi)): ${b.de}`
  )
  .join("\n");

const llmsFaq = (C.faqItems || [])
  .map((f) => `- **${f.qEn}** ${f.aEn}`)
  .join("\n");

const llmsTxt = `# SINX PHOTO — Vietnam Wedding & Couple Photographer

> SINX PHOTO (founded by Tinh / Tịnh) is a documentary wedding, Ao Dai couple, pre-wedding, elopement, and 35mm analog film photography & videography studio based in Ho Chi Minh City (Saigon), Vietnam. Serving local Vietnamese, Viet Kieu, and international couples across Saigon, Da Nang, Hoi An, Da Lat, Dak Nong, Phu Quoc, Ha Long, and worldwide with fluent bilingual English & Vietnamese communication.

## Core Pages (English & Vietnamese)
- [Home](https://sinxphoto.com/) · [Trang chủ (Tiếng Việt)](https://sinxphoto.com/?lang=vi): Overview of SINX PHOTO documentary wedding photography & films.
- [Photography Portfolio](https://sinxphoto.com/portfolio/photography/) · [Album Ảnh (VI)](https://sinxphoto.com/portfolio/photography/?lang=vi): All 13 curated wedding, couple, pre-wedding, elopement & 35mm film galleries.
- [Wedding Films](https://sinxphoto.com/portfolio/videography/) · [Phim Cưới (VI)](https://sinxphoto.com/portfolio/videography/?lang=vi): Documentary wedding & elopement films.
- [Services & Pricing](https://sinxphoto.com/services/) · [Dịch vụ & Bảng giá (VI)](https://sinxphoto.com/services/?lang=vi): Transparent starting packages in USD and VND.
- [For International Couples](https://sinxphoto.com/international/) · [Cho Việt Kiều & Quốc Tế (VI)](https://sinxphoto.com/international/?lang=vi): Remote planning, Ao Dai rental & makeup tips for overseas couples visiting Vietnam.
- [About Us](https://sinxphoto.com/about-us/) · [Về Chúng Tôi (VI)](https://sinxphoto.com/about-us/?lang=vi): Meet founder Tinh and our reportage-cinematic philosophy.
- [FAQ](https://sinxphoto.com/faq/) · [Hỏi Đáp (VI)](https://sinxphoto.com/faq/?lang=vi): Frequently asked questions on style, booking, travel, and delivery.
- [Contact & Booking](https://sinxphoto.com/contact/) · [Liên Hệ (VI)](https://sinxphoto.com/contact/?lang=vi): Direct booking inquiry form and contact channels.

## Services & Starting Rates
${llmsPackages}

## Featured Wedding & Couple Galleries (by Venue & Destination)
${llmsStories}

## Journal & Planning Guides
${llmsBlogs}

## Key FAQ Highlights
${llmsFaq}

## Contact & Official Channels
- Website: https://sinxphoto.com/ (English default & \`?lang=vi\` Vietnamese)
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

console.log({
  updatedHtmlCount,
  stories: Object.keys(storyMap).length,
  blogs: Object.keys(blogMap).length,
  viRoutes: Object.keys(routeSeoVi).length,
  faqCount: (C.faqItems || []).length,
  sitemapTotal: sitemapEntries.length,
  llmsTxtBytes: Buffer.byteLength(llmsTxt, "utf8"),
});
