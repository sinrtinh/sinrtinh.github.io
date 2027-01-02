/* ==========================================================================
   SINX PHOTO — Application Logic
   Clean URL routing, EN/VI bilingual engine, Client Gallery (code + favorites),
   International guide, VND/USD pricing, working inquiry channels, and search.
   ========================================================================== */

let INLINE_BOOT_PAYLOAD = null;
try {
  const bootEl = document.getElementById("sinx-boot");
  if (bootEl && bootEl.textContent) {
    const parsedBoot = JSON.parse(bootEl.textContent);
    if (parsedBoot && parsedBoot.data && typeof parsedBoot.data === "object") {
      INLINE_BOOT_PAYLOAD = parsedBoot;
    }
  }
} catch {}
const IS_INLINE_BOOT = Boolean(INLINE_BOOT_PAYLOAD && INLINE_BOOT_PAYLOAD.data);
const CFG = IS_INLINE_BOOT ? INLINE_BOOT_PAYLOAD.data : window.SINX_CONFIG || {};
const $ = (id) => document.getElementById(id);

const masthead = document.querySelector("header");
const portfolioToggle = $("portfolio-toggle");
const portfolioOptions = $("portfolio-options");
const desktopDropdowns = [...document.querySelectorAll(".desktop-dropdown")];
const mobileNav = $("mobile-nav");
const menuButton = $("menu");
const mobileMedia = matchMedia("(max-width:767px)");
const mobilePortfolioToggle = $("mobile-portfolio-toggle");
const mobilePortfolioSub = $("mobile-portfolio-sub");
const mobileInfoToggle = $("mobile-info-toggle");
const mobileInfoSub = $("mobile-info-sub");
const searchDialog = $("site-search");
const searchInput = $("search-input");
const searchResults = $("search-results");

let lang = "en",
  filter = "all",
  inquiryText = "",
  activeBlogId = null,
  activeBlogCategory = "all",
  activeBlogPage = 1,
  activeStorySlug = null,
  activeStorySet = "all",
  storyShowOnlyFavs = false,
  activeClientCode = null,
  clientShowOnlyFavs = false,
  galleryItems = [],
  galleryIndex = 0,
  slideshowTimer = null,
  slideshowRunning = false,
  lastMasonryCols = 0,
  lastAppliedUrl = "",
  featuredTimer = null,
  featuredIndex = 0,
  cleanupFeaturedDrag = null,
  heroTimer = null,
  heroIndex = 0,
  cleanupHeroDrag = null,
  cleanupStoryCarousel = null,
  lastStoriesCarouselMode = null,
  cleanupInstagramFeed = null,
  liveInstagramPosts = null,
  toastTimer = null;

try {
  const initPath = String(location.pathname || "/");
  const isViPath = initPath === "/vi" || initPath.startsWith("/vi/");
  const urlLang = new URLSearchParams(location.search).get("lang");
  if (isViPath) {
    lang = "vi";
    localStorage.setItem("sinx-language", "vi");
  } else if (urlLang === "vi" || urlLang === "en") {
    lang = urlLang;
    localStorage.setItem("sinx-language", lang);
  } else if ((initPath === "/" || initPath === "/index.html") && localStorage.getItem("sinx-language") === "vi") {
    lang = "vi";
  }
} catch {}

try {
  const savedCode = sessionStorage.getItem("sinx-client-code");
  if (savedCode) activeClientCode = savedCode;
} catch {}

const validPaths = [
  "/",
  "/portfolio/",
  "/portfolio/photography/",
  "/portfolio/story/",
  "/portfolio/videography/",
  "/clients/",
  "/international/",
  "/ho-chi-minh-city-couple-photographer/",
  "/vietnam-surprise-proposal-photographer/",
  "/ao-dai-photoshoot-saigon/",
  "/saigon-wedding-photographer/",
  "/vietnam-destination-wedding-photographer/",
  "/blog/",
  "/info/",
  "/about-us/",
  "/faq/",
  "/services/",
  "/contact/",
  "/follow/",
  "/privacy/",
];

const routes = {
  stories: "/portfolio/photography/",
  story: "/portfolio/story/",
  clients: "/clients/",
  international: "/international/",
  info: "/info/",
  about: "/about-us/",
  services: "/services/",
  contact: "/contact/",
  faq: "/faq/",
  blog: "/blog/",
  follow: "/follow/",
};

const pageTitles = {
  "/": {
    en: "Vietnam Wedding & Ho Chi Minh City Couple Photographer | SINX PHOTO",
    vi: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) & Việt Nam | SINX PHOTO",
  },
  "/portfolio/": {
    en: "Portfolio | SINX PHOTO",
    vi: "Bộ Sưu Tập Ảnh & Phim Cưới Phóng Sự | SINX PHOTO",
  },
  "/portfolio/photography/": {
    en: "Wedding, Couple, Proposal & Pre-Wedding Photography | SINX PHOTO",
    vi: "Album Phóng Sự Cưới, Cặp Đôi & Cầu Hôn, Elopement | SINX PHOTO",
  },
  "/portfolio/story/": {
    en: "Wedding Story | SINX PHOTO",
    vi: "Câu chuyện ảnh | SINX PHOTO",
  },
  "/portfolio/videography/": {
    en: "Vietnam Documentary Wedding Videographer | SINX PHOTO Saigon",
    vi: "Quay Phim Phóng Sự Cưới Sài Gòn & Việt Nam | SINX PHOTO",
  },
  "/clients/": {
    en: "Client Gallery | SINX PHOTO",
    vi: "Thư viện ảnh khách hàng | SINX PHOTO",
  },
  "/international/": {
    en: "Vietnam Couple, Proposal & Destination Wedding Photographer | SINX PHOTO",
    vi: "Chụp Ảnh Cưới, Cặp Đôi & Cầu Hôn Tại Việt Nam Cho Khách Quốc Tế | SINX PHOTO",
  },
  "/ho-chi-minh-city-couple-photographer/": {
    en: "Ho Chi Minh City Couple & Engagement Photographer | SINX PHOTO",
    vi: "Chụp Ảnh Cặp Đôi, Đính Hôn & Áo Dài TP.HCM (Sài Gòn) | SINX PHOTO",
  },
  "/vietnam-surprise-proposal-photographer/": {
    en: "Vietnam Surprise Proposal Photographer | SINX PHOTO Saigon",
    vi: "Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam (Sài Gòn, Đà Nẵng, Phú Quốc) | SINX PHOTO",
  },
  "/ao-dai-photoshoot-saigon/": {
    en: "Ao Dai Photoshoot Saigon (Ho Chi Minh City) | SINX PHOTO",
    vi: "Chụp Ảnh Áo Dài Sài Gòn (TP.HCM) — Cặp Đôi, Di Sản & Du Lịch | SINX PHOTO",
  },
  "/saigon-wedding-photographer/": {
    en: "Saigon Wedding Photographer (Ho Chi Minh City) | SINX PHOTO",
    vi: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) — Lễ Gia Tiên, Tiệc Cưới & SDE | SINX PHOTO",
  },
  "/vietnam-destination-wedding-photographer/": {
    en: "Vietnam Destination Wedding Photographer | SINX PHOTO",
    vi: "Chụp Phóng Sự Đám Cưới Điểm Đến Việt Nam (Đà Nẵng, Phú Quốc, Đà Lạt) | SINX PHOTO",
  },
  "/blog/": {
    en: "Journal & Wedding Guides | SINX PHOTO Vietnam",
    vi: "Nhật Ký & Cẩm Nang Chụp Ảnh Cưới | SINX PHOTO",
  },
  "/info/": {
    en: "Info | SINX PHOTO",
    vi: "Thông Tin & Hướng Dẫn Chụp Ảnh | SINX PHOTO",
  },
  "/about-us/": {
    en: "About Us | SINX PHOTO",
    vi: "Về Chúng Tôi — Nhiếp Ảnh Gia Phóng Sự Cưới Sài Gòn | SINX PHOTO",
  },
  "/faq/": {
    en: "Wedding Photography & Film FAQ Vietnam | SINX PHOTO Saigon",
    vi: "Câu Hỏi Thường Gặp Về Chụp Ảnh & Quay Phim Cưới | SINX PHOTO",
  },
  "/services/": {
    en: "Services & Pricing | SINX PHOTO",
    vi: "Dịch Vụ & Bảng Giá Chụp Ảnh Phóng Sự Cưới | SINX PHOTO",
  },
  "/contact/": {
    en: "Contact & Booking | SINX PHOTO",
    vi: "Liên Hệ & Đặt Lịch Chụp Ảnh Cưới Sài Gòn | SINX PHOTO",
  },
  "/follow/": {
    en: "Follow Us | SINX PHOTO",
    vi: "Theo Dõi SINX PHOTO — Album Cưới Mới Nhất",
  },
  "/privacy/": {
    en: "Privacy Policy | SINX PHOTO",
    vi: "Chính Sách Bảo Mật | SINX PHOTO",
  },
};

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizeRichHtml(input) {
  const raw = String(input == null ? "" : input);
  if (!raw) return "";
  if (!/[<&]/.test(raw)) return escHtml(raw).replace(/\n/g, "<br>");
  const ALLOWED_TAGS = new Set([
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "BR",
    "P",
    "DIV",
    "SPAN",
    "UL",
    "OL",
    "LI",
    "H3",
    "H4",
    "A",
    "FIGURE",
    "FIGCAPTION",
    "IMG",
  ]);
  const tpl = document.createElement("template");
  tpl.innerHTML = raw;

  function cleanStyle(styleText) {
    const out = [];
    for (const part of String(styleText || "").split(";")) {
      const idx = part.indexOf(":");
      if (idx === -1) continue;
      const prop = part.slice(0, idx).trim().toLowerCase();
      const val = part.slice(idx + 1).trim();
      if (!val || /expression|url\s*\(|javascript:/i.test(val)) continue;
      if (prop === "font-size" && /^(\d{1,2}(\.\d+)?(px|em|rem|%)|small|medium|large|x-large)$/.test(val)) {
        out.push(`font-size:${val}`);
      } else if (prop === "text-align" && /^(left|center|right|justify)$/.test(val)) {
        out.push(`text-align:${val}`);
      } else if (prop === "font-weight" && /^(300|400|500|600|700|bold|normal)$/.test(val)) {
        out.push(`font-weight:${val}`);
      } else if (prop === "font-style" && /^(italic|normal)$/.test(val)) {
        out.push(`font-style:${val}`);
      } else if (prop === "text-decoration" && /^(underline|none)$/.test(val)) {
        out.push(`text-decoration:${val}`);
      } else if (prop === "color" && /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/.test(val)) {
        out.push(`color:${val}`);
      }
    }
    return out.join(";");
  }

  function walk(node) {
    if (node.nodeType === 3) return document.createTextNode(node.nodeValue || "");
    if (node.nodeType !== 1) return document.createDocumentFragment();
    const tag = node.tagName.toUpperCase();
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME" || tag === "OBJECT") {
      return document.createDocumentFragment();
    }
    if (!ALLOWED_TAGS.has(tag)) {
      const frag = document.createDocumentFragment();
      for (const ch of Array.from(node.childNodes)) frag.appendChild(walk(ch));
      return frag;
    }
    const cleanEl = document.createElement(tag.toLowerCase());
    const st = cleanStyle(node.getAttribute("style"));
    if (st) cleanEl.setAttribute("style", st);
    if (tag === "A") {
      const href = (node.getAttribute("href") || "").trim();
      if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(href)) {
        cleanEl.setAttribute("href", href);
        if (/^https?:\/\//i.test(href)) {
          cleanEl.setAttribute("target", "_blank");
          cleanEl.setAttribute("rel", "noopener noreferrer");
        }
      }
    } else if (tag === "FIGURE" || tag === "P" || tag === "DIV") {
      const cls = (node.getAttribute("class") || "").trim();
      if (/^blog-[a-z0-9\s_-]+$/i.test(cls)) cleanEl.setAttribute("class", cls);
    } else if (tag === "IMG") {
      const src = (node.getAttribute("src") || "").trim();
      if (!/^(\/(media|assets)\/|https:\/\/(www\.)?sinxphoto\.com\/)/i.test(src)) {
        return document.createDocumentFragment();
      }
      cleanEl.setAttribute("src", src);
      const alt = node.getAttribute("alt");
      cleanEl.setAttribute("alt", alt != null ? alt : "");
      cleanEl.setAttribute("loading", node.getAttribute("loading") === "eager" ? "eager" : "lazy");
      cleanEl.setAttribute("decoding", "async");
      const w = node.getAttribute("width");
      const h = node.getAttribute("height");
      if (w && /^\d{1,4}$/.test(w)) cleanEl.setAttribute("width", w);
      if (h && /^\d{1,4}$/.test(h)) cleanEl.setAttribute("height", h);
    }
    for (const ch of Array.from(node.childNodes)) cleanEl.appendChild(walk(ch));
    return cleanEl;
  }

  const wrap = document.createElement("div");
  for (const ch of Array.from(tpl.content.childNodes)) wrap.appendChild(walk(ch));
  return wrap.innerHTML;
}

function showToast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}

/* ==========================================================================
   Photo & Responsive Picture Helpers (Self-Hosted WebP + JPG Fallback)
   ========================================================================== */

const CMS_CACHE_KEY = "sinx-cms-cache-v1";
const DEFAULT_CFG_SNAPSHOT = {
  photos: { ...(CFG.photos || {}) },
  featuredPhotos: Array.isArray(CFG.featuredPhotos) ? CFG.featuredPhotos.slice() : [],
  stories: Array.isArray(CFG.stories) ? CFG.stories.slice() : [],
  featuredVideo: { ...(CFG.featuredVideo || {}) },
  weddingFilms: Array.isArray(CFG.weddingFilms) ? CFG.weddingFilms.slice() : [],
  about: { ...(CFG.about || {}) },
  homeCopy: { ...(CFG.homeCopy || {}) },
  homeStyle: { ...(CFG.homeStyle || {}) },
  blogPosts: Array.isArray(CFG.blogPosts) ? CFG.blogPosts.slice() : [],
  packages: Array.isArray(CFG.packages) ? CFG.packages.slice() : [],
  testimonials: Array.isArray(CFG.testimonials) ? CFG.testimonials.slice() : [],
  faqItems: Array.isArray(CFG.faqItems) ? CFG.faqItems.slice() : [],
  clientGalleries: Array.isArray(CFG.clientGalleries) ? CFG.clientGalleries.slice() : [],
  contact: { ...(CFG.contact || {}) },
  instagramFeed: { ...(CFG.instagramFeed || {}) },
};
let appliedCmsSignature = "";

function syncGlobalChromeFromConfig() {
  const c = CFG.contact || {};
  const email = c.email || "sinx.photo@gmail.com";
  const fbUrl = c.facebookUrl || "https://www.facebook.com/share/1HGpPk5Zco/?mibextid=wwXIfr";
  const fbHandle = c.facebookHandle || "SINX PHOTO";
  const igUrl = c.instagramUrl || "https://www.instagram.com/sinx.photo/";
  const igHandle = c.instagramHandle || "@sinx.photo";
  const pinUrl = c.pinterestUrl || "https://www.pinterest.com/sinxphoto/";
  const pinHandle = c.pinterestHandle || "@sinxphoto";
  const ytUrl = c.youtubeUrl || "https://www.youtube.com/@sinxphoto";
  const ytHandle = c.youtubeHandle || "@sinxphoto";
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waUrl = waNum ? `https://wa.me/${waNum}` : "";
  const waDisp = c.whatsappDisplay || (waNum ? `+${waNum}` : "");

  // Floating chat speed-dial (Instagram + WhatsApp tucked inside main chat button)
  const floatBtn = $("floating-msg");
  const floatWa = $("floating-chat-wa");
  const floatIg = $("floating-chat-ig");
  if (floatBtn) {
    const isOpen = $("floating-chat") && $("floating-chat").classList.contains("is-open");
    const label =
      lang === "vi"
        ? isOpen
          ? "Đóng kênh nhắn tin"
          : "Nhắn tin cho SINX PHOTO"
        : isOpen
          ? "Close messaging options"
          : "Message SINX PHOTO";
    floatBtn.setAttribute("aria-label", label);
    floatBtn.setAttribute("title", lang === "vi" ? "Nhắn tin · SINX PHOTO" : "Message · SINX PHOTO");
  }
  if (floatWa) {
    if (waUrl) {
      const waText =
        lang === "vi"
          ? "Chào SINX PHOTO, mình muốn tư vấn lịch chụp & báo giá."
          : "Hi SINX PHOTO, I'd love to inquire about a wedding or couple photoshoot in Vietnam.";
      floatWa.href = `${waUrl}?text=${encodeURIComponent(waText)}`;
      floatWa.setAttribute("aria-label", lang === "vi" ? "Nhắn WhatsApp cho SINX PHOTO" : "Chat on WhatsApp with SINX PHOTO");
      floatWa.hidden = false;
    } else {
      floatWa.hidden = true;
    }
  }
  if (floatIg) {
    if (igUrl) {
      floatIg.href = igUrl;
      floatIg.setAttribute("aria-label", lang === "vi" ? "Nhắn Instagram cho SINX PHOTO" : "Message SINX PHOTO on Instagram");
      floatIg.hidden = false;
    } else {
      floatIg.hidden = true;
    }
  }

  // Desktop Follow Us dropdown
  const followOpts = $("follow-options");
  if (followOpts) {
    const links = followOpts.querySelectorAll("a");
    if (links[0] && fbUrl) links[0].href = fbUrl;
    if (links[1] && igUrl) links[1].href = igUrl;
    if (links[2] && pinUrl) links[2].href = pinUrl;
    if (links[3] && ytUrl) links[3].href = ytUrl;
  }

  // Mobile drawer icon links
  if (mobileNav) {
    mobileNav.querySelectorAll('a[aria-label="Facebook"]').forEach((a) => {
      if (fbUrl) a.href = fbUrl;
    });
    mobileNav.querySelectorAll('a[aria-label="Instagram"]').forEach((a) => {
      if (igUrl) a.href = igUrl;
    });
    mobileNav.querySelectorAll('a[aria-label="Pinterest"]').forEach((a) => {
      if (pinUrl) a.href = pinUrl;
    });
    mobileNav.querySelectorAll('a[aria-label="YouTube"]').forEach((a) => {
      if (ytUrl) a.href = ytUrl;
    });
  }

  // Desktop footer contact list
  const desktopContact = document.querySelector(".footer-contact-list");
  if (desktopContact) {
    const values = desktopContact.querySelectorAll("a.footer-contact-value");
    if (values[0]) {
      values[0].href = `mailto:${email}`;
      const sp = values[0].querySelector("span");
      if (sp) sp.textContent = email;
    }
    if (values[1]) {
      values[1].href = fbUrl;
      const sp = values[1].querySelector("span");
      if (sp) sp.textContent = fbHandle;
    }
    if (values[2]) {
      values[2].href = igUrl;
      const sp = values[2].querySelector("span");
      if (sp) sp.textContent = igHandle;
    }
    const pinLink = desktopContact.querySelector('a.footer-contact-value[data-social="pinterest"]');
    if (pinLink && pinUrl) {
      pinLink.href = pinUrl;
      const sp = pinLink.querySelector("span");
      if (sp) sp.textContent = pinHandle;
    }
    const ytLink = desktopContact.querySelector('a.footer-contact-value[data-social="youtube"]');
    if (ytLink && ytUrl) {
      ytLink.href = ytUrl;
      const sp = ytLink.querySelector("span");
      if (sp) sp.textContent = ytHandle;
    }
    const waLink =
      desktopContact.querySelector('a.footer-contact-value[data-social="whatsapp"]') ||
      (values.length >= 6 ? values[5] : values[values.length - 1]);
    if (waLink && waUrl) {
      waLink.href = waUrl;
      const sp = waLink.querySelector("span");
      if (sp) sp.textContent = waDisp;
    }
  }

  // Mobile footer social icons
  const mobSocials = document.querySelector(".mobile-footer-socials");
  if (mobSocials) {
    const fb = mobSocials.querySelector('a[aria-label="Facebook"]');
    const ig = mobSocials.querySelector('a[aria-label="Instagram"]');
    const pin = mobSocials.querySelector('a[aria-label="Pinterest"]');
    const yt = mobSocials.querySelector('a[aria-label="YouTube"]');
    const wa = mobSocials.querySelector('a[aria-label="WhatsApp"]');
    if (fb && fbUrl) fb.href = fbUrl;
    if (ig && igUrl) ig.href = igUrl;
    if (pin && pinUrl) pin.href = pinUrl;
    if (yt && ytUrl) yt.href = ytUrl;
    if (wa && waUrl) wa.href = waUrl;
  }
}

const LEGACY_HERO_PHOTO_KEYS = new Set(["saigon-blossoms", "saigon-riverside", "saigon-balcony", "saigon-apartment"]);
const LEGACY_WEDDING_FILM_IDS = new Set([
  "ceremony-saigon",
  "prewedding-old-saigon",
  "elopement-vietnam",
  "highlight-blossoms",
]);

function isUntouchedLegacyHeroList(list, remote) {
  if (remote && Number(remote.heroCoverRevision || 0) >= 2) return false;
  if (!Array.isArray(list) || list.length !== 4) return false;
  return list.every((item) => item && LEGACY_HERO_PHOTO_KEYS.has(item.photo));
}

function isUntouchedLegacyWeddingFilms(list, remote) {
  if (remote && Number(remote.videoRevision || 0) >= 2) return false;
  if (!Array.isArray(list) || list.length !== 4) return false;
  return list.every(
    (item) => item && LEGACY_WEDDING_FILM_IDS.has(item.id) && !item.youtubeUrl && !item.vimeoUrl && !item.mp4Url,
  );
}

function isUntouchedLegacyFeaturedVideo(fv, remote) {
  if (remote && Number(remote.featuredVideoRevision || 0) >= 2) return false;
  if (!fv || typeof fv !== "object") return true;
  return !fv.youtubeUrl && !fv.vimeoUrl && (!fv.mp4Url || fv.mp4Url === "/assets/videos/sinx-featured-film.mp4");
}

function mergeStoriesWithRevision(remoteStories, remote) {
  if (!Array.isArray(remoteStories) || !remoteStories.length) return DEFAULT_CFG_SNAPSHOT.stories;
  const rev = Number((remote && remote.storiesRevision) || 0);
  const targetRev = Number(CFG.storiesRevision || 30);
  if (rev >= targetRev) return remoteStories;

  let next = remoteStories.slice();
  if (rev < 2) {
    const benLily = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "ben-lily-saigon");
    if (benLily && !next.some((s) => s && s.slug === "ben-lily-saigon")) {
      const hasLegacy = next.some((s) => s && s.slug === "saigon-ao-dai-couple");
      next = hasLegacy ? next.map((s) => (s && s.slug === "saigon-ao-dai-couple" ? benLily : s)) : [benLily, ...next];
    }
  }
  if (rev < 3) {
    const bhuvanChetna = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "bhuvan-chetna-saigon");
    if (bhuvanChetna && !next.some((s) => s && s.slug === "bhuvan-chetna-saigon")) {
      const blIdx = next.findIndex((s) => s && s.slug === "ben-lily-saigon");
      if (blIdx >= 0) next.splice(blIdx + 1, 0, bhuvanChetna);
      else next.unshift(bhuvanChetna);
    }
  }
  if (rev < 4) {
    const binhHa = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "binh-ha-dalat");
    if (binhHa && !next.some((s) => s && s.slug === "binh-ha-dalat")) {
      const hasLegacyPre = next.some((s) => s && s.slug === "pre-wedding-vietnam");
      next = hasLegacyPre ? next.map((s) => (s && s.slug === "pre-wedding-vietnam" ? binhHa : s)) : [...next, binhHa];
    }
  }
  if (rev < 5) {
    const phongThanh = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "phong-thanh-saigon");
    if (phongThanh && !next.some((s) => s && s.slug === "phong-thanh-saigon")) {
      const hasLegacyWedding = next.some((s) => s && s.slug === "wedding-day-saigon");
      next = hasLegacyWedding
        ? next.map((s) => (s && s.slug === "wedding-day-saigon" ? phongThanh : s))
        : [...next, phongThanh];
    }
  }
  if (rev < 6) {
    const irfanAtikah = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "irfan-atikah-danang-hoian");
    if (irfanAtikah && !next.some((s) => s && s.slug === "irfan-atikah-danang-hoian")) {
      const bcIdx = next.findIndex((s) => s && s.slug === "bhuvan-chetna-saigon");
      const blIdx = next.findIndex((s) => s && s.slug === "ben-lily-saigon");
      const anchorIdx = bcIdx >= 0 ? bcIdx : blIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, irfanAtikah);
      else next.unshift(irfanAtikah);
    }
  }
  if (rev < 7) {
    const minhUyen = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "minh-uyen-saigon");
    if (minhUyen && !next.some((s) => s && s.slug === "minh-uyen-saigon")) {
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      if (ptIdx >= 0) next.splice(ptIdx + 1, 0, minhUyen);
      else next.unshift(minhUyen);
    }
  }
  if (rev < 8) {
    const nhatKhanh = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "nhat-khanh-special-ceremony");
    if (nhatKhanh && !next.some((s) => s && s.slug === "nhat-khanh-special-ceremony")) {
      const muIdx = next.findIndex((s) => s && s.slug === "minh-uyen-saigon");
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      const anchorIdx = muIdx >= 0 ? muIdx : ptIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, nhatKhanh);
      else next.unshift(nhatKhanh);
    }
  }
  if (rev < 9) {
    const huyDiu = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "huy-diu-dak-nong");
    if (huyDiu && !next.some((s) => s && s.slug === "huy-diu-dak-nong")) {
      const bhIdx = next.findIndex((s) => s && s.slug === "binh-ha-dalat");
      if (bhIdx >= 0) next.splice(bhIdx + 1, 0, huyDiu);
      else next.push(huyDiu);
    }
  }
  if (rev < 10) {
    const jackJenna = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "jack-jenna-danang");
    if (jackJenna && !next.some((s) => s && s.slug === "jack-jenna-danang")) {
      const nkIdx = next.findIndex((s) => s && s.slug === "nhat-khanh-special-ceremony");
      const muIdx = next.findIndex((s) => s && s.slug === "minh-uyen-saigon");
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      const anchorIdx = nkIdx >= 0 ? nkIdx : muIdx >= 0 ? muIdx : ptIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, jackJenna);
      else next.unshift(jackJenna);
    }
  }
  if (rev < 11) {
    const hoangDuyen = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "hoang-duyen-saigon");
    if (hoangDuyen && !next.some((s) => s && s.slug === "hoang-duyen-saigon")) {
      const jjIdx = next.findIndex((s) => s && s.slug === "jack-jenna-danang");
      const nkIdx = next.findIndex((s) => s && s.slug === "nhat-khanh-special-ceremony");
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      const anchorIdx = jjIdx >= 0 ? jjIdx : nkIdx >= 0 ? nkIdx : ptIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, hoangDuyen);
      else next.unshift(hoangDuyen);
    }
  }
  if (rev < 12) {
    const ngocNguyet = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "ngoc-nguyet-saigon");
    if (ngocNguyet && !next.some((s) => s && s.slug === "ngoc-nguyet-saigon")) {
      const hdIdx = next.findIndex((s) => s && s.slug === "hoang-duyen-saigon");
      const jjIdx = next.findIndex((s) => s && s.slug === "jack-jenna-danang");
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      const anchorIdx = hdIdx >= 0 ? hdIdx : jjIdx >= 0 ? jjIdx : ptIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, ngocNguyet);
      else next.unshift(ngocNguyet);
    }
  }
  if (rev < 13) {
    const quanThuy = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "quan-thuy-saigon");
    if (quanThuy && !next.some((s) => s && s.slug === "quan-thuy-saigon")) {
      const nnIdx = next.findIndex((s) => s && s.slug === "ngoc-nguyet-saigon");
      const hdIdx = next.findIndex((s) => s && s.slug === "hoang-duyen-saigon");
      const ptIdx = next.findIndex((s) => s && s.slug === "phong-thanh-saigon");
      const anchorIdx = nnIdx >= 0 ? nnIdx : hdIdx >= 0 ? hdIdx : ptIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, quanThuy);
      else next.unshift(quanThuy);
    }
  }
  if (rev < 14) {
    next = next.map((s) => {
      if (!s || s.slug !== "quan-thuy-saigon") return s;
      const sets = Array.isArray(s.sets)
        ? s.sets
            .filter((t) => t && t.id !== "portraits")
            .map((t) => (t && t.id === "ceremony" ? { ...t, en: "Vows Ceremony", vi: "Nghi lễ trao lời thề" } : t))
        : s.sets;
      const photos = Array.isArray(s.photos)
        ? s.photos.map((p) => (p && p.set === "portraits" ? { ...p, set: "reception" } : p))
        : s.photos;
      return { ...s, sets, photos };
    });
  }
  if (rev < 15) {
    const defBySlug = new Map((DEFAULT_CFG_SNAPSHOT.stories || []).map((d) => [d.slug, d]));
    next = next.map((s) => {
      const def = s && defBySlug.get(s.slug);
      return def ? { ...s, en: def.en, vi: def.vi } : s;
    });
  }
  if (rev < 16) {
    const venueSlugs = new Set([
      "bhuvan-chetna-saigon",
      "phong-thanh-saigon",
      "minh-uyen-saigon",
      "jack-jenna-danang",
      "hoang-duyen-saigon",
      "ngoc-nguyet-saigon",
      "quan-thuy-saigon",
    ]);
    const defBySlug = new Map((DEFAULT_CFG_SNAPSHOT.stories || []).map((d) => [d.slug, d]));
    next = next.map((s) => {
      const def = s && venueSlugs.has(s.slug) ? defBySlug.get(s.slug) : null;
      return def ? { ...s, en: def.en, vi: def.vi, de: def.de, dv: def.dv } : s;
    });
  }
  if (rev < 17) {
    const defNn = (DEFAULT_CFG_SNAPSHOT.stories || []).find((d) => d.slug === "ngoc-nguyet-saigon");
    if (defNn) {
      next = next.map((s) => (s && s.slug === "ngoc-nguyet-saigon" ? { ...s, en: defNn.en, de: defNn.de } : s));
    }
  }
  if (rev < 18) {
    const defHd = (DEFAULT_CFG_SNAPSHOT.stories || []).find((d) => d.slug === "huy-diu-dak-nong");
    if (defHd) {
      next = next.map((s) => {
        if (!s || s.slug !== "huy-diu-dak-nong") return s;
        const sets = Array.isArray(s.sets)
          ? s.sets.map((t) =>
              t && t.id === "waterfall"
                ? { ...t, en: "Lieng Nung Waterfall Vows", vi: "Lời thề dưới thác Liêng Nung" }
                : t,
            )
          : defHd.sets;
        return {
          ...s,
          dateEn: defHd.dateEn,
          dateVi: defHd.dateVi,
          labelEn: defHd.labelEn,
          labelVi: defHd.labelVi,
          metaEn: defHd.metaEn,
          metaVi: defHd.metaVi,
          en: defHd.en,
          vi: defHd.vi,
          de: defHd.de,
          dv: defHd.dv,
          sets,
        };
      });
    }
  }
  if (rev < 19) {
    const henryKathy = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "henry-kathy-saigon");
    if (henryKathy && !next.some((s) => s && s.slug === "henry-kathy-saigon")) {
      const qtIdx = next.findIndex((s) => s && s.slug === "quan-thuy-saigon");
      const nnIdx = next.findIndex((s) => s && s.slug === "ngoc-nguyet-saigon");
      const anchorIdx = qtIdx >= 0 ? qtIdx : nnIdx;
      if (anchorIdx >= 0) next.splice(anchorIdx + 1, 0, henryKathy);
      else next.unshift(henryKathy);
    }
  }
  if (rev < 20) {
    const coupleSlugs = new Set(["bhuvan-chetna-saigon", "irfan-atikah-danang-hoian"]);
    const defBySlug = new Map((DEFAULT_CFG_SNAPSHOT.stories || []).map((d) => [d.slug, d]));
    next = next.map((s) => {
      const def = s && coupleSlugs.has(s.slug) ? defBySlug.get(s.slug) : null;
      return def
        ? {
            ...s,
            metaEn: def.metaEn,
            metaVi: def.metaVi,
            en: def.en,
            vi: def.vi,
            de: def.de,
            dv: def.dv,
          }
        : s;
    });
  }
  if (rev < 21) {
    const heStory = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "harmuqri-erza-saigon");
    if (heStory && !next.some((s) => s && s.slug === "harmuqri-erza-saigon")) {
      const iaIdx = next.findIndex((s) => s && s.slug === "irfan-atikah-danang-hoian");
      const bcIdx = next.findIndex((s) => s && s.slug === "bhuvan-chetna-saigon");
      const anchor = iaIdx >= 0 ? iaIdx : bcIdx;
      if (anchor >= 0) next.splice(anchor + 1, 0, heStory);
      else next.unshift(heStory);
    }
    const tnStory = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "thanh-nhi-saigon");
    if (tnStory && !next.some((s) => s && s.slug === "thanh-nhi-saigon")) {
      const hdIdx = next.findIndex((s) => s && s.slug === "huy-diu-dak-nong");
      const bhIdx = next.findIndex((s) => s && s.slug === "binh-ha-dalat");
      const anchor = hdIdx >= 0 ? hdIdx : bhIdx;
      if (anchor >= 0) next.splice(anchor + 1, 0, tnStory);
      else next.push(tnStory);
    }
  }
  if (rev < 22) {
    const bnStory = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "bruno-nhung-saigon");
    if (bnStory && !next.some((s) => s && s.slug === "bruno-nhung-saigon")) {
      const heIdx = next.findIndex((s) => s && s.slug === "harmuqri-erza-saigon");
      const iaIdx = next.findIndex((s) => s && s.slug === "irfan-atikah-danang-hoian");
      const anchor = heIdx >= 0 ? heIdx : iaIdx;
      if (anchor >= 0) next.splice(anchor + 1, 0, bnStory);
      else next.unshift(bnStory);
    }
    const atStory = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "anh-tran-lieng-chi-nha");
    if (atStory && !next.some((s) => s && s.slug === "anh-tran-lieng-chi-nha")) {
      const tnIdx = next.findIndex((s) => s && s.slug === "thanh-nhi-saigon");
      const hdIdx = next.findIndex((s) => s && s.slug === "huy-diu-dak-nong");
      const anchor = tnIdx >= 0 ? tnIdx : hdIdx;
      if (anchor >= 0) next.splice(anchor + 1, 0, atStory);
      else next.push(atStory);
    }
  }
  if (rev < 23) {
    const bhwStory = (DEFAULT_CFG_SNAPSHOT.stories || []).find((s) => s.slug === "binh-ha-saigon");
    if (bhwStory && !next.some((s) => s && s.slug === "binh-ha-saigon")) {
      const hkIdx = next.findIndex((s) => s && s.slug === "henry-kathy-saigon");
      const qtIdx = next.findIndex((s) => s && s.slug === "quan-thuy-saigon");
      const anchor = hkIdx >= 0 ? hkIdx : qtIdx;
      if (anchor >= 0) next.splice(anchor + 1, 0, bhwStory);
      else next.push(bhwStory);
    }
  }
  return next;
}

function applySiteData(remote) {
  if (!remote || typeof remote !== "object") return false;
  if (remote.photos && typeof remote.photos === "object") {
    CFG.photos = { ...DEFAULT_CFG_SNAPSHOT.photos, ...remote.photos };
    const sRev = Number(remote.storiesRevision || 0);
    if (sRev < 20) {
      for (const [k, defPhoto] of Object.entries(DEFAULT_CFG_SNAPSHOT.photos || {})) {
        const refreshAlt =
          (sRev < 18 && k.startsWith("huy-diu-")) ||
          k.startsWith("bhuvan-chetna-") ||
          k.startsWith("irfan-atikah-");
        if (refreshAlt && CFG.photos[k] && defPhoto) {
          CFG.photos[k] = { ...CFG.photos[k], altEn: defPhoto.altEn, altVi: defPhoto.altVi };
        }
      }
    }
  }
  if (Array.isArray(remote.featuredPhotos) && remote.featuredPhotos.length && !isUntouchedLegacyHeroList(remote.featuredPhotos, remote)) {
    CFG.featuredPhotos = remote.featuredPhotos;
  }
  if (Array.isArray(remote.stories) && remote.stories.length) {
    CFG.stories = mergeStoriesWithRevision(remote.stories, remote);
  }
  if (remote.featuredVideo && typeof remote.featuredVideo === "object" && !isUntouchedLegacyFeaturedVideo(remote.featuredVideo, remote)) {
    const nextFv = { ...DEFAULT_CFG_SNAPSHOT.featuredVideo, ...remote.featuredVideo };
    if (nextFv.mp4Url) nextFv.mp4Url = normalizeMediaUrl(nextFv.mp4Url);
    CFG.featuredVideo = nextFv;
  }
  if (Array.isArray(remote.weddingFilms) && !isUntouchedLegacyWeddingFilms(remote.weddingFilms, remote)) {
    CFG.weddingFilms = remote.weddingFilms.map((f) =>
      f && typeof f === "object"
        ? {
            ...f,
            mp4Url: f.mp4Url ? normalizeMediaUrl(f.mp4Url) : f.mp4Url,
            videoUrl: f.videoUrl ? normalizeMediaUrl(f.videoUrl) : f.videoUrl,
          }
        : f,
    );
  }
  if (remote.about && typeof remote.about === "object") {
    const defAbout = DEFAULT_CFG_SNAPSHOT.about || {};
    const defPillars = Array.isArray(defAbout.pillars) ? defAbout.pillars.map((p) => ({ ...p })) : [];
    const aboutRev = Number(remote.aboutRevision || 0);
    if (aboutRev >= 3) {
      CFG.about = {
        ...defAbout,
        ...remote.about,
        pillars: Array.isArray(remote.about.pillars) ? remote.about.pillars : defPillars,
      };
    } else if (aboutRev >= 2) {
      CFG.about = {
        ...defAbout,
        ...remote.about,
        body1Vi: defAbout.body1Vi,
        pillars: defPillars,
      };
    } else {
      CFG.about = {
        ...defAbout,
        photo: remote.about.photo || defAbout.photo,
        pillars: defPillars,
      };
    }
  }
  if (remote.homeCopy && typeof remote.homeCopy === "object") {
    const defHc = DEFAULT_CFG_SNAPSHOT.homeCopy || {};
    const mergedHc = { ...defHc, ...remote.homeCopy };
    const normStr = (v) => String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!mergedHc.heroEyebrowEn || normStr(mergedHc.heroEyebrowEn) === "vietnam wedding photography & videography") {
      mergedHc.heroEyebrowEn = defHc.heroEyebrowEn;
    }
    if (!mergedHc.heroEyebrowVi || normStr(mergedHc.heroEyebrowVi) === "nhiếp ảnh & phim phóng sự cưới việt nam") {
      mergedHc.heroEyebrowVi = defHc.heroEyebrowVi;
    }
    if (
      !mergedHc.heroDescEn ||
      normStr(mergedHc.heroDescEn) ===
        "unscripted moments. honest emotions. english-speaking documentary wedding, couple, proposal & ao dai stories across saigon and vietnam." ||
      normStr(mergedHc.heroDescEn) ===
        "unscripted moments. honest emotions. documentary wedding & ao dai couple stories across saigon and vietnam."
    ) {
      mergedHc.heroDescEn = defHc.heroDescEn;
    }
    if (
      !mergedHc.heroDescVi ||
      normStr(mergedHc.heroDescVi) ===
        "những khoảnh khắc không sắp đặt. những cảm xúc chân thật. phóng sự cưới, cặp đôi, cầu hôn & áo dài tại sài gòn cùng khắp việt nam." ||
      normStr(mergedHc.heroDescVi) ===
        "những khoảnh khắc không sắp đặt. những cảm xúc chân thật. lưu giữ câu chuyện cưới và cặp đôi tại sài gòn cùng khắp việt nam."
    ) {
      mergedHc.heroDescVi = defHc.heroDescVi;
    }
    CFG.homeCopy = mergedHc;
  }
  if (remote.homeStyle && typeof remote.homeStyle === "object") {
    CFG.homeStyle = { ...DEFAULT_CFG_SNAPSHOT.homeStyle, ...remote.homeStyle };
  }
  if (Array.isArray(remote.blogPosts)) {
    const blogRev = Number(remote.blogRevision || 0);
    if (blogRev < 12) {
      const defMap = new Map((DEFAULT_CFG_SNAPSHOT.blogPosts || []).map((p) => [p.id, p]));
      const syncSlugs = new Set([
        "saigon-morning",
        "ao-dai-saigon-guide",
        "black-and-white",
        "intimate-elopement",
        "saigon-proposal-35mm-film-guide",
        "vietnamese-tea-ceremony-guide",
        "da-nang-beach-wedding-experience",
        "phong-su-cuoi-vs-truyen-thong",
      ]);
      const removedSlugs = new Set(["vietnam-wedding-photography-cost-guide"]);
      const merged = remote.blogPosts
        .filter((b) => b && !removedSlugs.has(b.id))
        .map((b) => (b && syncSlugs.has(b.id) && defMap.has(b.id) ? defMap.get(b.id) : b));
      const seenIds = new Set(merged.map((b) => b && b.id).filter(Boolean));
      for (const defPost of DEFAULT_CFG_SNAPSHOT.blogPosts || []) {
        if (defPost && defPost.id && !seenIds.has(defPost.id)) {
          merged.push(defPost);
          seenIds.add(defPost.id);
        }
      }
      CFG.blogPosts = merged;
    } else {
      CFG.blogPosts = remote.blogPosts;
    }
  }
  if (Array.isArray(remote.packages)) {
    const pkgRev = Number(remote.packagesRevision || 0);
    if (pkgRev < 3) {
      const defById = new Map((DEFAULT_CFG_SNAPSHOT.packages || []).map((p) => [p.id, p]));
      CFG.packages = remote.packages.map((p) => {
        const def = p && defById.get(p.id);
        if (!def) return p;
        const next = { ...p, priceEn: def.priceEn, priceVi: def.priceVi };
        if (p.id === "Couple Session" && Array.isArray(def.includesEn) && Array.isArray(def.includesVi)) {
          next.includesEn = Array.isArray(p.includesEn) && p.includesEn.length ? [def.includesEn[0], ...p.includesEn.slice(1)] : def.includesEn.slice();
          next.includesVi = Array.isArray(p.includesVi) && p.includesVi.length ? [def.includesVi[0], ...p.includesVi.slice(1)] : def.includesVi.slice();
        }
        return next;
      });
    } else {
      CFG.packages = remote.packages;
    }
  }
  if (Array.isArray(remote.testimonials)) {
    CFG.testimonials = remote.testimonials;
  }
  if (Array.isArray(remote.faqItems)) {
    const faqRev = Number(remote.faqRevision || 0);
    if (faqRev >= 6) {
      CFG.faqItems = remote.faqItems;
    } else {
      CFG.faqItems = DEFAULT_CFG_SNAPSHOT.faqItems;
    }
  }
  if (Array.isArray(remote.clientGalleries)) {
    CFG.clientGalleries = remote.clientGalleries;
  }
  if (remote.contact && typeof remote.contact === "object") {
    CFG.contact = { ...DEFAULT_CFG_SNAPSHOT.contact, ...remote.contact };
  }
  if (remote.instagramFeed && typeof remote.instagramFeed === "object") {
    CFG.instagramFeed = { ...DEFAULT_CFG_SNAPSHOT.instagramFeed, ...remote.instagramFeed };
  }
  syncGlobalChromeFromConfig();
  return true;
}

function applyHomeStyle() {
  const st = CFG.homeStyle || {};
  const clampNum = (v, min, max, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const safeHex = (v, fallback) => (/^#[0-9a-fA-F]{3,8}$/.test(String(v || "").trim()) ? String(v).trim() : fallback);

  const hero = $("home");
  if (hero) {
    const content = hero.querySelector(".hero-content");
    const posMode = st.heroPosMode === "free" ? "free" : "grid";
    const anchor = [
      "top-left",
      "top-center",
      "top-right",
      "center-left",
      "center",
      "center-right",
      "bottom-left",
      "bottom-center",
      "bottom-right",
    ].includes(st.heroAnchor)
      ? st.heroAnchor
      : "bottom-left";
    const align = ["left", "center", "right"].includes(st.heroAlign) ? st.heroAlign : "left";
    const hx = clampNum(st.heroX, 2, 98, 10);
    const hy = clampNum(st.heroY, 8, 94, 82);
    const maxW = clampNum(st.heroMaxWidth, 40, 96, 64);
    const customWidth = st.heroMaxWidth != null && Math.round(Number(st.heroMaxWidth)) !== 64;
    const mobileFree = st.heroMobilePosMode === "custom";
    const hmx = clampNum(st.heroMobileX, 4, 96, 50);
    const hmy = clampNum(st.heroMobileY, 10, 94, 82);
    const mAlign = ["left", "center", "right"].includes(st.heroMobileAlign) ? st.heroMobileAlign : "";
    const ov = clampNum(st.heroOverlay, 0, 88, 55);
    const ovRatio = ov / 55;
    const ovTop = Math.min(0.85, 0.3 * ovRatio).toFixed(3);
    const ovMid = ov > 65 ? Math.min(0.5, ((ov - 65) / 23) * 0.32).toFixed(3) : "0";
    const ovBot = Math.min(0.92, 0.75 * ovRatio).toFixed(3);

    hero.classList.add("has-custom-style");
    hero.classList.toggle("is-free-pos", posMode === "free");
    hero.classList.toggle("is-mobile-free-pos", mobileFree);
    hero.classList.toggle("has-custom-width", customWidth);
    hero.classList.toggle("is-hero-eyebrow-nowrap", Boolean(st.heroEyebrowNoWrap));
    hero.classList.toggle("is-hero-title-nowrap", Boolean(st.heroTitleNoWrap));
    hero.classList.toggle("is-hero-desc-nowrap", Boolean(st.heroDescNoWrap));
    if (posMode === "grid") {
      hero.setAttribute("data-anchor", anchor);
    } else {
      hero.removeAttribute("data-anchor");
    }
    hero.style.setProperty("--hero-x", `${hx}%`);
    hero.style.setProperty("--hero-y", `${hy}%`);
    hero.style.setProperty("--hero-mx", `${hmx}%`);
    hero.style.setProperty("--hero-my", `${hmy}%`);
    hero.style.setProperty("--hero-max-w", `${maxW}vw`);
    hero.style.setProperty("--hero-align", align);
    if (mAlign) hero.style.setProperty("--hero-m-align", mAlign);
    else hero.style.removeProperty("--hero-m-align");
    hero.style.setProperty("--hero-eb-scale", String(clampNum(st.heroEyebrowScale, 60, 200, 100) / 100));
    hero.style.setProperty("--hero-eb-weight", st.heroEyebrowBold ? "700" : "500");
    hero.style.setProperty("--hero-eb-style", st.heroEyebrowItalic ? "italic" : "normal");
    hero.style.setProperty("--hero-eb-transform", st.heroEyebrowUppercase === false ? "none" : "uppercase");
    hero.style.setProperty("--hero-eb-tracking", `${(clampNum(st.heroEyebrowTracking, 0, 45, 22) / 100).toFixed(2)}em`);
    hero.style.setProperty("--hero-eb-ox", `${Math.round(clampNum(st.heroEyebrowOffsetX, -150, 150, 0))}px`);
    hero.style.setProperty("--hero-eb-oy", `${Math.round(clampNum(st.heroEyebrowOffsetY, -120, 120, 0))}px`);
    const ebCol = safeHex(st.heroEyebrowColor, "");
    if (ebCol) hero.style.setProperty("--hero-eb-color", ebCol);
    else hero.style.removeProperty("--hero-eb-color");
    hero.style.setProperty("--hero-title-scale", String(clampNum(st.heroTitleScale, 55, 160, 100) / 100));
    hero.style.setProperty("--hero-title-weight", st.heroTitleBold ? "600" : "300");
    hero.style.setProperty("--hero-title-style", st.heroTitleItalic ? "italic" : "normal");
    hero.style.setProperty("--hero-desc-scale", String(clampNum(st.heroDescScale, 75, 150, 100) / 100));
    hero.style.setProperty("--hero-desc-weight", st.heroDescBold ? "600" : "400");
    hero.style.setProperty("--hero-desc-style", st.heroDescItalic ? "italic" : "normal");
    hero.style.setProperty("--hero-text-color", safeHex(st.heroTextColor, "#ffffff"));
    hero.style.setProperty("--hero-ov-top", ovTop);
    hero.style.setProperty("--hero-ov-mid", ovMid);
    hero.style.setProperty("--hero-ov-bot", ovBot);
    if (content) {
      content.setAttribute("data-align", align);
      if (mAlign) content.setAttribute("data-mobile-align", mAlign);
      else content.removeAttribute("data-mobile-align");
    }
  }

  const banner = document.querySelector("#main .banner");
  if (banner) {
    const bAlign = ["left", "center", "right"].includes(st.bannerAlign) ? st.bannerAlign : "center";
    banner.classList.add("has-custom-style");
    banner.setAttribute("data-align", bAlign);
    banner.style.setProperty("--banner-align", bAlign);
    banner.style.setProperty("--banner-title-scale", String(clampNum(st.bannerTitleScale, 65, 155, 100) / 100));
    banner.style.setProperty("--banner-title-weight", st.bannerTitleBold ? "600" : "300");
    banner.style.setProperty("--banner-title-style", st.bannerTitleItalic ? "italic" : "normal");
    banner.style.setProperty("--banner-desc-scale", String(clampNum(st.bannerDescScale, 75, 145, 100) / 100));
    banner.style.setProperty("--banner-desc-weight", st.bannerDescBold ? "600" : "400");
    banner.style.setProperty("--banner-desc-style", st.bannerDescItalic ? "italic" : "normal");
    banner.style.setProperty("--banner-bg", safeHex(st.bannerBg, "#30392d"));
    banner.style.setProperty("--banner-text-color", safeHex(st.bannerTextColor, "#f8f6f0"));
  }
}

const ABOUT_RATIO_MAP = {
  "4/5": "4 / 5",
  "3/4": "3 / 4",
  "2/3": "2 / 3",
  "1/1": "1 / 1",
  "4/3": "4 / 3",
  "3/2": "3 / 2",
  auto: "auto",
};

function applyAboutSectionStyle(sec, aboutCfg, options = {}) {
  if (!sec) return;
  const a = aboutCfg || CFG.about || {};
  const clampNum = (v, min, max, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };

  if (options.isHome) {
    sec.hidden = a.showOnHome === false;
  } else {
    sec.hidden = false;
  }

  const photoSide = a.homePhotoSide === "right" ? "right" : "left";
  const align = ["left", "center", "right"].includes(a.textAlign) ? a.textAlign : "left";
  const ratioPcKey = Object.prototype.hasOwnProperty.call(ABOUT_RATIO_MAP, a.photoRatioPc) ? a.photoRatioPc : "4/5";
  const ratioMobKey = Object.prototype.hasOwnProperty.call(ABOUT_RATIO_MAP, a.photoRatioMobile)
    ? a.photoRatioMobile
    : "4/5";

  sec.classList.add("has-about-style");
  sec.classList.toggle("is-ratio-auto-pc", ratioPcKey === "auto");
  sec.classList.toggle("is-ratio-auto-mobile", ratioMobKey === "auto");
  sec.setAttribute("data-photo-side", photoSide);
  sec.setAttribute("data-about-align", align);
  sec.style.setProperty("--about-ratio-pc", ABOUT_RATIO_MAP[ratioPcKey]);
  sec.style.setProperty("--about-ratio-mobile", ABOUT_RATIO_MAP[ratioMobKey]);
  sec.style.setProperty("--about-align", align);
  sec.style.setProperty("--about-title-scale", String(clampNum(a.titleScale, 70, 140, 100) / 100));
  sec.style.setProperty("--about-title-weight", a.titleBold ? "600" : "300");
  sec.style.setProperty("--about-title-style", a.titleItalic ? "italic" : "normal");
  sec.style.setProperty("--about-body-scale", String(clampNum(a.bodyScale, 80, 130, 100) / 100));
  sec.style.setProperty("--about-body-weight", a.bodyBold ? "600" : "400");
  sec.style.setProperty("--about-body-style", a.bodyItalic ? "italic" : "normal");
}

function applyCachedSiteData() {
  if (IS_INLINE_BOOT) {
    appliedCmsSignature = String((INLINE_BOOT_PAYLOAD && INLINE_BOOT_PAYLOAD.updatedAt) || "boot");
    return;
  }
  try {
    const raw = localStorage.getItem(CMS_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && typeof parsed.data === "object") {
      applySiteData(parsed.data);
      appliedCmsSignature = String(parsed.updatedAt || JSON.stringify(parsed.data).length);
    }
  } catch {
    // Ignore invalid storage cache
  }
}

async function loadLiveSiteData() {
  if (!isHttp) return;
  try {
    const res = await fetch("/api/site-data", {
      headers: { Accept: "application/json" },
      cache: "no-cache",
    });
    if (!res.ok) return;
    const payload = await res.json();
    const remoteData = payload && payload.data && typeof payload.data === "object" ? payload.data : null;
    if (!remoteData) return;
    const sig = String(payload.updatedAt || JSON.stringify(remoteData).length);
    try {
      localStorage.setItem(CMS_CACHE_KEY, JSON.stringify({ updatedAt: payload.updatedAt || null, data: remoteData }));
    } catch {
      // Ignore storage quota errors
    }
    if (sig !== appliedCmsSignature) {
      appliedCmsSignature = sig;
      applySiteData(remoteData);
      const savedScrollY = window.scrollY;
      renderRoute(false);
      if (savedScrollY > 0) window.scrollTo(0, savedScrollY);
      else if (!currentRoute.hash) window.scrollTo(0, 0);
    }
  } catch {
    // Graceful offline / GitHub Pages fallback
  }
}

const pendingStoryLoads = new Map();
const pendingBlogLoads = new Map();

async function ensureStoryLoaded(slug) {
  if (!isHttp || !slug) return null;
  const list = CFG.stories || [];
  const existing = list.find((s) => s && s.slug === slug);
  if (existing && !existing._summary && Array.isArray(existing.photos) && existing.photos.length) {
    return existing;
  }
  if (pendingStoryLoads.has(slug)) return pendingStoryLoads.get(slug);

  const task = (async () => {
    try {
      const res = await fetch(`/api/site-data?scope=story&slug=${encodeURIComponent(slug)}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return null;
      const payload = await res.json();
      if (!payload || !payload.story) return null;
      if (payload.photos && typeof payload.photos === "object") {
        CFG.photos = { ...(CFG.photos || {}), ...payload.photos };
      }
      const fullStory = { ...payload.story, _summary: false };
      const idx = (CFG.stories || []).findIndex((s) => s && s.slug === fullStory.slug);
      if (idx >= 0) CFG.stories[idx] = fullStory;
      else (CFG.stories = CFG.stories || []).push(fullStory);
      return fullStory;
    } catch {
      return null;
    } finally {
      pendingStoryLoads.delete(slug);
    }
  })();

  pendingStoryLoads.set(slug, task);
  return task;
}

async function ensureBlogLoaded(id) {
  if (!isHttp || !id) return null;
  const list = CFG.blogPosts || [];
  const existing = list.find((p) => p && p.id === id);
  if (existing && !existing._summary && (existing.bodyEn || existing.bodyVi)) {
    return existing;
  }
  if (pendingBlogLoads.has(id)) return pendingBlogLoads.get(id);

  const task = (async () => {
    try {
      const res = await fetch(`/api/site-data?scope=blog&id=${encodeURIComponent(id)}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return null;
      const payload = await res.json();
      if (!payload || !payload.post) return null;
      if (payload.photos && typeof payload.photos === "object") {
        CFG.photos = { ...(CFG.photos || {}), ...payload.photos };
      }
      const fullPost = { ...payload.post, _summary: false };
      const idx = (CFG.blogPosts || []).findIndex((p) => p && p.id === fullPost.id);
      if (idx >= 0) CFG.blogPosts[idx] = fullPost;
      else (CFG.blogPosts = CFG.blogPosts || []).push(fullPost);
      return fullPost;
    } catch {
      return null;
    } finally {
      pendingBlogLoads.delete(id);
    }
  })();

  pendingBlogLoads.set(id, task);
  return task;
}

function normalizeMediaUrl(u) {
  if (typeof u !== "string") return u;
  return u
    .replace(/^https?:\/\/media\.sinxphoto\.com\//i, "/media/")
    .replace(/^\/assets\/(photos|videos)\//i, "/media/$1/");
}

function getPhotoMeta(key) {
  const photos = CFG.photos || {};
  const raw = photos[key] || photos["saigon-blossoms"] || { base: "/media/photos/saigon-blossoms", pos: "50% 45%", posMobile: "50% 45%" };
  const base = raw.base ? normalizeMediaUrl(raw.base) : raw.base;
  const url = raw.url ? normalizeMediaUrl(raw.url) : raw.url;
  if (base !== raw.base || url !== raw.url) {
    return { ...raw, base, url };
  }
  return raw;
}

function photoPrimaryUrl(meta, preferredSize = 1600) {
  if (!meta) return "/media/photos/saigon-blossoms-1600.jpg";
  if (meta.url) return normalizeMediaUrl(meta.url);
  const ext = meta.format === "jpg" ? "jpg" : "webp";
  return `${normalizeMediaUrl(meta.base)}-${preferredSize}.${ext}`;
}

function photoFallbackUrl(meta, preferredSize = 1600) {
  if (!meta) return "/media/photos/saigon-blossoms-1600.jpg";
  if (meta.url) return normalizeMediaUrl(meta.url);
  return `${normalizeMediaUrl(meta.base)}-${preferredSize}.jpg`;
}

function pictureMarkup(key, alt, options = {}) {
  const meta = getPhotoMeta(key);
  const sizes = options.sizes || "(max-width:900px) 100vw, 50vw";
  const isHighPriority = options.priority === true || options.fetchpriority === "high";
  const priority = isHighPriority
    ? ' fetchpriority="high"'
    : options.fetchpriority === "low"
      ? ' fetchpriority="low"'
      : "";
  const z = Number(meta.zoom);
  const zm = Number(meta.zoomMobile);
  const zoom = Number.isFinite(z) && z >= 1 && z <= 2 ? z : 1;
  const zoomMobile = Number.isFinite(zm) && zm >= 1 && zm <= 2 ? zm : zoom;
  const hasZoom = zoom > 1.005 || zoomMobile > 1.005;
  const extraClass = [options.className || "", options.mono ? "photo-mono" : "", hasZoom ? "has-zoom" : ""]
    .filter(Boolean)
    .join(" ");
  const style = `--pos:${meta.pos || "50% 45%"};--pos-mobile:${meta.posMobile || meta.pos || "50% 45%"};--zoom:${zoom};--zoom-mobile:${zoomMobile}`;
  const textAlt = escHtml(alt || (lang === "vi" ? meta.altVi : meta.altEn) || "");
  const loading = options.loading || (options.eager || isHighPriority ? "eager" : "lazy");
  const parsedRatio =
    typeof meta.aspect === "string" && meta.aspect.includes("/")
      ? meta.aspect.split("/").map((n) => Number(n.trim()))
      : null;
  const imgW =
    Number(options.width) ||
    Number(meta.w) ||
    (parsedRatio && parsedRatio[0] > 0 && parsedRatio[1] > 0 ? Math.round(parsedRatio[0] * 400) : 1600);
  const imgH =
    Number(options.height) ||
    Number(meta.h) ||
    (parsedRatio && parsedRatio[0] > 0 && parsedRatio[1] > 0 ? Math.round(parsedRatio[1] * 400) : 1067);
  const dimAttrs = ` width="${imgW}" height="${imgH}"`;

  if (meta.url) {
    return `<picture>
    <img src="${escHtml(meta.url)}" alt="${textAlt}"${dimAttrs} loading="${loading}" decoding="async"${priority} class="${extraClass}" style="${style}" />
  </picture>`;
  }

  if (meta.format === "jpg") {
    return `<picture>
    <img srcset="${meta.base}-900.jpg 900w, ${meta.base}-1600.jpg 1600w, ${meta.base}-2400.jpg 2400w" sizes="${sizes}" src="${meta.base}-1600.jpg" alt="${textAlt}"${dimAttrs} loading="${loading}" decoding="async"${priority} class="${extraClass}" style="${style}" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${meta.base}-1600.jpg'" />
  </picture>`;
  }

  return `<picture>
    <source type="image/webp" srcset="${meta.base}-900.webp 900w, ${meta.base}-1600.webp 1600w, ${meta.base}-2400.webp 2400w" sizes="${sizes}" />
    <img src="${meta.base}-1600.webp" alt="${textAlt}"${dimAttrs} loading="${loading}" decoding="async"${priority} class="${extraClass}" style="${style}" onerror="this.onerror=null;var p=this.parentElement;if(p)p.querySelectorAll('source').forEach(function(s){s.remove()});this.removeAttribute('srcset');this.src='${meta.base}-1600.jpg'" />
  </picture>`;
}

function photoDownloadUrl(key) {
  return photoFallbackUrl(getPhotoMeta(key), 1600);
}

/* ==========================================================================
   Routing (Clean URLs on HTTP/HTTPS, Hash Fallback if file://)
   ========================================================================== */

const isHttp = location.protocol.startsWith("http");
let currentRoute = { pathname: "/", searchParams: new URLSearchParams(location.search), hash: "" };

const RESERVED_PORTFOLIO_SUBS = new Set(["photography", "videography", "story"]);

function normalizePath(p) {
  let path = String(p || "/").replace(/\/index\.html$/, "/") || "/";
  if (!path.startsWith("/")) path = "/" + path;
  if (path !== "/" && !path.endsWith("/")) path += "/";
  if (path === "/about-me/") path = "/about-us/";
  return path;
}

function parseInternalUrl(href) {
  const raw = String(href || "/").trim();
  if (!raw || raw === "#") return { pathname: "/", searchParams: new URLSearchParams(), hash: "", explicitLang: null };
  if (raw.startsWith("#/")) return parseInternalUrl(raw.slice(1));
  if (raw.startsWith("#")) {
    return {
      pathname: currentRoute.pathname,
      searchParams: new URLSearchParams(currentRoute.searchParams.toString()),
      hash: raw,
      explicitLang: null,
    };
  }
  const clean = raw.replace(/^https?:\/\/[^/]+/, "");
  const hashIdx = clean.indexOf("#");
  const hash = hashIdx >= 0 ? clean.slice(hashIdx) : "";
  const beforeHash = hashIdx >= 0 ? clean.slice(0, hashIdx) : clean;
  const qIdx = beforeHash.indexOf("?");
  const pathPart = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
  const queryPart = qIdx >= 0 ? beforeHash.slice(qIdx + 1) : "";
  const searchParams = new URLSearchParams(queryPart);

  let normPath = normalizePath(pathPart);
  let explicitLang = null;
  if (normPath === "/vi/" || normPath.startsWith("/vi/")) {
    explicitLang = "vi";
    normPath = normalizePath(normPath.slice(3) || "/");
  }
  const qLang = (searchParams.get("lang") || "").trim().toLowerCase();
  if (qLang === "vi" || qLang === "en") {
    explicitLang = qLang;
    searchParams.delete("lang");
  }

  // Map clean story path /portfolio/<slug>/ -> internal /portfolio/story/?id=<slug>
  const storyMatch = normPath.match(/^\/portfolio\/([^/]+)\/$/);
  if (storyMatch && !RESERVED_PORTFOLIO_SUBS.has(storyMatch[1].toLowerCase())) {
    let slug = storyMatch[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {}
    normPath = "/portfolio/story/";
    searchParams.set("id", slug);
  }

  // Map clean blog post path /blog/<slug>/ -> internal /blog/?post=<slug>
  const blogMatch = normPath.match(/^\/blog\/([^/]+)\/$/);
  if (blogMatch) {
    let postSlug = blogMatch[1];
    try {
      postSlug = decodeURIComponent(postSlug);
    } catch {}
    normPath = "/blog/";
    searchParams.set("post", postSlug);
  }

  return { pathname: normPath, searchParams, hash, explicitLang };
}

function buildBrowserUrl(parsed, targetLang = lang) {
  const params = new URLSearchParams(parsed.searchParams.toString());
  params.delete("lang");
  const isVi = targetLang === "vi";
  const prefix = isVi ? "/vi" : "";
  let cleanPath = parsed.pathname || "/";

  if (cleanPath === "/portfolio/story/" && params.get("id")) {
    const slug = params.get("id").trim();
    params.delete("id");
    cleanPath = `${prefix}/portfolio/${encodeURIComponent(slug)}/`;
  } else if (cleanPath === "/blog/" && params.get("post")) {
    const postId = params.get("post").trim();
    params.delete("post");
    cleanPath = `${prefix}/blog/${encodeURIComponent(postId)}/`;
  } else {
    cleanPath = isVi ? `/vi${cleanPath}` : cleanPath;
  }

  const qs = params.toString();
  const suffix = cleanPath + (qs ? "?" + qs : "") + (parsed.hash || "");
  return isHttp ? suffix : "#" + suffix;
}

if (location.hash && location.hash.startsWith("#/")) {
  currentRoute = parseInternalUrl(location.hash.slice(1));
} else if (isHttp) {
  const parsedInit = parseInternalUrl(location.pathname + location.search + location.hash);
  if (validPaths.includes(parsedInit.pathname)) {
    currentRoute = parsedInit;
  }
}

function pageUrl(path, values = {}) {
  const parsed = parseInternalUrl(path);
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") parsed.searchParams.set(k, v);
  });
  if (currentRoute.searchParams.get("view") === "desktop" && !parsed.searchParams.has("view")) {
    parsed.searchParams.set("view", "desktop");
  }
  const targetLang = parsed.explicitLang || lang;
  return buildBrowserUrl(parsed, targetLang);
}

/* ==========================================================================
   Header, Masthead & Gallery Lightbox
   ========================================================================== */

let lastMastheadHeight = 0;
let syncMastheadRaf = 0;

function syncMasthead() {
  syncMastheadRaf = 0;
  const h = masthead.offsetHeight;
  const hero = $("home") || $("px-cover");
  const isInner = masthead.classList.contains("inner-header");
  const scrollY = window.scrollY;
  const pastHero = hero && !isInner ? hero.getBoundingClientRect().bottom <= h + 8 : false;

  if (h && h !== lastMastheadHeight) {
    lastMastheadHeight = h;
    document.documentElement.style.setProperty("--masthead-height", h + "px");
  }
  if (hero && !isInner) {
    masthead.classList.toggle("past-hero", pastHero);
    masthead.classList.toggle("is-scrolled", scrollY > 8);
  } else {
    masthead.classList.remove("past-hero");
    masthead.classList.toggle("is-scrolled", scrollY > 8);
  }
}

function scheduleSyncMasthead() {
  if (syncMastheadRaf) return;
  syncMastheadRaf = requestAnimationFrame(syncMasthead);
}

const LB_ICON_PLAY = '<polygon points="6 4 20 12 6 20 6 4" />';
const LB_ICON_PAUSE = '<rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />';

function stopSlideshow() {
  if (slideshowTimer) {
    clearInterval(slideshowTimer);
    slideshowTimer = null;
  }
  slideshowRunning = false;
  const bar = $("lb-progress");
  if (bar) bar.classList.remove("active", "running");
  const btn = $("gallery-slideshow");
  if (btn) {
    btn.classList.remove("lb-playing");
    btn.setAttribute("aria-pressed", "false");
    const svg = btn.querySelector("svg");
    if (svg) svg.innerHTML = LB_ICON_PLAY;
    const lbl = btn.querySelector(".lb-tool-label");
    if (lbl) lbl.textContent = lang === "vi" ? "Trình chiếu" : "Slideshow";
  }
}

function restartSlideshowBar() {
  const bar = $("lb-progress");
  if (!bar) return;
  bar.classList.add("active");
  bar.classList.remove("running");
  void bar.offsetWidth;
  bar.classList.add("running");
}

function startSlideshow() {
  if (!galleryItems.length || galleryItems.length <= 1) return;
  stopSlideshow();
  slideshowRunning = true;
  const btn = $("gallery-slideshow");
  if (btn) {
    btn.classList.add("lb-playing");
    btn.setAttribute("aria-pressed", "true");
    const svg = btn.querySelector("svg");
    if (svg) svg.innerHTML = LB_ICON_PAUSE;
    const lbl = btn.querySelector(".lb-tool-label");
    if (lbl) lbl.textContent = lang === "vi" ? "Tạm dừng" : "Pause";
  }
  restartSlideshowBar();
  slideshowTimer = setInterval(() => {
    if (!$("gallery") || !$("gallery").open) {
      stopSlideshow();
      return;
    }
    stepLightbox(1, false);
  }, 3600);
}

function toggleSlideshow() {
  if (slideshowRunning) stopSlideshow();
  else startSlideshow();
}

function openGalleryDialog(autoSlideshow = false) {
  const dlg = $("gallery");
  if (!dlg) return;
  if (!dlg.hasAttribute("tabindex")) dlg.setAttribute("tabindex", "-1");
  try {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  } catch {
    dlg.setAttribute("open", "");
  }
  try {
    dlg.focus({ preventScroll: true });
  } catch {}
  if (autoSlideshow) startSlideshow();
}

function closeGalleryDialog() {
  stopSlideshow();
  resetLightboxMotion();
  const dlg = $("gallery");
  if (!dlg) return;
  try {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  } catch {
    dlg.removeAttribute("open");
  }
}

function getClientFavorites(code) {
  try {
    const raw = localStorage.getItem("sinx-favs-" + code);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setClientFavorites(code, list) {
  try {
    localStorage.setItem("sinx-favs-" + code, JSON.stringify(list));
  } catch {}
}

function toggleClientFavorite(code, photoId) {
  const list = getClientFavorites(code);
  const idx = list.indexOf(photoId);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(photoId);
  setClientFavorites(code, list);
  return idx < 0;
}

function getStoryFavorites(slug) {
  try {
    const raw = localStorage.getItem("sinx-story-favs-" + slug);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setStoryFavorites(slug, list) {
  try {
    localStorage.setItem("sinx-story-favs-" + slug, JSON.stringify(list));
  } catch {}
}

function toggleStoryFavorite(slug, photoId) {
  const list = getStoryFavorites(slug);
  const idx = list.indexOf(photoId);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(photoId);
  setStoryFavorites(slug, list);
  return idx < 0;
}

const lbState = {
  ready: false,
  viewport: null,
  track: null,
  slots: null,
  animating: false,
  pendingCommit: null,
  commitTimer: null,
  lastDragAt: 0,
  dragging: false,
  lockAxis: null,
  startX: 0,
  startY: 0,
  deltaX: 0,
  startTime: 0,
};
const lbPreloadCache = new Map();
const LB_PRELOAD_MAX = 8;

function getLightboxPhotoSpec(item) {
  const meta = getPhotoMeta(item.photo);
  return {
    primary: photoPrimaryUrl(meta, 1600),
    fallback: photoFallbackUrl(meta, 1600),
    alt: (lang === "vi" ? item.descVi : item.descEn) || "",
    mono: Boolean(item.mono),
  };
}

function preloadLightboxPhoto(item) {
  if (!item) return;
  const { primary, fallback } = getLightboxPhotoSpec(item);
  if (!primary) return;
  const existing = lbPreloadCache.get(primary);
  if (existing) {
    lbPreloadCache.delete(primary);
    lbPreloadCache.set(primary, existing);
    return;
  }
  const img = new Image();
  img.decoding = "async";
  const entry = { img, decoded: false };
  lbPreloadCache.set(primary, entry);
  while (lbPreloadCache.size > LB_PRELOAD_MAX) {
    const oldestKey = lbPreloadCache.keys().next().value;
    lbPreloadCache.delete(oldestKey);
  }
  img.onerror = () => {
    img.onerror = null;
    if (fallback && img.src !== fallback) img.src = fallback;
  };
  img.src = primary;
  if (typeof img.decode === "function") {
    img.decode().then(
      () => {
        entry.decoded = true;
      },
      () => {},
    );
  } else {
    img.onload = () => {
      entry.decoded = true;
    };
  }
}

function preloadLightboxNeighbors(centerIdx) {
  const n = galleryItems.length;
  if (n <= 1) return;
  const seen = new Set([centerIdx]);
  const offsets = [1, -1, 2, -2, 3];
  for (const d of offsets) {
    const idx = ((centerIdx + d) % n + n) % n;
    if (seen.has(idx)) continue;
    seen.add(idx);
    preloadLightboxPhoto(galleryItems[idx]);
  }
}

function ensureLightboxTrack() {
  if (lbState.ready && lbState.track && lbState.slots) return true;
  const stage = $("lb-stage");
  const existingImg = $("galleryimg");
  if (!stage || !existingImg) return false;

  const viewport = document.createElement("div");
  viewport.className = "lb-viewport";
  viewport.id = "lb-viewport";

  const track = document.createElement("div");
  track.className = "lb-track";
  track.id = "lb-track";

  const makeSlide = (slotName, reusedImg) => {
    const slide = document.createElement("div");
    slide.className = slotName === "curr" ? "lb-slide is-active" : "lb-slide";
    slide.dataset.slot = slotName;
    const img = reusedImg || document.createElement("img");
    img.decoding = "async";
    img.draggable = false;
    slide.appendChild(img);
    return slide;
  };

  const slidePrev = makeSlide("prev", null);
  const slideCurr = makeSlide("curr", existingImg);
  const slideNext = makeSlide("next", null);

  track.append(slidePrev, slideCurr, slideNext);
  viewport.appendChild(track);

  const nextBtn = $("next");
  if (nextBtn && nextBtn.parentNode === stage) stage.insertBefore(viewport, nextBtn);
  else stage.appendChild(viewport);

  lbState.viewport = viewport;
  lbState.track = track;
  lbState.slots = { prev: slidePrev, curr: slideCurr, next: slideNext };
  lbState.ready = true;
  return true;
}

function setLightboxSlideItem(slideEl, item, isPriority = false) {
  if (!slideEl) return;
  const isCurrSlot = slideEl.dataset.slot === "curr";
  const img = slideEl.querySelector("img");

  if (!item) {
    slideEl.hidden = true;
    slideEl.classList.remove("is-loading");
    if (img) {
      img.removeAttribute("src");
      img.dataset.lbSrc = "";
      img.classList.remove("photo-mono");
    }
    return;
  }

  slideEl.hidden = false;
  const { primary, fallback, alt, mono } = getLightboxPhotoSpec(item);

  // Preserve already-loaded or in-flight same-URL images so WebKit/Safari
  // never drops onload or stalls when swiping quickly onto a loading slide.
  if (img && img.dataset.lbSrc === primary) {
    img.alt = alt;
    img.classList.toggle("photo-mono", mono);
    try {
      if (isPriority) img.fetchPriority = "high";
    } catch {}
    if (img.complete && img.naturalWidth > 0) {
      slideEl.classList.remove("is-loading");
    }
    return;
  }

  const freshImg = document.createElement("img");
  freshImg.decoding = "async";
  freshImg.draggable = false;
  freshImg.alt = alt;
  freshImg.dataset.lbSrc = primary;
  if (mono) freshImg.classList.add("photo-mono");
  if (isCurrSlot) freshImg.id = "galleryimg";
  try {
    freshImg.fetchPriority = isPriority ? "high" : "auto";
  } catch {}

  const cached = lbPreloadCache.get(primary);
  const isAlreadyDecoded = Boolean(cached && cached.decoded);
  if (isAlreadyDecoded) slideEl.classList.remove("is-loading");
  else slideEl.classList.add("is-loading");

  const done = () => {
    if (freshImg.parentNode === slideEl) {
      slideEl.classList.remove("is-loading");
    }
    const c = lbPreloadCache.get(primary);
    if (c) c.decoded = true;
  };

  freshImg.onload = done;
  freshImg.onerror = () => {
    freshImg.onerror = null;
    if (fallback && freshImg.src !== fallback) {
      freshImg.onload = done;
      freshImg.onerror = done;
      freshImg.src = fallback;
    } else {
      done();
    }
  };

  if (img && img.parentNode === slideEl) {
    slideEl.replaceChild(freshImg, img);
  } else {
    slideEl.appendChild(freshImg);
  }

  freshImg.src = primary;
  if (freshImg.complete && freshImg.naturalWidth > 0) {
    done();
  }
}

function finishPendingLightboxSlide() {
  if (typeof lbState.pendingCommit === "function") {
    lbState.pendingCommit();
  }
}

function resetLightboxMotion() {
  finishPendingLightboxSlide();
  lbState.dragging = false;
  lbState.lockAxis = null;
  lbState.deltaX = 0;
  if (lbState.track) {
    lbState.track.style.transition = "none";
    lbState.track.style.transform = "translate3d(0, 0, 0)";
  }
}

function syncLightboxSlides() {
  if (!ensureLightboxTrack()) return false;
  const n = galleryItems.length;
  const currItem = galleryItems[galleryIndex];
  const prevItem = n > 1 ? galleryItems[(galleryIndex + n - 1) % n] : null;
  const nextItem = n > 1 ? galleryItems[(galleryIndex + 1) % n] : null;

  setLightboxSlideItem(lbState.slots.curr, currItem, true);
  setLightboxSlideItem(lbState.slots.prev, prevItem, false);
  setLightboxSlideItem(lbState.slots.next, nextItem, false);
  preloadLightboxNeighbors(galleryIndex);
  return true;
}

function updateLightboxChrome() {
  const item = galleryItems[galleryIndex];
  if (!item) return;

  const pad = (n) => String(n).padStart(2, "0");
  if ($("gallerycount")) {
    $("gallerycount").textContent = `${pad(galleryIndex + 1)} / ${pad(galleryItems.length)}`;
  }
  if ($("gallerycat")) $("gallerycat").textContent = "";
  if ($("gallerytitle")) $("gallerytitle").textContent = (lang === "vi" ? item.titleVi : item.titleEn) || "";
  if ($("gallerydesc")) $("gallerydesc").textContent = "";
  const lbFoot = document.querySelector("#gallery .lb-foot");
  if (lbFoot) lbFoot.hidden = true;

  const multi = galleryItems.length > 1;
  if ($("prev")) $("prev").hidden = !multi;
  if ($("next")) $("next").hidden = !multi;

  const slideBtn = $("gallery-slideshow");
  if (slideBtn) {
    slideBtn.hidden = !multi;
    const lbl = slideBtn.querySelector(".lb-tool-label");
    if (lbl) lbl.textContent = slideshowRunning ? (lang === "vi" ? "Tạm dừng" : "Pause") : lang === "vi" ? "Trình chiếu" : "Slideshow";
  }

  const favBtn = $("gallery-fav");
  const dlLink = $("gallery-download");
  const isClient = Boolean(item.clientCode && item.photoId);
  const isStory = Boolean(item.storySlug && item.photoId);

  if (favBtn) {
    if (isClient || isStory) {
      favBtn.hidden = false;
      const isFav = isClient
        ? getClientFavorites(item.clientCode).includes(item.photoId)
        : getStoryFavorites(item.storySlug).includes(item.photoId);
      favBtn.setAttribute("aria-pressed", String(isFav));
      const favLbl = favBtn.querySelector(".lb-tool-label");
      if (favLbl) {
        favLbl.textContent = isFav
          ? lang === "vi"
            ? "Đã thích"
            : "Saved"
          : lang === "vi"
            ? "Yêu thích"
            : "Favorite";
      }
      favBtn.onclick = () => {
        if (isClient) {
          toggleClientFavorite(item.clientCode, item.photoId);
          updateLightboxChrome();
          if (currentRoute.pathname === "/clients/") renderClientGalleryGrid();
        } else if (isStory) {
          const added = toggleStoryFavorite(item.storySlug, item.photoId);
          updateLightboxChrome();
          if (currentRoute.pathname === "/portfolio/story/") {
            const st = (CFG.stories || []).find((s) => s.slug === item.storySlug);
            if (st) renderStoryGallery(st);
          }
          showToast(added ? (lang === "vi" ? "Đã lưu vào ảnh yêu thích ♥" : "Saved to favorites ♥") : lang === "vi" ? "Đã bỏ khỏi ảnh yêu thích" : "Removed from favorites");
        }
      };
    } else {
      favBtn.hidden = true;
    }
  }

  if (dlLink) {
    if (isClient) {
      dlLink.hidden = false;
      dlLink.href = photoDownloadUrl(item.photo);
      dlLink.download = item.photoId + ".jpg";
      const dlLbl = dlLink.querySelector(".lb-tool-label");
      if (dlLbl) dlLbl.textContent = lang === "vi" ? "Tải ảnh" : "Download";
    } else {
      dlLink.hidden = true;
    }
  }

  if (slideshowRunning) restartSlideshowBar();
}

function getLightboxStepPx() {
  const w = (lbState.viewport && lbState.viewport.clientWidth) || window.innerWidth || 390;
  let gap = 24;
  if (lbState.slots && lbState.slots.curr) {
    const rawGap = parseFloat(getComputedStyle(lbState.slots.curr).getPropertyValue("--lb-gap"));
    if (Number.isFinite(rawGap) && rawGap >= 0) gap = rawGap;
  }
  return w + gap;
}

function stepLightbox(dir, fromDrag = false) {
  const n = galleryItems.length;
  if (n <= 1) return;
  if (!ensureLightboxTrack()) {
    galleryIndex = ((galleryIndex + dir) % n + n) % n;
    showGallery();
    return;
  }

  finishPendingLightboxSlide();

  // Ensure the destination neighbor slide is already populated
  const targetIdx = ((galleryIndex + dir) % n + n) % n;
  setLightboxSlideItem(dir > 0 ? lbState.slots.next : lbState.slots.prev, galleryItems[targetIdx], true);

  galleryIndex = targetIdx;
  updateLightboxChrome();

  const reduceMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const track = lbState.track;
  const slots = lbState.slots;
  let committed = false;

  const onTransitionEnd = (e) => {
    if (e.target === track && e.propertyName === "transform") commit();
  };

  const commit = () => {
    if (committed) return;
    committed = true;
    if (lbState.commitTimer) {
      clearTimeout(lbState.commitTimer);
      lbState.commitTimer = null;
    }
    track.removeEventListener("transitionend", onTransitionEnd);
    lbState.pendingCommit = null;
    lbState.animating = false;

    track.style.transition = "none";
    track.style.transform = "translate3d(0, 0, 0)";

    const oldPrev = slots.prev;
    const oldCurr = slots.curr;
    const oldNext = slots.next;
    if (dir > 0) {
      slots.prev = oldCurr;
      slots.curr = oldNext;
      slots.next = oldPrev;
    } else {
      slots.next = oldCurr;
      slots.curr = oldPrev;
      slots.prev = oldNext;
    }

    slots.prev.dataset.slot = "prev";
    slots.curr.dataset.slot = "curr";
    slots.next.dataset.slot = "next";
    slots.prev.classList.remove("is-active");
    slots.curr.classList.add("is-active");
    slots.next.classList.remove("is-active");

    const prevImg = slots.prev.querySelector("img");
    const currImg = slots.curr.querySelector("img");
    const nextImg = slots.next.querySelector("img");
    if (prevImg && prevImg.id === "galleryimg") prevImg.removeAttribute("id");
    if (nextImg && nextImg.id === "galleryimg") nextImg.removeAttribute("id");
    if (currImg) {
      currImg.id = "galleryimg";
      if (currImg.complete && currImg.naturalWidth > 0) slots.curr.classList.remove("is-loading");
    }

    void track.offsetWidth;

    if (dir > 0) {
      setLightboxSlideItem(slots.next, galleryItems[(galleryIndex + 1) % n], false);
    } else {
      setLightboxSlideItem(slots.prev, galleryItems[(galleryIndex + n - 1) % n], false);
    }
    preloadLightboxNeighbors(galleryIndex);
  };

  if (reduceMotion) {
    commit();
    return;
  }

  const stepPx = getLightboxStepPx();
  const targetX = dir > 0 ? -stepPx : stepPx;
  const remainRatio = fromDrag ? Math.max(0.25, Math.min(1, Math.abs(targetX - lbState.deltaX) / Math.max(1, stepPx))) : 1;
  const duration = fromDrag ? Math.round(130 + 130 * remainRatio) : 270;
  lbState.deltaX = 0;

  lbState.animating = true;
  lbState.pendingCommit = commit;

  if (!fromDrag) {
    track.style.transition = "none";
    track.style.transform = "translate3d(0, 0, 0)";
    void track.offsetWidth;
  }

  track.addEventListener("transitionend", onTransitionEnd);
  track.style.transition = `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
  track.style.transform = `translate3d(${targetX}px, 0, 0)`;
  lbState.commitTimer = setTimeout(commit, duration + 60);
}

function showGallery() {
  const item = galleryItems[galleryIndex];
  if (!item) return;
  resetLightboxMotion();
  if (!syncLightboxSlides()) {
    const imgEl = $("galleryimg");
    if (imgEl) {
      const { primary, fallback, alt, mono } = getLightboxPhotoSpec(item);
      imgEl.onerror = function () {
        this.onerror = null;
        if (this.src !== fallback) this.src = fallback;
      };
      imgEl.src = primary;
      imgEl.alt = alt;
      imgEl.className = mono ? "photo-mono" : "";
    }
  }
  updateLightboxChrome();
}

/* ==========================================================================
   Hero & Featured Sliders
   ========================================================================== */

function attachTouchSwipe(container, track, { getIndex, setIndex, normalizeEdge, applyTransform, stopAuto, startAuto }) {
  let dragging = false;
  let lockAxis = null;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let startTime = 0;

  const isInteractive = (target) =>
    Boolean(target && target.closest && target.closest("a, button, input, select, textarea, .hero-dots, .reel-dots"));

  const onTouchStart = (e) => {
    if (e.touches.length !== 1 || isInteractive(e.target)) return;
    stopAuto();
    normalizeEdge();
    dragging = true;
    lockAxis = null;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    deltaX = 0;
    startTime = Date.now();
  };

  const onTouchMove = (e) => {
    if (!dragging || !e.touches.length) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (!lockAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        lockAxis = "y";
        dragging = false;
        startAuto();
        return;
      }
      lockAxis = "x";
    }
    if (lockAxis === "x") {
      if (e.cancelable) e.preventDefault();
      const width = container.clientWidth || window.innerWidth || 1;
      deltaX = Math.max(-width * 0.92, Math.min(width * 0.92, dx));
      track.style.transition = "none";
      track.style.transform = `translate3d(calc(${-getIndex() * 100}% + ${deltaX}px), 0, 0)`;
    }
  };

  const onTouchEnd = () => {
    if (!dragging) return;
    dragging = false;
    if (lockAxis === "x") {
      const width = container.clientWidth || window.innerWidth || 1;
      const elapsed = Math.max(1, Date.now() - startTime);
      const velocity = Math.abs(deltaX) / elapsed;
      const threshold = Math.min(80, width * 0.14);
      if (Math.abs(deltaX) > threshold || (Math.abs(deltaX) > 26 && velocity > 0.32)) {
        setIndex(getIndex() + (deltaX < 0 ? 1 : -1));
      }
      applyTransform(true, 0.55);
    }
    lockAxis = null;
    deltaX = 0;
    startAuto();
  };

  container.addEventListener("touchstart", onTouchStart, { passive: true });
  container.addEventListener("touchmove", onTouchMove, { passive: false });
  container.addEventListener("touchend", onTouchEnd, { passive: true });
  container.addEventListener("touchcancel", onTouchEnd, { passive: true });

  return () => {
    container.removeEventListener("touchstart", onTouchStart);
    container.removeEventListener("touchmove", onTouchMove);
    container.removeEventListener("touchend", onTouchEnd);
    container.removeEventListener("touchcancel", onTouchEnd);
  };
}

function updateFeaturedMeta() {
  const caption = $("reel-caption");
  const count = $("reel-count");
  const dots = $("reel-dots");
  const list = CFG.featuredPhotos || [];
  if (!caption || !count || !dots || !list.length) return;
  const realIdx = list.length > 1 ? (featuredIndex - 1 + list.length) % list.length : 0;
  const item = list[realIdx];
  const pad = (n) => String(n).padStart(2, "0");
  count.textContent = pad(realIdx + 1) + " / " + pad(list.length);
  caption.textContent = item[lang];
  dots.querySelectorAll(".reel-dot").forEach((d, i) => d.classList.toggle("active", i === realIdx));
}

function bindFeaturedSlider() {
  if (featuredTimer) {
    clearInterval(featuredTimer);
    featuredTimer = null;
  }
  if (cleanupFeaturedDrag) {
    cleanupFeaturedDrag();
    cleanupFeaturedDrag = null;
  }
  const track = $("reel-track");
  const viewport = $("reel-viewport");
  const dots = $("reel-dots");
  const prevBtn = $("reel-prev");
  const nextBtn = $("reel-next");
  const list = CFG.featuredPhotos || [];
  if (!track || !viewport || !dots || !list.length) return;

  const hasMultiple = list.length > 1;
  featuredIndex = hasMultiple ? 1 : 0;
  if (prevBtn) prevBtn.hidden = !hasMultiple;
  if (nextBtn) nextBtn.hidden = !hasMultiple;

  const slides = hasMultiple ? [list[list.length - 1], ...list, list[0]] : [...list];
  track.innerHTML = slides
    .map(
      (p, idx) =>
        `<div class="reel-slide">${pictureMarkup(p.photo, p[lang], {
          sizes: "(max-width:900px) 100vw, 1280px",
          eager: idx <= 1,
        })}</div>`,
    )
    .join("");

  dots.replaceChildren(
    ...list.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "reel-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", "Photo " + (i + 1));
      dot.onclick = () => {
        featuredIndex = hasMultiple ? i + 1 : 0;
        applyTransform(true);
        startAuto();
      };
      return dot;
    }),
  );

  function applyTransform(animate, durationSec = 0.85) {
    track.style.transition = animate ? `transform ${durationSec}s cubic-bezier(.22,1,.36,1)` : "none";
    track.style.transform = `translate3d(-${featuredIndex * 100}%, 0, 0)`;
    updateFeaturedMeta();
  }

  function normalizeEdge() {
    if (!hasMultiple) return;
    if (featuredIndex >= list.length + 1) {
      featuredIndex = 1;
      applyTransform(false);
    } else if (featuredIndex <= 0) {
      featuredIndex = list.length;
      applyTransform(false);
    }
  }

  function stepNext() {
    if (!hasMultiple) return;
    if (featuredIndex >= list.length) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          featuredIndex = Math.min(featuredIndex + 1, list.length + 1);
          applyTransform(true, 0.7);
        }),
      );
      return;
    }
    featuredIndex += 1;
    applyTransform(true, 0.7);
  }

  function stepPrev() {
    if (!hasMultiple) return;
    if (featuredIndex <= 1) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          featuredIndex = Math.max(featuredIndex - 1, 0);
          applyTransform(true, 0.7);
        }),
      );
      return;
    }
    featuredIndex -= 1;
    applyTransform(true, 0.7);
  }

  track.ontransitionend = (e) => {
    if (e && e.target !== track) return;
    normalizeEdge();
  };

  function startAuto() {
    if (featuredTimer) clearInterval(featuredTimer);
    if (hasMultiple) featuredTimer = setInterval(stepNext, 4200);
  }
  function stopAuto() {
    if (featuredTimer) {
      clearInterval(featuredTimer);
      featuredTimer = null;
    }
  }

  if (nextBtn)
    nextBtn.onclick = () => {
      stepNext();
      startAuto();
    };
  if (prevBtn)
    prevBtn.onclick = () => {
      stepPrev();
      startAuto();
    };
  viewport.onmouseenter = stopAuto;
  viewport.onmouseleave = startAuto;

  if (hasMultiple) {
    cleanupFeaturedDrag = attachTouchSwipe(viewport, track, {
      getIndex: () => featuredIndex,
      setIndex: (v) => {
        featuredIndex = v;
      },
      normalizeEdge,
      applyTransform,
      stopAuto,
      startAuto,
    });
  }

  applyTransform(false);
  startAuto();
}

function bindHeroSlider() {
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
  if (cleanupHeroDrag) {
    cleanupHeroDrag();
    cleanupHeroDrag = null;
  }
  const heroSection = $("home");
  const track = $("hero-track");
  const dots = $("hero-dots");
  const prevBtn = $("hero-prev");
  const nextBtn = $("hero-next");
  const list = CFG.featuredPhotos || [];
  if (!track || !dots || !list.length) return;

  const hasMultiple = list.length > 1;
  heroIndex = hasMultiple ? 1 : 0;
  if (prevBtn) prevBtn.hidden = !hasMultiple;
  if (nextBtn) nextBtn.hidden = !hasMultiple;

  const slides = hasMultiple ? [list[list.length - 1], ...list, list[0]] : [...list];
  const initialActiveIdx = hasMultiple ? 1 : 0;
  track.innerHTML = slides
    .map((p, idx) => {
      const isInitial = idx === initialActiveIdx;
      return `<div class="hero-slide">${pictureMarkup(p.photo, p[lang], {
        sizes: "100vw",
        loading: isInitial ? "eager" : "lazy",
        priority: isInitial,
        fetchpriority: isInitial ? "high" : "low",
      })}</div>`;
    })
    .join("");

  dots.setAttribute("role", "group");
  dots.replaceChildren(
    ...list.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "hero-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", "Cover photo " + (i + 1));
      if (i === 0) dot.setAttribute("aria-current", "true");
      dot.onclick = () => {
        heroIndex = hasMultiple ? i + 1 : 0;
        applyTransform(true);
        startAuto();
      };
      return dot;
    }),
  );

  const slideEls = Array.from(track.querySelectorAll(".hero-slide"));
  let zoomCleanupTimer = null;

  function syncHeroZoom(activeIdx, keepOutgoing) {
    if (!slideEls.length) return;
    clearTimeout(zoomCleanupTimer);
    const keepSet = new Set([activeIdx]);
    if (hasMultiple) {
      if (activeIdx === list.length + 1) keepSet.add(1);
      else if (activeIdx === 0) keepSet.add(list.length);
    }

    keepSet.forEach((idx) => {
      const el = slideEls[idx];
      if (!el || el.classList.contains("is-active")) return;
      el.classList.add("is-active");
    });

    const resetOffscreen = () => {
      slideEls.forEach((el, idx) => {
        if (!keepSet.has(idx)) el.classList.remove("is-active");
      });
    };

    if (keepOutgoing) {
      zoomCleanupTimer = setTimeout(resetOffscreen, 820);
    } else {
      resetOffscreen();
    }
  }

  function updateDots() {
    const realIdx = hasMultiple ? (heroIndex - 1 + list.length) % list.length : 0;
    dots.querySelectorAll(".hero-dot").forEach((d, i) => {
      const isCurrent = i === realIdx;
      d.classList.toggle("active", isCurrent);
      if (isCurrent) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
  }

  function applyTransform(animate, durationSec = 0.9) {
    track.style.transition = animate ? `transform ${durationSec}s cubic-bezier(.22,1,.36,1)` : "none";
    track.style.transform = `translate3d(-${heroIndex * 100}%, 0, 0)`;
    updateDots();
    syncHeroZoom(heroIndex, Boolean(animate));
  }

  function normalizeEdge() {
    if (!hasMultiple) return;
    if (heroIndex >= list.length + 1) {
      heroIndex = 1;
      applyTransform(false);
    } else if (heroIndex <= 0) {
      heroIndex = list.length;
      applyTransform(false);
    }
  }

  function stepNext() {
    if (!hasMultiple) return;
    if (heroIndex >= list.length) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          heroIndex = Math.min(heroIndex + 1, list.length + 1);
          applyTransform(true, 0.72);
        }),
      );
      return;
    }
    heroIndex += 1;
    applyTransform(true, 0.72);
  }

  function stepPrev() {
    if (!hasMultiple) return;
    if (heroIndex <= 1) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          heroIndex = Math.max(heroIndex - 1, 0);
          applyTransform(true, 0.72);
        }),
      );
      return;
    }
    heroIndex -= 1;
    applyTransform(true, 0.72);
  }

  track.ontransitionend = (e) => {
    if (e && e.target !== track) return;
    normalizeEdge();
  };

  function startAuto() {
    if (heroTimer) clearInterval(heroTimer);
    if (hasMultiple) heroTimer = setInterval(stepNext, 5500);
  }
  function stopAuto() {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  if (prevBtn) {
    prevBtn.onclick = () => {
      stepPrev();
      startAuto();
    };
  }
  if (nextBtn) {
    nextBtn.onclick = () => {
      stepNext();
      startAuto();
    };
  }

  if (hasMultiple && heroSection) {
    cleanupHeroDrag = attachTouchSwipe(heroSection, track, {
      getIndex: () => heroIndex,
      setIndex: (v) => {
        heroIndex = v;
      },
      normalizeEdge,
      applyTransform,
      stopAuto,
      startAuto,
    });
  }

  applyTransform(false);
  startAuto();
}

/* ==========================================================================
   Shared Components (Packages, Testimonials, Contact Form)
   ========================================================================== */

function renderPackagesGrid(targetId) {
  const el = $(targetId);
  if (!el) return;
  const pkgs = CFG.packages || [];
  el.innerHTML = pkgs
    .map((pkg) => {
      const tag = lang === "vi" ? pkg.tagVi : pkg.tagEn;
      const title = lang === "vi" ? pkg.titleVi : pkg.titleEn;
      const price = lang === "vi" ? pkg.priceVi : pkg.priceEn;
      const duration = lang === "vi" ? pkg.durationVi : pkg.durationEn;
      const desc = lang === "vi" ? pkg.descVi : pkg.descEn;
      const inc = lang === "vi" ? pkg.includesVi : pkg.includesEn;
      const cta = lang === "vi" ? "Tư vấn gói này" : "Inquire about this package";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");
  bindInquiryButtons();
}

function renderTestimonialsGrid(targetId) {
  const el = $(targetId);
  if (!el) return;
  const list = CFG.testimonials || [];
  el.innerHTML = list
    .map(
      (t) => `<article class="testimonial">
        <blockquote>“${escHtml(lang === "vi" ? t.quoteVi : t.quoteEn)}”</blockquote>
        <div class="testimonial-author">
          ${escHtml(t.couple)}
          <span class="testimonial-origin">${escHtml(lang === "vi" ? t.originVi : t.originEn)}</span>
        </div>
      </article>`,
    )
    .join("");
}

function renderContactChannels(targetId) {
  const el = $(targetId);
  if (!el) return;
  const c = CFG.contact || {};
  const waLink = c.whatsapp
    ? `<a href="https://wa.me/${escHtml(c.whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp · ${escHtml(c.whatsappDisplay || "+" + c.whatsapp)}</a>`
    : "";
  const waBtn = c.whatsapp
    ? `<a class="btn light btn-sm" href="https://wa.me/${escHtml(c.whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`
    : "";
  const zaloBtn = c.zalo
    ? `<a class="btn light btn-sm" href="https://zalo.me/${escHtml(c.zalo)}" target="_blank" rel="noopener noreferrer">Zalo</a>`
    : "";
  const pinUrl = c.pinterestUrl || "https://www.pinterest.com/sinxphoto/";
  const pinHandle = c.pinterestHandle || "@sinxphoto";
  const pinLink = pinUrl
    ? `<a href="${escHtml(pinUrl)}" target="_blank" rel="noopener noreferrer">Pinterest · ${escHtml(pinHandle)}</a>`
    : "";
  const pinBtn = pinUrl
    ? `<a class="btn light btn-sm" href="${escHtml(pinUrl)}" target="_blank" rel="noopener noreferrer">Pinterest</a>`
    : "";
  const ytUrl = c.youtubeUrl || "https://www.youtube.com/@sinxphoto";
  const ytHandle = c.youtubeHandle || "@sinxphoto";
  const ytLink = ytUrl
    ? `<a href="${escHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">YouTube · ${escHtml(ytHandle)}</a>`
    : "";
  const ytBtn = ytUrl
    ? `<a class="btn light btn-sm" href="${escHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">YouTube</a>`
    : "";
  el.innerHTML = `
    <span class="eyebrow">${lang === "vi" ? "KÊNH LIÊN HỆ TRỰC TIẾP" : "DIRECT CHANNELS"}</span>
    <a href="mailto:${escHtml(c.email)}">Email · ${escHtml(c.email)}</a>
    <a href="${escHtml(c.instagramUrl)}" target="_blank" rel="noopener noreferrer">Instagram · ${escHtml(c.instagramHandle)}</a>
    <a href="${escHtml(c.facebookUrl)}" target="_blank" rel="noopener noreferrer">Facebook · ${escHtml(c.facebookHandle)}</a>
    ${pinLink}
    ${ytLink}
    ${waLink}
    <span class="muted">${escHtml(lang === "vi" ? c.responseTimeVi : c.responseTimeEn)}</span>
    <div class="channel-pills">
      <a class="btn light btn-sm" href="${escHtml(c.instagramUrl)}" target="_blank" rel="noopener noreferrer">Instagram DM</a>
      <a class="btn light btn-sm" href="${escHtml(c.facebookUrl)}" target="_blank" rel="noopener noreferrer">Messenger / FB</a>
      ${pinBtn}
      ${ytBtn}
      ${waBtn}
      ${zaloBtn}
    </div>`;
}

function contactFormHtml(preselectedService = "", prefilledNote = "") {
  const serviceOptions = [
    { value: "Couple & Proposal", en: "Couple & Proposal", vi: "Cặp đôi & Cầu hôn" },
    { value: "Wedding Day", en: "Wedding Day", vi: "Ngày cưới" },
    { value: "Pre-Wedding & Elopement", en: "Pre-Wedding & Elopement", vi: "Pre-Wedding & Elopement" },
    { value: "Analog Film", en: "Analog Film", vi: "Analog Film" },
    { value: "Other", en: "Other", vi: "Khác" },
  ];
  const options = serviceOptions
    .map((opt) => `<option value="${escHtml(opt.value)}">${escHtml(lang === "vi" ? opt.vi : opt.en)}</option>`)
    .join("");
  return `<form id="contactform">
    <div class="form-grid">
      <div class="field full">
        <label for="names">${lang === "vi" ? "Tên hai bạn" : "Your names"}</label>
        <input id="names" name="names" required placeholder="${lang === "vi" ? "Ví dụ: Linh & Thomas" : "e.g., Hannah & Minh"}" />
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" required placeholder="you@example.com" />
      </div>
      <div class="field">
        <label for="phone">${lang === "vi" ? "WhatsApp / Zalo / Điện thoại" : "WhatsApp / Phone (optional)"}</label>
        <input id="phone" name="phone" type="tel" placeholder="+84 / +1 / +61..." />
      </div>
      <div class="field">
        <label for="date">${lang === "vi" ? "Ngày dự kiến" : "Proposed date"}</label>
        <input id="date" name="date" type="date" />
      </div>
      <div class="field">
        <label for="service">${lang === "vi" ? "Dịch vụ quan tâm" : "Service"}</label>
        <select id="service" name="service">
          ${options}
        </select>
      </div>
      <div class="field full">
        <label for="message">${lang === "vi" ? "Câu chuyện & mong muốn của bạn" : "Tell us about your vision"}</label>
        <textarea id="message" name="message" placeholder="${
          lang === "vi"
            ? "Chia sẻ thêm về phong cách hai bạn thích hoặc thời gian bạn có mặt tại Việt Nam..."
            : "Share your travel dates, style preferences, or whether you'd like Ao Dai recommendations..."
        }">${escHtml(prefilledNote)}</textarea>
      </div>
    </div>
    <div class="form-actions">
      <button class="btn" id="submit-inquiry" type="submit">${lang === "vi" ? "Gửi yêu cầu tư vấn" : "Send inquiry"}</button>
      <button class="btn light" id="copy-inquiry" type="button" hidden>${lang === "vi" ? "Sao chép nội dung" : "Copy message"}</button>
      <a class="btn light" id="mailto-inquiry" hidden>${lang === "vi" ? "Mở ứng dụng Email" : "Open Email App"}</a>
    </div>
    <div id="result" role="status"></div>
  </form>`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
}

function bindContactForm() {
  const form = $("contactform");
  if (!form) return;
  const rawSvc = (currentRoute.searchParams.get("service") || "").trim();
  const serviceAliasMap = {
    "Couple Session": "Couple & Proposal",
    "Couple / Ao Dai Session": "Couple & Proposal",
    Couple: "Couple & Proposal",
    couple: "Couple & Proposal",
    Proposal: "Couple & Proposal",
    proposal: "Couple & Proposal",
    Engagement: "Couple & Proposal",
    engagement: "Couple & Proposal",
    "Wedding day": "Wedding Day",
    wedding: "Wedding Day",
    "Pre-wedding": "Pre-Wedding & Elopement",
    Elopement: "Pre-Wedding & Elopement",
    elopement: "Pre-Wedding & Elopement",
    pre: "Pre-Wedding & Elopement",
    film: "Analog Film",
    Videography: "Other",
  };
  const mappedSvc = serviceAliasMap[rawSvc] || rawSvc;
  if ($("service") && mappedSvc && Array.from($("service").options).some((o) => o.value === mappedSvc)) {
    $("service").value = mappedSvc;
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const names = data.get("names") || "";
    const email = data.get("email") || "";
    const phone = data.get("phone") || "—";
    const date = data.get("date") || "—";
    const service = data.get("service") || "";
    const msg = data.get("message") || "";

    inquiryText = [
      "SINX PHOTO — BOOKING INQUIRY",
      `Names: ${names}`,
      `Email: ${email}`,
      `WhatsApp / Phone: ${phone}`,
      `Proposed Date: ${date}`,
      `Service: ${service}`,
      `Message:\n${msg}`,
    ].join("\n");

    const resultEl = $("result");
    const submitBtn = $("submit-inquiry");
    const copyBtn = $("copy-inquiry");
    const mailtoBtn = $("mailto-inquiry");
    const cfgContact = CFG.contact || {};

    const targetEmail = cfgContact.email || "sinx.photo@gmail.com";
    const mailSubject = encodeURIComponent(`[SINX PHOTO] Inquiry from ${names} — ${service}`);
    const mailBody = encodeURIComponent(inquiryText);
    mailtoBtn.href = `mailto:${targetEmail}?subject=${mailSubject}&body=${mailBody}`;
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(inquiryText);
        showToast(lang === "vi" ? "Đã sao chép nội dung tư vấn!" : "Inquiry copied to clipboard!");
      } catch {
        showToast(lang === "vi" ? "Hãy bấm Mở ứng dụng Email để gửi." : "Use Open Email App to send.");
      }
    };

    submitBtn.disabled = true;
    submitBtn.textContent = lang === "vi" ? "Đang gửi..." : "Sending...";
    resultEl.className = "";
    resultEl.textContent = "";
    copyBtn.hidden = true;
    mailtoBtn.hidden = true;

    try {
      let sent = false;
      let needsActivation = false;

      if (cfgContact.web3formsKey) {
        const res = await fetchWithTimeout(
          "https://api.web3forms.com/submit",
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: cfgContact.web3formsKey,
              subject: `[SINX PHOTO] New Inquiry from ${names} (${service})`,
              from_name: "SINX PHOTO Website",
              replyto: email,
              names,
              email,
              phone,
              date,
              service,
              message: msg,
            }),
          },
          10000,
        );
        const json = await res.json();
        sent = json.success === true || json.success === "true";
      } else {
        // 1) Try same-origin Cloudflare Email Worker first (instant, zero 3rd-party dependency)
        if (isHttp) {
          try {
            const cfRes = await fetchWithTimeout(
              "/api/contact",
              {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                  kind: "inquiry",
                  _honey: "",
                  names,
                  email,
                  phone,
                  date,
                  service,
                  message: msg,
                }),
              },
              8000,
            );
            const cfJson = await cfRes.json().catch(() => ({}));
            if (cfRes.ok && cfJson.success === true) {
              sent = true;
            }
          } catch {
            // Fall through to relay fallback below
          }
        }

        // 2) Fallback to FormSubmit with strict 8s timeout (never hang on Sending...)
        if (!sent) {
          const endpointId = cfgContact.formsubmitAlias || targetEmail;
          const res = await fetchWithTimeout(
            `https://formsubmit.co/ajax/${encodeURIComponent(endpointId)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({
                _subject: `[SINX PHOTO] Yêu cầu tư vấn từ ${names} — ${service}`,
                _replyto: email,
                _template: "table",
                _captcha: "false",
                _honey: "",
                "Tên hai bạn / Names": names,
                Email: email,
                "Điện thoại / WhatsApp / Zalo": phone,
                "Ngày dự kiến / Proposed Date": date,
                "Dịch vụ / Service": service,
                "Câu chuyện / Message": msg,
              }),
            },
            8000,
          );
          const json = await res.json();
          sent = json.success === true || json.success === "true";
          const errMsg = String(json.message || "").toLowerCase();
          if (!sent && (errMsg.includes("activat") || errMsg.includes("confirm"))) {
            needsActivation = true;
          }
        }
      }

      if (sent) {
        resultEl.className = "is-success";
        resultEl.textContent =
          lang === "vi"
            ? `Cảm ơn hai bạn! Yêu cầu tư vấn đã được gửi trực tiếp đến ${targetEmail}. Sinx sẽ phản hồi trong vòng 24 giờ.`
            : `Thank you! Your inquiry has been sent directly to ${targetEmail}. We'll reply within 24 hours.`;
        form.reset();
        showToast(lang === "vi" ? "Đã gửi yêu cầu thành công!" : "Inquiry sent successfully!");
      } else if (needsActivation) {
        resultEl.className = "is-success";
        resultEl.textContent =
          lang === "vi"
            ? `Email kích hoạt lần đầu vừa được gửi tới ${targetEmail} (hãy kiểm tra Hộp thư đến / Spam và bấm Activate 1 lần duy nhất). Bạn cũng có thể bấm 'Mở ứng dụng Email' bên dưới.`
            : `First-time form activation email has been sent to ${targetEmail} (please open it and click Activate once). You can also send immediately via 'Open Email App' below.`;
        copyBtn.hidden = false;
        mailtoBtn.hidden = false;
      } else {
        throw new Error("submit failed");
      }
    } catch {
      resultEl.className = "is-error";
      resultEl.textContent =
        lang === "vi"
          ? `Không thể kết nối máy chủ gửi mail lúc này. Bạn hãy bấm 'Mở ứng dụng Email' để gửi trực tiếp tới ${targetEmail} hoặc 'Sao chép nội dung' gửi qua Instagram/Facebook nhé.`
          : `Could not reach the mail relay right now. Click 'Open Email App' to email ${targetEmail} directly, or 'Copy message' for Instagram/Facebook.`;
      copyBtn.hidden = false;
      mailtoBtn.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = lang === "vi" ? "Gửi yêu cầu tư vấn" : "Send inquiry";
    }
  };
}

/* ==========================================================================
   Homepage Instagram Auto-Gliding Feed Band (Directly Above Footer)
   ========================================================================== */

const IG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let instagramFetchInFlight = null;

function cleanInstagramCaption(raw) {
  const txt = String(raw || "")
    .replace(/_{4,}[\s\S]*$/m, "")
    .replace(/(^|\s)#[^\s#]+/g, " ")
    .replace(/\r/g, "")
    .replace(/\n{2,}/g, " — ")
    .replace(/\n+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return txt;
}

function readInstagramCache(feedUrl) {
  if (!feedUrl) return null;
  try {
    const raw = localStorage.getItem("sinx-ig-cache:" + feedUrl);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.posts) || !parsed.posts.length) return null;
    if (Date.now() - (parsed.ts || 0) > IG_CACHE_TTL_MS) return null;
    return parsed.posts;
  } catch {
    return null;
  }
}

function writeInstagramCache(feedUrl, posts) {
  if (!feedUrl || !Array.isArray(posts) || !posts.length) return;
  try {
    localStorage.setItem("sinx-ig-cache:" + feedUrl, JSON.stringify({ ts: Date.now(), posts }));
  } catch {}
}

function mapBeholdPosts(data) {
  const rawList = Array.isArray(data) ? data : data && Array.isArray(data.posts) ? data.posts : [];
  return rawList
    .filter((item) => item && item.permalink && (item.sizes || item.mediaUrl || item.thumbnailUrl))
    .slice(0, 12)
    .map((item, idx) => {
      const sizes = item.sizes || {};
      const isVideo = item.mediaType === "VIDEO" || item.mediaType === "REEL" || item.isReel;
      const primaryImg =
        (sizes.large && sizes.large.mediaUrl) ||
        (sizes.medium && sizes.medium.mediaUrl) ||
        (isVideo && item.thumbnailUrl ? item.thumbnailUrl : item.mediaUrl || item.thumbnailUrl);
      const fallbackImg =
        (sizes.medium && sizes.medium.mediaUrl) ||
        (sizes.small && sizes.small.mediaUrl) ||
        item.thumbnailUrl ||
        (!isVideo ? item.mediaUrl : "");
      const caption = cleanInstagramCaption(item.prunedCaption || item.caption || "");
      return {
        id: item.id || "ig-live-" + idx,
        imageUrl: primaryImg,
        fallbackUrl: fallbackImg && fallbackImg !== primaryImg ? fallbackImg : "",
        url: item.permalink,
        type: item.mediaType === "CAROUSEL_ALBUM" ? "carousel" : isVideo ? "reel" : "photo",
        captionEn: caption,
        captionVi: caption,
      };
    })
    .filter((p) => Boolean(p.imageUrl));
}

function getInstagramPosts(igCfg) {
  if (Array.isArray(liveInstagramPosts) && liveInstagramPosts.length) {
    return liveInstagramPosts;
  }
  const cached = readInstagramCache(igCfg.feedJsonUrl);
  if (cached) {
    liveInstagramPosts = cached;
    return cached;
  }
  return Array.isArray(igCfg.posts) ? igCfg.posts : [];
}

function instagramBadgeIcon(type) {
  if (type === "carousel") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="7" y="7" width="13" height="13" rx="2" />
      <path d="M4 15V5a2 2 0 0 1 2-2h10" />
    </svg>`;
  }
  if (type === "reel") {
    return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="8 5 19 12 8 19 8 5" />
    </svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>`;
}

function instagramCardMarkup(post, profileUrl, idx = 0) {
  const url = post.url || profileUrl;
  const caption = (lang === "vi" ? post.captionVi : post.captionEn) || post.caption || "";
  const openLabel = lang === "vi" ? "Xem trên Instagram ↗" : "View on Instagram ↗";
  const posStyle = post.pos ? `--ig-pos:${post.pos};` : "";
  const monoClass = post.mono ? "photo-mono" : "";
  const loadingAttr = "lazy";

  let mediaHtml = "";
  if (post.imageUrl) {
    const fbAttr = post.fallbackUrl
      ? ` onerror="this.onerror=null;this.src='${escHtml(post.fallbackUrl)}'"`
      : "";
    mediaHtml = `<img src="${escHtml(post.imageUrl)}" alt="${escHtml(caption || "SINX PHOTO Instagram")}" width="400" height="400" class="${monoClass}" style="${posStyle}" loading="${loadingAttr}" decoding="async" referrerpolicy="no-referrer"${fbAttr} />`;
  } else {
    const meta = getPhotoMeta(post.photo);
    mediaHtml = meta.url
      ? `<img src="${escHtml(meta.url)}" alt="${escHtml(caption || "SINX PHOTO Instagram")}" width="400" height="400" class="${monoClass}" style="${posStyle}" loading="${loadingAttr}" decoding="async" />`
      : meta.format === "jpg"
        ? `<img srcset="${meta.base}-900.jpg 900w, ${meta.base}-1600.jpg 1600w" sizes="(max-width:767px) 48vw, 290px" src="${meta.base}-1600.jpg" alt="${escHtml(caption || "SINX PHOTO Instagram")}" width="400" height="400" class="${monoClass}" style="${posStyle}" loading="${loadingAttr}" decoding="async" />`
        : `<picture>
      <source type="image/webp" srcset="${meta.base}-900.webp 900w, ${meta.base}-1600.webp 1600w" sizes="(max-width:767px) 48vw, 290px" />
      <img src="${meta.base}-1600.jpg" alt="${escHtml(caption || "SINX PHOTO Instagram")}" width="400" height="400" class="${monoClass}" style="${posStyle}" loading="${loadingAttr}" decoding="async" />
    </picture>`;
  }

  return `<a class="ig-card" href="${escHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escHtml(caption || "Open Instagram post")}">
    ${mediaHtml}
    <span class="ig-badge" aria-hidden="true">${instagramBadgeIcon(post.type)}</span>
    <div class="ig-overlay">
      ${caption ? `<p class="ig-caption">${escHtml(caption)}</p>` : ""}
      <span class="ig-open-hint">${openLabel}</span>
    </div>
  </a>`;
}

function bindInstagramAutoGlide(viewport, track, count, prevBtn, nextBtn) {
  if (!viewport || !track || !count) return () => {};
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const speed = 34; // calm editorial glide in px/s
  let offset = 0;
  let paused = false;
  let rafId = null;
  let lastTime = 0;
  let resumeTimer = null;
  let nudgeAnim = null;
  let lastSwipeAt = 0;

  function getLoopWidth() {
    const cloneStart = track.children[count];
    if (cloneStart && cloneStart.offsetLeft > 0) return cloneStart.offsetLeft;
    return track.scrollWidth / 2;
  }

  function wrapOffset(val) {
    const loopW = getLoopWidth();
    if (!loopW) return 0;
    return ((val % loopW) + loopW) % loopW;
  }

  function applyOffset() {
    track.style.transform = `translate3d(${-offset.toFixed(2)}px, 0, 0)`;
  }

  function stepByCard(direction) {
    const first = track.children[0];
    const gap = parseFloat(getComputedStyle(track).gap) || 10;
    const distance = (first ? first.offsetWidth : 260) + gap;
    const startVal = offset;
    const startTs = performance.now();
    const duration = 420;
    nudgeAnim = { startVal, delta: direction * distance, startTs, duration };
    clearTimeout(resumeTimer);
    paused = true;
    resumeTimer = setTimeout(() => {
      paused = false;
    }, 1800);
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.06, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (nudgeAnim) {
      const t = Math.min(1, (now - nudgeAnim.startTs) / nudgeAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      offset = wrapOffset(nudgeAnim.startVal + nudgeAnim.delta * ease);
      applyOffset();
      if (t >= 1) nudgeAnim = null;
    } else if (!paused && !reducedMotion && document.visibilityState === "visible") {
      offset = wrapOffset(offset + speed * dt);
      applyOffset();
    }
    rafId = requestAnimationFrame(tick);
  }

  const onEnter = () => {
    paused = true;
  };
  const onLeave = () => {
    paused = false;
  };
  const onFocusIn = () => {
    paused = true;
  };
  const onFocusOut = () => {
    paused = false;
  };

  let dragging = false;
  let lockAxis = null;
  let startX = 0;
  let startY = 0;
  let startOffset = 0;

  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    clearTimeout(resumeTimer);
    nudgeAnim = null;
    paused = true;
    dragging = true;
    lockAxis = null;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startOffset = offset;
  };

  const onTouchMove = (e) => {
    if (!dragging || !e.touches.length) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (!lockAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        lockAxis = "y";
        dragging = false;
        resumeTimer = setTimeout(() => {
          paused = false;
        }, 600);
        return;
      }
      lockAxis = "x";
    }
    if (lockAxis === "x") {
      if (e.cancelable) e.preventDefault();
      offset = wrapOffset(startOffset - dx);
      applyOffset();
      lastSwipeAt = Date.now();
    }
  };

  const onTouchEnd = () => {
    if (!dragging) return;
    dragging = false;
    lockAxis = null;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      paused = false;
    }, 1100);
  };

  const onClickGuard = (e) => {
    if (Date.now() - lastSwipeAt < 180) {
      e.preventDefault();
    }
  };

  viewport.addEventListener("mouseenter", onEnter);
  viewport.addEventListener("mouseleave", onLeave);
  viewport.addEventListener("focusin", onFocusIn);
  viewport.addEventListener("focusout", onFocusOut);
  viewport.addEventListener("touchstart", onTouchStart, { passive: true });
  viewport.addEventListener("touchmove", onTouchMove, { passive: false });
  viewport.addEventListener("touchend", onTouchEnd, { passive: true });
  viewport.addEventListener("touchcancel", onTouchEnd, { passive: true });
  track.addEventListener("click", onClickGuard);

  if (prevBtn) prevBtn.onclick = () => stepByCard(-1);
  if (nextBtn) nextBtn.onclick = () => stepByCard(1);

  rafId = requestAnimationFrame(tick);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    clearTimeout(resumeTimer);
    viewport.removeEventListener("mouseenter", onEnter);
    viewport.removeEventListener("mouseleave", onLeave);
    viewport.removeEventListener("focusin", onFocusIn);
    viewport.removeEventListener("focusout", onFocusOut);
    viewport.removeEventListener("touchstart", onTouchStart);
    viewport.removeEventListener("touchmove", onTouchMove);
    viewport.removeEventListener("touchend", onTouchEnd);
    viewport.removeEventListener("touchcancel", onTouchEnd);
    track.removeEventListener("click", onClickGuard);
  };
}

function renderHomeInstagram(forceFallback = false) {
  if (cleanupInstagramFeed) {
    cleanupInstagramFeed();
    cleanupInstagramFeed = null;
  }
  const igCfg = CFG.instagramFeed || {};
  const profileUrl = igCfg.profileUrl || (CFG.contact && CFG.contact.instagramUrl) || "https://www.instagram.com/sinx.photo/";
  const handle = igCfg.handle || (CFG.contact && CFG.contact.instagramHandle) || "@sinx.photo";

  const hasFeedUrl = Boolean(igCfg.feedJsonUrl);
  if (hasFeedUrl && !liveInstagramPosts) {
    const cached = readInstagramCache(igCfg.feedJsonUrl);
    if (cached) liveInstagramPosts = cached;
  }
  const waitingLive = hasFeedUrl && !liveInstagramPosts && !forceFallback;
  const posts = waitingLive ? [] : getInstagramPosts(igCfg);
  if (!waitingLive && !posts.length) return;

  let section = $("home-instagram");
  if (!section) {
    section = document.createElement("section");
    section.id = "home-instagram";
    section.className = "ig-band";
    section.setAttribute("aria-label", "Instagram posts");
    $("main").append(section);
  }

  let trackHtml = "";
  if (waitingLive) {
    trackHtml = Array.from({ length: 6 }, () => '<div class="ig-card ig-skeleton" aria-hidden="true"></div>').join("");
  } else {
    const copies = posts.length <= 6 ? [...posts, ...posts, ...posts] : [...posts, ...posts];
    trackHtml = copies.map((p, idx) => instagramCardMarkup(p, profileUrl, idx)).join("");
  }

  section.innerHTML = `
    <div class="ig-head">
      <div class="ig-head-left">
        <span class="eyebrow" data-en="ON INSTAGRAM" data-vi="TRÊN INSTAGRAM">${lang === "vi" ? "TRÊN INSTAGRAM" : "ON INSTAGRAM"}</span>
        <a class="ig-handle-link" href="${escHtml(profileUrl)}" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
          <span>${escHtml(handle)}</span>
        </a>
      </div>
      <a class="ig-follow-link" href="${escHtml(profileUrl)}" target="_blank" rel="noopener noreferrer">
        <span data-en="Follow ${escHtml(handle)}" data-vi="Theo dõi ${escHtml(handle)}">${
          lang === "vi" ? `Theo dõi ${escHtml(handle)}` : `Follow ${escHtml(handle)}`
        }</span>
        <span aria-hidden="true">→</span>
      </a>
    </div>
    <div class="ig-viewport" id="ig-viewport">
      <div class="ig-track" id="ig-track">${trackHtml}</div>
      <button type="button" class="ig-arrow ig-prev" id="ig-prev" aria-label="Previous Instagram post"${waitingLive ? " hidden" : ""}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <button type="button" class="ig-arrow ig-next" id="ig-next" aria-label="Next Instagram post"${waitingLive ? " hidden" : ""}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>`;

  if (!waitingLive) {
    cleanupInstagramFeed = bindInstagramAutoGlide($("ig-viewport"), $("ig-track"), posts.length, $("ig-prev"), $("ig-next"));
    return;
  }

  if (!instagramFetchInFlight) {
    instagramFetchInFlight = fetch(igCfg.feedJsonUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const mapped = mapBeholdPosts(data);
        if (mapped.length) {
          liveInstagramPosts = mapped;
          writeInstagramCache(igCfg.feedJsonUrl, mapped);
          return true;
        }
        return false;
      })
      .catch(() => false)
      .finally(() => {
        instagramFetchInFlight = null;
      });
  }

  instagramFetchInFlight.then((ok) => {
    if (currentRoute.pathname === "/" && $("home-instagram")) {
      renderHomeInstagram(!ok);
    }
  });
}

function extractYouTubeId(url) {
  const s = String(url || "").trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}

function extractVimeoId(url) {
  const s = String(url || "").trim();
  const m = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : "";
}

function buildDirectEmbedMarkup(urlOrFilm, title, options = {}) {
  const ytId = typeof urlOrFilm === "string"
    ? extractYouTubeId(urlOrFilm)
    : extractYouTubeId(urlOrFilm && (urlOrFilm.youtubeUrl || urlOrFilm.videoUrl));
  const vmId = typeof urlOrFilm === "string"
    ? extractVimeoId(urlOrFilm)
    : extractVimeoId(urlOrFilm && (urlOrFilm.vimeoUrl || urlOrFilm.videoUrl));
  const autoplayParam = options.autoplay ? "autoplay=1&" : "";
  if (ytId) {
    return {
      key: `yt:${ytId}`,
      html: `<iframe class="home-video-media film-embed" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        ytId,
      )}?${autoplayParam}rel=0&modestbranding=1&playsinline=1" title="${escHtml(
        title,
      )}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`,
    };
  }
  if (vmId) {
    return {
      key: `vm:${vmId}`,
      html: `<iframe class="home-video-media film-embed" src="https://player.vimeo.com/video/${encodeURIComponent(
        vmId,
      )}?${autoplayParam}title=0&byline=0&portrait=0&playsinline=1" title="${escHtml(
        title,
      )}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`,
    };
  }
  return null;
}

let homeVideoObserver = null;

function renderHomeVideography() {
  if (homeVideoObserver) {
    homeVideoObserver.disconnect();
    homeVideoObserver = null;
  }
  const frame = $("home-video-player");
  if (!frame) return;
  const fv = CFG.featuredVideo || {};
  const title = (lang === "vi" ? fv.titleVi : fv.titleEn) || "SINX PHOTO Film";
  const desc = (lang === "vi" ? fv.descVi : fv.descEn) || "";
  const tag = (lang === "vi" ? fv.tagVi : fv.tagEn) || "VIDEOGRAPHY";
  const badgeText = fv.duration ? `${tag} · ${fv.duration}` : tag;

  if ($("home-video-caption")) {
    $("home-video-caption").textContent = `${title}${desc ? " — " + desc : ""}`;
  }

  if (frame.dataset.playing === "true") return;

  const directEmbedAutoplay = buildDirectEmbedMarkup(fv, title, { autoplay: true });
  const directEmbedReady = buildDirectEmbedMarkup(fv, title, { autoplay: false });
  const posterKey = fv.posterPhoto || "saigon-blossoms";
  const posterMeta = getPhotoMeta(posterKey);

  frame.dataset.embedKey = directEmbedAutoplay ? directEmbedAutoplay.key : "mp4";
  frame.innerHTML = `
    <button type="button" class="home-video-poster" id="home-video-play-btn">
      <span class="sr-only">${lang === "vi" ? "Phát video: " : "Play film: "}</span>
      ${pictureMarkup(posterKey, title, { sizes: "(max-width:900px) 100vw, 1280px", loading: "lazy" })}
      <div class="home-video-scrim">
        <span class="home-video-badge">${escHtml(badgeText)}</span>
        <span class="home-video-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5z" />
          </svg>
        </span>
        <div class="home-video-copy">
          <h3>${escHtml(title)}</h3>
          ${desc ? `<p>${escHtml(desc)}</p>` : ""}
        </div>
      </div>
    </button>`;

  // On touch/mobile devices, auto-mount the privacy-enhanced iframe only when the user scrolls
  // near the video section so mobile plays in 1 tap (avoiding iOS/mobile 2-tap autoplay blocks)
  // while keeping initial page load free of YouTube JS.
  const isTouchDevice =
    Boolean(window.matchMedia && window.matchMedia("(pointer: coarse), (hover: none)").matches) ||
    (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);

  if (isTouchDevice && directEmbedReady && typeof IntersectionObserver !== "undefined") {
    homeVideoObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (homeVideoObserver) {
          homeVideoObserver.disconnect();
          homeVideoObserver = null;
        }
        if (!frame.isConnected || frame.dataset.playing === "true") return;
        frame.dataset.playing = "true";
        frame.innerHTML = directEmbedReady.html;
      },
      { rootMargin: "350px 0px" },
    );
    homeVideoObserver.observe(frame);
  }

  const playBtn = $("home-video-play-btn");
  if (!playBtn) return;
  playBtn.onclick = () => {
    if (homeVideoObserver) {
      homeVideoObserver.disconnect();
      homeVideoObserver = null;
    }
    frame.dataset.playing = "true";
    if (directEmbedAutoplay) {
      frame.innerHTML = directEmbedAutoplay.html;
      return;
    }
    const mp4Src = fv.mp4Url || "/assets/videos/sinx-featured-film.mp4";
    frame.innerHTML = `<video id="home-video-el" class="home-video-media" controls playsinline preload="auto" poster="${escHtml(
      photoFallbackUrl(posterMeta, 1600),
    )}"><source src="${escHtml(mp4Src)}" type="video/mp4" /></video>`;
    const vid = $("home-video-el");
    if (vid && typeof vid.play === "function") {
      vid.play().catch(() => {});
    }
  };
}

/* ==========================================================================
   Page Renderers
   ========================================================================== */

function renderHome() {
  $("main").replaceChildren($("tpl-home").content.cloneNode(true));
  const category = currentRoute.searchParams.get("category");
  filter = ["all", "couple", "wedding", "pre", "film"].includes(category) ? category : "all";

  if ($("home-intl-photo")) {
    $("home-intl-photo").innerHTML = pictureMarkup("saigon-riverside", "", { sizes: "(max-width:900px) 100vw, 45vw" });
  }
  const aboutCfg = CFG.about || {};
  const defAbout = DEFAULT_CFG_SNAPSHOT.about || {};
  if ($("home-about-photo")) {
    $("home-about-photo").innerHTML = pictureMarkup(aboutCfg.photo || "saigon-balcony", "", {
      sizes: "(max-width:900px) 100vw, 45vw",
    });
  }
  const homeAboutSec = $("about");
  if (homeAboutSec) {
    const copyCol = homeAboutSec.children[1];
    if (copyCol) {
      copyCol.classList.add("about-copy");
      const ebEn = aboutCfg.eyebrowHomeEn !== undefined ? aboutCfg.eyebrowHomeEn : defAbout.eyebrowHomeEn || "BEHIND THE LENS";
      const ebVi = aboutCfg.eyebrowHomeVi !== undefined ? aboutCfg.eyebrowHomeVi : defAbout.eyebrowHomeVi || "SAU ỐNG KÍNH";
      const titleEn = aboutCfg.titleEn || defAbout.titleEn || "";
      const titleVi = aboutCfg.titleVi || defAbout.titleVi || "";
      const b1En = aboutCfg.body1En !== undefined ? aboutCfg.body1En : defAbout.body1En || "";
      const b1Vi = aboutCfg.body1Vi !== undefined ? aboutCfg.body1Vi : defAbout.body1Vi || "";
      const b2En = aboutCfg.body2En !== undefined ? aboutCfg.body2En : defAbout.body2En || "";
      const b2Vi = aboutCfg.body2Vi !== undefined ? aboutCfg.body2Vi : defAbout.body2Vi || "";
      const q1En = aboutCfg.quote1En !== undefined ? aboutCfg.quote1En : defAbout.quote1En || "";
      const q1Vi = aboutCfg.quote1Vi !== undefined ? aboutCfg.quote1Vi : defAbout.quote1Vi || "";
      const q2En = aboutCfg.quote2En !== undefined ? aboutCfg.quote2En : defAbout.quote2En || "";
      const q2Vi = aboutCfg.quote2Vi !== undefined ? aboutCfg.quote2Vi : defAbout.quote2Vi || "";
      const cta1En = aboutCfg.ctaPrimaryEn !== undefined ? aboutCfg.ctaPrimaryEn : defAbout.ctaPrimaryEn || "Let's get to know each other";
      const cta1Vi = aboutCfg.ctaPrimaryVi !== undefined ? aboutCfg.ctaPrimaryVi : defAbout.ctaPrimaryVi || "Cùng trò chuyện";
      const cta2En = aboutCfg.ctaHomeSecondaryEn !== undefined ? aboutCfg.ctaHomeSecondaryEn : defAbout.ctaHomeSecondaryEn || "Our approach";
      const cta2Vi = aboutCfg.ctaHomeSecondaryVi !== undefined ? aboutCfg.ctaHomeSecondaryVi : defAbout.ctaHomeSecondaryVi || "Tìm hiểu thêm";

      const showBody1 = aboutCfg.homeShowBody1 !== false && Boolean(b1En || b1Vi);
      const showBody2 = aboutCfg.homeShowBody2 !== false && Boolean(b2En || b2Vi);
      const showQuotes = aboutCfg.homeShowQuotes === true && Boolean(q1En || q1Vi || q2En || q2Vi);
      const hasEb = Boolean(ebEn || ebVi);
      const hasCta1 = Boolean(cta1En || cta1Vi);
      const hasCta2 = Boolean(cta2En || cta2Vi);

      copyCol.innerHTML = `
        ${hasEb ? `<span class="eyebrow" data-en="${escHtml(ebEn)}" data-vi="${escHtml(ebVi)}">${escHtml(lang === "vi" ? ebVi : ebEn)}</span>` : ""}
        <h2 data-en="${escHtml(titleEn)}" data-vi="${escHtml(titleVi)}">${escHtml(lang === "vi" ? titleVi : titleEn)}</h2>
        ${
          showBody1
            ? `<div class="rich-copy" style="margin:0 0 16px" data-rich="1" data-en="${escHtml(b1En)}" data-vi="${escHtml(b1Vi)}">${sanitizeRichHtml(lang === "vi" ? b1Vi : b1En)}</div>`
            : ""
        }
        ${
          showBody2
            ? `<div class="muted rich-copy" style="margin:0 0 16px" data-rich="1" data-en="${escHtml(b2En)}" data-vi="${escHtml(b2Vi)}">${sanitizeRichHtml(lang === "vi" ? b2Vi : b2En)}</div>`
            : ""
        }
        ${
          showQuotes
            ? `<div class="about-home-quotes">
                ${
                  q1En || q1Vi
                    ? `<blockquote class="about-quote rich-copy" data-rich="1" data-en="${escHtml(q1En)}" data-vi="${escHtml(q1Vi)}">${sanitizeRichHtml(lang === "vi" ? q1Vi : q1En)}</blockquote>`
                    : ""
                }
                ${
                  q2En || q2Vi
                    ? `<blockquote class="about-quote rich-copy" data-rich="1" data-en="${escHtml(q2En)}" data-vi="${escHtml(q2Vi)}">${sanitizeRichHtml(lang === "vi" ? q2Vi : q2En)}</blockquote>`
                    : ""
                }
              </div>`
            : ""
        }
        ${
          hasCta1 || hasCta2
            ? `<div class="about-actions" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px">
                ${hasCta1 ? `<a href="/contact/" class="btn" data-en="${escHtml(cta1En)}" data-vi="${escHtml(cta1Vi)}">${escHtml(lang === "vi" ? cta1Vi : cta1En)}</a>` : ""}
                ${hasCta2 ? `<a href="/about-us/" class="btn light" data-en="${escHtml(cta2En)}" data-vi="${escHtml(cta2Vi)}">${escHtml(lang === "vi" ? cta2Vi : cta2En)}</a>` : ""}
              </div>`
            : ""
        }`;
    }
    applyAboutSectionStyle(homeAboutSec, aboutCfg, { isHome: true });
  }

  const hc = CFG.homeCopy || {};
  const heroContent = document.querySelector("#home .hero-content");
  if (heroContent) {
    const eb = heroContent.querySelector(".eyebrow");
    const heroTitle = heroContent.querySelector(".hero-title, h1:not(.eyebrow)");
    const p = heroContent.querySelector("p.hero-desc, p");
    if (eb) {
      eb.setAttribute("data-multiline", "1");
      if (hc.heroEyebrowEn !== undefined) eb.setAttribute("data-en", hc.heroEyebrowEn);
      if (hc.heroEyebrowVi !== undefined) eb.setAttribute("data-vi", hc.heroEyebrowVi);
    }
    if (heroTitle) {
      heroTitle.setAttribute("data-multiline", "1");
      if (hc.heroTitleEn !== undefined) heroTitle.setAttribute("data-en", hc.heroTitleEn);
      if (hc.heroTitleVi !== undefined) heroTitle.setAttribute("data-vi", hc.heroTitleVi);
    }
    if (p) {
      p.setAttribute("data-rich", "1");
      if (hc.heroDescEn !== undefined) p.setAttribute("data-en", hc.heroDescEn);
      if (hc.heroDescVi !== undefined) p.setAttribute("data-vi", hc.heroDescVi);
    }
  }
  const homeBanner = document.querySelector("#main .banner");
  if (homeBanner) {
    const eb = homeBanner.querySelector(".eyebrow");
    const h2 = homeBanner.querySelector("h2");
    const p = homeBanner.querySelector("p");
    if (eb) {
      if (hc.bannerEyebrowEn) eb.setAttribute("data-en", hc.bannerEyebrowEn);
      if (hc.bannerEyebrowVi) eb.setAttribute("data-vi", hc.bannerEyebrowVi);
    }
    if (h2) {
      if (hc.bannerTitleEn) h2.setAttribute("data-en", hc.bannerTitleEn);
      if (hc.bannerTitleVi) h2.setAttribute("data-vi", hc.bannerTitleVi);
    }
    if (p) {
      p.setAttribute("data-rich", "1");
      if (hc.bannerDescEn) p.setAttribute("data-en", hc.bannerDescEn);
      if (hc.bannerDescVi) p.setAttribute("data-vi", hc.bannerDescVi);
    }
  }

  applyHomeStyle();
  bindHeroSlider();
  bindFeaturedSlider();
  bindPortfolioControls();
  renderHomeVideography();
  renderTestimonialsGrid("home-testimonials-grid");
  renderContactChannels("home-contact-channels");
  if ($("home-contact-form-wrap")) {
    $("home-contact-form-wrap").innerHTML = contactFormHtml();
    bindContactForm();
  }
  const igSection = document.createElement("section");
  igSection.id = "home-instagram";
  igSection.className = "ig-band";
  igSection.setAttribute("aria-label", "Instagram posts");
  $("main").append(igSection);
}

function renderPortfolioOverview() {
  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="PORTFOLIO" data-vi="BỘ SƯU TẬP">PORTFOLIO</span>
        <h2 data-en="Selected wedding stories &amp; films." data-vi="Những câu chuyện ảnh &amp; phim cưới chọn lọc.">Selected wedding stories &amp; films.</h2>
        <p class="muted" data-en="Choose Photography or Videography below to explore each dedicated collection." data-vi="Chọn Nhiếp ảnh hoặc Phim cưới bên dưới để xem từng bộ sưu tập riêng biệt.">Choose Photography or Videography below to explore each dedicated collection.</p>
      </div>
      <div class="portfolio-choices">
        <a class="portfolio-choice" href="/portfolio/photography/">
          <div>
            <span class="eyebrow">01</span>
            <h3 data-en="Photography" data-vi="Nhiếp ảnh">Photography</h3>
            <p class="muted" data-en="Wedding Day, Pre-Wedding &amp; Elopement, Couple, Engagement &amp; Proposal, Ao Dai, and 35mm Analog Film stories." data-vi="Bộ ảnh Ngày cưới, Pre-Wedding &amp; Elopement, Cặp đôi, Đính hôn &amp; Cầu hôn, Áo dài và Analog Film.">Wedding Day, Pre-Wedding &amp; Elopement, Couple, Engagement &amp; Proposal, Ao Dai, and 35mm Analog Film stories.</p>
          </div>
          ${pictureMarkup("david-thao-melia-ho-tram-071", "Photography")}
        </a>
        <a class="portfolio-choice" href="/portfolio/videography/">
          <div>
            <span class="eyebrow">02</span>
            <h3 data-en="Videography" data-vi="Phim cưới">Videography</h3>
            <p class="muted" data-en="Documentary wedding films focused on real voices, vows, and unscripted movement." data-vi="Phim cưới phóng sự tập trung vào giọng nói thật, lời hẹn ước và chuyển động tự nhiên.">Documentary wedding films focused on real voices, vows, and unscripted movement.</p>
          </div>
          ${pictureMarkup("anh-tran-elopement-lieng-chi-nha-21", "Videography")}
        </a>
      </div>
    </section>
    <section class="banner">
      <span class="eyebrow" data-en="READY TO BEGIN?" data-vi="SẴN SÀNG BẮT ĐẦU?">READY TO BEGIN?</span>
      <h2 data-en="You live it. I'll remember it." data-vi="Hãy cứ yêu. Tôi sẽ lưu giữ.">You live it. I'll remember it.</h2>
      <p data-en="Tell us about your date and location to receive full sample galleries." data-vi="Hãy chia sẻ ngày dự kiến và địa điểm để chúng tôi gửi thêm các bộ ảnh đầy đủ.">Tell us about your date and location to receive full sample galleries.</p>
      <a class="btn light" href="/contact/" data-en="Inquire now" data-vi="Liên hệ tư vấn">Inquire now</a>
    </section>`;
}

function renderPhotographyPage() {
  $("main").innerHTML = `
    <section id="stories" class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="DOCUMENTARY PHOTOGRAPHY" data-vi="NHIẾP ẢNH PHÓNG SỰ">DOCUMENTARY PHOTOGRAPHY</span>
        <h2 data-en="Photography" data-vi="Nhiếp ảnh">Photography</h2>
        <p class="muted" data-en="Curated wedding day, couple, engagement &amp; surprise proposal, Ao Dai, pre-wedding &amp; elopement, and 35mm analog film galleries told with honesty." data-vi="Những bộ ảnh phóng sự ngày cưới, cặp đôi, đính hôn &amp; cầu hôn, áo dài, pre-wedding &amp; elopement và analog film đầy cảm xúc.">Curated wedding day, couple, engagement &amp; surprise proposal, Ao Dai, pre-wedding &amp; elopement, and 35mm analog film galleries told with honesty.</p>
      </div>
      <div class="filters" id="filters" role="group" aria-label="Photography categories">
        <button type="button" class="filter" data-filter="all" aria-pressed="false" data-en="All" data-vi="Tất cả">All</button>
        <button type="button" class="filter" data-filter="couple" aria-pressed="false" data-en="Couple &amp; Proposal" data-vi="Cặp đôi &amp; Cầu hôn">Couple &amp; Proposal</button>
        <button type="button" class="filter" data-filter="wedding" aria-pressed="false" data-en="Wedding Day" data-vi="Ngày cưới">Wedding Day</button>
        <button type="button" class="filter" data-filter="pre" aria-pressed="false" data-en="Pre-Wedding &amp; Elopement" data-vi="Pre-Wedding &amp; Elopement">Pre-Wedding &amp; Elopement</button>
        <button type="button" class="filter" data-filter="film" aria-pressed="false" data-en="Analog Film" data-vi="Analog Film">Analog Film</button>
      </div>
      <div class="stories" id="storygrid"></div>
    </section>
    <section class="banner">
      <span class="eyebrow" data-en="PHOTOGRAPHY INQUIRIES" data-vi="ĐẶT LỊCH CHỤP ẢNH">PHOTOGRAPHY INQUIRIES</span>
      <h2 data-en="Tell us about your wedding day." data-vi="Chia sẻ với chúng tôi về ngày vui của bạn.">Tell us about your wedding day.</h2>
      <p data-en="Reach out with your date and location to receive full client galleries and package details." data-vi="Gửi ngày dự kiến và địa điểm để nhận thêm các bộ ảnh đầy đủ và tư vấn gói chụp phù hợp.">Reach out with your date and location to receive full client galleries and package details.</p>
      <a class="btn light" href="/contact/" data-en="Inquire now" data-vi="Liên hệ tư vấn">Inquire now</a>
    </section>`;
  const category = currentRoute.searchParams.get("category");
  filter = ["all", "couple", "wedding", "pre", "film"].includes(category) ? category : "all";
  bindPortfolioControls();
}

function parseAspectRatio(aspectStr) {
  if (!aspectStr) return 1.5;
  const parts = String(aspectStr)
    .split("/")
    .map((n) => parseFloat(n.trim()));
  if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) return parts[0] / parts[1];
  return 1.5;
}

function getMasonryColumnCount() {
  return window.innerWidth >= 1024 ? 3 : 2;
}

function buildStoryGalleryItems(story, photos) {
  return photos.map((p, idx) => ({
    photo: p.photo,
    photoId: p.id || `${story.slug}-${idx + 1}`,
    storySlug: story.slug,
    mono: Boolean(p.mono || story.mono),
    cat: "",
    titleEn: story.en,
    titleVi: story.vi,
    descEn: "",
    descVi: "",
  }));
}

function getStorySets(story) {
  const raw = Array.isArray(story && story.sets) ? story.sets : [];
  const sets = raw.length ? raw : [{ id: "highlights", en: "Highlights", vi: "Highlights" }];
  return [{ id: "all", en: "All", vi: "Tất cả" }, ...sets];
}

function renderStoryPage() {
  const list = CFG.stories || [];
  const rawId = currentRoute.searchParams.get("id");
  const slugAliases = {
    "saigon-ao-dai-couple": "ben-lily-saigon",
    "pre-wedding-vietnam": "binh-ha-dalat",
    "wedding-day-saigon": "phong-thanh-saigon",
  };
  const idParam = slugAliases[rawId] || rawId;
  const story = list.find((s) => s.slug === idParam) || list[0];
  if (!story) return;

  const sets = getStorySets(story);
  const defaultSetId = sets[0].id;
  if (activeStorySlug !== story.slug || !sets.some((s) => s.id === activeStorySet)) {
    activeStorySet = defaultSetId;
    storyShowOnlyFavs = false;
  }
  activeStorySlug = story.slug;
  filter = story.cat;
  document.title = `${story[lang] || story.en} — SINX PHOTO`;

  const coverDate = lang === "vi" ? story.dateVi || story.metaVi : story.dateEn || story.metaEn;
  const setTabsHtml = sets
    .map(
      (s) =>
        `<button type="button" class="px-set-btn${activeStorySet === s.id ? " active" : ""}" data-set="${escHtml(s.id)}">${escHtml(
          lang === "vi" ? s.vi : s.en,
        )}</button>`,
    )
    .join("");
  const setsClass = sets.length > 2 ? "px-sets is-multi" : "px-sets";

  $("main").innerHTML = `
    <section id="px-cover" class="px-cover">
      <div class="px-cover-bg">
        ${pictureMarkup(story.img, story[lang], { sizes: "100vw", eager: true, priority: true, mono: Boolean(story.mono) })}
      </div>
      <div class="px-cover-center">
        <span class="px-cover-eyebrow">${escHtml(lang === "vi" ? story.labelVi : story.labelEn)}</span>
        <h1 class="px-cover-title" id="story-heading">${escHtml(story[lang])}</h1>
        <p class="px-cover-date" id="story-meta">${escHtml(coverDate || "")}</p>
        <div class="px-cover-summary rich-copy" id="story-summary">${sanitizeRichHtml(story[lang === "vi" ? "dv" : "de"])}</div>
        <button type="button" class="px-cover-cta" id="px-view-gallery">
          <span>${lang === "vi" ? "Xem bộ ảnh" : "View Gallery"}</span>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>
      <div class="px-cover-foot">
        <button type="button" class="px-cover-back" id="story-back">${lang === "vi" ? "← Quay lại Nhiếp ảnh" : "← Back to Photography"}</button>
        <span class="px-cover-credit">SINX PHOTO · SAIGON</span>
      </div>
    </section>

    <div class="px-bar" id="px-bar">
      <div class="px-bar-inner">
        <div class="px-bar-left">
          <span class="px-bar-title" title="${escHtml(story[lang])}">${escHtml(story[lang].includes(" | ") ? story[lang].split(" | ").pop().trim() : story[lang])}</span>
          <div class="${setsClass}" id="px-sets" role="tablist" aria-label="Gallery sets">${setTabsHtml}</div>
        </div>
        <div class="px-actions">
          <button type="button" class="px-action-btn" id="px-fav-filter" aria-pressed="${String(storyShowOnlyFavs)}" aria-label="Favorites">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span id="px-fav-count">0</span>
            <span class="px-action-label">${lang === "vi" ? "Đã thích" : "Favorites"}</span>
          </button>
          <button type="button" class="px-action-btn" id="px-slideshow" aria-label="Slideshow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
            <span class="px-action-label">${lang === "vi" ? "Trình chiếu" : "Slideshow"}</span>
          </button>
          <button type="button" class="px-action-btn" id="px-share" aria-label="Share gallery">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span class="px-action-label">${lang === "vi" ? "Chia sẻ" : "Share"}</span>
          </button>
        </div>
      </div>
    </div>

    <section class="px-gallery-wrap" id="px-gallery-anchor">
      <div id="story-gallery"></div>
      <div class="px-back-top-wrap">
        <button type="button" class="px-back-top" id="px-back-top">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 19V5" />
            <path d="M6 11l6-6 6 6" />
          </svg>
          <span>Back to top</span>
        </button>
      </div>
    </section>`;

  $("story-back").onclick = () => navigateTo(pageUrl("/portfolio/photography/", { category: story.cat }));
  $("px-view-gallery").onclick = () => {
    const anchor = $("px-bar") || $("px-gallery-anchor");
    if (anchor) {
      const y = anchor.getBoundingClientRect().top + window.scrollY - masthead.offsetHeight + 2;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }
  };

  $("px-sets").onclick = (e) => {
    const btn = e.target.closest("[data-set]");
    if (!btn) return;
    activeStorySet = btn.dataset.set;
    storyShowOnlyFavs = false;
    $("px-sets")
      .querySelectorAll(".px-set-btn")
      .forEach((b) => b.classList.toggle("active", b.dataset.set === activeStorySet));
    renderStoryGallery(story);
  };

  $("px-fav-filter").onclick = () => {
    storyShowOnlyFavs = !storyShowOnlyFavs;
    renderStoryGallery(story);
  };

  $("px-slideshow").onclick = () => {
    const photos = getVisibleStoryPhotos(story);
    const listToPlay = photos.length ? photos : story.photos || [];
    if (!listToPlay.length) return;
    galleryItems = buildStoryGalleryItems(story, listToPlay);
    galleryIndex = 0;
    showGallery();
    openGalleryDialog(true);
  };

  $("px-share").onclick = async () => {
    const shareUrl = `${(CFG.brand && CFG.brand.domain) || location.origin}${lang === "vi" ? "/vi" : ""}/portfolio/${encodeURIComponent(story.slug)}/`;
    const shareTitle = `${story[lang]} — SINX PHOTO`;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(lang === "vi" ? "Đã sao chép liên kết bộ ảnh!" : "Gallery link copied!");
    } catch {
      showToast(shareUrl);
    }
  };

  if ($("px-back-top")) {
    $("px-back-top").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (story._summary) {
    const galEl = $("story-gallery");
    if (galEl) {
      galEl.innerHTML = `<p class="muted" style="text-align:center;padding:48px 0">${
        lang === "vi" ? "Đang tải bộ ảnh..." : "Loading gallery..."
      }</p>`;
    }
    ensureStoryLoaded(story.slug).then((loaded) => {
      if (loaded && currentRoute.pathname === "/portfolio/story/" && activeStorySlug === loaded.slug) {
        renderStoryPage();
      }
    });
  } else {
    renderStoryGallery(story);
  }
  syncMasthead();
}

function getVisibleStoryPhotos(story) {
  const all = story.photos || [];
  const favs = getStoryFavorites(story.slug);
  return all.filter((p, idx) => {
    const pid = p.id || `${story.slug}-${idx + 1}`;
    const setOk =
      activeStorySet === "all" ||
      p.set === activeStorySet ||
      (activeStorySet === "highlights" && Boolean(p.highlight)) ||
      (Array.isArray(p.sets) && p.sets.includes(activeStorySet));
    const favOk = !storyShowOnlyFavs || favs.includes(pid);
    return setOk && favOk;
  });
}

function renderStoryGallery(story) {
  const wrap = $("story-gallery");
  if (!wrap) return;

  const favs = getStoryFavorites(story.slug);
  const favBtn = $("px-fav-filter");
  const favCount = $("px-fav-count");
  if (favCount) favCount.textContent = String(favs.length);
  if (favBtn) {
    favBtn.setAttribute("aria-pressed", String(storyShowOnlyFavs));
    favBtn.classList.toggle("has-favs", favs.length > 0);
  }

  const visiblePhotos = getVisibleStoryPhotos(story);
  if (!visiblePhotos.length) {
    wrap.innerHTML = `
      <div class="px-empty">
        <p>${
          storyShowOnlyFavs
            ? lang === "vi"
              ? "Bạn chưa thả tim tấm ảnh nào trong bộ này. Hãy bấm biểu tượng ♥ trên ảnh để lưu lại."
              : "No favorite photos saved yet. Tap the ♥ icon on any photograph to save it here."
            : lang === "vi"
              ? "Chưa có ảnh trong mục này."
              : "No photographs in this set yet."
        }</p>
        <button type="button" class="btn light" id="px-reset-view">${lang === "vi" ? "Xem toàn bộ ảnh" : "Show all photos"}</button>
      </div>`;
    if ($("px-reset-view")) {
      $("px-reset-view").onclick = () => {
        const defaultId = getStorySets(story)[0].id;
        activeStorySet = defaultId;
        storyShowOnlyFavs = false;
        if ($("px-sets")) {
          $("px-sets")
            .querySelectorAll(".px-set-btn")
            .forEach((b) => b.classList.toggle("active", b.dataset.set === defaultId));
        }
        renderStoryGallery(story);
      };
    }
    return;
  }

  const numCols = getMasonryColumnCount();
  lastMasonryCols = numCols;
  const masonry = document.createElement("div");
  masonry.className = "px-masonry";
  const cols = [];
  const colHeights = [];
  for (let c = 0; c < numCols; c++) {
    const colEl = document.createElement("div");
    colEl.className = "px-col";
    cols.push(colEl);
    colHeights.push(0);
    masonry.append(colEl);
  }

  visiblePhotos.forEach((photo, idx) => {
    const pid = photo.id || `${story.slug}-${idx + 1}`;
    const isFav = favs.includes(pid);
    const meta = getPhotoMeta(photo.photo);
    const aspectStyle = photo.aspect ? `--tile-aspect:${photo.aspect};` : "";
    const posStyle = photo.pos ? `--tile-pos:${photo.pos};` : meta.pos ? `--tile-pos:${meta.pos};` : "";
    const imgClass = `px-tile-img${photo.aspect ? " has-aspect" : ""}${photo.mono || story.mono ? " photo-mono" : ""}`;
    const sizes = numCols === 3 ? "(max-width:1023px) 50vw, 33vw" : "50vw";
    const loadingAttr = idx < 4 ? "eager" : "lazy";
    const setObj = photo.set && Array.isArray(story.sets) ? story.sets.find((s) => s && s.id === photo.set) : null;
    const setLabel = setObj ? (lang === "vi" ? setObj.vi || setObj.en : setObj.en || setObj.vi) : "";
    const metaAlt = lang === "vi" ? meta.altVi : meta.altEn;
    const isGenericAlt =
      !metaAlt ||
      /^((img|dsc|dsf|pxl|_?mg|photo|image|sinx)[\s_-]*\d+|sinx photo)$/i.test(metaAlt.trim()) ||
      metaAlt.trim().toLowerCase() === String(story[lang] || "").trim().toLowerCase();
    const computedAlt =
      photo[lang] ||
      (!isGenericAlt && metaAlt && metaAlt.length > 24
        ? metaAlt
        : [story[lang] || story.en, setLabel, "SINX PHOTO"].filter(Boolean).join(" — "));
    const altText = escHtml(computedAlt);
    const pictureHtml = meta.url
      ? `<img class="${imgClass}" src="${escHtml(meta.url)}" alt="${altText}" style="${aspectStyle}${posStyle}" loading="${loadingAttr}" decoding="async" />`
      : meta.format === "jpg"
        ? `<img class="${imgClass}" srcset="${meta.base}-900.jpg 900w, ${meta.base}-1600.jpg 1600w" sizes="${sizes}" src="${meta.base}-1600.jpg" alt="${altText}" style="${aspectStyle}${posStyle}" loading="${loadingAttr}" decoding="async" />`
        : `<picture>
          <source type="image/webp" srcset="${meta.base}-900.webp 900w, ${meta.base}-1600.webp 1600w" sizes="${sizes}" />
          <img
            class="${imgClass}"
            src="${meta.base}-1600.jpg"
            alt="${altText}"
            style="${aspectStyle}${posStyle}"
            loading="${loadingAttr}"
            decoding="async"
          />
        </picture>`;

    const tile = document.createElement("div");
    tile.className = "px-tile";
    tile.innerHTML = `
      <button type="button" class="px-tile-open" aria-label="${altText}">
        ${pictureHtml}
      </button>
      <button type="button" class="px-tile-fav" aria-pressed="${String(isFav)}" aria-label="${isFav ? "Remove favorite" : "Favorite photo"}">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>`;

    tile.querySelector(".px-tile-open").onclick = () => {
      galleryItems = buildStoryGalleryItems(story, visiblePhotos);
      galleryIndex = idx;
      showGallery();
      openGalleryDialog(false);
    };

    tile.querySelector(".px-tile-fav").onclick = (e) => {
      e.stopPropagation();
      const added = toggleStoryFavorite(story.slug, pid);
      renderStoryGallery(story);
      showToast(added ? (lang === "vi" ? "Đã lưu vào ảnh yêu thích ♥" : "Saved to favorites ♥") : lang === "vi" ? "Đã bỏ khỏi ảnh yêu thích" : "Removed from favorites");
    };

    // Place into the shortest column for true left-to-right balanced Pixieset masonry
    let shortest = 0;
    for (let c = 1; c < numCols; c++) {
      if (colHeights[c] < colHeights[shortest]) shortest = c;
    }
    cols[shortest].append(tile);
    const naturalRatio = !photo.aspect && meta.w && meta.h ? meta.w / meta.h : parseAspectRatio(photo.aspect);
    colHeights[shortest] += 1 / (naturalRatio || 1.5);
  });

  wrap.replaceChildren(masonry);
}

const VIDEO_CATEGORIES = [
  { id: "pre-wedding", en: "Pre-Wedding & Elopement Films", vi: "Pre-Wedding & Elopement Films" },
  { id: "documentary", en: "Documentary Wedding Films", vi: "Documentary Wedding Films" },
  { id: "couple", en: "Couple Films", vi: "Couple Films" },
];
let activeVideoCat = "pre-wedding";

function getFilmCategory(film) {
  if (!film) return "documentary";
  if (film.cat === "pre-wedding" || film.cat === "documentary" || film.cat === "couple") return film.cat;
  const hint = `${film.id || ""} ${film.tagEn || ""} ${film.tagVi || ""} ${film.en || ""} ${film.vi || ""}`;
  if (/couple/i.test(hint)) return "couple";
  return /pre[- ]?wed|elopement/i.test(hint) ? "pre-wedding" : "documentary";
}

function openFilmPreview(startIdx, filmList) {
  const films = Array.isArray(filmList) ? filmList : CFG.weddingFilms || [];
  const chosen = films[startIdx];
  const directVideo = chosen && (chosen.youtubeUrl || chosen.vimeoUrl || chosen.mp4Url || chosen.videoUrl);
  if (directVideo) {
    window.open(directVideo, "_blank", "noopener,noreferrer");
    return;
  }
  galleryItems = films.map((f) => ({
    photo: f.photo,
    cat: (lang === "vi" ? f.tagVi : f.tagEn) + " · " + f.duration,
    titleEn: f.en,
    titleVi: f.vi,
    descEn: f.de + " — Contact us to receive the private full-length HD film link.",
    descVi: f.dv + " — Liên hệ với chúng tôi để nhận đường dẫn xem phim HD đầy đủ.",
  }));
  galleryIndex = startIdx;
  showGallery();
  openGalleryDialog();
}

function setVideoCategory(cat, syncUrl = true) {
  activeVideoCat = cat === "documentary" || cat === "couple" ? cat : "pre-wedding";
  const bar = $("video-filters");
  if (bar) {
    bar.querySelectorAll("[data-vcat]").forEach((btn) => {
      const active = btn.dataset.vcat === activeVideoCat;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }
  if (syncUrl && currentRoute.pathname === "/portfolio/videography/") {
    currentRoute.searchParams.set("category", activeVideoCat);
    const nextHref = pageUrl("/portfolio/videography/", { category: activeVideoCat });
    if (isHttp) history.replaceState(null, "", nextHref);
    updateActiveNav();
  }
  renderVideographyList();
}

function mountFilmPlayer(container, film) {
  if (!container || !film) return false;
  const ytId = extractYouTubeId(film.youtubeUrl || film.videoUrl);
  const vmId = extractVimeoId(film.vimeoUrl || film.videoUrl);
  const mp4Src = film.mp4Url ? normalizeMediaUrl(film.mp4Url) : "";
  const title = film[lang] || film.en || film.vi || "SINX PHOTO Film";
  if (ytId) {
    container.classList.add("is-playing");
    container.innerHTML = `<iframe class="film-embed" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(
      ytId,
    )}?autoplay=1&rel=0&modestbranding=1" title="${escHtml(
      title,
    )}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    return true;
  }
  if (vmId) {
    container.classList.add("is-playing");
    container.innerHTML = `<iframe class="film-embed" src="https://player.vimeo.com/video/${encodeURIComponent(
      vmId,
    )}?autoplay=1&title=0&byline=0&portrait=0" title="${escHtml(
      title,
    )}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    return true;
  }
  if (mp4Src) {
    container.classList.add("is-playing");
    container.innerHTML = `<video class="film-embed" controls playsinline autoplay preload="auto"><source src="${escHtml(
      mp4Src,
    )}" type="video/mp4" /></video>`;
    return true;
  }
  return false;
}

function renderVideographyList() {
  const featuredWrap = $("film-featured-wrap");
  const grid = $("film-grid");
  if (!featuredWrap || !grid) return;
  const allFilms = CFG.weddingFilms || [];
  const films = allFilms.filter((f) => getFilmCategory(f) === activeVideoCat);
  if (!films.length) {
    featuredWrap.replaceChildren();
    grid.hidden = false;
    grid.innerHTML = `<p class="muted" style="grid-column:1/-1;text-align:center;padding:36px 0">${
      lang === "vi"
        ? "Chưa có phim nào trong mục này — hãy liên hệ để xem thêm phim riêng tư."
        : "No films published in this collection yet — contact us to request private film links."
    }</p>`;
    return;
  }
  const playIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const activeCatMeta = VIDEO_CATEGORIES.find((c) => c.id === activeVideoCat) || VIDEO_CATEGORIES[0];

  const lead = films[0];
  const leadBadge = lead.duration ? `${activeCatMeta[lang]} · ${lead.duration}` : activeCatMeta[lang];
  const leadTitle = lead[lang] || lead.en || lead.vi || "SINX PHOTO Film";
  const leadDesc = lead[lang === "vi" ? "dv" : "de"] || "";
  const leadDirect = buildDirectEmbedMarkup(lead, leadTitle);

  if (leadDirect) {
    const cardWrap = document.createElement("div");
    cardWrap.className = "film-featured-card";
    cardWrap.innerHTML = `
      <div class="film-featured is-playing">${leadDirect.html}</div>
      <div class="film-featured-meta">
        <span class="eyebrow">${escHtml(leadBadge)}</span>
        <h3>${escHtml(leadTitle)}</h3>
        ${leadDesc ? `<p>${escHtml(leadDesc)}</p>` : ""}
      </div>`;
    featuredWrap.replaceChildren(cardWrap);
  } else {
    const featBox = document.createElement("div");
    featBox.className = "film-featured";
    const featBtn = document.createElement("button");
    featBtn.type = "button";
    featBtn.className = "film-featured";
    featBtn.style.marginBottom = "0";
    featBtn.innerHTML = `
      ${pictureMarkup(lead.photo, leadTitle, { sizes: "(max-width:900px) 100vw, 1280px", eager: true })}
      <div class="film-featured-overlay">
        <span class="film-badge">${escHtml(leadBadge)}</span>
        <span class="film-play-circle" aria-hidden="true">${playIcon}</span>
        <div class="film-featured-copy">
          <span class="eyebrow">${lang === "vi" ? "PHIM NỔI BẬT" : "FEATURED FILM"}</span>
          <h3>${escHtml(leadTitle)}</h3>
          ${leadDesc ? `<p>${escHtml(leadDesc)}</p>` : ""}
        </div>
      </div>`;
    featBtn.onclick = () => {
      if (!mountFilmPlayer(featBox, lead)) openFilmPreview(0, films);
    };
    featBox.append(featBtn);
    featuredWrap.replaceChildren(featBox);
  }

  const rest = films.slice(1);
  if (!rest.length) {
    grid.hidden = true;
    grid.replaceChildren();
    return;
  }
  grid.hidden = false;
  grid.replaceChildren(
    ...rest.map((film, i) => {
      const card = document.createElement("div");
      card.className = "film-card";
      const thumb = document.createElement("div");
      thumb.className = "film-thumb";
      const fTitle = film[lang] || film.en || film.vi || "SINX PHOTO Film";
      const fDesc = film[lang === "vi" ? "dv" : "de"] || "";
      const fDirect = buildDirectEmbedMarkup(film, fTitle);
      if (fDirect) {
        thumb.innerHTML = fDirect.html;
      } else {
        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.style.cssText = "border:0;padding:0;background:none;width:100%;display:block;cursor:pointer;position:relative";
        playBtn.innerHTML = `
          ${pictureMarkup(film.photo, fTitle, { sizes: "(max-width:900px) 100vw, 620px" })}
          <span class="film-play-sm" aria-hidden="true">${playIcon}</span>
          ${film.duration ? `<span class="film-duration">${escHtml(film.duration)}</span>` : ""}`;
        playBtn.onclick = () => {
          if (!mountFilmPlayer(thumb, film)) openFilmPreview(i + 1, films);
        };
        thumb.append(playBtn);
      }
      const metaHtml = document.createElement("div");
      metaHtml.innerHTML = `
        <span class="eyebrow">${escHtml(activeCatMeta[lang])}</span>
        <h3>${escHtml(fTitle)}</h3>
        ${fDesc ? `<p>${escHtml(fDesc)}</p>` : ""}`;
      card.append(thumb, metaHtml);
      return card;
    }),
  );
}

function renderVideographyPage() {
  const reqCat = (currentRoute.searchParams.get("category") || "").toLowerCase();
  activeVideoCat = reqCat === "documentary" || reqCat === "couple" ? reqCat : "pre-wedding";
  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="VIDEOGRAPHY · VIETNAM WEDDING FILMS" data-vi="VIDEOGRAPHY · QUAY PHIM PHÓNG SỰ CƯỚI">VIDEOGRAPHY · VIETNAM WEDDING FILMS</span>
        <h1 data-en="Documentary Wedding Films" data-vi="Phim Phóng Sự Cưới">Documentary Wedding Films</h1>
        <p class="muted" data-en="Story-led documentary wedding, elopement, pre-wedding, and couple films in Saigon (Ho Chi Minh City), Da Nang, Da Lat, Hoi An, and Phu Quoc — built around real voices, quiet vows, and natural movement." data-vi="Những thước phim phóng sự cưới, elopement, pre-wedding và couple tự nhiên tại Sài Gòn (TP.HCM), Đà Nẵng, Đà Lạt, Hội An và Phú Quốc — lưu giữ giọng nói thật, lời thề nguyện và nhịp cảm xúc nguyên bản.">Story-led documentary wedding, elopement, pre-wedding, and couple films in Saigon (Ho Chi Minh City), Da Nang, Da Lat, Hoi An, and Phu Quoc — built around real voices, quiet vows, and natural movement.</p>
      </div>
      <div class="filters" id="video-filters" role="tablist" aria-label="Videography categories">
        ${VIDEO_CATEGORIES.map(
          (c) =>
            `<button type="button" role="tab" data-vcat="${c.id}" aria-selected="${c.id === activeVideoCat}" class="filter${c.id === activeVideoCat ? " active" : ""}">${escHtml(c[lang])}</button>`,
        ).join("")}
      </div>
      <div id="film-featured-wrap"></div>
      <div class="film-grid" id="film-grid"></div>
    </section>
    <section class="services">
      <div class="section">
        <div class="page-lead">
          <span class="eyebrow" data-en="HOW WE FILM · PHOTO + VIDEO" data-vi="PHONG CÁCH PHIM PHÓNG SỰ">HOW WE FILM · PHOTO + VIDEO</span>
          <h2 data-en="Honest sound, calm presence, one unified team." data-vi="Âm thanh thật, hiện diện tinh tế, đồng bộ Chụp &amp; Quay.">Honest sound, calm presence, one unified team.</h2>
          <p class="muted" data-en="Whether you are hosting a traditional Vietnamese tea ceremony and Saigon hotel banquet or a destination beach wedding in Da Nang or Phu Quoc, our films feel like living through the day again." data-vi="Dù là lễ gia tiên ấm cúng và tiệc cưới tại Sài Gòn hay đám cưới điểm đến bên biển Đà Nẵng, Phú Quốc, mỗi thước phim đều giúp hai bạn sống lại trọn vẹn cảm xúc ngày cưới.">Whether you are hosting a traditional Vietnamese tea ceremony and Saigon hotel banquet or a destination beach wedding in Da Nang or Phu Quoc, our films feel like living through the day again.</p>
        </div>
        <div class="services-grid three-col">
          <article class="service">
            <span class="eyebrow">01</span>
            <h3 data-en="Unified Photo &amp; Film Team" data-vi="Ekip Chụp &amp; Quay Đồng Bộ">Unified Photo &amp; Film Team</h3>
            <p data-en="Booking photography and wedding videography together with SINX PHOTO means one cohesive color palette, quiet choreography, and zero photographers and videographers crowding your aisle or stepping into each other’s frames." data-vi="Đặt combo Chụp ảnh &amp; Quay phim phóng sự cùng SINX PHOTO giúp đồng nhất màu sắc, nhịp kể chuyện tinh tế và tuyệt đối không che góc máy hay làm gián đoạn cảm xúc buổi lễ.">Booking photography and wedding videography together with SINX PHOTO means one cohesive color palette, quiet choreography, and zero photographers and videographers crowding your aisle or stepping into each other’s frames.</p>
            <ul class="service-list">
              <li data-en="Single bilingual EN / VI point of contact" data-vi="Một đầu mối tư vấn song ngữ Anh – Việt">Single bilingual EN / VI point of contact</li>
              <li data-en="Seamless timing across tea ceremony &amp; reception" data-vi="Phối hợp mượt mà từ Lễ Gia Tiên đến tiệc tối">Seamless timing across tea ceremony &amp; reception</li>
              <li data-en="Better value with combined Photo + Film packages" data-vi="Tối ưu chi phí với gói Combo Chụp + Quay minh bạch">Better value with combined Photo + Film packages</li>
            </ul>
          </article>
          <article class="service">
            <span class="eyebrow">02</span>
            <h3 data-en="Real Voices &amp; Natural Audio" data-vi="Giọng Nói Thật &amp; Lời Thề Nguyện">Real Voices &amp; Natural Audio</h3>
            <p data-en="Instead of generic music montages, we weave discreet lapel and room audio into your film—capturing parents’ tea-ceremony blessings, private handwritten vows, and heartfelt reception speeches cleanly." data-vi="Thay vì chỉ ghép nhạc nền rập khuôn, chúng tôi thu âm trực tiếp lời chúc phúc của cha mẹ, lời thề nguyện riêng tư và bài phát biểu trong tiệc để giọng nói thân thương còn mãi.">Instead of generic music montages, we weave discreet lapel and room audio into your film—capturing parents’ tea-ceremony blessings, private handwritten vows, and heartfelt reception speeches cleanly.</p>
            <ul class="service-list">
              <li data-en="Clean multi-track vow &amp; speech recording" data-vi="Thu âm đa kênh rõ nét cho lời thề &amp; phát biểu">Clean multi-track vow &amp; speech recording</li>
              <li data-en="Ambient room emotion &amp; candid laughter" data-vi="Giữ trọn tiếng cười và không khí thật của bữa tiệc">Ambient room emotion &amp; candid laughter</li>
              <li data-en="Licensed editorial music tailored to your mood" data-vi="Âm nhạc bản quyền chọn lọc theo đúng nhịp cảm xúc">Licensed editorial music tailored to your mood</li>
            </ul>
          </article>
          <article class="service">
            <span class="eyebrow">03</span>
            <h3 data-en="Highlight Film, SDE &amp; Full Speeches" data-vi="Phim Highlight, SDE &amp; Bản Full Phát Biểu">Highlight Film, SDE &amp; Full Speeches</h3>
            <p data-en="Choose deliverables that fit how you want to relive and share your wedding—from a signature 5–8 minute documentary film to an on-site Same Day Edit screened at dinner and full ceremony speeches." data-vi="Linh hoạt lựa chọn sản phẩm bàn giao phù hợp — từ phim phóng sự chính dài 5–8 phút, dựng nhanh SDE chiếu ngay tối tiệc cho đến bản lưu trữ đầy đủ nghi lễ và bài phát biểu.">Choose deliverables that fit how you want to relive and share your wedding—from a signature 5–8 minute documentary film to an on-site Same Day Edit screened at dinner and full ceremony speeches.</p>
            <ul class="service-list">
              <li data-en="5–8 min signature documentary highlight film (4K)" data-vi="Phim phóng sự cưới highlight 5–8 phút chuẩn 4K">5–8 min signature documentary highlight film (4K)</li>
              <li data-en="Optional Same Day Edit (SDE) for evening reception" data-vi="Tùy chọn dựng nóng SDE chiếu ngay trong tiệc tối">Optional Same Day Edit (SDE) for evening reception</li>
              <li data-en="Optional full ceremony &amp; speeches archival edit" data-vi="Tùy chọn bản lưu trữ đầy đủ nghi lễ &amp; phát biểu">Optional full ceremony &amp; speeches archival edit</li>
            </ul>
          </article>
        </div>
        <p class="pricing-note" data-en="Based in Ho Chi Minh City (Saigon) and filming weddings &amp; elopements across Da Nang, Hoi An, Da Lat, Phu Quoc, Ha Long, and worldwide — always with transparent upfront quotes and zero hidden travel fees." data-vi="Hoạt động tại TP.HCM (Sài Gòn) và nhận quay phim phóng sự cưới, elopement tại Đà Nẵng, Hội An, Đà Lạt, Phú Quốc, Hạ Long và quốc tế — luôn báo giá trọn gói minh bạch, không phí ẩn.">Based in Ho Chi Minh City (Saigon) and filming weddings &amp; elopements across Da Nang, Hoi An, Da Lat, Phu Quoc, Ha Long, and worldwide — always with transparent upfront quotes and zero hidden travel fees.</p>
      </div>
    </section>
    <section class="banner">
      <span class="eyebrow" data-en="PRIVATE WEDDING FILMS &amp; PHOTO + FILM COMBOS" data-vi="XEM PHIM MẪU RIÊNG TƯ &amp; COMBO CHỤP QUAY">PRIVATE WEDDING FILMS &amp; PHOTO + FILM COMBOS</span>
      <h2 data-en="Moving memories, honest sound." data-vi="Ký ức chuyển động, âm thanh chân thật.">Moving memories, honest sound.</h2>
      <p data-en="Share your wedding date and venue in Saigon, Da Nang, Da Lat, or Phu Quoc to receive private links to our full-length documentary wedding films and Photo + Video quotes." data-vi="Hãy nhắn ngày cưới và địa điểm tại Sài Gòn, Đà Nẵng, Đà Lạt hay Phú Quốc để nhận đường dẫn xem trọn bộ phim phóng sự cưới đầy đủ cùng báo giá combo Chụp + Quay.">Share your wedding date and venue in Saigon, Da Nang, Da Lat, or Phu Quoc to receive private links to our full-length documentary wedding films and Photo + Video quotes.</p>
      <a class="btn light" href="/contact/?service=Videography" data-en="Request sample films &amp; quote" data-vi="Xem phim mẫu &amp; nhận báo giá">Request sample films &amp; quote</a>
    </section>`;
  const bar = $("video-filters");
  if (bar) {
    bar.onclick = (e) => {
      const btn = e.target.closest("[data-vcat]");
      if (!btn) return;
      setVideoCategory(btn.dataset.vcat, true);
    };
  }
  renderVideographyList();
}

/* ==========================================================================
   Client Gallery Page (Access Code + Favorites + Download + Submit Selection)
   ========================================================================== */

function findClientGallery(code) {
  const clean = String(code || "")
    .trim()
    .toUpperCase();
  return (CFG.clientGalleries || []).find((g) => g.code.toUpperCase() === clean) || null;
}

function safeHttpUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {}
  return "";
}

function toDirectDriveDownloadUrl(raw) {
  const clean = safeHttpUrl(raw);
  if (!clean) return "";
  if (/drive\.google\.com\/drive\/.*folders\//i.test(clean)) return clean;
  const mFile = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  let fileId = (mFile && mFile[1]) || "";
  if (!fileId && /drive\.google\.com\/(?:open|uc)\b/i.test(clean)) {
    try {
      const idParam = new URL(clean).searchParams.get("id") || "";
      if (/^[a-zA-Z0-9_-]+$/.test(idParam)) fileId = idParam;
    } catch {}
  }
  if (fileId) {
    return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
  }
  return clean;
}

function resolveClientDriveLinks(gallery) {
  let zipRaw = String((gallery && gallery.downloadZipUrl) || "").trim();
  let folderRaw = String((gallery && gallery.folderUrl) || "").trim();
  const legacy = String((gallery && gallery.downloadAllUrl) || "").trim();
  if (!zipRaw && !folderRaw && legacy) {
    if (/\/file\/d\/|[?&]id=|\.zip(\?|$)/i.test(legacy) && !/\/folders\//i.test(legacy)) {
      zipRaw = legacy;
    } else {
      folderRaw = legacy;
    }
  }
  return {
    zipUrl: toDirectDriveDownloadUrl(zipRaw),
    folderUrl: safeHttpUrl(folderRaw),
  };
}

function renderClientPage() {
  const urlCode = currentRoute.searchParams.get("code");
  if (urlCode) activeClientCode = urlCode.trim().toUpperCase();
  const gallery = activeClientCode ? findClientGallery(activeClientCode) : null;

  if (!gallery) {
    $("main").innerHTML = `
      <section class="section">
        <div class="client-gate">
          <span class="eyebrow">${lang === "vi" ? "THƯ VIỆN ẢNH RIÊNG TƯ" : "PRIVATE CLIENT ACCESS"}</span>
          <h2>${lang === "vi" ? "Nhận & Tải Ảnh Của Bạn" : "Client Gallery"}</h2>
          <p class="muted">${
            lang === "vi"
              ? "Nhập mã album do SINX PHOTO cung cấp để mở thiệp bàn giao và tải trọn bộ ảnh gốc độ phân giải cao."
              : "Enter the private access code provided by SINX PHOTO to open your delivery card and download your high-resolution gallery."
          }</p>
          <form id="client-code-form" class="client-code-form">
            <input id="client-code-input" type="text" autocomplete="off" required placeholder="${
              lang === "vi" ? "Nhập mã album (VD: SINX2026)" : "Access code (e.g., SINX2026)"
            }" aria-label="Gallery access code" />
            <button type="submit" class="btn">${lang === "vi" ? "Mở Album" : "Open Gallery"}</button>
          </form>
          <p id="client-error" class="client-error" role="alert"></p>
          <div class="client-sample-hint">
            <span>${lang === "vi" ? "Bạn là khách hàng mới đang xem thử trải nghiệm?" : "Previewing how we deliver photos to our couples?"}</span><br />
            <button type="button" class="client-sample-btn" id="open-sample-gallery">${
              lang === "vi" ? "Mở thử Album mẫu (Mã: SINX2026)" : "Try Sample Gallery (Code: SINX2026)"
            }</button>
          </div>
        </div>
      </section>`;

    $("client-code-form").onsubmit = (e) => {
      e.preventDefault();
      const code = $("client-code-input").value.trim().toUpperCase();
      const found = findClientGallery(code);
      if (!found) {
        $("client-error").textContent =
          lang === "vi"
            ? "Không tìm thấy album với mã này. Hãy kiểm tra lại hoặc thử mã mẫu SINX2026."
            : "No gallery matched that code. Please double-check or try sample code SINX2026.";
        return;
      }
      activeClientCode = found.code;
      try {
        sessionStorage.setItem("sinx-client-code", found.code);
      } catch {}
      renderClientPage();
    };

    $("open-sample-gallery").onclick = () => {
      activeClientCode = "SINX2026";
      try {
        sessionStorage.setItem("sinx-client-code", "SINX2026");
      } catch {}
      renderClientPage();
    };
    return;
  }

  const links = resolveClientDriveLinks(gallery);
  const photos = Array.isArray(gallery.photos) ? gallery.photos : [];
  const noteText = escHtml(lang === "vi" ? gallery.noteVi || gallery.noteEn || "" : gallery.noteEn || gallery.noteVi || "").replace(/\r?\n/g, "<br>");
  const titleText = lang === "vi" ? gallery.titleVi || gallery.titleEn || "" : gallery.titleEn || gallery.titleVi || "";
  const dateText = lang === "vi" ? gallery.dateVi || gallery.dateEn || "" : gallery.dateEn || gallery.dateVi || "";
  const dlIcon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>`;
  const folderIcon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-4 4-2-2-7 7"/></svg>`;

  // Minimalist Delivery Card mode when no preview grid photos are uploaded
  if (!photos.length) {
    const coverKey = gallery.cover || "saigon-blossoms";
    const zipBtnHtml = links.zipUrl
      ? `<a class="btn client-dl-btn" href="${escHtml(links.zipUrl)}" target="_blank" rel="noopener noreferrer">${dlIcon}<span>${
          lang === "vi" ? "Tải trọn bộ ảnh (.zip)" : "Download Full Album (.zip)"
        }</span></a>`
      : "";
    const folderBtnHtml = links.folderUrl
      ? `<a class="btn ${links.zipUrl ? "light" : ""} client-dl-btn" href="${escHtml(links.folderUrl)}" target="_blank" rel="noopener noreferrer">${folderIcon}<span>${
          lang === "vi" ? "Xem & tải ảnh trên điện thoại" : "View & Save Photos (Mobile)"
        }</span></a>`
      : "";
    const hasAnyLink = Boolean(links.zipUrl || links.folderUrl);
    const dualHintHtml =
      links.zipUrl && links.folderUrl
        ? `<p class="client-delivery-tip">${
            lang === "vi"
              ? "Tải file .zip để lưu trọn bộ nhanh trên máy tính · Mở thư mục ảnh nếu xem & lưu từng tấm trên điện thoại."
              : "Download .zip for full high-res on desktop · Open photo folder to view & save individual frames on mobile."
          }</p>`
        : links.zipUrl
          ? `<p class="client-delivery-tip">${
              lang === "vi"
                ? "File .zip chứa trọn bộ ảnh gốc độ phân giải cao — khuyên dùng tải trên máy tính hoặc Wi-Fi ổn định."
                : "Contains all full-resolution files — recommended on desktop or stable Wi-Fi."
            }</p>`
          : "";

    $("main").innerHTML = `
      <section class="section">
        <article class="client-delivery">
          <div class="client-delivery-cover">
            ${pictureMarkup(coverKey, gallery.couple || "SINX PHOTO Client Gallery", {
              sizes: "(max-width:768px) 100vw, 780px",
              eager: true,
            })}
          </div>
          <div class="client-delivery-body">
            ${dateText ? `<span class="eyebrow">${escHtml(dateText)}</span>` : ""}
            <h1 class="client-delivery-couple">${escHtml(gallery.couple || "")}</h1>
            ${titleText ? `<p class="client-delivery-title">${escHtml(titleText)}</p>` : ""}
            ${noteText ? `<p class="client-delivery-note">${noteText}</p>` : ""}
            <div class="client-delivery-actions">
              ${
                hasAnyLink
                  ? `${zipBtnHtml}${folderBtnHtml}`
                  : `<p class="muted">${
                      lang === "vi"
                        ? "Link tải trọn bộ ảnh đang được SINX PHOTO hoàn tất và cập nhật."
                        : "Your full high-resolution download link is being finalized by SINX PHOTO."
                    }</p>`
              }
            </div>
            ${dualHintHtml}
            <div class="client-delivery-foot">
              <button type="button" class="client-switch-link" id="client-lock">
                ← ${lang === "vi" ? "Nhập mã album khác" : "Switch gallery code"}
              </button>
            </div>
          </div>
        </article>
      </section>`;

    const resetClientCode = () => {
      activeClientCode = null;
      clientShowOnlyFavs = false;
      currentRoute.searchParams.delete("code");
      if (isHttp && history && typeof history.replaceState === "function") {
        const cleanPath = `${lang === "vi" ? "/vi" : ""}/clients/`;
        try {
          history.replaceState(null, "", cleanPath);
        } catch {}
      }
      try {
        sessionStorage.removeItem("sinx-client-code");
      } catch {}
      renderClientPage();
    };

    $("client-lock").onclick = resetClientCode;
    return;
  }

  const favs = getClientFavorites(gallery.code);
  const toolbarDownloadHtml =
    links.zipUrl || links.folderUrl
      ? `${
          links.zipUrl
            ? `<a class="btn btn-sm" href="${escHtml(links.zipUrl)}" target="_blank" rel="noopener noreferrer">${
                lang === "vi" ? "Tải trọn bộ (.zip)" : "Download All (.zip)"
              }</a>`
            : ""
        }${
          links.folderUrl
            ? `<a class="btn light btn-sm" href="${escHtml(links.folderUrl)}" target="_blank" rel="noopener noreferrer">${
                lang === "vi" ? "Xem thư mục ảnh" : "Open Photo Folder"
              }</a>`
            : ""
        }`
      : `<button type="button" class="btn light btn-sm" id="client-download-all">${
          lang === "vi" ? "Tải toàn bộ (.zip / Drive)" : "Download All High-Res"
        }</button>`;

  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${escHtml(dateText)}${
          gallery.isSample ? (lang === "vi" ? " · ALBUM MẪU" : " · SAMPLE GALLERY") : ""
        }</span>
        <h2>${escHtml(gallery.couple)}${titleText ? ` — ${escHtml(titleText)}` : ""}</h2>
        ${noteText ? `<p class="muted">${noteText}</p>` : ""}
      </div>

      <div class="client-toolbar">
        <div class="client-toolbar-group">
          <button type="button" class="filter ${!clientShowOnlyFavs ? "active" : ""}" id="client-filter-all">
            ${lang === "vi" ? "Tất cả" : "All"} (${photos.length})
          </button>
          <button type="button" class="filter ${clientShowOnlyFavs ? "active" : ""}" id="client-filter-favs">
            ♥ ${lang === "vi" ? "Đã chọn" : "Favorites"} (<span id="client-fav-count">${favs.length}</span>)
          </button>
        </div>
        <div class="client-toolbar-group">
          ${toolbarDownloadHtml}
          <button type="button" class="btn light btn-sm" id="client-lock">
            ${lang === "vi" ? "Đổi mã album" : "Switch gallery"}
          </button>
        </div>
      </div>

      <div class="client-grid" id="client-grid"></div>

      <div class="client-selection-box">
        <div>
          <span class="eyebrow">${lang === "vi" ? "CHỌN ẢNH IN ALBUM / RETOUCH" : "ALBUM & RETOUCH SELECTION"}</span>
          <p class="muted" style="margin:6px 0 0" id="client-selection-summary"></p>
        </div>
        <div class="client-toolbar-group">
          <button type="button" class="btn light btn-sm" id="client-copy-favs">
            ${lang === "vi" ? "Sao chép danh sách mã ảnh" : "Copy selected filenames"}
          </button>
          <button type="button" class="btn btn-sm" id="client-send-favs">
            ${lang === "vi" ? "Gửi danh sách đã chọn cho Sinx" : "Send selection to Sinx"}
          </button>
        </div>
      </div>
    </section>`;

  $("client-filter-all").onclick = () => {
    clientShowOnlyFavs = false;
    renderClientPage();
  };
  $("client-filter-favs").onclick = () => {
    clientShowOnlyFavs = true;
    renderClientPage();
  };
  $("client-lock").onclick = () => {
    activeClientCode = null;
    clientShowOnlyFavs = false;
    currentRoute.searchParams.delete("code");
    if (isHttp && history && typeof history.replaceState === "function") {
      const cleanPath = `${lang === "vi" ? "/vi" : ""}/clients/`;
      try {
        history.replaceState(null, "", cleanPath);
      } catch {}
    }
    try {
      sessionStorage.removeItem("sinx-client-code");
    } catch {}
    renderClientPage();
  };
  if ($("client-download-all")) {
    $("client-download-all").onclick = () => {
      showToast(
        lang === "vi"
          ? "Album mẫu: bạn có thể tải từng ảnh bên dưới hoặc gắn link Google Drive trong Admin."
          : "Sample gallery: download individual photos below, or attach your Google Drive links in Admin.",
      );
    };
  }
  $("client-copy-favs").onclick = async () => {
    const selected = getClientFavorites(gallery.code);
    if (!selected.length) {
      showToast(lang === "vi" ? "Bạn chưa thả tim tấm ảnh nào." : "Select at least one favorite photo first.");
      return;
    }
    const text = `SINX PHOTO — ${gallery.couple} (${gallery.code})\nSelected photos (${selected.length}): ${selected.join(", ")}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(lang === "vi" ? "Đã sao chép danh sách ảnh!" : "Selection copied to clipboard!");
    } catch {
      showToast(selected.join(", "));
    }
  };
  $("client-send-favs").onclick = async () => {
    const selected = getClientFavorites(gallery.code);
    if (!selected.length) {
      showToast(lang === "vi" ? "Hãy bấm ♥ chọn ít nhất 1 ảnh trước khi gửi." : "Please favorite at least 1 photo first.");
      return;
    }
    const cfgC = CFG.contact || {};
    const targetEmail = cfgC.email || "sinx.photo@gmail.com";
    const sendBtn = $("client-send-favs");
    const origText = sendBtn.textContent;
    sendBtn.disabled = true;
    sendBtn.textContent = lang === "vi" ? "Đang gửi..." : "Sending...";
    try {
      let sent = false;
      if (isHttp) {
        try {
          const cfRes = await fetchWithTimeout(
            "/api/contact",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({
                kind: "client-selection",
                _honey: "",
                couple: gallery.couple,
                code: gallery.code,
                selected,
              }),
            },
            8000,
          );
          const cfJson = await cfRes.json().catch(() => ({}));
          if (cfRes.ok && cfJson.success === true) {
            sent = true;
          }
        } catch {
          // Fall through to FormSubmit fallback
        }
      }

      if (!sent) {
        const endpointId = cfgC.formsubmitAlias || targetEmail;
        const res = await fetchWithTimeout(
          `https://formsubmit.co/ajax/${encodeURIComponent(endpointId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              _subject: `[SINX PHOTO] Danh sách chọn ảnh — ${gallery.couple} (${gallery.code})`,
              _template: "table",
              _captcha: "false",
              "Cặp đôi / Couple": gallery.couple,
              "Mã album / Code": gallery.code,
              "Số lượng / Count": String(selected.length),
              "Ảnh đã chọn / Selected": selected.join(", "),
            }),
          },
          8000,
        );
        const json = await res.json();
        sent = json.success === true || json.success === "true";
      }

      if (sent) {
        showToast(
          lang === "vi"
            ? `Đã gửi ${selected.length} ảnh đã chọn đến ${targetEmail}!`
            : `Sent ${selected.length} selected photos to ${targetEmail}!`,
        );
        return;
      }
      throw new Error("fallback");
    } catch {
      const subj = encodeURIComponent(`[SINX PHOTO] Photo selection for ${gallery.couple} (${gallery.code})`);
      const body = encodeURIComponent(
        `Hi Sinx,\n\nWe selected ${selected.length} favorite photos from gallery ${gallery.code}:\n${selected.join("\n")}\n\nThank you!`,
      );
      window.location.href = `mailto:${targetEmail}?subject=${subj}&body=${body}`;
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = origText;
    }
  };

  renderClientGalleryGrid();
}

function renderClientGalleryGrid() {
  const grid = $("client-grid");
  const gallery = findClientGallery(activeClientCode);
  if (!grid || !gallery) return;

  const favs = getClientFavorites(gallery.code);
  const countEl = $("client-fav-count");
  if (countEl) countEl.textContent = String(favs.length);

  const summaryEl = $("client-selection-summary");
  if (summaryEl) {
    summaryEl.textContent = favs.length
      ? (lang === "vi" ? `Đã chọn ${favs.length} ảnh: ` : `${favs.length} selected: `) + favs.join(", ")
      : lang === "vi"
        ? "Chưa có ảnh nào được chọn. Bấm biểu tượng ♡ trên từng ảnh để đánh dấu."
        : "No photos selected yet. Tap the ♡ icon on any frame to mark your favorites.";
  }

  const visible = clientShowOnlyFavs ? gallery.photos.filter((p) => favs.includes(p.id)) : gallery.photos;
  if (!visible.length) {
    grid.innerHTML = `<p class="muted" style="grid-column:1/-1;padding:30px 0">${
      lang === "vi" ? "Bạn chưa chọn ảnh yêu thích nào." : "You haven't favorited any photos yet."
    }</p>`;
    return;
  }

  grid.replaceChildren(
    ...visible.map((item) => {
      const isFav = favs.includes(item.id);
      const card = document.createElement("div");
      card.className = "client-card";

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "client-card-open";
      openBtn.innerHTML = pictureMarkup(item.photo, lang === "vi" ? item.captionVi : item.captionEn, {
        sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
        mono: Boolean(item.mono),
      });
      openBtn.onclick = () => {
        galleryItems = visible.map((p) => ({
          photo: p.photo,
          mono: Boolean(p.mono),
          clientCode: gallery.code,
          photoId: p.id,
          cat: "",
          titleEn: gallery.titleEn,
          titleVi: gallery.titleVi,
          descEn: "",
          descVi: "",
        }));
        galleryIndex = visible.findIndex((p) => p.id === item.id);
        showGallery();
        openGalleryDialog();
      };

      const bar = document.createElement("div");
      bar.className = "client-card-bar";
      bar.innerHTML = `<span>${escHtml(item.id)}</span>`;

      const actions = document.createElement("div");
      actions.className = "client-card-actions";

      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "icon-action";
      favBtn.setAttribute("aria-pressed", String(isFav));
      favBtn.setAttribute("aria-label", isFav ? "Remove favorite" : "Add favorite");
      favBtn.innerHTML = isFav ? "♥" : "♡";
      favBtn.onclick = () => {
        toggleClientFavorite(gallery.code, item.id);
        renderClientGalleryGrid();
      };

      const dlLink = document.createElement("a");
      dlLink.className = "icon-action";
      dlLink.href = photoDownloadUrl(item.photo);
      dlLink.download = item.id + ".jpg";
      dlLink.setAttribute("aria-label", lang === "vi" ? "Tải ảnh" : "Download photo");
      dlLink.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>`;

      actions.append(favBtn, dlLink);
      bar.append(actions);
      card.append(openBtn, bar);
      return card;
    }),
  );
}

/* ==========================================================================
   International Couples Page
   ========================================================================== */

function renderInternationalPage() {
  const intl = CFG.international || { destinations: [], steps: [] };
  const intlGuides = [
    {
      num: "01",
      href: "/blog/ho-chi-minh-city-couple-engagement-photoshoot/",
      titleEn: "Ho Chi Minh City Couple & Honeymoon Spots",
      titleVi: "8 Địa Điểm Chụp Cặp Đôi & Đính Hôn Sài Gòn",
      descEn: "Best morning & golden-hour routes across Saigon Opera House, Fine Arts Museum, and the riverfront for visiting couples.",
      descVi: "Lộ trình ánh sáng đẹp tại Nhà hát Thành phố, Bảo tàng Mỹ thuật và bờ sông Sài Gòn cho cặp đôi du lịch.",
    },
    {
      num: "02",
      href: "/blog/how-to-plan-a-surprise-proposal-in-vietnam/",
      titleEn: "How to Plan a Surprise Proposal in Vietnam",
      titleVi: "Kinh Nghiệm Cầu Hôn Bất Ngờ Tại Việt Nam",
      descEn: "Secret coordination, discreet photographer cues, and private locations across Saigon, Da Nang, Hoi An, and coastal resorts.",
      descVi: "Cách giữ bí mật, lên kịch bản tinh tế và chọn địa điểm riêng tư tại Sài Gòn, Đà Nẵng, Hội An và biển đảo.",
    },
    {
      num: "03",
      href: "/blog/vietnamese-tea-ceremony-guide/",
      titleEn: "Vietnamese Tea Ceremony (Le Gia Tien) Guide",
      titleVi: "Trình Tự Lễ Gia Tiên Cho Việt Kiều & Quốc Tế",
      descEn: "Step-by-step timeline, cultural traditions, and bilingual photo + film tips for cross-cultural and overseas Vietnamese weddings.",
      descVi: "Trình tự nghi thức, ý nghĩa truyền thống và kinh nghiệm chụp – quay song ngữ cho đám cưới giao thoa văn hóa.",
    },
    {
      num: "04",
      href: "/blog/da-nang-beach-wedding-experience/",
      titleEn: "Da Nang Beach & Destination Wedding Guide",
      titleVi: "Kinh Nghiệm Đám Cưới Biển Đà Nẵng & Elopement",
      descEn: "Real sunset story from InterContinental Da Nang plus practical light, season, and timeline notes for coastal weddings.",
      descVi: "Câu chuyện hoàng hôn thực tế tại InterContinental Đà Nẵng cùng kinh nghiệm chọn mùa và lịch trình cưới biển.",
    },
  ];

  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${lang === "vi" ? "DÀNH CHO KHÁCH HÀNG QUỐC TẾ & VIỆT KIỀU" : "FOR INTERNATIONAL COUPLES & TRAVELERS"}</span>
        <h1>${lang === "vi" ? "Chụp ảnh cưới, cặp đôi & cầu hôn tại Việt Nam." : "English-speaking couple, proposal & wedding photographer in Vietnam."}</h1>
        <p class="muted">${
          lang === "vi"
            ? "Bạn đang lên kế hoạch du lịch Việt Nam, cầu hôn bất ngờ, chụp ảnh cặp đôi, đính hôn, Áo Dài hay tổ chức đám cưới điểm đến? SINX PHOTO đồng hành song ngữ Anh – Việt từ khâu chọn địa điểm, giờ ánh sáng, trang phục đến khi giao trọn bộ ảnh chất lượng cao."
            : "Visiting Ho Chi Minh City on vacation or honeymoon, planning a secret surprise proposal, celebrating a heritage Ao Dai engagement session, or hosting a destination wedding across Vietnam? Our bilingual English–Vietnamese team makes planning from abroad effortless."
        }</p>
      </div>

      <h2 class="sr-only">${lang === "vi" ? "Các điểm đến chụp ảnh phổ biến tại Việt Nam" : "Popular Vietnam photo destinations"}</h2>
      <div class="dest-grid">
        ${intl.destinations
          .map(
            (d, idx) => `<article class="dest-card">
              ${pictureMarkup(d.photo, lang === "vi" ? d.nameVi : d.nameEn, {
                sizes: "(max-width:900px) 100vw, 600px",
                loading: idx === 0 ? "eager" : "lazy",
                priority: idx === 0,
              })}
              <div class="dest-card-body">
                <h3>${escHtml(lang === "vi" ? d.nameVi : d.nameEn)}</h3>
                <p class="muted" style="margin:0">${escHtml(lang === "vi" ? d.noteVi : d.noteEn)}</p>
              </div>
            </article>`,
          )
          .join("")}
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:18px">
          <span class="eyebrow">${lang === "vi" ? "QUY TRÌNH LÀM VIỆC TỪ XA" : "HOW REMOTE BOOKING WORKS"}</span>
          <h2>${lang === "vi" ? "4 bước đơn giản dù bạn ở bất kỳ đâu." : "Simple, stress-free planning in 4 steps."}</h2>
        </div>
        <div class="steps-grid">
          ${intl.steps
            .map(
              (st) => `<article class="step-card">
                <span class="eyebrow">${escHtml(st.num)}</span>
                <h3>${escHtml(lang === "vi" ? st.titleVi : st.titleEn)}</h3>
                <p class="muted">${escHtml(lang === "vi" ? st.descVi : st.descEn)}</p>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:18px">
        <span class="eyebrow">${lang === "vi" ? "CẨM NANG LÊN KẾ HOẠCH" : "VIETNAM PLANNING GUIDES"}</span>
        <h2>${lang === "vi" ? "Kinh nghiệm thực tế cho cặp đôi quốc tế & Việt kiều." : "Essential guides for overseas couples visiting Vietnam."}</h2>
      </div>
      <div class="steps-grid">
        ${intlGuides
          .map(
            (g) => `<a class="step-card" href="${escHtml(g.href)}" style="text-decoration:none;color:inherit;display:block">
              <span class="eyebrow">${escHtml(g.num)}</span>
              <h3>${escHtml(lang === "vi" ? g.titleVi : g.titleEn)}</h3>
              <p class="muted" style="margin-bottom:12px">${escHtml(lang === "vi" ? g.descVi : g.descEn)}</p>
              <span class="eyebrow" style="color:var(--ink)">${lang === "vi" ? "Đọc hướng dẫn →" : "Read guide →"}</span>
            </a>`,
          )
          .join("")}
      </div>
      <div style="margin-top:26px;display:flex;flex-wrap:wrap;gap:12px">
        <a class="btn" href="/saigon-wedding-photographer/">${lang === "vi" ? "Chụp phóng sự cưới Sài Gòn" : "Saigon Wedding Photographer"}</a>
        <a class="btn" href="/vietnam-destination-wedding-photographer/">${lang === "vi" ? "Đám cưới điểm đến Việt Nam" : "Vietnam Destination Weddings"}</a>
        <a class="btn" href="/ho-chi-minh-city-couple-photographer/">${lang === "vi" ? "Chụp cặp đôi & đính hôn TP.HCM" : "Ho Chi Minh City Couple Photographer"}</a>
        <a class="btn" href="/vietnam-surprise-proposal-photographer/">${lang === "vi" ? "Chụp cầu hôn bất ngờ Việt Nam" : "Vietnam Surprise Proposal Photographer"}</a>
        <a class="btn" href="/ao-dai-photoshoot-saigon/">${lang === "vi" ? "Chụp Áo Dài Sài Gòn" : "Ao Dai Photoshoot Saigon"}</a>
        <a class="btn light" href="/portfolio/photography/?category=couple">${lang === "vi" ? "Xem album Cặp đôi & Cầu hôn" : "View Couple & Proposal Galleries"}</a>
        <a class="btn light" href="/services/">${lang === "vi" ? "Xem gói chụp (VND / USD)" : "View Packages in USD"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${lang === "vi" ? "TƯ VẤN LỊCH TRÌNH MIỄN PHÍ" : "FREE LOCATION & TIMING CONSULTATION"}</span>
      <h2>${lang === "vi" ? "Hãy chia sẻ ngày bạn đến Việt Nam." : "Tell us when you're visiting Vietnam."}</h2>
      <p>${
        lang === "vi"
          ? "Chúng tôi sẽ gợi ý cung đường chụp đẹp, giờ ánh sáng tốt nhất, kịch bản cầu hôn bí mật và hỗ trợ thuê áo dài phù hợp."
          : "Send us your travel dates and preferred city — we'll reply within 24 hours with availability, USD package options, and custom route ideas."
      }</p>
      <a class="btn light" href="/contact/?service=Couple%20%26%20Proposal">${
        lang === "vi" ? "Nhắn tin ngay" : "Plan your Vietnam shoot"
      }</a>
    </section>`;
}

/* ==========================================================================
   Dedicated SEO Landing Page: Ho Chi Minh City Couple Photographer
   ========================================================================== */

function renderHcmcCouplePage() {
  const isVi = lang === "vi";
  const c = CFG.contact || {};
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waText = isVi
    ? "Chào SINX PHOTO, mình muốn tư vấn chụp ảnh cặp đôi / đính hôn tại TP.HCM."
    : "Hi SINX PHOTO, I'd love to inquire about a Ho Chi Minh City couple photoshoot.";
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}` : "/contact/?service=Couple%20Session";

  const featuredSlugs = [
    "michael-ivana-saigon",
    "harmuqri-erza-saigon",
    "bruno-nhung-saigon",
    "ben-lily-saigon",
    "bhuvan-chetna-saigon",
    "thanh-thao-saigon",
  ];
  const allStories = CFG.stories || [];
  const featuredStories = featuredSlugs.map((slug) => allStories.find((s) => s.slug === slug)).filter(Boolean);

  const routes = [
    {
      photo: "saigon-couple-michael-ivana-01",
      tagEn: "ROUTE 01 · 06:15 – 08:15",
      tagVi: "LỘ TRÌNH 01 · 06:15 – 08:15",
      titleEn: "Heritage District 1 Sunrise Walk",
      titleVi: "Bình minh Di sản Quận 1",
      descEn:
        "Saigon Opera House → Central Post Office → Book Street → authentic iced coffee stop. Soft morning light and quiet sidewalks before city traffic wakes up.",
      descVi:
        "Nhà hát Thành phố → Bưu điện Trung tâm → Đường sách → quán cà phê vỉa hè. Ánh sáng sớm dịu nhẹ và phố vắng người trước giờ cao điểm.",
    },
    {
      photo: "harmuqri-erza-couple-saigon-01",
      tagEn: "ROUTE 02 · MORNING OR AFTERNOON",
      tagVi: "LỘ TRÌNH 02 · SÁNG HOẶC CHIỀU",
      titleEn: "Indochine Museums & Colonial Arches",
      titleVi: "Kiến trúc Đông Dương & Bảo tàng",
      descEn:
        "Ho Chi Minh City Museum of Fine Arts yellow arches and spiral staircase paired with the neoclassical domed rotunda of the Ho Chi Minh City Museum.",
      descVi:
        "Khung vòm vàng và cầu thang xoắn Bảo tàng Mỹ thuật TP.HCM kết hợp không gian tân cổ điển tại Bảo tàng TP.HCM — sang trọng, mát mẻ cả khi nắng gắt.",
    },
    {
      photo: "thanh-thao-saigon-prewedding-02",
      tagEn: "ROUTE 03 · 16:15 – 18:15",
      tagVi: "LỘ TRÌNH 03 · 16:15 – 18:15",
      titleEn: "Ba Son Bridge & Saigon Riverfront Sunset",
      titleVi: "Hoàng hôn Cầu Ba Son & Bờ sông Thủ Thiêm",
      descEn:
        "Breezy golden-hour movement along Ba Son Bridge and Thu Thiem Riverfront Park, finishing with twilight portraits against the glowing Landmark 81 skyline.",
      descVi:
        "Đón nắng hoàng hôn thoáng đãng bên Cầu Ba Son và Công viên bờ sông Thủ Thiêm, kết thúc bằng khung hình xanh chạng vạng cùng ánh đèn Landmark 81.",
    },
    {
      photo: "ben-lily-01",
      tagEn: "ROUTE 04 · AO DAI & OLD SAIGON",
      tagVi: "LỘ TRÌNH 04 · ÁO DÀI & PHỐ CŨ",
      titleEn: "Old Saigon Apartments & Ao Dai Heritage",
      titleVi: "Phố cũ Sài Gòn & Áo Dài truyền thống",
      descEn:
        "Blossom-lined riverside paths, nostalgic vintage apartments, vibrant flower markets, and quiet temple courtyards — crafted for heritage Ao Dai or 35mm film sessions.",
      descVi:
        "Con đường hoa ven sông, chung cư xưa hoài niệm, chợ hoa rực rỡ và sân chùa yên tĩnh — sinh ra để dành cho bộ ảnh Áo Dài hoặc ảnh film 35mm.",
    },
  ];

  const occasions = [
    {
      num: "01",
      titleEn: "Visiting & Honeymoon Couples",
      titleVi: "Cặp đôi du lịch & Trăng mật",
      descEn: "Effortless 2-hour walks built around your District 1 hotel and travel schedule, with zero local travel fees.",
      descVi: "Buổi chụp 2 giờ gọn nhẹ, xếp lịch linh hoạt theo khách sạn trung tâm Quận 1, không phụ phí di chuyển nội thành.",
    },
    {
      num: "02",
      titleEn: "Saigon Engagement & Pre-Wedding",
      titleVi: "Đính hôn & Pre-Wedding Sài Gòn",
      descEn: "Editorial yet honest portraits blending French-Indochine heritage, quiet cafes, and golden-hour riverfront views.",
      descVi: "Khung hình đậm chất điện ảnh mà vẫn tự nhiên giữa kiến trúc Đông Dương, quán cà phê xưa và hoàng hôn bờ sông.",
    },
    {
      num: "03",
      titleEn: "Discreet Surprise Proposals",
      titleVi: "Cầu hôn bất ngờ kín đáo",
      descEn: "Secret planning over WhatsApp with exact coordinates, light cues, undercover long-lens coverage, and post-Yes portraits.",
      descVi: "Phối hợp bí mật qua WhatsApp/Zalo với tọa độ chính xác, ám hiệu tự nhiên, chụp kín đáo và dạo phố lưu ảnh đính hôn ngay sau đó.",
    },
    {
      num: "04",
      titleEn: "Ao Dai & 35mm Analog Film",
      titleVi: "Áo Dài & Ảnh Film 35mm",
      descEn: "Trusted Saigon Ao Dai rental referrals, hotel hair & makeup recommendations, and optional 35mm color or B&W film rolls.",
      descVi: "Gợi ý tiệm thuê/may Áo Dài uy tín tại Sài Gòn, makeup đến tận khách sạn và tùy chọn chụp kèm cuộn film 35mm màu hoặc đen trắng.",
    },
  ];

  const coupleFaqs = [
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

  const couplePkgs = (CFG.packages || []).filter((p) => p.id === "Couple Session" || p.id === "Pre-wedding");
  const pkgCardsHtml = couplePkgs
    .map((pkg) => {
      const tag = isVi ? pkg.tagVi : pkg.tagEn;
      const title = isVi ? pkg.titleVi : pkg.titleEn;
      const price = isVi ? pkg.priceVi : pkg.priceEn;
      const duration = isVi ? pkg.durationVi : pkg.durationEn;
      const desc = isVi ? pkg.descVi : pkg.descEn;
      const inc = isVi ? pkg.includesVi : pkg.includesEn;
      const cta = isVi ? "Tư vấn gói này" : "Inquire about this package";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");

  const storiesHtml = featuredStories
    .map((s, idx) => {
      const photos = s.photos || [];
      const coverItem = photos.find((p) => p.highlight) || photos[0];
      const coverKey = coverItem ? coverItem.photo : "saigon-couple-michael-ivana-01";
      const sTitle = isVi ? s.vi || s.en : s.en;
      const sMeta = isVi ? s.metaVi || s.dateVi || "Sài Gòn, Việt Nam" : s.metaEn || s.dateEn || "Ho Chi Minh City, Vietnam";
      const href = pageUrl(`/portfolio/${s.slug}/`);
      return `<a class="story" href="${escHtml(href)}">
        <div class="story-media">
          ${pictureMarkup(coverKey, sTitle, {
            sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
            loading: idx < 2 ? "eager" : "lazy",
            priority: idx === 0,
          })}
        </div>
        <div class="story-meta">
          <span class="eyebrow">${escHtml(sMeta)}</span>
          <h3>${escHtml(sTitle)}</h3>
        </div>
      </a>`;
    })
    .join("");

  const intlSteps = (CFG.international && CFG.international.steps) || [];

  $("main").innerHTML = `
    <section class="section">
      <nav class="lp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${isVi ? "Trang chủ" : "Home"}</a>
        <span aria-hidden="true">/</span>
        <span>${isVi ? "Chụp Ảnh Cặp Đôi TP.HCM" : "Ho Chi Minh City Couple Photographer"}</span>
      </nav>
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "TP. HỒ CHÍ MINH (SÀI GÒN) · CẶP ĐÔI, ĐÍNH HÔN & CẦU HÔN" : "HO CHI MINH CITY (SAIGON) · COUPLE, ENGAGEMENT & HONEYMOON"}</span>
        <h1>${isVi ? "Chụp Ảnh Cặp Đôi, Đính Hôn & Cầu Hôn Tại TP.HCM (Sài Gòn)" : "Ho Chi Minh City Couple & Engagement Photographer"}</h1>
        <p class="muted">${
          isVi
            ? "Chụp ảnh cặp đôi, đính hôn, trăng mật, cầu hôn bất ngờ và Áo Dài theo phong cách tự nhiên, không sắp đặt ngay giữa lòng Sài Gòn. Ekip song ngữ Anh – Việt, không phụ phí di chuyển nội thành và gửi trước bộ ảnh preview trong vòng 48 giờ."
            : "Looking for an English-speaking Ho Chi Minh City couple photographer who captures honest, unposed moments instead of stiff poses? Based in Saigon with zero local travel fees, we photograph visiting couples, engagements, honeymoons, secret surprise proposals, and heritage Ao Dai walks — with curated previews delivered within 48 hours."
        }</p>
        <div class="lp-cta-row">
          <a class="btn" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp kiểm tra lịch" : "Message on WhatsApp"}</a>
          <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Gửi yêu cầu & nhận báo giá" : "Check Availability & Rates"}</a>
        </div>
        <div class="lp-trust-strip" aria-label="Highlights">
          <span class="lp-trust-pill">${isVi ? "Song ngữ Anh – Việt" : "English & Vietnamese"}</span>
          <span class="lp-trust-pill">${isVi ? "Ảnh preview sau 48 giờ" : "48h Sneak Peeks"}</span>
          <span class="lp-trust-pill">${isVi ? "Không phí di chuyển TP.HCM" : "Zero HCMC Travel Fee"}</span>
          <span class="lp-trust-pill">${isVi ? "Tùy chọn Film 35mm" : "Optional 35mm Film"}</span>
        </div>
      </div>

      <div class="section-top" style="margin-top:42px">
        <div>
          <span class="eyebrow">${isVi ? "BỘ ẢNH THỰC TẾ TẠI SÀI GÒN" : "REAL SAIGON GALLERIES"}</span>
          <h2>${isVi ? "Các bộ ảnh cặp đôi & đính hôn tại TP.HCM." : "Featured Ho Chi Minh City couple & engagement stories."}</h2>
        </div>
        <a class="section-link" href="/portfolio/photography/?category=couple">${isVi ? "Xem tất cả album cặp đôi →" : "View all couple galleries →"}</a>
      </div>
      <div class="stories">${storiesHtml}</div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "LỘ TRÌNH 2 GIỜ TỐI ƯU ÁNH SÁNG" : "SIGNATURE 2-HOUR SAIGON ROUTES"}</span>
          <h2>${isVi ? "4 cung đường chụp ảnh cặp đôi đẹp nhất Sài Gòn." : "Best places for couple & engagement photos in Ho Chi Minh City."}</h2>
          <p class="muted">${
            isVi
              ? "Mỗi lộ trình được thiết kế gọn trong 2 giờ di chuyển nhẹ nhàng giữa 1–2 điểm gần nhau để hai bạn luôn thoải mái, đón đúng giờ nắng đẹp và tránh đám đông."
              : "Every route is curated for an easy 2-hour pace between 1–2 nearby neighborhoods — timed for soft light, minimal crowds, and effortless movement."
          }</p>
        </div>
        <div class="dest-grid">
          ${routes
            .map(
              (r) => `<article class="dest-card">
                ${pictureMarkup(r.photo, isVi ? r.titleVi : r.titleEn, { sizes: "(max-width:900px) 100vw, 600px" })}
                <div class="dest-card-body">
                  <span class="eyebrow">${escHtml(isVi ? r.tagVi : r.tagEn)}</span>
                  <h3 style="margin-top:8px">${escHtml(isVi ? r.titleVi : r.titleEn)}</h3>
                  <p class="muted" style="margin:0">${escHtml(isVi ? r.descVi : r.descEn)}</p>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${isVi ? "PHONG CÁCH TỰ NHIÊN · KHÔNG GƯỢNG GẠO" : "UNPOSED DOCUMENTARY DIRECTION"}</span>
        <h2>${isVi ? "Dành cho mọi khoảnh khắc của hai bạn tại Sài Gòn." : "Relaxed couple photography for non-models."}</h2>
      </div>
      <div class="steps-grid">
        ${occasions
          .map(
            (o) => `<article class="step-card">
              <span class="eyebrow">${escHtml(o.num)}</span>
              <h3>${escHtml(isVi ? o.titleVi : o.titleEn)}</h3>
              <p class="muted">${escHtml(isVi ? o.descVi : o.descEn)}</p>
            </article>`,
          )
          .join("")}
      </div>
      <div class="lp-fit-grid">
        <div class="lp-fit-card">
          <span class="eyebrow">${isVi ? "PHÙ HỢP NHẤT NẾU" : "A GREAT FIT IF"}</span>
          <h3>${isVi ? "Hai bạn yêu sự chân thật & nhịp điệu tự nhiên" : "You want honest, unscripted Saigon memories"}</h3>
          <ul>
            <li>${isVi ? "Muốn dạo phố tự nhiên, trò chuyện và tận hưởng thời gian bên nhau thay vì đứng tạo dáng cứng nhắc." : "You prefer walking, laughing, and enjoying the city together rather than stiff, rehearsed poses."}</li>
            <li>${isVi ? "Cần nhiếp ảnh gia địa phương giao tiếp tiếng Anh/Việt trôi chảy, lo gọn lộ trình, giờ nắng và gợi ý Áo Dài." : "You want an English-speaking local photographer who handles timing, crowd-free spots, and Ao Dai/makeup referrals."}</li>
            <li>${isVi ? "Yêu màu sắc chân thực, tinh tế, vượt thời gian (cùng tùy chọn ảnh trắng đen hoặc film 35mm)." : "You love timeless, true-to-life color and emotive monochrome frames (plus optional 35mm analog film)."}</li>
          </ul>
        </div>
        <div class="lp-fit-card is-muted">
          <span class="eyebrow">${isVi ? "CÓ THỂ CHƯA PHÙ HỢP NẾU" : "PROBABLY NOT THE RIGHT FIT IF"}</span>
          <h3>${isVi ? "Sự minh bạch giúp hai bạn chọn đúng ekip" : "Clear expectations before you book"}</h3>
          <ul>
            <li>${isVi ? "Bạn tìm gói chụp phim trường đông người, thay 4–5 bộ trang phục cầu kỳ trong thời gian ngắn." : "You are looking for a scripted studio-set shoot with heavy props or 4–5 rapid outfit changes."}</li>
            <li>${isVi ? "Bạn thích chỉnh sửa da mịn quá đà hoặc hiệu ứng màu ảo khác xa thực tế." : "You prefer heavily airbrushed retouching or overly saturated trendy filters over natural skin tones."}</li>
            <li>${isVi ? "Bạn cần ảnh chụp gấp trong 15 phút mà không có thời gian thả lỏng để bắt cảm xúc." : "You only want quick 15-minute posed tourist snapshots rather than a relaxed storytelling walk."}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "GÓI CHỤP & QUY TRÌNH ĐẶT LỊCH" : "INDICATIVE STARTING RATES"}</span>
          <h2>${isVi ? "Các gói chụp cặp đôi & đính hôn tại TP.HCM." : "Ho Chi Minh City couple & engagement packages."}</h2>
          <p class="muted">${
            isVi
              ? "* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết."
              : "* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details."
          }</p>
        </div>
        <div class="services-grid">${pkgCardsHtml}</div>
        ${
          intlSteps.length
            ? `<div style="margin-top:44px">
                <div class="page-lead" style="margin-bottom:18px">
                  <span class="eyebrow">${isVi ? "ĐẶT LỊCH TỪ XA DỄ DÀNG" : "HOW BOOKING WORKS"}</span>
                  <h2>${isVi ? "4 bước gọn nhẹ trước chuyến đi Sài Gòn." : "Simple 4-step planning from abroad or locally."}</h2>
                </div>
                <div class="steps-grid">
                  ${intlSteps
                    .map(
                      (st) => `<article class="step-card">
                        <span class="eyebrow">${escHtml(st.num)}</span>
                        <h3>${escHtml(isVi ? st.titleVi : st.titleEn)}</h3>
                        <p class="muted">${escHtml(isVi ? st.descVi : st.descEn)}</p>
                      </article>`,
                    )
                    .join("")}
                </div>
              </div>`
            : ""
        }
      </div>
    </section>

    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẢM NHẬN TỪ CÁC CẶP ĐÔI" : "COUPLE REVIEWS"}</span>
        <h2>${isVi ? "Chia sẻ từ những cặp đôi đã chụp tại Sài Gòn." : "Kind words from couples who shot with us in Saigon."}</h2>
      </div>
      <div class="testimonials-grid" id="hcmc-couple-testimonials"></div>
    </section>

    <section class="section faq" id="hcmc-couple-faq">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CÂU HỎI THƯỜNG GẶP · TP.HCM" : "HO CHI MINH CITY COUPLE FAQ"}</span>
        <h2>${isVi ? "Giải đáp trước khi đặt lịch chụp cặp đôi Sài Gòn." : "Questions couples ask before booking in Ho Chi Minh City."}</h2>
      </div>
      ${coupleFaqs
        .map(
          (f) => `<details>
            <summary>${escHtml(isVi ? f.qVi : f.qEn)}</summary>
            <p>${escHtml(isVi ? f.aVi : f.aEn)}</p>
          </details>`,
        )
        .join("")}
      <div class="faq-cta-row">
        <a class="btn" href="/contact/?service=Couple%20Session">${isVi ? "Kiểm tra lịch trống" : "Check Your Dates"}</a>
        <a class="btn light" href="/vietnam-surprise-proposal-photographer/">${isVi ? "Chụp cầu hôn bất ngờ Việt Nam" : "Vietnam Surprise Proposal Photographer"}</a>
        <a class="btn light" href="/blog/ho-chi-minh-city-couple-engagement-photoshoot/">${isVi ? "Đọc cẩm nang 8 điểm chụp Sài Gòn" : "Read Our 8 Saigon Spots Guide"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${isVi ? "NHIẾP ẢNH GIA CẶP ĐÔI SÀI GÒN" : "VISITING HO CHI MINH CITY SOON?"}</span>
      <h2>${isVi ? "Hãy kể chúng tôi nghe lịch trình Sài Gòn của hai bạn." : "Let's plan a relaxed Saigon walk just for the two of you."}</h2>
      <p>${
        isVi
          ? "Gửi ngày bạn ở TP.HCM qua WhatsApp hoặc form liên hệ — SINX PHOTO sẽ phản hồi trong vòng 24 giờ kèm lịch trống và gợi ý cung đường ánh sáng đẹp nhất."
          : "Share your Ho Chi Minh City dates over WhatsApp or our quick form — we reply within 24 hours with availability, custom 2-hour route ideas, and exact pricing."
      }</p>
      <div class="lp-cta-row" style="justify-content:center">
        <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp ngay" : "Chat on WhatsApp"}</a>
        <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Đặt lịch qua Form" : "Inquire via Form"}</a>
      </div>
    </section>`;

  bindInquiryButtons();
  renderTestimonialsGrid("hcmc-couple-testimonials");
}

/* ==========================================================================
   Dedicated SEO Landing Page: Vietnam Surprise Proposal Photographer
   ========================================================================== */

function renderVietnamProposalPage() {
  const isVi = lang === "vi";
  const c = CFG.contact || {};
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waText = isVi
    ? "Chào SINX PHOTO, mình muốn lên kế hoạch chụp cầu hôn bất ngờ tại Việt Nam (giữ bí mật giúp mình nhé)."
    : "Hi SINX PHOTO, I'm secretly planning a surprise proposal in Vietnam and would love to check your availability.";
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}` : "/contact/?service=Couple%20Session";

  const featuredSlugs = [
    "bruno-nhung-saigon",
    "michael-ivana-saigon",
    "irfan-atikah-danang-hoian",
    "david-thao-ho-tram",
    "binh-ha-dalat",
    "huy-diu-dak-nong",
  ];
  const allStories = CFG.stories || [];
  const featuredStories = featuredSlugs.map((slug) => allStories.find((s) => s.slug === slug)).filter(Boolean);

  const destinations = [
    {
      photo: "bruno-nhung-proposal-saigon-01",
      tagEn: "HO CHI MINH CITY (SAIGON) · ZERO TRAVEL FEE",
      tagVi: "TP.HCM (SÀI GÒN) · KHÔNG PHÍ DI CHUYỂN",
      titleEn: "Saigon Riverfront, Rooftops & Heritage Courtyards",
      titleVi: "Bờ sông Thủ Thiêm, Rooftop Quận 1 & Kiến trúc cổ",
      descEn:
        "Golden hour beside Ba Son Bridge and Thu Thiem Riverfront Park, intimate District 1 private rooftops overlooking the skyline, or quiet French-Indochine heritage corners.",
      descVi:
        "Hoàng hôn bên Cầu Ba Son và Công viên bờ sông Thủ Thiêm, rooftop riêng tư ngắm skyline Quận 1 hoặc góc sân kiến trúc Đông Dương yên tĩnh giữa lòng thành phố.",
    },
    {
      photo: "irfan-atikah-90",
      tagEn: "DA NANG & HOI AN · COAST & LANTERNS",
      tagVi: "ĐÀ NẴNG & HỘI AN · BIỂN & PHỐ CỔ",
      titleEn: "Son Tra Cliffs, Private Resorts & Quiet Hoi An Corners",
      titleVi: "Bán đảo Sơn Trà, Biển Resort & Góc yên bình Hội An",
      descEn:
        "Sweeping ocean views on Son Tra Peninsula, secluded beachfronts along InterContinental & My Khe, and romantic riverside streets away from the peak lantern crowds.",
      descVi:
        "Tầm nhìn đại dương trên bán đảo Sơn Trà, bãi biển riêng tư dọc resort cao cấp Đà Nẵng và những góc sông Hội An lãng mạn, tránh xa đám đông du lịch.",
    },
    {
      photo: "david-thao-melia-ho-tram-002",
      tagEn: "PHU QUOC & HO TRAM · SUNSET BEACHES",
      tagVi: "PHÚ QUỐC & HỒ TRÀM · BIỂN HOÀNG HÔN",
      titleEn: "West-Facing Sunset Sands & Resort Jetties",
      titleVi: "Bãi biển hoàng hôn hướng Tây & Cầu gỗ Resort",
      descEn:
        "Glowing west-coast sunsets, palm-lined private villas, and tranquil coastal jetties where you can drop to one knee with only the sound of waves.",
      descVi:
        "Hoàng hôn rực rỡ hướng Tây, biệt thự biển rợp bóng dừa và cầu gỗ yên tĩnh — nơi bạn có thể ngỏ lời trong không gian chỉ có tiếng sóng và hai người.",
    },
    {
      photo: "binh-ha-06",
      tagEn: "DA LAT & CENTRAL HIGHLANDS · MIST & PINES",
      tagVi: "ĐÀ LẠT & CAO NGUYÊN · SƯƠNG SỚM & ĐỒI THÔNG",
      titleEn: "Misty Pine Hills & Lakeside Golden Hour",
      titleVi: "Đồi thông sương sớm & Bờ hồ chiều tà",
      descEn:
        "Cool mountain air, quiet sunrise pine clearings, and golden-hour lakeside docks — crafted for couples who love cinematic nature and total privacy.",
      descVi:
        "Không khí se lạnh, đồi thông ngập nắng sớm và cầu gỗ bên hồ lúc chiều buông — dành riêng cho những cặp đôi yêu thiên nhiên điện ảnh và sự riêng tư tuyệt đối.",
    },
  ];

  const playbook = [
    {
      num: "01",
      titleEn: "Secret WhatsApp Planning & Exact Pin",
      titleVi: "Lên kịch bản bí mật & Gửi định vị",
      descEn:
        "We coordinate discreetly over WhatsApp — sending Google Maps pins, reference photos of the exact spot and sunlight angle, plus a natural positioning cue.",
      descVi:
        "Phối hợp kín đáo qua WhatsApp/Zalo — gửi định vị Google Maps, ảnh mẫu góc đứng, hướng nắng và ám hiệu tự nhiên để nửa kia không chút nghi ngờ.",
    },
    {
      num: "02",
      titleEn: "100% Undercover & Zero Harsh Flash",
      titleVi: "Ẩn mình hoàn toàn & Không đánh Flash",
      descEn:
        "We arrive 30 minutes early dressed like casual travelers using silent-shutter cameras, telephoto glass, and fast low-light lenses — blending into the background.",
      descVi:
        "Ekip có mặt trước 30 phút, ăn mặc như khách dạo phố, dùng màn trập im lặng, ống kính tele tầm xa và ống kính khẩu lớn chụp tối không flash.",
    },
    {
      num: "03",
      titleEn: "The Unrehearsed “Yes!” Moment",
      titleVi: "Bắt trọn khoảnh khắc “Đồng ý” chân thật",
      descEn:
        "Every raw heartbeat — the deep breath, dropping to one knee, the gasp, happy tears, and embrace — captured candidly without interrupting your privacy.",
      descVi:
        "Từng nhịp cảm xúc thật — ánh mắt bất ngờ, cái quỳ gối, giọt nước mắt vỡ òa và cái ôm chặt — được lưu giữ trọn vẹn mà không làm gián đoạn không gian riêng.",
    },
    {
      num: "04",
      titleEn: "Post-Yes Engagement Walk & 48h Previews",
      titleVi: "Dạo phố chụp đính hôn & Preview 48h",
      descEn:
        "After giving you quiet minutes to celebrate, we step over for a relaxed 45–60 minute engagement walk and send 15–20 hand-edited previews within 48 hours.",
      descVi:
        "Sau vài phút để hai bạn tận hưởng niềm vui, ekip bước tới chào hỏi, chụp thêm 45–60 phút ảnh đính hôn tự nhiên và giao trước 15–20 ảnh đẹp trong 48 giờ.",
    },
  ];

  const proposalFaqs = [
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

  const proposalPkgs = (CFG.packages || []).filter((p) => p.id === "Couple Session" || p.id === "Pre-wedding");
  const pkgCardsHtml = proposalPkgs
    .map((pkg) => {
      const tag = isVi ? pkg.tagVi : pkg.tagEn;
      const title = isVi ? pkg.titleVi : pkg.titleEn;
      const price = isVi ? pkg.priceVi : pkg.priceEn;
      const duration = isVi ? pkg.durationVi : pkg.durationEn;
      const desc = isVi ? pkg.descVi : pkg.descEn;
      const inc = isVi ? pkg.includesVi : pkg.includesEn;
      const cta = isVi ? "Nhắn tin bí mật tư vấn gói này" : "Inquire secretly about this package";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");

  const storiesHtml = featuredStories
    .map((s, idx) => {
      const photos = s.photos || [];
      const coverItem = photos.find((p) => p.highlight) || photos[0];
      const coverKey = coverItem ? coverItem.photo : "bruno-nhung-proposal-saigon-01";
      const sTitle = isVi ? s.vi || s.en : s.en;
      const sMeta = isVi ? s.metaVi || s.dateVi || "Việt Nam" : s.metaEn || s.dateEn || "Vietnam";
      const href = pageUrl(`/portfolio/${s.slug}/`);
      return `<a class="story" href="${escHtml(href)}">
        <div class="story-media">
          ${pictureMarkup(coverKey, sTitle, {
            sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
            loading: idx < 2 ? "eager" : "lazy",
            priority: idx === 0,
          })}
        </div>
        <div class="story-meta">
          <span class="eyebrow">${escHtml(sMeta)}</span>
          <h3>${escHtml(sTitle)}</h3>
        </div>
      </a>`;
    })
    .join("");

  $("main").innerHTML = `
    <section class="section">
      <nav class="lp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${isVi ? "Trang chủ" : "Home"}</a>
        <span aria-hidden="true">/</span>
        <span>${isVi ? "Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam" : "Vietnam Surprise Proposal Photographer"}</span>
      </nav>
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẦU HÔN BẤT NGỜ · SÀI GÒN, ĐÀ NẴNG, HỘI AN & PHÚ QUỐC" : "VIETNAM SURPRISE PROPOSAL · SAIGON, DA NANG, HOI AN & PHU QUOC"}</span>
        <h1>${isVi ? "Chụp Ảnh Cầu Hôn Bất Ngờ & Kín Đáo Tại Việt Nam" : "Vietnam Surprise Proposal Photographer — Undercover & Unposed"}</h1>
        <p class="muted">${
          isVi
            ? "Bạn đang ấp ủ màn cầu hôn bất ngờ tại Sài Gòn, Đà Nẵng, Hội An, Phú Quốc hay Đà Lạt? SINX PHOTO đồng hành bí mật từ bước chọn tọa độ, canh hướng nắng và ám hiệu tự nhiên — ẩn mình hoàn toàn, chụp tối không flash chói mắt và gửi trước ảnh preview trong vòng 48 giờ."
            : "Planning to pop the question in Vietnam? Based in Ho Chi Minh City (Saigon) and available across Da Nang, Hoi An, Phu Quoc, Ho Tram, and Da Lat, we secretly map your spot, light, and cue over WhatsApp, stay 100% undercover with silent-shutter cameras and zero flash, capture the raw “Yes!”, and deliver curated sneak peeks within 48 hours."
        }</p>
        <div class="lp-cta-row">
          <a class="btn" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp lên kịch bản bí mật" : "Message Secretly on WhatsApp"}</a>
          <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Kiểm tra lịch & nhận báo giá" : "Check Availability & Rates"}</a>
        </div>
        <div class="lp-trust-strip" aria-label="Highlights">
          <span class="lp-trust-pill">${isVi ? "Ẩn mình 100% kín đáo" : "100% Undercover & Discreet"}</span>
          <span class="lp-trust-pill">${isVi ? "Chụp tối không đánh Flash" : "Zero-Flash Night Ready"}</span>
          <span class="lp-trust-pill">${isVi ? "Ảnh preview sau 48 giờ" : "48h Sneak Peeks"}</span>
          <span class="lp-trust-pill">${isVi ? "Sài Gòn · Đà Nẵng · Phú Quốc · Hội An" : "Saigon · Da Nang · Phu Quoc · Hoi An"}</span>
        </div>
      </div>

      <div class="section-top" style="margin-top:42px">
        <div>
          <span class="eyebrow">${isVi ? "KHOẢNH KHẮC THỰC TẾ" : "REAL PROPOSALS & COUPLE STORIES"}</span>
          <h2>${isVi ? "Những câu chuyện cầu hôn & đính hôn khắp Việt Nam." : "Real surprise proposals & romantic galleries in Vietnam."}</h2>
        </div>
        <a class="section-link" href="/portfolio/photography/?category=couple">${isVi ? "Xem tất cả album cặp đôi & cầu hôn →" : "View all couple & proposal galleries →"}</a>
      </div>
      <div class="stories">${storiesHtml}</div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "QUY TRÌNH 4 BƯỚC KÍN ĐÁO" : "THE 4-STEP UNDERCOVER PLAYBOOK"}</span>
          <h2>${isVi ? "Cách chúng tôi giữ trọn bất ngờ 100% cho khoảnh khắc của bạn." : "How we keep your proposal 100% secret from first message to “Yes!”"}</h2>
          <p class="muted">${
            isVi
              ? "Bạn chỉ cần tập trung vào lời ngỏ chân thành nhất — mọi chi tiết từ định vị, hướng ánh sáng, góc ẩn mình cho đến phương án dự phòng trời mưa đều do ekip chuẩn bị sẵn."
              : "You focus completely on the words you want to say — we handle the scouting, pin drops, crowd timing, silent undercover positioning, and weather backup behind the scenes."
          }</p>
        </div>
        <div class="steps-grid">
          ${playbook
            .map(
              (st) => `<article class="step-card">
                <span class="eyebrow">${escHtml(st.num)}</span>
                <h3>${escHtml(isVi ? st.titleVi : st.titleEn)}</h3>
                <p class="muted">${escHtml(isVi ? st.descVi : st.descEn)}</p>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${isVi ? "4 TỌA ĐỘ CẦU HÔN LÝ TƯỞNG" : "TOP VIETNAM PROPOSAL DESTINATIONS"}</span>
        <h2>${isVi ? "Những bối cảnh cầu hôn đẹp & tinh tế nhất Việt Nam." : "Where to propose in Vietnam — matched to your partner’s vibe."}</h2>
        <p class="muted">${
          isVi
            ? "Dù nửa kia thích ánh đèn thành phố Sài Gòn, bãi biển hoàng hôn riêng tư ở Phú Quốc – Đà Nẵng hay rừng thông yên tĩnh tại Đà Lạt, tụi mình đều có sẵn góc máy ít đông và ánh sáng đẹp nhất."
            : "Whether your partner dreams of glowing Saigon skyline views, a quiet sunset beach in Phu Quoc or Da Nang, or misty Da Lat pines, we tailor the location to your exact vibe."
        }</p>
      </div>
      <div class="dest-grid">
        ${destinations
          .map(
            (d) => `<article class="dest-card">
              ${pictureMarkup(d.photo, isVi ? d.titleVi : d.titleEn, { sizes: "(max-width:900px) 100vw, 600px" })}
              <div class="dest-card-body">
                <span class="eyebrow">${escHtml(isVi ? d.tagVi : d.tagEn)}</span>
                <h3 style="margin-top:8px">${escHtml(isVi ? d.titleVi : d.titleEn)}</h3>
                <p class="muted" style="margin:0">${escHtml(isVi ? d.descVi : d.descEn)}</p>
              </div>
            </article>`,
          )
          .join("")}
      </div>

      <div class="lp-fit-grid">
        <div class="lp-fit-card">
          <span class="eyebrow">${isVi ? "CHUẨN BỊ KÍN ĐÁO & CHUYÊN NGHIỆP" : "BUILT FOR REAL-LIFE SURPRISES"}</span>
          <h3>${isVi ? "Chụp thiếu sáng không flash & Kế hoạch B khi mưa" : "Zero-flash night mastery & Rain Plan B"}</h3>
          <ul>
            <li>${isVi ? "Ống kính khẩu độ lớn f/1.2–f/1.8 giúp bắt trọn ánh nến, rooftop buổi tối và hoàng hôn biển sắc nét mà không làm chói mắt hay lộ vị trí." : "Fast f/1.2–f/1.8 prime lenses capture candlelight dinners, rooftop skylines, and beach twilight cleanly with zero disruptive flash."}</li>
            <li>${isVi ? "Luôn có sẵn Phương án B có mái che đẹp (hành lang kiến trúc cổ, ban công riêng, lounge ấm cúng) nếu gặp mưa Sài Gòn bất chợt." : "Every outdoor proposal comes with a curated covered Plan B (private balcony, heritage colonnade, or intimate lounge) if tropical rain rolls in."}</li>
            <li>${isVi ? "Hỗ trợ kết nối hoa tươi, bàn tiệc riêng, gợi ý cách giấu hộp nhẫn và chia sẻ định vị trực tiếp qua WhatsApp." : "We help coordinate local florists, private dinner/rooftop tables, ring-box hiding tips, and live WhatsApp pin sharing."}</li>
          </ul>
        </div>
        <div class="lp-fit-card is-muted">
          <span class="eyebrow">${isVi ? "MINH BẠCH TRƯỚC KHI ĐẶT LỊCH" : "HONEST EXPECTATIONS"}</span>
          <h3>${isVi ? "Phong cách chân thật — không dựng kịch bản giả" : "Documentary emotion over staged theatrics"}</h3>
          <ul>
            <li>${isVi ? "Chúng tôi ưu tiên cảm xúc thật không lặp lại; không bắt bạn phải 'quỳ lại lần hai' chỉ để căn lại góc máy." : "We capture the real moment as it unfolds — you will never be asked to 're-enact dropping to one knee' for the camera."}</li>
            <li>${isVi ? "Góc chụp giữ màu sắc tự nhiên, tinh tế và có thể kết hợp thêm cuộn film 35mm hoài niệm theo yêu cầu." : "Timeless, true-to-life color and emotive monochrome edits, with optional 35mm analog film rolls available."}</li>
            <li>${isVi ? "Với các điểm đến ngoài TP.HCM (Đà Nẵng, Phú Quốc, Hội An, Đà Lạt), nên nhắn trước 2–4 tuần để tối ưu lịch trình và chi phí di chuyển." : "For destination proposals outside Saigon (Da Nang, Phu Quoc, Hoi An, Da Lat), messaging 2–4 weeks ahead helps lock smooth travel logistics."}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "GÓI CHỤP CẦU HÔN THAM KHẢO" : "INDICATIVE STARTING RATES"}</span>
          <h2>${isVi ? "Các gói chụp cầu hôn bất ngờ & đính hôn tại Việt Nam." : "Vietnam surprise proposal & engagement packages."}</h2>
          <p class="muted">${
            isVi
              ? "* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết."
              : "* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details."
          }</p>
        </div>
        <div class="services-grid">${pkgCardsHtml}</div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẢM NHẬN TỪ CÁC CẶP ĐÔI" : "COUPLE REVIEWS"}</span>
        <h2>${isVi ? "Lời chia sẻ từ các cặp đôi đã tin chọn SINX PHOTO." : "Kind words from couples we photographed across Vietnam."}</h2>
      </div>
      <div class="testimonials-grid" id="vn-proposal-testimonials"></div>
    </section>

    <section class="section faq" id="vn-proposal-faq">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CÂU HỎI THƯỜNG GẶP · CẦU HÔN" : "VIETNAM PROPOSAL FAQ"}</span>
        <h2>${isVi ? "Mọi điều bạn cần biết trước khi lên kế hoạch cầu hôn." : "Questions partners ask before planning a Vietnam surprise proposal."}</h2>
      </div>
      ${proposalFaqs
        .map(
          (f) => `<details>
            <summary>${escHtml(isVi ? f.qVi : f.qEn)}</summary>
            <p>${escHtml(isVi ? f.aVi : f.aEn)}</p>
          </details>`,
        )
        .join("")}
      <div class="faq-cta-row">
        <a class="btn" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp bí mật" : "Message Secretly on WhatsApp"}</a>
        <a class="btn light" href="/ho-chi-minh-city-couple-photographer/">${isVi ? "Chụp cặp đôi TP.HCM" : "Ho Chi Minh City Couple Photographer"}</a>
        <a class="btn light" href="/ao-dai-photoshoot-saigon/">${isVi ? "Chụp Áo Dài Sài Gòn" : "Ao Dai Photoshoot Saigon"}</a>
        <a class="btn light" href="/blog/how-to-plan-a-surprise-proposal-in-vietnam/">${isVi ? "Đọc cẩm nang cầu hôn Việt Nam" : "Read Proposal Planning Guide"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${isVi ? "BÍ MẬT ĐƯỢC BẢO MẬT 100%" : "YOUR SECRET IS SAFE WITH US"}</span>
      <h2>${isVi ? "Sẵn sàng lên kịch bản cho câu hỏi quan trọng nhất chưa?" : "Ready to plan the moment they say “Yes!” in Vietnam?"}</h2>
      <p>${
        isVi
          ? "Nhắn ngày dự kiến và thành phố bạn chọn qua WhatsApp hoặc form — chúng tôi phản hồi trong vòng 24 giờ kèm gợi ý địa điểm ít đông, góc ẩn mình và báo giá chính xác."
          : "Share your target dates and city over WhatsApp or our quick form — we reply within 24 hours with discreet location ideas, sunset timing, and exact rates."
      }</p>
      <div class="lp-cta-row" style="justify-content:center">
        <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp bí mật ngay" : "Start Secret WhatsApp Chat"}</a>
        <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Gửi yêu cầu qua Form" : "Inquire via Form"}</a>
      </div>
    </section>`;

  bindInquiryButtons();
  renderTestimonialsGrid("vn-proposal-testimonials");
}

/* ==========================================================================
   Dedicated SEO Landing Page: Ao Dai Photoshoot Saigon (Ho Chi Minh City)
   ========================================================================== */

function renderAoDaiSaigonPage() {
  const isVi = lang === "vi";
  const c = CFG.contact || {};
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waText = isVi
    ? "Chào SINX PHOTO, mình muốn tư vấn chụp ảnh Áo Dài tại Sài Gòn (TP.HCM)."
    : "Hi SINX PHOTO, I'd love to inquire about an Ao Dai photoshoot in Saigon (Ho Chi Minh City).";
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}` : "/contact/?service=Couple%20Session";

  const featuredSlugs = [
    "ben-lily-saigon",
    "ngoc-nguyet-saigon",
    "thanh-nhi-saigon",
    "harmuqri-erza-saigon",
    "michael-ivana-saigon",
    "viet-trinh-saigon",
  ];
  const allStories = CFG.stories || [];
  const featuredStories = featuredSlugs.map((slug) => allStories.find((s) => s.slug === slug)).filter(Boolean);

  const heritageSpots = [
    {
      photo: "thanh-nhi-prewedding-saigon-03",
      tagEn: "SPOT 01 · 08:00 – 10:00",
      tagVi: "ĐỊA ĐIỂM 01 · 08:00 – 10:00",
      titleEn: "Ho Chi Minh City Museum of Fine Arts",
      titleVi: "Bảo tàng Mỹ thuật TP.HCM",
      descEn:
        "Yellow French-Indochine colonnades, louvered green shutters, patterned vintage tiles, and a grand spiral staircase — flattering white, crimson, and pastel silk Ao Dai.",
      descVi:
        "Hành lang tường vàng Đông Dương, cửa chớp xanh, gạch bông cổ điển và cầu thang xoắn ấn tượng — cực kỳ tôn dáng Áo Dài lụa trắng, đỏ đô hay màu pastel.",
    },
    {
      photo: "harmuqri-erza-couple-saigon-01",
      tagEn: "SPOT 02 · MORNING OR AFTERNOON",
      tagVi: "ĐỊA ĐIỂM 02 · SÁNG HOẶC CHIỀU",
      titleEn: "Ho Chi Minh City Museum (Gia Long Palace)",
      titleVi: "Bảo tàng TP.HCM (Dinh Gia Long)",
      descEn:
        "Sweeping neoclassical marble stairs, high arched windows, and shaded heritage courtyards — comfortable even on warm Saigon days.",
      descVi:
        "Cầu thang đá cổ điển, ô cửa vòm cao đón nắng dịu và sân vườn rợp bóng cây — thoáng mát dễ chịu ngay cả những trưa Sài Gòn nắng ấm.",
    },
    {
      photo: "saigon-couple-michael-ivana-01",
      tagEn: "SPOT 03 · 06:15 – 08:15 SUNRISE",
      tagVi: "ĐỊA ĐIỂM 03 · BÌNH MINH 06:15 – 08:15",
      titleEn: "Saigon Opera House & Central Post Office",
      titleVi: "Nhà hát Thành phố & Bưu điện Trung tâm",
      descEn:
        "Peaceful early-morning boulevards bathed in soft golden light before traffic arrives, finished with a candid Saigon iced coffee stop on a quiet sidewalk.",
      descVi:
        "Đại lộ trung tâm Quận 1 ngập nắng sớm tinh khôi khi phố còn vắng người, kết thúc bằng vài khung hình cà phê sữa đá Sài Gòn đầy tự nhiên.",
    },
    {
      photo: "saigon-blossoms",
      tagEn: "SPOT 04 · OLD SAIGON & 35MM FILM",
      tagVi: "ĐỊA ĐIỂM 04 · PHỐ CŨ & FILM 35MM",
      titleEn: "Blossom Paths, Old Apartments & District 5 Temples",
      titleVi: "Đường hoa ven sông, Chung cư cũ & Chùa cổ",
      descEn:
        "Flowering riverfront walkways, nostalgic wooden apartment staircases, and tranquil incense-lit temple courtyards — made for timeless color or 35mm analog film.",
      descVi:
        "Con đường hoa ven sông, cầu thang chung cư xưa hoài niệm và sân chùa cổ yên bình — sinh ra để lưu giữ trên ảnh màu trong trẻo hoặc cuộn film 35mm.",
    },
  ];

  const prepSteps = [
    {
      num: "01",
      titleEn: "Ao Dai Rentals & Express Tailors",
      titleVi: "Gợi ý tiệm thuê & may nhanh Áo Dài",
      descEn:
        "We share our curated District 1 & 3 boutique shortlist carrying matching couple sets and international sizes — plus color tips that pop against Saigon's heritage walls.",
      descVi:
        "Gửi sẵn danh sách các tiệm thuê Áo Dài uy tín và tiệm may nhanh 24–48h tại Quận 1 – Quận 3 (đủ size quốc tế, có đồ đôi) kèm tư vấn màu sắc ăn khớp bối cảnh.",
    },
    {
      num: "02",
      titleEn: "Bilingual Hotel Hair & Makeup",
      titleVi: "Kết nối Makeup tận khách sạn",
      descEn:
        "Optional vetted English-speaking hair & makeup artists who come to your hotel before sunrise for classic sleek buns, soft waves, and humidity-proof natural makeup.",
      descVi:
        "Kết nối chuyên viên trang điểm song ngữ đến tận khách sạn từ sáng sớm — tinh tế với tóc búi gọn thanh lịch hoặc uốn lơi tự nhiên hợp khí hậu Sài Gòn.",
    },
    {
      num: "03",
      titleEn: "Graceful, Unposed Direction",
      titleVi: "Hướng dẫn di chuyển tự nhiên",
      descEn:
        "No stiff hands or awkward pageant poses — we guide effortless walking, gentle movement so the silk flows naturally, and real moments between the two of you.",
      descVi:
        "Không tạo dáng gượng gạo — tụi mình gợi ý bước đi nhẹ nhàng để tà lụa bay tự nhiên, giữ trọn thần thái trang nhã và tương tác chân thật của hai bạn.",
    },
    {
      num: "04",
      titleEn: "48h Sneak Peeks & Optional 35mm Film",
      titleVi: "Ảnh Preview 48h & Tùy chọn Film 35mm",
      descEn:
        "Receive 15–20 hand-edited digital highlights within 48 hours to share on your trip, full gallery in 7–10 days, plus optional Kodak Portra or B&W 35mm film rolls.",
      descVi:
        "Nhận trước 15–20 ảnh chỉnh kỹ trong vòng 48 giờ để kịp chia sẻ ngay trong chuyến đi, trọn bộ sau 7–10 ngày — tùy chọn chụp kèm cuộn film 35mm.",
    },
  ];

  const aoDaiFaqs = [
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

  const aoDaiPkgs = (CFG.packages || []).filter((p) => p.id === "Couple Session" || p.id === "Pre-wedding");
  const pkgCardsHtml = aoDaiPkgs
    .map((pkg) => {
      const tag = isVi ? pkg.tagVi : pkg.tagEn;
      const title = isVi ? pkg.titleVi : pkg.titleEn;
      const price = isVi ? pkg.priceVi : pkg.priceEn;
      const duration = isVi ? pkg.durationVi : pkg.durationEn;
      const desc = isVi ? pkg.descVi : pkg.descEn;
      const inc = isVi ? pkg.includesVi : pkg.includesEn;
      const cta = isVi ? "Tư vấn gói chụp Áo Dài" : "Inquire about this package";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");

  const storiesHtml = featuredStories
    .map((s, idx) => {
      const photos = s.photos || [];
      const coverItem = photos.find((p) => p.highlight) || photos[0];
      const coverKey = coverItem ? coverItem.photo : "ben-lily-03";
      const sTitle = isVi ? s.vi || s.en : s.en;
      const sMeta = isVi ? s.metaVi || s.dateVi || "Sài Gòn, Việt Nam" : s.metaEn || s.dateEn || "Ho Chi Minh City, Vietnam";
      const href = pageUrl(`/portfolio/${s.slug}/`);
      return `<a class="story" href="${escHtml(href)}">
        <div class="story-media">
          ${pictureMarkup(coverKey, sTitle, {
            sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
            loading: idx < 2 ? "eager" : "lazy",
            priority: idx === 0,
          })}
        </div>
        <div class="story-meta">
          <span class="eyebrow">${escHtml(sMeta)}</span>
          <h3>${escHtml(sTitle)}</h3>
        </div>
      </a>`;
    })
    .join("");

  $("main").innerHTML = `
    <section class="section">
      <nav class="lp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${isVi ? "Trang chủ" : "Home"}</a>
        <span aria-hidden="true">/</span>
        <span>${isVi ? "Chụp Ảnh Áo Dài Sài Gòn" : "Ao Dai Photoshoot Saigon"}</span>
      </nav>
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "SÀI GÒN (TP.HCM) · ÁO DÀI CẶP ĐÔI, DI SẢN & DU LỊCH" : "SAIGON (HO CHI MINH CITY) · AO DAI HERITAGE & COUPLE PORTRAITS"}</span>
        <h1>${isVi ? "Chụp Ảnh Áo Dài Sài Gòn (TP.HCM) — Tự Nhiên & Tinh Tế" : "Ao Dai Photoshoot Saigon — Editorial, Authentic & Unposed"}</h1>
        <p class="muted">${
          isVi
            ? "Lưu giữ vẻ đẹp thanh lịch của tà Áo Dài giữa kiến trúc Đông Dương, những con phố ngập nắng sớm và không khí yên bình của Sài Gòn. Ekip song ngữ Anh – Việt, hỗ trợ gợi ý tiệm thuê/may Áo Dài uy tín (đủ size quốc tế), kết nối makeup tận khách sạn và gửi trước ảnh preview trong vòng 48 giờ."
            : "Celebrate Vietnamese heritage in Ho Chi Minh City with a relaxed, documentary-style Ao Dai photoshoot. Whether you are visiting couples, Viet Kieu reconnecting with family roots, or celebrating an engagement, we share vetted Saigon Ao Dai rental & hotel makeup referrals, guide crowd-free sunrise Indochine routes, and deliver sneak peeks within 48 hours."
        }</p>
        <div class="lp-cta-row">
          <a class="btn" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp tư vấn & thuê Áo Dài" : "Chat on WhatsApp (Rentals & Dates)"}</a>
          <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Kiểm tra lịch & nhận báo giá" : "Check Availability & Rates"}</a>
        </div>
        <div class="lp-trust-strip" aria-label="Highlights">
          <span class="lp-trust-pill">${isVi ? "Gợi ý tiệm thuê Áo Dài Q.1–Q.3" : "Curated Ao Dai Rental Guide"}</span>
          <span class="lp-trust-pill">${isVi ? "Song ngữ Anh – Việt" : "English & Vietnamese"}</span>
          <span class="lp-trust-pill">${isVi ? "Ảnh preview sau 48 giờ" : "48h Sneak Peeks"}</span>
          <span class="lp-trust-pill">${isVi ? "Tùy chọn Film 35mm" : "Optional 35mm Film"}</span>
        </div>
      </div>

      <div class="section-top" style="margin-top:42px">
        <div>
          <span class="eyebrow">${isVi ? "ALBUM ÁO DÀI & DI SẢN THỰC TẾ" : "REAL SAIGON AO DAI & HERITAGE GALLERIES"}</span>
          <h2>${isVi ? "Những bộ ảnh Áo Dài & kiến trúc Sài Gòn đã thực hiện." : "Featured Ao Dai, tea ceremony & Saigon heritage stories."}</h2>
        </div>
        <a class="section-link" href="/portfolio/photography/?category=couple">${isVi ? "Xem tất cả album cặp đôi →" : "View all couple galleries →"}</a>
      </div>
      <div class="stories">${storiesHtml}</div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "4 BỐI CẢNH ĐẸP NHẤT CHO ÁO DÀI" : "4 ICONIC SAIGON HERITAGE LOCATIONS"}</span>
          <h2>${isVi ? "Những địa điểm chụp ảnh Áo Dài đậm chất Sài Gòn nhất." : "Best places for an Ao Dai photoshoot in Ho Chi Minh City."}</h2>
          <p class="muted">${
            isVi
              ? "Mỗi cung đường được chọn lọc để tôn lên đường nét thanh lịch của tà Áo Dài — kết hợp ánh sáng dịu buổi sớm và không gian kiến trúc Đông Dương ít đông người."
              : "Every stop is chosen to flatter flowing silk Ao Dai — pairing soft morning or window light with Saigon's most photogenic Indochine heritage spots."
          }</p>
        </div>
        <div class="dest-grid">
          ${heritageSpots
            .map(
              (sp) => `<article class="dest-card">
                ${pictureMarkup(sp.photo, isVi ? sp.titleVi : sp.titleEn, { sizes: "(max-width:900px) 100vw, 600px" })}
                <div class="dest-card-body">
                  <span class="eyebrow">${escHtml(isVi ? sp.tagVi : sp.tagEn)}</span>
                  <h3 style="margin-top:8px">${escHtml(isVi ? sp.titleVi : sp.titleEn)}</h3>
                  <p class="muted" style="margin:0">${escHtml(isVi ? sp.descVi : sp.descEn)}</p>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${isVi ? "CHUẨN BỊ GỌN NHẸ TỪ A–Z" : "STRESS-FREE STYLING & PREPARATION"}</span>
        <h2>${isVi ? "Mọi thứ đều đơn giản — ngay cả khi bạn lần đầu mặc Áo Dài." : "Everything you need for an effortless Saigon Ao Dai shoot."}</h2>
      </div>
      <div class="steps-grid">
        ${prepSteps
          .map(
            (st) => `<article class="step-card">
              <span class="eyebrow">${escHtml(st.num)}</span>
              <h3>${escHtml(isVi ? st.titleVi : st.titleEn)}</h3>
              <p class="muted">${escHtml(isVi ? st.descVi : st.descEn)}</p>
            </article>`,
          )
          .join("")}
      </div>

      <div class="lp-fit-grid">
        <div class="lp-fit-card">
          <span class="eyebrow">${isVi ? "MẸO CHỌN MÀU & CHẤT LIỆU" : "SAIGON AO DAI COLOR & FABRIC TIPS"}</span>
          <h3>${isVi ? "Chọn bảng màu Áo Dài để ảnh vượt thời gian" : "What photographs best against Saigon’s heritage backdrop"}</h3>
          <ul>
            <li>${isVi ? "Trắng ngà, kem, đỏ đô, xanh cổ vịt hoặc pastel dịu cực kỳ nổi bật trên nền tường vàng Bảo tàng Mỹ thuật và hàng cây xanh Quận 1." : "Ivory white, deep crimson, emerald, or muted pastel silk pops effortlessly against Saigon’s yellow Indochine walls and tropical greenery."}</li>
            <li>${isVi ? "Chất liệu lụa tơ tằm, organza hoặc linen thoáng mát giúp di chuyển thoải mái trong khí hậu Sài Gòn và tạo độ bay mềm mại khi dạo phố." : "Breathable silk, organza, or linen keeps you cool in Saigon’s tropical warmth while giving graceful movement as you walk."}</li>
            <li>${isVi ? "Một bó hoa sen tươi, hoa loa kèn trắng hoặc chiếc nón lá mộc là điểm nhấn tinh tế mà không cần phụ kiện rườm rà." : "A simple bunch of fresh lotus flowers, white lilies, or a classic conical hat (Non La) adds authentic charm without feeling over-styled."}</li>
          </ul>
        </div>
        <div class="lp-fit-card is-muted">
          <span class="eyebrow">${isVi ? "PHONG CÁCH SINX PHOTO" : "THE SINX PHOTO APPROACH"}</span>
          <h3>${isVi ? "Thanh lịch, văn hóa — tuyệt đối không 'hóa trang'" : "Timeless cultural storytelling, never stiff tourist clichés"}</h3>
          <ul>
            <li>${isVi ? "Thay vì đứng nghiêm nhìn thẳng máy ảnh, hai bạn trò chuyện, nắm tay dạo bước và thưởng thức nhịp sống sáng sớm Sài Gòn." : "Instead of rigid pageant poses, we capture candid laughter, quiet glances, and natural movement through real Saigon streets."}</li>
            <li>${isVi ? "Giữ nguyên tông da tự nhiên và màu vải lụa chân thực — kết hợp hài hòa giữa ảnh màu trong trẻo và khung hình đen trắng cổ điển." : "True-to-life skin tones and accurate silk colors — balanced between luminous color portraits and classic black-and-white frames."}</li>
            <li>${isVi ? "Không phụ phí di chuyển nội thành TP.HCM; có thể kết hợp thêm 1 bộ trang phục hiện đại nếu đặt gói nửa ngày." : "Zero local Ho Chi Minh City travel fees; easily pair Ao Dai with a contemporary sunset outfit on our half-day pre-wedding option."}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "GÓI CHỤP ÁO DÀI THAM KHẢO" : "INDICATIVE STARTING RATES"}</span>
          <h2>${isVi ? "Các gói chụp ảnh Áo Dài tại Sài Gòn (TP.HCM)." : "Saigon Ao Dai & heritage photoshoot packages."}</h2>
          <p class="muted">${
            isVi
              ? "* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết."
              : "* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details."
          }</p>
        </div>
        <div class="services-grid">${pkgCardsHtml}</div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẢM NHẬN TỪ KHÁCH HÀNG" : "COUPLE REVIEWS"}</span>
        <h2>${isVi ? "Chia sẻ từ các cặp đôi đã chụp Áo Dài cùng SINX PHOTO." : "Kind words from couples who shot with us in Saigon."}</h2>
      </div>
      <div class="testimonials-grid" id="ao-dai-testimonials"></div>
    </section>

    <section class="section faq" id="ao-dai-faq">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CÂU HỎI THƯỜNG GẶP · ÁO DÀI SÀI GÒN" : "AO DAI PHOTOSHOOT SAIGON FAQ"}</span>
        <h2>${isVi ? "Giải đáp về thuê Áo Dài, giờ chụp, makeup & chi phí." : "Questions travelers & couples ask before an Ao Dai shoot in Saigon."}</h2>
      </div>
      ${aoDaiFaqs
        .map(
          (f) => `<details>
            <summary>${escHtml(isVi ? f.qVi : f.qEn)}</summary>
            <p>${escHtml(isVi ? f.aVi : f.aEn)}</p>
          </details>`,
        )
        .join("")}
      <div class="faq-cta-row">
        <a class="btn" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp nhận danh sách tiệm Áo Dài" : "Message for Ao Dai Rental List"}</a>
        <a class="btn light" href="/saigon-wedding-photographer/">${isVi ? "Chụp phóng sự cưới Sài Gòn" : "Saigon Wedding Photographer"}</a>
        <a class="btn light" href="/ho-chi-minh-city-couple-photographer/">${isVi ? "Chụp cặp đôi TP.HCM" : "Ho Chi Minh City Couple Photographer"}</a>
        <a class="btn light" href="/blog/ao-dai-saigon-guide/">${isVi ? "Đọc Top 10 điểm chụp Áo Dài" : "Read Top 10 Saigon Ao Dai Spots"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${isVi ? "LƯU GIỮ NÉT ĐẸP SÀI GÒN" : "TIMELESS SAIGON HERITAGE"}</span>
      <h2>${isVi ? "Cùng lên lịch buổi sáng chụp Áo Dài thật nhẹ nhàng tại Sài Gòn." : "Let’s plan your sunrise Ao Dai walk in Ho Chi Minh City."}</h2>
      <p>${
        isVi
          ? "Gửi ngày bạn ở TP.HCM qua WhatsApp hoặc form — SINX PHOTO sẽ gửi ngay lịch trống, gợi ý tiệm thuê Áo Dài uy tín và lộ trình ánh sáng đẹp nhất."
          : "Send us your Ho Chi Minh City dates over WhatsApp or our quick form — we reply within 24 hours with availability, trusted Ao Dai rental shops, and a custom 2-hour route."
      }</p>
      <div class="lp-cta-row" style="justify-content:center">
        <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp ngay" : "Chat on WhatsApp"}</a>
        <a class="btn light" href="/contact/?service=Couple%20Session">${isVi ? "Đặt lịch qua Form" : "Inquire via Form"}</a>
      </div>
    </section>`;

  bindInquiryButtons();
  renderTestimonialsGrid("ao-dai-testimonials");
}

/* ==========================================================================
   Dedicated SEO Landing Page: Saigon Wedding Photographer (Ho Chi Minh City)
   ========================================================================== */

function renderSaigonWeddingPage() {
  const isVi = lang === "vi";
  const c = CFG.contact || {};
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waText = isVi
    ? "Chào SINX PHOTO, tụi mình muốn kiểm tra lịch trống và nhận tư vấn chụp/quay phóng sự cưới tại Sài Gòn (TP.HCM)."
    : "Hi SINX PHOTO, we're planning our wedding in Ho Chi Minh City (Saigon) and would love to check your availability and packages.";
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}` : "/contact/?service=Wedding%20day";

  const featuredSlugs = [
    "phong-thanh-saigon",
    "henry-kathy-saigon",
    "ngoc-nguyet-saigon",
    "minh-uyen-saigon",
    "binh-ha-saigon",
    "quan-thuy-saigon",
  ];
  const allStories = CFG.stories || [];
  const featuredStories = featuredSlugs.map((slug) => allStories.find((s) => s.slug === slug)).filter(Boolean);

  const venueStyles = [
    {
      photo: "ngoc-nguyet-085",
      tagEn: "TEA CEREMONY · LỄ GIA TIÊN",
      tagVi: "LỄ GIA TIÊN · TRUYỀN THỐNG & VIỆT KIỀU",
      titleEn: "Vietnamese Tea Ceremonies & Cross-Cultural Families",
      titleVi: "Lễ Gia Tiên & Đám cưới Đa văn hóa",
      descEn:
        "Bilingual English–Vietnamese presence bridging both families smoothly — honoring every ancestral altar ritual, tea pour, jewelry gift, and proud parental tear.",
      descVi:
        "Ekip song ngữ Anh – Việt kết nối nhịp nhàng hai họ — nâng niu từng nghi thức dâng hương, rót trà, trao sính lễ và ánh mắt tự hào của ba mẹ.",
    },
    {
      photo: "phong-thanh-50",
      tagEn: "GRAND BALLROOMS · GEM CENTER · WHITE PALACE · REX",
      tagVi: "SẢNH TIỆC SANG TRỌNG · GEM CENTER · WHITE PALACE · REX",
      titleEn: "Luxury Ballroom & Heritage Hotel Weddings",
      titleVi: "Tiệc cưới Sảnh lớn & Khách sạn Di sản",
      descEn:
        "Experienced across GEM Center, White Palace, Rex Hotel, and Asiana Plaza — mastering mixed stage lighting for crisp speeches, entrances, and candid guest joy.",
      descVi:
        "Am hiểu ánh sáng thực tế tại GEM Center, White Palace, Rex Hotel, Asiana Plaza — ghi lại trọn vẹn khoảnh khắc tiến lễ, bài phát biểu và không khí tiệc tối.",
    },
    {
      photo: "minh-uyen-20",
      tagEn: "INTIMATE BOUTIQUE · THE MYST · PARK HYATT",
      tagVi: "TIỆC THÂN MẬT · THE MYST · PARK HYATT",
      titleEn: "Intimate & Boutique Hotel Celebrations",
      titleVi: "Tiệc cưới Thân mật (30–100 khách)",
      descEn:
        "Quiet, unobtrusive storytelling tailored for 30–100 guest celebrations at The Myst Dong Khoi, Park Hyatt, and Villa Song where closeness matters most.",
      descVi:
        "Phong cách tác nghiệp nhẹ nhàng, tôn trọng sự riêng tư cho những bữa tiệc ấm cúng tại The Myst Đồng Khởi, Park Hyatt hay Villa Sông.",
    },
    {
      photo: "henry-kathy-chloe-gallery-049",
      tagEn: "GARDEN & RIVERSIDE · CHLOE GALLERY · SOFÉ · THAO DIEN",
      tagVi: "SÂN VƯỜN & VEN SÔNG · CHLOE GALLERY · SOFÉ · THẢO ĐIỀN",
      titleEn: "Outdoor Garden & Riverside Vows",
      titleVi: "Tiệc cưới Sân vườn & Ven sông",
      descEn:
        "Golden-hour vows at Chloe Gallery, SOFÉ Coffee, and private Thao Dien villas — transitioning seamlessly into warm string-light dinners and lively dancefloors.",
      descVi:
        "Lời thề nguyện dưới nắng hoàng hôn tại Chloe Gallery, SOFÉ Coffee và các biệt thự Thảo Điền — nối tiếp bằng bữa tiệc tối dưới ánh đèn dây rực rỡ.",
    },
  ];

  const workflowSteps = [
    {
      num: "01",
      titleEn: "Timeline & Lighting Consultation",
      titleVi: "Tư vấn Timeline & Ánh sáng Ngày cưới",
      descEn:
        "Before your wedding, we review your Lễ Gia Tiên schedule, venue light, and 15-minute couple portrait window so the day flows without stress.",
      descVi:
        "Trước ngày cưới, ekip rà soát lịch trình Lễ Gia Tiên, ánh sáng sảnh tiệc và 15 phút chụp chân dung hai bạn để cả ngày diễn ra thật thong thả.",
    },
    {
      num: "02",
      titleEn: "Two Complementary Documentary Angles",
      titleVi: "Hai góc máy Phóng sự Song song",
      descEn:
        "No stopping moments to re-pose. While one lens holds tight on vows and parents' hands, the second captures wide architecture and real guest reactions.",
      descVi:
        "Không cắt ngang cảm xúc để diễn lại. Một máy giữ trọn ánh mắt, giọt nước mắt cận cảnh — máy còn lại ôm trọn không gian và nụ cười khách mời.",
    },
    {
      num: "03",
      titleEn: "Unified Photo + Documentary Film & SDE",
      titleVi: "Combo Chụp + Quay Đồng bộ & SDE",
      descEn:
        "Book Photo & Video under one roof for cohesive color, live vow/speech audio, zero crew clashes, and optional Same Day Edit (SDE) screened at dinner.",
      descVi:
        "Đặt trọn gói Chụp & Quay cùng một ekip để đồng nhất màu sắc, thu âm lời thề nguyện thật, không che góc máy và có thể dựng nhanh SDE chiếu ngay tiệc tối.",
    },
    {
      num: "04",
      titleEn: "3-Layer Backup & 48h Sneak Peeks",
      titleVi: "Sao lưu 3 lớp & Preview sau 48h",
      descEn:
        "Dual-card recording on every camera, triple-redundancy backup the same night, 30–50 hand-edited highlights in 48 hours, and full gallery in 3–4 weeks.",
      descVi:
        "Ghi song song 2 thẻ nhớ trên mọi máy, sao lưu 3 lớp ngay đêm tiệc, giao trước 30–50 ảnh preview đẹp trong 48 giờ và trọn bộ album sau 3–4 tuần.",
    },
  ];

  const weddingFaqs = [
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

  const weddingPkgs = (CFG.packages || []).filter((p) => p.id === "Wedding day" || p.id === "Elopement");
  const pkgCardsHtml = weddingPkgs
    .map((pkg) => {
      const tag = isVi ? pkg.tagVi : pkg.tagEn;
      const title = isVi ? pkg.titleVi : pkg.titleEn;
      const price = isVi ? pkg.priceVi : pkg.priceEn;
      const duration = isVi ? pkg.durationVi : pkg.durationEn;
      const desc = isVi ? pkg.descVi : pkg.descEn;
      const inc = isVi ? pkg.includesVi : pkg.includesEn;
      const cta = isVi ? "Nhận báo giá chi tiết ngày cưới" : "Inquire about this wedding package";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");

  const storiesHtml = featuredStories
    .map((s, idx) => {
      const coverKey = s.img || ((s.photos && s.photos[0] && s.photos[0].photo) || "phong-thanh-50");
      const sTitle = isVi ? s.vi || s.en : s.en;
      const sMeta = isVi ? s.metaVi || s.dateVi || "Sài Gòn, Việt Nam" : s.metaEn || s.dateEn || "Ho Chi Minh City, Vietnam";
      const href = pageUrl(`/portfolio/${s.slug}/`);
      return `<a class="story" href="${escHtml(href)}">
        <div class="story-media">
          ${pictureMarkup(coverKey, sTitle, {
            sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
            loading: idx < 2 ? "eager" : "lazy",
            priority: idx === 0,
          })}
        </div>
        <div class="story-meta">
          <span class="eyebrow">${escHtml(sMeta)}</span>
          <h3>${escHtml(sTitle)}</h3>
        </div>
      </a>`;
    })
    .join("");

  $("main").innerHTML = `
    <section class="section">
      <nav class="lp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${isVi ? "Trang chủ" : "Home"}</a>
        <span aria-hidden="true">/</span>
        <span>${isVi ? "Chụp Phóng Sự Cưới Sài Gòn" : "Saigon Wedding Photographer"}</span>
      </nav>
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "TP.HCM (SÀI GÒN) · PHÓNG SỰ NGÀY CƯỚI, LỄ GIA TIÊN & SDE" : "HO CHI MINH CITY (SAIGON) · DOCUMENTARY WEDDING PHOTO & FILM"}</span>
        <h1>${isVi ? "Chụp & Quay Phóng Sự Cưới Sài Gòn (TP.HCM) — Tự Nhiên & Chân Thật" : "Saigon Wedding Photographer — Honest Reportage, Tea Ceremonies & Films"}</h1>
        <p class="muted">${
          isVi
            ? "Lưu giữ ngày cưới của hai bạn tại TP.HCM bằng cảm xúc nguyên bản không sắp đặt — từ Lễ Gia Tiên ấm áp buổi sáng, tiệc cưới thân mật đến đại tiệc tại GEM Center, Chloe Gallery, The Myst, Rex Hotel hay White Palace. Ekip song ngữ Anh – Việt, có combo Chụp + Quay đồng bộ & SDE chiếu tiệc, sao lưu 3 lớp và giao trước ảnh preview sau 48 giờ."
            : "Your Ho Chi Minh City wedding day should feel lived-in, never staged. SINX PHOTO is an English-speaking Saigon wedding photographer and unified documentary film team experienced across Tea Ceremonies (Lễ Gia Tiên), intimate boutique hotels, garden vows, and grand ballrooms — backed by dual-card redundancy, optional Same Day Edit (SDE), and 48-hour previews."
        }</p>
        <div class="lp-cta-row">
          <a class="btn" href="/contact/?service=Wedding%20day">${isVi ? "Kiểm tra lịch trống & nhận báo giá" : "Check Wedding Date & Rates"}</a>
          <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp tư vấn trực tiếp" : "Chat on WhatsApp"}</a>
        </div>
        <div class="lp-trust-strip" aria-label="Highlights">
          <span class="lp-trust-pill">${isVi ? "Song ngữ Anh – Việt" : "Bilingual EN / VI Team"}</span>
          <span class="lp-trust-pill">${isVi ? "Combo Chụp + Quay & SDE" : "Unified Photo + Film & SDE"}</span>
          <span class="lp-trust-pill">${isVi ? "Sao lưu 2 thẻ nhớ · 3 lớp" : "Dual-Card · 3x Backup"}</span>
          <span class="lp-trust-pill">${isVi ? "30–50 ảnh Preview sau 48h" : "48h Wedding Previews"}</span>
        </div>
      </div>

      <div class="section-top" style="margin-top:42px">
        <div>
          <span class="eyebrow">${isVi ? "ALBUM PHÓNG SỰ CƯỚI THỰC TẾ" : "REAL SAIGON WEDDING GALLERIES"}</span>
          <h2>${isVi ? "Những ngày cưới trọn vẹn cảm xúc tại Sài Gòn." : "Featured documentary weddings across Ho Chi Minh City."}</h2>
        </div>
        <a class="section-link" href="/portfolio/photography/?category=wedding">${isVi ? "Xem tất cả album ngày cưới →" : "View all wedding galleries →"}</a>
      </div>
      <div class="stories">${storiesHtml}</div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "AM HIỂU MỌI KHÔNG GIAN CƯỚI SÀI GÒN" : "SAIGON VENUES & CEREMONIES WE KNOW BY HEART"}</span>
          <h2>${isVi ? "Từ Lễ Gia Tiên truyền thống đến sảnh tiệc 5 sao & tiệc sân vườn." : "From Vietnamese Tea Ceremonies to luxury ballrooms & garden vows."}</h2>
          <p class="muted">${
            isVi
              ? "Dù là ngôi nhà ấm cúng buổi sáng hay ánh đèn phức tạp của sảnh tiệc 400 khách buổi tối, chúng tôi luôn làm chủ ánh sáng và giữ nhịp tác nghiệp tinh tế, không làm gián đoạn cảm xúc."
              : "Whether photographing candlelit ancestral altars at dawn or mixed stage lighting in a 400-guest ballroom, we anticipate key moments quietly and keep every color true."
          }</p>
        </div>
        <div class="dest-grid">
          ${venueStyles
            .map(
              (v) => `<article class="dest-card">
                ${pictureMarkup(v.photo, isVi ? v.titleVi : v.titleEn, { sizes: "(max-width:900px) 100vw, 600px" })}
                <div class="dest-card-body">
                  <span class="eyebrow">${escHtml(isVi ? v.tagVi : v.tagEn)}</span>
                  <h3 style="margin-top:8px">${escHtml(isVi ? v.titleVi : v.titleEn)}</h3>
                  <p class="muted" style="margin:0">${escHtml(isVi ? v.descVi : v.descEn)}</p>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${isVi ? "QUY TRÌNH PHÓNG SỰ CHUYÊN NGHIỆP" : "HOW WE COVER YOUR WEDDING DAY"}</span>
        <h2>${isVi ? "Yên tâm tận hưởng ngày cưới — mọi khoảnh khắc đã có ekip lo." : "Presence without intrusion, backed by pro-grade reliability."}</h2>
      </div>
      <div class="steps-grid">
        ${workflowSteps
          .map(
            (st) => `<article class="step-card">
              <span class="eyebrow">${escHtml(st.num)}</span>
              <h3>${escHtml(isVi ? st.titleVi : st.titleEn)}</h3>
              <p class="muted">${escHtml(isVi ? st.descVi : st.descEn)}</p>
            </article>`,
          )
          .join("")}
      </div>

      <div class="lp-fit-grid">
        <div class="lp-fit-card">
          <span class="eyebrow">${isVi ? "VÌ SAO CÁC CẶP ĐÔI CHỌN SINX PHOTO" : "WHY SAIGON COUPLES TRUST US"}</span>
          <h3>${isVi ? "Phóng sự chân thật + Ảnh gia đình vẫn chỉn chu" : "Unscripted emotion alongside graceful family portraits"}</h3>
          <ul>
            <li>${isVi ? "Cân bằng tinh tế: 85% thời gian bắt trọn cảm xúc tự nhiên, 15% hướng dẫn nhanh gọn các bức ảnh gia đình hai họ trang trọng để ông bà ba mẹ hài lòng." : "The best of both worlds: authentic unposed reportage all day plus a concise, stress-free family portrait session that parents treasure."}</li>
            <li>${isVi ? "Màu sắc trung thực, bền vững theo thời gian — không chạy theo preset gắt hay chỉnh da mất tự nhiên." : "Timeless, true-to-life color grading and classic black-and-white frames that still look editorial decades from now."}</li>
            <li>${isVi ? "Báo giá minh bạch ngay từ đầu, hợp đồng song ngữ Anh – Việt rõ ràng, tuyệt đối không phát sinh phí ẩn." : "Clear upfront quotes, bilingual EN/VI contracts, and zero hidden fees for overtime surprises or travel within HCMC."}</li>
          </ul>
        </div>
        <div class="lp-fit-card is-muted">
          <span class="eyebrow">${isVi ? "COMBO CHỤP + QUAY PHIM PHÓNG SỰ" : "UNIFIED PHOTO + FILM & SDE"}</span>
          <h3>${isVi ? "Lưu giữ cả ánh nhìn lẫn giọng nói thật của ngày cưới" : "Preserve both the look and real voices of your day"}</h3>
          <ul>
            <li>${isVi ? "Thu âm trực tiếp lời dặn dò của cha mẹ trong Lễ Gia Tiên, lời thề nguyện và bài phát biểu trong tiệc tối." : "Clean wireless audio capturing parent blessings during Lễ Gia Tiên, personal vows, and evening toasts."}</li>
            <li>${isVi ? "Tùy chọn dựng phim nhanh SDE (Same Day Edit) chiếu ngay trên màn hình LED tối tiệc khiến cả khán phòng vỡ òa." : "Optional Same Day Edit (SDE) film edited on-site and screened during your evening reception."}</li>
            <li>${isVi ? "Xem ngay các phim cưới thực tế tại mục Quay Phim để cảm nhận nhịp dựng và màu sắc đồng bộ." : "Watch real Saigon & destination wedding films in our Videography showcase to hear our storytelling style."}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "GÓI CHỤP PHÓNG SỰ CƯỚI THAM KHẢO" : "INDICATIVE STARTING RATES"}</span>
          <h2>${isVi ? "Các gói chụp phóng sự cưới tại Sài Gòn (TP.HCM)." : "Ho Chi Minh City documentary wedding packages."}</h2>
          <p class="muted">${
            isVi
              ? "* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết."
              : "* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details."
          }</p>
        </div>
        <div class="services-grid">${pkgCardsHtml}</div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẢM NHẬN TỪ CÔ DÂU CHÚ RỂ" : "COUPLE REVIEWS"}</span>
        <h2>${isVi ? "Chia sẻ từ các cặp đôi đã tin gửi ngày cưới cho SINX PHOTO." : "Kind words from couples whose weddings we documented."}</h2>
      </div>
      <div class="testimonials-grid" id="saigon-wedding-testimonials"></div>
    </section>

    <section class="section faq" id="saigon-wedding-faq">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CÂU HỎI THƯỜNG GẶP · PHÓNG SỰ CƯỚI" : "SAIGON WEDDING PHOTOGRAPHY FAQ"}</span>
        <h2>${isVi ? "Giải đáp mọi thắc mắc trước khi đặt lịch chụp ngày cưới." : "Questions couples ask before booking their Saigon wedding team."}</h2>
      </div>
      ${weddingFaqs
        .map(
          (f) => `<details>
            <summary>${escHtml(isVi ? f.qVi : f.qEn)}</summary>
            <p>${escHtml(isVi ? f.aVi : f.aEn)}</p>
          </details>`,
        )
        .join("")}
      <div class="faq-cta-row">
        <a class="btn" href="/contact/?service=Wedding%20day">${isVi ? "Kiểm tra lịch trống ngày cưới" : "Check Your Wedding Date"}</a>
        <a class="btn light" href="/vietnam-destination-wedding-photographer/">${isVi ? "Đám cưới điểm đến (Đà Nẵng, Phú Quốc)" : "Vietnam Destination Weddings"}</a>
        <a class="btn light" href="/portfolio/videography/">${isVi ? "Xem Phim Phóng Sự Cưới & SDE" : "Watch Wedding Films & SDE"}</a>
        <a class="btn light" href="/blog/vietnamese-tea-ceremony-guide/">${isVi ? "Cẩm nang Lễ Gia Tiên" : "Tea Ceremony Guide"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${isVi ? "GIỮ LỊCH EKIP CHÍNH CHO NGÀY TRỌNG ĐẠI" : "BOOKING SAIGON & VIETNAM WEDDINGS"}</span>
      <h2>${isVi ? "Kể cho chúng tôi nghe về ngày cưới của hai bạn." : "Tell us about your Ho Chi Minh City wedding day."}</h2>
      <p>${
        isVi
          ? "Gửi ngày cưới dự kiến, địa điểm tổ chức và nhu cầu Chụp / Combo Chụp + Quay SDE — SINX PHOTO sẽ phản hồi trong vòng 24 giờ kèm lịch trống và báo giá chi tiết."
          : "Share your wedding date, venue, and whether you’d like Photo or unified Photo + Film — we reply within 24 hours with availability and a transparent quote."
      }</p>
      <div class="lp-cta-row" style="justify-content:center">
        <a class="btn light" href="/contact/?service=Wedding%20day">${isVi ? "Gửi yêu cầu đặt lịch" : "Check Availability via Form"}</a>
        <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp ngay" : "Chat on WhatsApp"}</a>
      </div>
    </section>`;

  bindInquiryButtons();
  renderTestimonialsGrid("saigon-wedding-testimonials");
}

/* ==========================================================================
   Dedicated SEO Landing Page: Vietnam Destination Wedding Photographer
   ========================================================================== */

function renderVietnamDestinationWeddingPage() {
  const isVi = lang === "vi";
  const c = CFG.contact || {};
  const waNum = String(c.whatsapp || "84358969306").replace(/[^0-9]/g, "");
  const waText = isVi
    ? "Chào SINX PHOTO, tụi mình muốn nhận tư vấn chụp/quay phóng sự đám cưới điểm đến tại Việt Nam (Đà Nẵng / Phú Quốc / Hồ Tràm / Đà Lạt)."
    : "Hi SINX PHOTO, we're planning a destination wedding in Vietnam and would love to check your availability and travel quote.";
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}` : "/contact/?service=Wedding%20day";

  const featuredSlugs = [
    "jack-jenna-danang",
    "david-thao-ho-tram",
    "irfan-atikah-danang-hoian",
    "binh-ha-dalat",
    "huy-diu-dak-nong",
    "edward-vicky-ho-tram",
  ];
  const allStories = CFG.stories || [];
  const featuredStories = featuredSlugs.map((slug) => allStories.find((s) => s.slug === slug)).filter(Boolean);

  const regions = [
    {
      photo: "jack-jenna-14",
      tagEn: "DA NANG & HOI AN · BEST FEB – AUG",
      tagVi: "ĐÀ NẴNG & HỘI AN · ĐẸP NHẤT THÁNG 2 – 8",
      titleEn: "InterContinental Da Nang, Ocean Resorts & Hoi An",
      titleVi: "Biển Đà Nẵng, Sơn Trà & Phố cổ Hội An",
      descEn:
        "Cliffside luxury at InterContinental Danang Sun Peninsula, private beachfront vows on My Khe, and romantic lantern-lit welcome dinners along Hoi An's riverfront.",
      descVi:
        "Sang trọng trên bán đảo Sơn Trà (InterContinental Đà Nẵng), lễ thề nguyện bên bãi biển riêng tư và tiệc chào đón lung linh ánh đèn lồng Hội An.",
    },
    {
      photo: "david-thao-melia-ho-tram-071",
      tagEn: "HO TRAM & PHU QUOC · BEST NOV – APR",
      tagVi: "HỒ TRÀM & PHÚ QUỐC · ĐẸP NHẤT THÁNG 11 – 4",
      titleEn: "Melia Ho Tram, The Grand & Phu Quoc Sunset Beaches",
      titleVi: "Meliá Hồ Tràm & Bãi biển Hoàng hôn Phú Quốc",
      descEn:
        "West-facing golden sunsets over calm waters, barefoot garden-to-beach ceremonies, and joyful starlit receptions at Vietnam's premier southern beach resorts.",
      descVi:
        "Hoàng hôn rực rỡ hướng Tây trên mặt biển lặng, lễ cưới ngoài trời thoáng đãng tại Meliá Hồ Tràm, The Grand và các resort biển hàng đầu Phú Quốc.",
    },
    {
      photo: "binh-ha-06",
      tagEn: "DA LAT · BEST NOV – MAY",
      tagVi: "ĐÀ LẠT · ĐẸP NHẤT THÁNG 11 – 5",
      titleEn: "Misty Pine Forests & Highland Boutique Estates",
      titleVi: "Đồi thông Sương sớm & Biệt thự Cao nguyên",
      descEn:
        "Crisp mountain air, sun-filtered pine clearings, and intimate candlelit dinners — ideal for editorial destination weddings and quiet elopements.",
      descVi:
        "Không khí se lạnh, nắng xuyên đồi thông và bữa tiệc tối bên ánh nến ấm cúng — sinh ra cho những đám cưới thân mật đậm chất điện ảnh.",
    },
    {
      photo: "huy-diu-40",
      tagEn: "ELOPEMENTS & MULTI-DAY CELEBRATIONS",
      tagVi: "ELOPEMENT & LỊCH TRÌNH 2–3 NGÀY",
      titleEn: "Central Highlands Elopements & Multi-Day Weekends",
      titleVi: "Elopement Thiên nhiên & Tiệc cưới Cuối tuần",
      descEn:
        "From waterfall vows in Dak Nong to 2–3 day cross-cultural weekends blending Welcome Cocktails, Vietnamese Tea Ceremonies, Indian rituals, and beach parties.",
      descVi:
        "Từ lời thề nguyện giữa thác Liêng Nung Đắk Nông đến hành trình 2–3 ngày kết hợp Welcome Dinner, Lễ Gia Tiên, nghi thức đa văn hóa và tiệc biển.",
    },
  ];

  const destSteps = [
    {
      num: "01",
      titleEn: "Arrive 1 Day Early & Scout On-Site",
      titleVi: "Đến sớm 1 ngày & Khảo sát Resort",
      descEn:
        "We fly in at least 24 hours ahead to walk the resort with your wedding planner, map sunset light, and verify covered Plan B spaces.",
      descVi:
        "Ekip luôn có mặt trước ít nhất 1 ngày để khảo sát góc nắng hoàng hôn, hướng gió biển và phương án dự phòng có mái che cùng wedding planner.",
    },
    {
      num: "02",
      titleEn: "Transparent At-Cost Travel Quotes",
      titleVi: "Báo phí di chuyển Minh bạch",
      descEn:
        "Exact domestic flights and modest crew accommodation quoted upfront at cost — zero hidden destination surcharges or surprise invoices.",
      descVi:
        "Vé máy bay nội địa và lưu trú của ekip được liệt kê rõ ràng theo chi phí thực tế ngay trong báo giá ban đầu — tuyệt đối không phí ẩn.",
    },
    {
      num: "03",
      titleEn: "Unified Photo + Documentary Film & SDE",
      titleVi: "Combo Chụp + Quay Đồng bộ & SDE",
      descEn:
        "One cohesive Saigon-based team traveling together — matching color palettes, wind-clean vow audio, and optional Same Day Edit (SDE) at dinner.",
      descVi:
        "Một ekip Chụp + Quay đồng bộ di chuyển cùng nhau — đồng nhất màu sắc, thu âm không dây trong trẻo giữa gió biển và tùy chọn dựng nhanh SDE.",
    },
    {
      num: "04",
      titleEn: "On-Site 3-Layer Backup & 48h Previews",
      titleVi: "Sao lưu 3 lớp tại Resort & Preview 48h",
      descEn:
        "Dual-card recording plus rugged SSD backups before leaving the resort, with 30–50 edited highlights delivered within 48 hours.",
      descVi:
        "Ghi song song 2 thẻ nhớ và sao lưu ổ cứng SSD 3 lớp ngay tại resort, gửi trước 30–50 ảnh đẹp sau 48 giờ khi khách mời vẫn còn đang vui tiệc.",
    },
  ];

  const destFaqs = [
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

  const destPkgs = (CFG.packages || []).filter((p) => p.id === "Wedding day" || p.id === "Elopement");
  const pkgCardsHtml = destPkgs
    .map((pkg) => {
      const tag = isVi ? pkg.tagVi : pkg.tagEn;
      const title = isVi ? pkg.titleVi : pkg.titleEn;
      const price = isVi ? pkg.priceVi : pkg.priceEn;
      const duration = isVi ? pkg.durationVi : pkg.durationEn;
      const desc = isVi ? pkg.descVi : pkg.descEn;
      const inc = isVi ? pkg.includesVi : pkg.includesEn;
      const cta = isVi ? "Nhận báo giá điểm đến chi tiết" : "Request destination quote";
      return `<article class="service">
        <div class="service-head">
          <span class="eyebrow">${escHtml(tag)}</span>
          <span class="service-price">${escHtml(price)}</span>
        </div>
        <h3>${escHtml(title)}</h3>
        <div class="service-duration">${escHtml(duration)}</div>
        <p>${escHtml(desc)}</p>
        <ul class="service-list">${inc.map((item) => `<li>${escHtml(item)}</li>`).join("")}</ul>
        <button type="button" class="btn light inquiry" data-service="${escHtml(pkg.id)}">${cta}</button>
      </article>`;
    })
    .join("");

  const storiesHtml = featuredStories
    .map((s, idx) => {
      const coverKey = s.img || ((s.photos && s.photos[0] && s.photos[0].photo) || "jack-jenna-14");
      const sTitle = isVi ? s.vi || s.en : s.en;
      const sMeta = isVi ? s.metaVi || s.dateVi || "Việt Nam" : s.metaEn || s.dateEn || "Vietnam";
      const href = pageUrl(`/portfolio/${s.slug}/`);
      return `<a class="story" href="${escHtml(href)}">
        <div class="story-media">
          ${pictureMarkup(coverKey, sTitle, {
            sizes: "(max-width:560px) 100vw, (max-width:900px) 50vw, 420px",
            loading: idx < 2 ? "eager" : "lazy",
            priority: idx === 0,
          })}
        </div>
        <div class="story-meta">
          <span class="eyebrow">${escHtml(sMeta)}</span>
          <h3>${escHtml(sTitle)}</h3>
        </div>
      </a>`;
    })
    .join("");

  $("main").innerHTML = `
    <section class="section">
      <nav class="lp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${isVi ? "Trang chủ" : "Home"}</a>
        <span aria-hidden="true">/</span>
        <span>${isVi ? "Đám Cưới Điểm Đến Việt Nam" : "Vietnam Destination Wedding Photographer"}</span>
      </nav>
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "VIỆT NAM · ĐÀ NẴNG, HỘI AN, PHÚ QUỐC, HỒ TRÀM & ĐÀ LẠT" : "VIETNAM DESTINATION WEDDINGS · DA NANG, HOI AN, PHU QUOC, HO TRAM & DA LAT"}</span>
        <h1>${isVi ? "Chụp & Quay Phóng Sự Đám Cưới Điểm Đến Việt Nam" : "Vietnam Destination Wedding Photographer — Beach Resorts & Elopements"}</h1>
        <p class="muted">${
          isVi
            ? "Tổ chức đám cưới biển hoặc tiệc cưới cuối tuần tại InterContinental Đà Nẵng, Meliá Hồ Tràm, Phú Quốc, Hội An hay Đà Lạt? SINX PHOTO đồng hành song ngữ Anh – Việt với ekip Chụp + Quay đồng bộ, luôn đến trước 1 ngày khảo sát resort, báo chi phí di chuyển minh bạch không phí ẩn và giao trước ảnh preview sau 48 giờ."
            : "Planning a luxury beach resort wedding or adventurous highland elopement in Vietnam? Based in Saigon and traveling nationwide across Da Nang, Hoi An, Phu Quoc, Ho Tram, and Da Lat, we deliver candid documentary photography, unified Film & SDE, transparent at-cost travel quotes, early venue scouting, and 48-hour previews."
        }</p>
        <div class="lp-cta-row">
          <a class="btn" href="/contact/?service=Wedding%20day">${isVi ? "Kiểm tra lịch & báo giá điểm đến" : "Check Date & Travel Quote"}</a>
          <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp tư vấn trực tiếp" : "Chat on WhatsApp"}</a>
        </div>
        <div class="lp-trust-strip" aria-label="Highlights">
          <span class="lp-trust-pill">${isVi ? "Đến trước 1 ngày khảo sát" : "Arrive 1 Day Early to Scout"}</span>
          <span class="lp-trust-pill">${isVi ? "Phí di chuyển báo rõ theo thực tế" : "At-Cost Travel · Zero Markups"}</span>
          <span class="lp-trust-pill">${isVi ? "Combo Chụp + Quay & SDE" : "Unified Photo + Film & SDE"}</span>
          <span class="lp-trust-pill">${isVi ? "Preview 48h khi khách vẫn ở Resort" : "48h Resort Previews"}</span>
        </div>
      </div>

      <div class="section-top" style="margin-top:42px">
        <div>
          <span class="eyebrow">${isVi ? "ĐÁM CƯỚI BIỂN & ELOPEMENT THỰC TẾ" : "REAL VIETNAM DESTINATION GALLERIES"}</span>
          <h2>${isVi ? "Những đám cưới điểm đến & elopement khắp Việt Nam." : "Real beach resorts, mountain vows & 35mm film stories."}</h2>
        </div>
        <a class="section-link" href="/portfolio/photography/?category=wedding">${isVi ? "Xem tất cả album cưới →" : "View all wedding galleries →"}</a>
      </div>
      <div class="stories">${storiesHtml}</div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "4 VÙNG ĐẤT ĐẸP NHẤT CHO ĐÁM CƯỚI ĐIỂM ĐẾN" : "4 ICONIC VIETNAM WEDDING REGIONS"}</span>
          <h2>${isVi ? "Khám phá các điểm đến cưới hàng đầu Việt Nam & mùa đẹp nhất." : "Where to host your destination wedding in Vietnam — and when."}</h2>
          <p class="muted">${
            isVi
              ? "Từ bờ biển xanh Đà Nẵng, hoàng hôn Phú Quốc – Hồ Tràm đến rừng thông mờ sương Đà Lạt, mỗi vùng đều có khung mùa nắng đẹp và góc ánh sáng riêng biệt."
              : "From turquoise Da Nang coastlines and west-facing Phu Quoc sunsets to misty Da Lat pines, we help you align ceremony timing with Vietnam's cleanest light."
          }</p>
        </div>
        <div class="dest-grid">
          ${regions
            .map(
              (r) => `<article class="dest-card">
                ${pictureMarkup(r.photo, isVi ? r.titleVi : r.titleEn, { sizes: "(max-width:900px) 100vw, 600px" })}
                <div class="dest-card-body">
                  <span class="eyebrow">${escHtml(isVi ? r.tagVi : r.tagEn)}</span>
                  <h3 style="margin-top:8px">${escHtml(isVi ? r.titleVi : r.titleEn)}</h3>
                  <p class="muted" style="margin:0">${escHtml(isVi ? r.descVi : r.descEn)}</p>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead" style="margin-bottom:24px">
        <span class="eyebrow">${isVi ? "HẬU CẦN CHUYÊN NGHIỆP TOÀN QUỐC" : "NATIONWIDE DESTINATION LOGISTICS"}</span>
        <h2>${isVi ? "Mọi chi tiết đi tỉnh / ra đảo đều được chuẩn bị chu toàn." : "Seamless travel, early scouting & pro-grade backup anywhere in Vietnam."}</h2>
      </div>
      <div class="steps-grid">
        ${destSteps
          .map(
            (st) => `<article class="step-card">
              <span class="eyebrow">${escHtml(st.num)}</span>
              <h3>${escHtml(isVi ? st.titleVi : st.titleEn)}</h3>
              <p class="muted">${escHtml(isVi ? st.descVi : st.descEn)}</p>
            </article>`,
          )
          .join("")}
      </div>

      <div class="lp-fit-grid">
        <div class="lp-fit-card">
          <span class="eyebrow">${isVi ? "DÀNH CHO CẶP ĐÔI TỪ XA & VIỆT KIỀU" : "DESIGNED FOR OVERSEAS & CROSS-CULTURAL COUPLES"}</span>
          <h3>${isVi ? "Lên kế hoạch từ Mỹ, Úc, Singapore hay Châu Âu cực dễ dàng" : "Effortless planning from abroad with a bilingual local crew"}</h3>
          <ul>
            <li>${isVi ? "Tư vấn qua video call theo múi giờ của bạn, phối hợp trực tiếp với wedding planner tại Đà Nẵng, Phú Quốc hoặc resort." : "Timezone-friendly video calls and direct coordination with your Vietnam wedding planner and resort event manager."}</li>
            <li>${isVi ? "Kinh nghiệm xử lý lịch trình đa ngày: Welcome Dinner, Lễ Gia Tiên, nghi thức cưới Ấn Độ / phương Tây và tiệc biển." : "Experienced with multi-day itineraries combining Welcome Cocktails, Vietnamese Tea Ceremonies, Indian celebrations, and beach vows."}</li>
            <li>${isVi ? "Hợp đồng song ngữ Anh – Việt minh bạch, thanh toán quốc tế thuận tiện và tùy chọn chụp thêm máy film 35mm." : "Clear bilingual contracts, easy international payment options, and optional 35mm analog film coverage."}</li>
          </ul>
        </div>
        <div class="lp-fit-card is-muted">
          <span class="eyebrow">${isVi ? "KẾT HỢP CHỤP + QUAY PHIM PHÓNG SỰ" : "ONE UNIFIED PHOTO + FILM TEAM"}</span>
          <h3>${isVi ? "Tiết kiệm chi phí đi lại & đồng nhất chất lượng nghệ thuật" : "Streamlined travel logistics & cohesive visual storytelling"}</h3>
          <ul>
            <li>${isVi ? "Đặt chung ekip Chụp + Quay từ SINX PHOTO giúp tối ưu chi phí bay/khách sạn và không bao giờ xảy ra cảnh hai ekip vướng góc nhau trên bãi biển." : "Booking Photo + Film under one roof streamlines flights and avoids rival crews getting in each other's frames on the beach."}</li>
            <li>${isVi ? "Thu âm chống gió biển chuyên dụng cho lời thề nguyện ngoài trời và bài phát biểu tối tiệc." : "Wind-protected wireless lapel mics keep oceanfront vows and sunset speeches crystal clear."}</li>
            <li>${isVi ? "Tùy chọn dựng nhanh SDE chiếu ngay đêm tiệc tại resort để toàn thể gia đình, bạn bè cùng sống lại cảm xúc." : "Optional Same Day Edit (SDE) highlight film screened right at your resort reception."}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="services">
      <div class="section">
        <div class="page-lead" style="margin-bottom:24px">
          <span class="eyebrow">${isVi ? "GÓI ĐÁM CƯỚI ĐIỂM ĐẾN THAM KHẢO" : "INDICATIVE STARTING RATES"}</span>
          <h2>${isVi ? "Các gói chụp phóng sự đám cưới điểm đến & elopement." : "Vietnam destination wedding & elopement packages."}</h2>
          <p class="muted">${
            isVi
              ? "* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết."
              : "* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details."
          }</p>
        </div>
        <div class="services-grid">${pkgCardsHtml}</div>
      </div>
    </section>

    <section class="section">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CẢM NHẬN TỪ CÁC CẶP ĐÔI" : "COUPLE REVIEWS"}</span>
        <h2>${isVi ? "Lời chia sẻ từ các cặp đôi đã tổ chức cưới cùng SINX PHOTO." : "Kind words from destination couples across Vietnam."}</h2>
      </div>
      <div class="testimonials-grid" id="vn-dest-testimonials"></div>
    </section>

    <section class="section faq" id="vn-dest-faq">
      <div class="page-lead">
        <span class="eyebrow">${isVi ? "CÂU HỎI THƯỜNG GẶP · ĐÁM CƯỚI ĐIỂM ĐẾN" : "VIETNAM DESTINATION WEDDING FAQ"}</span>
        <h2>${isVi ? "Giải đáp về mùa đẹp, chi phí di chuyển, resort & combo SDE." : "Questions couples ask before booking a destination wedding in Vietnam."}</h2>
      </div>
      ${destFaqs
        .map(
          (f) => `<details>
            <summary>${escHtml(isVi ? f.qVi : f.qEn)}</summary>
            <p>${escHtml(isVi ? f.aVi : f.aEn)}</p>
          </details>`,
        )
        .join("")}
      <div class="faq-cta-row">
        <a class="btn" href="/contact/?service=Wedding%20day">${isVi ? "Nhận báo giá điểm đến" : "Request Travel & Date Quote"}</a>
        <a class="btn light" href="/saigon-wedding-photographer/">${isVi ? "Chụp phóng sự cưới Sài Gòn" : "Saigon Wedding Photographer"}</a>
        <a class="btn light" href="/blog/da-nang-beach-wedding-experience/">${isVi ? "Kinh nghiệm đám cưới biển Đà Nẵng" : "Da Nang Beach Wedding Guide"}</a>
        <a class="btn light" href="/portfolio/videography/">${isVi ? "Xem Phim Cưới & SDE" : "Watch Wedding Films & SDE"}</a>
      </div>
    </section>

    <section class="banner">
      <span class="eyebrow">${isVi ? "ĐỒNG HÀNH KHẮP VIỆT NAM" : "AVAILABLE NATIONWIDE & WORLDWIDE"}</span>
      <h2>${isVi ? "Đà Nẵng, Phú Quốc, Hội An, Hồ Tràm hay Đà Lạt — hãy kể chúng tôi nghe." : "Planning your dream destination wedding in Vietnam?"}</h2>
      <p>${
        isVi
          ? "Chia sẻ ngày cưới dự kiến, địa điểm resort và quy mô khách mời — SINX PHOTO sẽ phản hồi trong vòng 24 giờ kèm lịch trống và báo giá trọn gói minh bạch."
          : "Send us your wedding dates, resort location, and guest count — we reply within 24 hours with availability and a transparent USD / VND quote."
      }</p>
      <div class="lp-cta-row" style="justify-content:center">
        <a class="btn light" href="/contact/?service=Wedding%20day">${isVi ? "Gửi yêu cầu qua Form" : "Inquire via Form"}</a>
        <a class="btn light" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">${isVi ? "Nhắn WhatsApp ngay" : "Chat on WhatsApp"}</a>
      </div>
    </section>`;

  bindInquiryButtons();
  renderTestimonialsGrid("vn-dest-testimonials");
}

/* ==========================================================================
   Blog, Info, About, Services, FAQ, Contact, Follow
   ========================================================================== */

const BLOG_HUB_CATALOG = {
  wedding: {
    path: "/saigon-wedding-photographer/",
    en: "Saigon Wedding Photographer (Documentary & Tea Ceremony)",
    vi: "Chụp Phóng Sự Cưới Sài Gòn & Lễ Gia Tiên",
    descEn: "Full-day documentary wedding coverage across GEM Center, Chloe Gallery, The Myst, Rex Hotel & SDE films.",
    descVi: "Phóng sự ngày cưới tự nhiên tại GEM Center, Chloe Gallery, The Myst, Rex Hotel kèm Combo Chụp + Quay & SDE.",
  },
  destination: {
    path: "/vietnam-destination-wedding-photographer/",
    en: "Vietnam Destination Wedding Photographer",
    vi: "Chụp Phóng Sự Đám Cưới Điểm Đến Việt Nam",
    descEn: "Beach resorts, elopements & multi-day celebrations in Da Nang, Hoi An, Phu Quoc, Ho Tram & Da Lat.",
    descVi: "Đám cưới biển, resort & elopement tại Đà Nẵng, Hội An, Phú Quốc, Hồ Tràm và Đà Lạt — báo phí di chuyển minh bạch.",
  },
  couple: {
    path: "/ho-chi-minh-city-couple-photographer/",
    en: "Ho Chi Minh City Couple & Engagement Photographer",
    vi: "Chụp Ảnh Cặp Đôi & Đính Hôn TP.HCM (Sài Gòn)",
    descEn: "Relaxed 2-hour Saigon routes, real couple galleries, indicative rates, and 48h sneak peeks.",
    descVi: "4 lộ trình 2 giờ đẹp nhất Sài Gòn, album cặp đôi thực tế, gói chụp tham khảo và trả ảnh preview sau 48h.",
  },
  proposal: {
    path: "/vietnam-surprise-proposal-photographer/",
    en: "Vietnam Surprise Proposal Photographer",
    vi: "Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam",
    descEn: "100% undercover planning over WhatsApp, zero-flash evening mastery & post-Yes engagement walk.",
    descVi: "Quy trình 4 bước giữ bí mật 100%, chụp tối không đánh flash và chụp đính hôn ngay sau khoảnh khắc đồng ý.",
  },
  aodai: {
    path: "/ao-dai-photoshoot-saigon/",
    en: "Ao Dai Photoshoot Saigon (Ho Chi Minh City)",
    vi: "Chụp Ảnh Áo Dài Sài Gòn (TP.HCM)",
    descEn: "Curated District 1–3 Ao Dai rental & hotel makeup referrals, 4 Indochine heritage routes & 35mm film.",
    descVi: "Gợi ý tiệm thuê/may nhanh Áo Dài Q.1–Q.3, kết nối makeup tận khách sạn và 4 bối cảnh di sản Đông Dương.",
  },
};

const BLOG_HUB_MAP = {
  "bruno-nhung-saigon-surprise-proposal": ["proposal", "couple"],
  "how-to-plan-a-surprise-proposal-in-vietnam": ["proposal", "couple"],
  "saigon-proposal-35mm-film-guide": ["proposal", "couple"],
  "ho-chi-minh-city-couple-engagement-photoshoot": ["couple", "aodai"],
  "saigon-morning": ["couple", "aodai"],
  "ao-dai-saigon-guide": ["aodai", "couple"],
  "vietnamese-tea-ceremony-guide": ["wedding", "aodai"],
  "phong-su-cuoi-vs-truyen-thong": ["wedding", "destination"],
  "black-and-white": ["wedding", "destination"],
  "da-nang-beach-wedding-experience": ["destination", "wedding"],
  "intimate-elopement": ["destination", "wedding"],
};

const BLOG_PAGE_SIZE = 8;
const BLOG_CATEGORIES = [
  { id: "all", en: "All", vi: "Tất cả" },
  { id: "wedding-stories", en: "Wedding Stories", vi: "Chuyện ngày cưới", portfolioCat: "wedding" },
  { id: "elopements", en: "Elopements", vi: "Elopement", portfolioCat: "pre" },
  { id: "couple-stories", en: "Couple Stories", vi: "Chuyện cặp đôi", portfolioCat: "couple" },
  { id: "guides", en: "Guides", vi: "Cẩm nang" },
];
const BLOG_CATEGORY_IDS = new Set(BLOG_CATEGORIES.map((c) => c.id));

function normalizeBlogCategory(postOrCat) {
  const raw = typeof postOrCat === "string" ? postOrCat : postOrCat && postOrCat.category;
  const val = String(raw || "").trim().toLowerCase();
  if (val === "wedding-stories" || val === "elopements" || val === "couple-stories" || val === "guides") {
    return val;
  }
  return "guides";
}

function getBlogCategoryMeta(catId) {
  return BLOG_CATEGORIES.find((c) => c.id === catId) || BLOG_CATEGORIES[0];
}

function blogListUrl(cat = activeBlogCategory, page = activeBlogPage) {
  const params = {};
  if (page > 1) params.page = String(page);
  return pageUrl("/blog/", params);
}

function syncBlogUrlParams(cat, page) {
  currentRoute.searchParams.delete("category");
  if (page > 1) {
    currentRoute.searchParams.set("page", String(page));
  } else {
    currentRoute.searchParams.delete("page");
  }
  const targetUrl = blogListUrl(cat, page);
  try {
    history.replaceState({}, "", targetUrl);
    lastAppliedUrl = targetUrl;
  } catch {}
}

function getPaginationItems(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("...");
  for (let p = start; p <= end; p++) items.push(p);
  if (end < total - 1) items.push("...");
  items.push(total);
  return items;
}

function scrollToBlogListTop() {
  const anchor = $("blog-tabs") || $("blog-grid");
  if (!anchor) return;
  const headerH = masthead ? masthead.offsetHeight : 82;
  const top = Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - headerH - 20);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}

function renderBlogPage() {
  const posts = CFG.blogPosts || [];
  const postParam = currentRoute.searchParams.get("post");
  activeBlogId = postParam && posts.some((p) => p.id === postParam) ? postParam : null;
  if (activeBlogId) {
    const post = posts.find((p) => p.id === activeBlogId);
    document.title = `${post[lang] || post.en} | ${lang === "vi" ? "Cẩm nang SINX PHOTO" : "SINX PHOTO Journal"}`;
    const isSummary = Boolean(post._summary && !post.bodyEn && !post.bodyVi);
    const rawBody = lang === "vi" ? post.bodyVi : post.bodyEn;
    const bodyHtml = isSummary
      ? `<p class="muted" style="padding:24px 0">${lang === "vi" ? "Đang tải bài viết..." : "Loading article..."}</p>`
      : Array.isArray(rawBody)
        ? rawBody.map((p) => (/<(p|div|ul|ol|h3|h4|figure)\b/i.test(p) ? sanitizeRichHtml(p) : `<p>${sanitizeRichHtml(p)}</p>`)).join("")
        : `<div class="rich-copy">${sanitizeRichHtml(rawBody || "")}</div>`;
    if (isSummary) {
      ensureBlogLoaded(post.id).then((loaded) => {
        if (loaded && currentRoute.pathname === "/blog/" && activeBlogId === loaded.id) {
          renderBlogPage();
        }
      });
    }
    const isVi = lang === "vi";
    const hubKeys = BLOG_HUB_MAP[post.id] || ["wedding", "couple"];
    const hubCardsHtml = hubKeys
      .map((k) => BLOG_HUB_CATALOG[k])
      .filter(Boolean)
      .map(
        (h) => `<article class="lp-fit-card">
          <span class="eyebrow">${isVi ? "DỊCH VỤ LIÊN QUAN" : "RELATED SERVICE GUIDE"}</span>
          <h3 style="margin-top:8px"><a href="${escHtml(h.path)}" style="text-decoration:none;color:inherit">${escHtml(isVi ? h.vi : h.en)}</a></h3>
          <p class="muted" style="margin-bottom:14px">${escHtml(isVi ? h.descVi : h.descEn)}</p>
          <a class="btn light" href="${escHtml(h.path)}">${isVi ? "Xem hướng dẫn & gói chụp →" : "Explore guide & rates →"}</a>
        </article>`,
      )
      .join("");
    $("main").innerHTML = `
      <section class="section">
        <article class="blog-article">
          <button type="button" class="blog-back" id="blog-back">${isVi ? "← Quay lại Cẩm nang" : "← Back to Journal"}</button>
          <span class="eyebrow" style="display:block">${escHtml(post.date)}</span>
          <h1>${escHtml(post[lang])}</h1>
          ${pictureMarkup(post.img, post[lang], { sizes: "(max-width:900px) 100vw, 820px", mono: Boolean(post.mono) })}
          <div class="rich-copy">${bodyHtml}</div>
          <div class="lp-fit-grid" style="margin-top:34px">${hubCardsHtml}</div>
          <div style="margin-top:26px">
            <a class="btn" href="/contact/">${isVi ? "Kể tôi nghe câu chuyện của bạn" : "Tell me your story"}</a>
          </div>
        </article>
      </section>`;
    $("blog-back").onclick = () => navigateTo(blogListUrl(activeBlogCategory, activeBlogPage));
    return;
  }

  const catParam = String(currentRoute.searchParams.get("category") || "").trim().toLowerCase();
  if (catParam) {
    activeBlogCategory = BLOG_CATEGORY_IDS.has(catParam) ? catParam : "all";
    syncBlogUrlParams(activeBlogCategory, activeBlogPage);
  } else if (!BLOG_CATEGORY_IDS.has(activeBlogCategory)) {
    activeBlogCategory = "all";
  }
  const pageParam = parseInt(currentRoute.searchParams.get("page") || "1", 10);
  activeBlogPage = Number.isFinite(pageParam) && pageParam >= 1 ? pageParam : 1;

  const tabsHtml = BLOG_CATEGORIES.map(
    (c) =>
      `<button type="button" class="blog-tab" data-blog-cat="${escHtml(c.id)}" aria-pressed="${String(
        c.id === activeBlogCategory,
      )}" data-en="${escHtml(c.en)}" data-vi="${escHtml(c.vi)}">${escHtml(c[lang] || c.en)}</button>`,
  ).join("");

  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="JOURNAL &amp; GUIDES" data-vi="NHẬT KÝ &amp; CẨM NANG">JOURNAL &amp; GUIDES</span>
        <h1 data-en="Journal &amp; Guides" data-vi="Nhật ký &amp; Cẩm nang">Journal &amp; Guides</h1>
        <p class="muted" data-en="Personal stories from our couples and heartfelt guides on Saigon Ao Dai walks, Da Nang beach weddings, surprise proposals &amp; 35mm film, Vietnamese tea ceremonies, and documentary storytelling across Vietnam." data-vi="Nơi chia sẻ kinh nghiệm thực tế và những câu chuyện riêng của từng cặp đôi — từ chụp &amp; quay phóng sự cưới Sài Gòn, đám cưới biển Đà Nẵng, Lễ Gia Tiên, cầu hôn – film 35mm đến Áo Dài và elopement khắp Việt Nam.">Personal stories from our couples and heartfelt guides on Saigon Ao Dai walks, Da Nang beach weddings, surprise proposals &amp; 35mm film, Vietnamese tea ceremonies, and documentary storytelling across Vietnam.</p>
      </div>
      <div class="blog-tabs" id="blog-tabs" role="group" aria-label="${lang === "vi" ? "Chuyên mục bài viết" : "Journal categories"}">
        ${tabsHtml}
      </div>
      <div class="blog-grid" id="blog-grid"></div>
      <nav class="blog-pagination" id="blog-pagination" aria-label="${lang === "vi" ? "Phân trang bài viết" : "Journal pages"}" hidden></nav>
    </section>`;

  const tabsEl = $("blog-tabs");
  if (tabsEl) {
    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-blog-cat]");
      if (!btn) return;
      const nextCat = btn.dataset.blogCat;
      if (!BLOG_CATEGORY_IDS.has(nextCat)) return;
      if (nextCat === activeBlogCategory && activeBlogPage === 1) return;
      activeBlogCategory = nextCat;
      activeBlogPage = 1;
      syncBlogUrlParams(activeBlogCategory, activeBlogPage);
      renderBlogCards();
    });
  }

  renderBlogCards();
}

function renderBlogCards() {
  const grid = $("blog-grid");
  const tabsEl = $("blog-tabs");
  const paginationEl = $("blog-pagination");
  const allPosts = CFG.blogPosts || [];
  if (!grid) return;

  if (tabsEl) {
    tabsEl.setAttribute("aria-label", lang === "vi" ? "Chuyên mục bài viết" : "Journal categories");
    tabsEl.querySelectorAll("[data-blog-cat]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.blogCat === activeBlogCategory));
    });
  }

  const filtered =
    activeBlogCategory === "all"
      ? allPosts
      : allPosts.filter((p) => normalizeBlogCategory(p) === activeBlogCategory);

  const totalPages = Math.max(1, Math.ceil(filtered.length / BLOG_PAGE_SIZE));
  if (activeBlogPage > totalPages) {
    activeBlogPage = totalPages;
    if (currentRoute.pathname === "/blog/" && !activeBlogId) {
      syncBlogUrlParams(activeBlogCategory, activeBlogPage);
    }
  }

  if (!filtered.length) {
    const meta = getBlogCategoryMeta(activeBlogCategory);
    const portfolioHref = meta.portfolioCat
      ? pageUrl("/portfolio/photography/", { category: meta.portfolioCat })
      : pageUrl("/portfolio/photography/");
    grid.classList.add("is-empty");
    grid.innerHTML = `
      <div class="blog-empty">
        <span class="eyebrow">${escHtml(meta[lang] || meta.en)}</span>
        <h2>${lang === "vi" ? "Những câu chuyện mới đang được biên tập" : "New stories coming soon"}</h2>
        <p class="muted">${
          lang === "vi"
            ? "Chúng tôi đang hoàn thiện các bài viết mới cho chuyên mục này. Trong lúc chờ đợi, bạn có thể xem các bộ ảnh thực tế trong Portfolio hoặc khám phá phần Cẩm nang."
            : "We’re curating new journal entries for this category. In the meantime, explore our real photography galleries or browse our planning guides."
        }</p>
        <div class="blog-empty-actions">
          <a class="btn" href="${escHtml(portfolioHref)}">${lang === "vi" ? "Xem bộ ảnh Portfolio" : "Explore Portfolio"}</a>
          <button type="button" class="btn light" id="blog-empty-guides">${lang === "vi" ? "Xem Cẩm nang" : "Browse Guides"}</button>
        </div>
      </div>`;
    const guidesBtn = $("blog-empty-guides");
    if (guidesBtn) {
      guidesBtn.onclick = () => {
        activeBlogCategory = "guides";
        activeBlogPage = 1;
        syncBlogUrlParams(activeBlogCategory, activeBlogPage);
        renderBlogCards();
      };
    }
    if (paginationEl) {
      paginationEl.hidden = true;
      paginationEl.replaceChildren();
    }
    return;
  }

  grid.classList.remove("is-empty");
  const startIdx = (activeBlogPage - 1) * BLOG_PAGE_SIZE;
  const pagePosts = filtered.slice(startIdx, startIdx + BLOG_PAGE_SIZE);

  grid.replaceChildren(
    ...pagePosts.map((post) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "blog-card";
      b.innerHTML = `${pictureMarkup(post.img, post[lang], {
        sizes: "(max-width:900px) 100vw, 620px",
        mono: Boolean(post.mono),
      })}<div class="blog-card-body"><span class="eyebrow">${escHtml(post.date)}</span><h3>${escHtml(
        post[lang],
      )}</h3><div class="blog-card-excerpt rich-copy">${sanitizeRichHtml(
        post[lang === "vi" ? "dv" : "de"],
      )}</div><span class="blog-card-more">${lang === "vi" ? "Đọc bài viết →" : "Read article →"}</span></div>`;
      b.onclick = () => navigateTo(pageUrl("/blog/", { post: post.id }));
      return b;
    }),
  );

  if (!paginationEl) return;
  if (totalPages <= 1) {
    paginationEl.hidden = true;
    paginationEl.replaceChildren();
    return;
  }

  paginationEl.hidden = false;
  paginationEl.setAttribute("aria-label", lang === "vi" ? "Phân trang bài viết" : "Journal pages");

  const items = getPaginationItems(activeBlogPage, totalPages);
  const frag = document.createDocumentFragment();

  const makePageBtn = (labelHtml, targetPage, opts = {}) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "blog-page-btn" + (opts.nav ? " is-nav" : "");
    btn.innerHTML = labelHtml;
    if (opts.ariaLabel) btn.setAttribute("aria-label", opts.ariaLabel);
    if (opts.current) btn.setAttribute("aria-current", "page");
    if (opts.disabled) {
      btn.disabled = true;
    } else {
      btn.onclick = () => {
        if (targetPage === activeBlogPage) return;
        activeBlogPage = targetPage;
        syncBlogUrlParams(activeBlogCategory, activeBlogPage);
        renderBlogCards();
        scrollToBlogListTop();
      };
    }
    return btn;
  };

  frag.appendChild(
    makePageBtn(`<span aria-hidden="true">←</span>`, Math.max(1, activeBlogPage - 1), {
      nav: true,
      disabled: activeBlogPage <= 1,
      ariaLabel: lang === "vi" ? "Trang trước" : "Previous page",
    }),
  );

  items.forEach((item) => {
    if (item === "...") {
      const span = document.createElement("span");
      span.className = "blog-page-ellipsis";
      span.setAttribute("aria-hidden", "true");
      span.textContent = "…";
      frag.appendChild(span);
    } else {
      const isCurrent = item === activeBlogPage;
      frag.appendChild(
        makePageBtn(
          `<span class="sr-only">${lang === "vi" ? "Trang " : "Page "}</span>${item}`,
          item,
          { current: isCurrent },
        ),
      );
    }
  });

  frag.appendChild(
    makePageBtn(`<span aria-hidden="true">→</span>`, Math.min(totalPages, activeBlogPage + 1), {
      nav: true,
      disabled: activeBlogPage >= totalPages,
      ariaLabel: lang === "vi" ? "Trang sau" : "Next page",
    }),
  );

  paginationEl.replaceChildren(frag);
}

function renderInfoPage() {
  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="INFORMATION" data-vi="THÔNG TIN">INFORMATION</span>
        <h1 data-en="Everything you need to know." data-vi="Mọi điều bạn cần biết về SINX PHOTO.">Everything you need to know.</h1>
        <p class="muted" data-en="Learn more about our documentary approach, packages &amp; pricing, Saigon couple sessions, international travel guide, and common questions." data-vi="Tìm hiểu thêm về phong cách phóng sự cưới, các gói dịch vụ, chụp cặp đôi Sài Gòn, cẩm nang khách quốc tế và giải đáp thắc mắc.">Learn more about our documentary approach, packages &amp; pricing, Saigon couple sessions, international travel guide, and common questions.</p>
      </div>
      <div class="services-grid">
        <article class="service">
          <span class="eyebrow">01</span>
          <h3 data-en="About Us" data-vi="Về chúng tôi">About Us</h3>
          <p data-en="The story behind the lens, our documentary mindset, and how we preserve quiet, honest moments." data-vi="Câu chuyện sau ống kính, góc nhìn phóng sự và cách chúng tôi lưu giữ khoảnh khắc chân thật.">The story behind the lens, our documentary mindset, and how we preserve quiet, honest moments.</p>
          <a class="btn light" href="/about-us/" data-en="Read About Us" data-vi="Xem giới thiệu">Read About Us</a>
        </article>
        <article class="service">
          <span class="eyebrow">02</span>
          <h3 data-en="Saigon Wedding Photographer" data-vi="Chụp Phóng Sự Cưới Sài Gòn">Saigon Wedding Photographer</h3>
          <p data-en="Documentary wedding day coverage, Vietnamese Tea Ceremonies (Lễ Gia Tiên), intimate &amp; ballroom celebrations, plus unified Photo + Film &amp; SDE." data-vi="Chụp &amp; quay phóng sự cưới tự nhiên tại TP.HCM — Lễ Gia Tiên, tiệc thân mật, sảnh lớn (GEM Center, Chloe Gallery, The Myst) và SDE chiếu tiệc.">Documentary wedding day coverage, Vietnamese Tea Ceremonies (Lễ Gia Tiên), intimate &amp; ballroom celebrations, plus unified Photo + Film &amp; SDE.</p>
          <a class="btn light" href="/saigon-wedding-photographer/" data-en="Explore Wedding Guide" data-vi="Xem chi tiết ngày cưới">Explore Wedding Guide</a>
        </article>
        <article class="service">
          <span class="eyebrow">03</span>
          <h3 data-en="Vietnam Destination Weddings" data-vi="Đám Cưới Điểm Đến Việt Nam">Vietnam Destination Weddings</h3>
          <p data-en="Beach resort weddings &amp; highland elopements across Da Nang, Hoi An, Phu Quoc, Ho Tram &amp; Da Lat — early scouting, at-cost travel &amp; 48h previews." data-vi="Chụp &amp; quay phóng sự đám cưới biển, resort &amp; elopement tại Đà Nẵng, Hội An, Phú Quốc, Hồ Tràm, Đà Lạt — khảo sát sớm, báo phí minh bạch.">Beach resort weddings &amp; highland elopements across Da Nang, Hoi An, Phu Quoc, Ho Tram &amp; Da Lat — early scouting, at-cost travel &amp; 48h previews.</p>
          <a class="btn light" href="/vietnam-destination-wedding-photographer/" data-en="Explore Destination Weddings" data-vi="Xem đám cưới điểm đến">Explore Destination Weddings</a>
        </article>
        <article class="service">
          <span class="eyebrow">04</span>
          <h3 data-en="Ho Chi Minh City Couple Photographer" data-vi="Chụp Ảnh Cặp Đôi TP.HCM">Ho Chi Minh City Couple Photographer</h3>
          <p data-en="Dedicated guide for Saigon couple, engagement, honeymoon, surprise proposal &amp; Ao Dai shoots — 2-hour routes, real galleries, and FAQ." data-vi="Trang chuyên biệt cho chụp cặp đôi, đính hôn, trăng mật, cầu hôn &amp; Áo Dài tại Sài Gòn — lộ trình 2 giờ, album thật và hỏi đáp.">Dedicated guide for Saigon couple, engagement, honeymoon, surprise proposal &amp; Ao Dai shoots — 2-hour routes, real galleries, and FAQ.</p>
          <a class="btn light" href="/ho-chi-minh-city-couple-photographer/" data-en="Explore Saigon Couple Guide" data-vi="Xem chi tiết">Explore Saigon Couple Guide</a>
        </article>
        <article class="service">
          <span class="eyebrow">05</span>
          <h3 data-en="Vietnam Surprise Proposal Photographer" data-vi="Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam">Vietnam Surprise Proposal Photographer</h3>
          <p data-en="Discreet undercover proposal photography in Saigon, Da Nang, Hoi An, Phu Quoc &amp; Da Lat — secret planning playbook, zero-flash coverage, and FAQ." data-vi="Dịch vụ chụp ảnh cầu hôn bất ngờ, ẩn mình kín đáo tại Sài Gòn, Đà Nẵng, Hội An, Phú Quốc &amp; Đà Lạt — quy trình 4 bước bí mật, chụp tối không flash.">Discreet undercover proposal photography in Saigon, Da Nang, Hoi An, Phu Quoc &amp; Da Lat — secret planning playbook, zero-flash coverage, and FAQ.</p>
          <a class="btn light" href="/vietnam-surprise-proposal-photographer/" data-en="Plan a Surprise Proposal" data-vi="Xem hướng dẫn cầu hôn">Plan a Surprise Proposal</a>
        </article>
        <article class="service">
          <span class="eyebrow">06</span>
          <h3 data-en="Ao Dai Photoshoot Saigon" data-vi="Chụp Ảnh Áo Dài Sài Gòn">Ao Dai Photoshoot Saigon</h3>
          <p data-en="Editorial, unposed Ao Dai photography in Ho Chi Minh City — trusted rental &amp; makeup referrals, 4 Indochine heritage routes, and 48h sneak peeks." data-vi="Chụp ảnh Áo Dài tự nhiên, tinh tế tại TP.HCM — gợi ý tiệm thuê Áo Dài &amp; makeup, 4 cung đường di sản Đông Dương và ảnh preview 48h.">Editorial, unposed Ao Dai photography in Ho Chi Minh City — trusted rental &amp; makeup referrals, 4 Indochine heritage routes, and 48h sneak peeks.</p>
          <a class="btn light" href="/ao-dai-photoshoot-saigon/" data-en="Explore Ao Dai Guide" data-vi="Xem hướng dẫn Áo Dài">Explore Ao Dai Guide</a>
        </article>
        <article class="service">
          <span class="eyebrow">07</span>
          <h3 data-en="Services &amp; Pricing" data-vi="Dịch vụ &amp; Bảng giá">Services &amp; Pricing</h3>
          <p data-en="Indicative starting packages in USD / VND for Saigon couple shoots, pre-weddings, elopements, and full wedding days." data-vi="Các gói chụp couple, pre-wedding, elopement và phóng sự ngày cưới cùng mức giá tham khảo rõ ràng.">Indicative starting packages in USD / VND for Saigon couple shoots, pre-weddings, elopements, and full wedding days.</p>
          <a class="btn light" href="/services/" data-en="View Pricing" data-vi="Xem bảng giá">View Pricing</a>
        </article>
        <article class="service">
          <span class="eyebrow">08</span>
          <h3 data-en="International Couples" data-vi="Khách quốc tế">International Couples</h3>
          <p data-en="Dedicated guide for overseas couples visiting Vietnam — destinations, Ao Dai rentals, and remote booking." data-vi="Hướng dẫn chi tiết dành cho các cặp đôi từ nước ngoài về Việt Nam chụp ảnh.">Dedicated guide for overseas couples visiting Vietnam — destinations, Ao Dai rentals, and remote booking.</p>
          <a class="btn light" href="/international/" data-en="Open Guide" data-vi="Xem cẩm nang">Open Guide</a>
        </article>
        <article class="service">
          <span class="eyebrow">09</span>
          <h3 data-en="FAQ" data-vi="Câu hỏi thường gặp">FAQ</h3>
          <p data-en="Answers on documentary coverage, wedding films &amp; SDE, transparent pricing, rain plans, and gallery delivery." data-vi="Giải đáp chi tiết về phóng sự cưới, quay phim &amp; SDE, báo giá minh bạch, phương án trời mưa và thời gian trả ảnh.">Answers on documentary coverage, wedding films &amp; SDE, transparent pricing, rain plans, and gallery delivery.</p>
          <a class="btn light" href="/faq/" data-en="Read FAQ" data-vi="Xem câu hỏi thường gặp">Read FAQ</a>
        </article>
        <article class="service">
          <span class="eyebrow">10</span>
          <h3 data-en="Client Gallery" data-vi="Ảnh khách hàng">Client Gallery</h3>
          <p data-en="Already shot with us? Enter your access code to view, favorite, and download your finished photographs." data-vi="Bạn đã chụp cùng SINX PHOTO? Nhập mã riêng để xem, chọn ảnh in và tải file gốc.">Already shot with us? Enter your access code to view, favorite, and download your finished photographs.</p>
          <a class="btn light" href="/clients/" data-en="Enter Access Code" data-vi="Mở thư viện ảnh">Enter Access Code</a>
        </article>
      </div>
    </section>`;
}

function renderAboutPage() {
  const a = CFG.about || {};
  const defA = DEFAULT_CFG_SNAPSHOT.about || {};
  const pickField = (key, fallback = "") => (a[key] !== undefined ? a[key] : defA[key] !== undefined ? defA[key] : fallback);
  const ebEn = pickField("eyebrowPageEn", "ABOUT US · BEHIND THE LENS");
  const ebVi = pickField("eyebrowPageVi", "VỀ CHÚNG TÔI · SAU ỐNG KÍNH");
  const titleEn = pickField("titleEn", "Life is all about people, moments & emotions that we want to hold on to.");
  const titleVi = pickField("titleVi", "Cuộc sống là con người, khoảnh khắc và những cảm xúc ta muốn giữ mãi.");
  const body1En = pickField("body1En", "");
  const body1Vi = pickField("body1Vi", "");
  const body2En = pickField("body2En", "");
  const body2Vi = pickField("body2Vi", "");
  const quote1En = pickField("quote1En", "");
  const quote1Vi = pickField("quote1Vi", "");
  const quote2En = pickField("quote2En", "");
  const quote2Vi = pickField("quote2Vi", "");
  const cta1En = pickField("ctaPrimaryEn", "Let's get to know each other");
  const cta1Vi = pickField("ctaPrimaryVi", "Cùng trò chuyện");
  const cta2En = pickField("ctaPageSecondaryEn", "View Photography");
  const cta2Vi = pickField("ctaPageSecondaryVi", "Xem Nhiếp ảnh");

  const hasEb = Boolean(ebEn || ebVi);
  const hasCta1 = Boolean(cta1En || cta1Vi);
  const hasCta2 = Boolean(cta2En || cta2Vi);
  const quoteBlocks = [];
  if (quote1En || quote1Vi) {
    quoteBlocks.push(
      `<blockquote class="about-quote rich-copy" data-rich="1" data-en="${escHtml(quote1En)}" data-vi="${escHtml(quote1Vi)}">${sanitizeRichHtml(lang === "vi" ? quote1Vi : quote1En)}</blockquote>`,
    );
  }
  if (quote2En || quote2Vi) {
    quoteBlocks.push(
      `<blockquote class="about-quote rich-copy" data-rich="1" data-en="${escHtml(quote2En)}" data-vi="${escHtml(quote2Vi)}">${sanitizeRichHtml(lang === "vi" ? quote2Vi : quote2En)}</blockquote>`,
    );
  }

  const rawPillars = Array.isArray(a.pillars) ? a.pillars : Array.isArray(defA.pillars) ? defA.pillars : [];
  const visiblePillars = rawPillars.filter(
    (item) => item && (item.titleEn || item.titleVi || item.bodyEn || item.bodyVi || item.num),
  );
  const showPillars = a.showPillars !== false && visiblePillars.length > 0;
  const pillarsCols = Math.min(3, Math.max(1, visiblePillars.length));

  $("main").innerHTML = `
    <section id="about" class="section about">
      ${pictureMarkup(a.photo || "saigon-balcony", "Tinh — Founder of SINX PHOTO")}
      <div class="about-copy">
        ${hasEb ? `<span class="eyebrow" data-en="${escHtml(ebEn)}" data-vi="${escHtml(ebVi)}">${escHtml(lang === "vi" ? ebVi : ebEn)}</span>` : ""}
        <h2 data-en="${escHtml(titleEn)}" data-vi="${escHtml(titleVi)}">${escHtml(lang === "vi" ? titleVi : titleEn)}</h2>
        ${
          body1En || body1Vi
            ? `<div class="rich-copy" style="margin:0 0 16px" data-rich="1" data-en="${escHtml(body1En)}" data-vi="${escHtml(body1Vi)}">${sanitizeRichHtml(lang === "vi" ? body1Vi : body1En)}</div>`
            : ""
        }
        ${
          body2En || body2Vi
            ? `<div class="muted rich-copy" style="margin:0 0 16px" data-rich="1" data-en="${escHtml(body2En)}" data-vi="${escHtml(body2Vi)}">${sanitizeRichHtml(lang === "vi" ? body2Vi : body2En)}</div>`
            : ""
        }
        ${
          hasCta1 || hasCta2
            ? `<div class="about-actions" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px">
                ${hasCta1 ? `<a href="/contact/" class="btn" data-en="${escHtml(cta1En)}" data-vi="${escHtml(cta1Vi)}">${escHtml(lang === "vi" ? cta1Vi : cta1En)}</a>` : ""}
                ${hasCta2 ? `<a href="/portfolio/photography/" class="btn light" data-en="${escHtml(cta2En)}" data-vi="${escHtml(cta2Vi)}">${escHtml(lang === "vi" ? cta2Vi : cta2En)}</a>` : ""}
              </div>`
            : ""
        }
      </div>
    </section>
    ${
      quoteBlocks.length
        ? `<section class="section about-manifesto-wrap">
      <div class="about-manifesto${quoteBlocks.length === 1 ? " is-single" : ""}">
        ${quoteBlocks.join("")}
      </div>
    </section>`
        : ""
    }
    ${
      showPillars
        ? `<section class="section" style="padding-top:0">
      <div class="about-pillars" style="--pillars-cols:${pillarsCols}">
        ${visiblePillars
          .map((item, idx) => {
            const num = item.num !== undefined && item.num !== "" ? item.num : String(idx + 1).padStart(2, "0");
            const pTitleEn = item.titleEn || item.titleVi || "";
            const pTitleVi = item.titleVi || item.titleEn || "";
            const pBodyEn = item.bodyEn || item.bodyVi || "";
            const pBodyVi = item.bodyVi || item.bodyEn || "";
            return `<div>
              ${num ? `<span class="eyebrow">${escHtml(num)}</span>` : ""}
              ${pTitleEn || pTitleVi ? `<h3 data-en="${escHtml(pTitleEn)}" data-vi="${escHtml(pTitleVi)}">${escHtml(lang === "vi" ? pTitleVi : pTitleEn)}</h3>` : ""}
              ${pBodyEn || pBodyVi ? `<div class="muted rich-copy" data-rich="1" data-en="${escHtml(pBodyEn)}" data-vi="${escHtml(pBodyVi)}">${sanitizeRichHtml(lang === "vi" ? pBodyVi : pBodyEn)}</div>` : ""}
            </div>`;
          })
          .join("")}
      </div>
    </section>`
        : ""
    }`;

  applyAboutSectionStyle($("about"), a, { isHome: false });
}

function renderServicesPage() {
  $("main").innerHTML = `
    <section id="services" class="services">
      <div class="section">
        <div class="page-lead">
          <span class="eyebrow" data-en="SERVICES &amp; PRICING" data-vi="DỊCH VỤ &amp; BẢNG GIÁ">SERVICES &amp; PRICING</span>
          <h1 data-en="Every love has its own story." data-vi="Mỗi tình yêu, một cách kể.">Every love has its own story.</h1>
          <p class="muted" data-en="* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details." data-vi="* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.">* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        </div>
        <div class="services-grid" id="services-packages-grid"></div>
      </div>
    </section>
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="CLIENT REVIEWS" data-vi="CẢM NHẬN KHÁCH HÀNG">CLIENT REVIEWS</span>
        <h2 data-en="Words from our couples." data-vi="Chia sẻ từ các cặp đôi.">Words from our couples.</h2>
      </div>
      <div class="testimonials-grid" id="services-testimonials-grid"></div>
    </section>`;
  renderPackagesGrid("services-packages-grid");
  renderTestimonialsGrid("services-testimonials-grid");
}

const FAQ_GROUPS = [
  { id: "approach", num: "01", en: "Style, Coverage & Film", vi: "Phong cách, Số máy & Quay phim" },
  { id: "booking", num: "02", en: "Pricing, Booking & Backup", vi: "Bảng giá, Đặt lịch & An toàn dữ liệu" },
  { id: "planning", num: "03", en: "Destinations, Ao Dai & Proposals", vi: "Đi tỉnh, Áo Dài & Cầu hôn" },
  { id: "delivery", num: "04", en: "Delivery, Files & Privacy", vi: "Bàn giao ảnh, File & Quyền riêng tư" },
];

function renderFaqPage() {
  const items = Array.isArray(CFG.faqItems) && CFG.faqItems.length ? CFG.faqItems : DEFAULT_CFG_SNAPSHOT.faqItems || [];
  const hasGroups = items.some((it) => it && it.group);
  let sectionsHtml = "";
  let jumpHtml = "";

  if (hasGroups) {
    const knownIds = new Set(FAQ_GROUPS.map((g) => g.id));
    const grouped = FAQ_GROUPS.map((g) => ({
      ...g,
      items: items.filter((it) => it && (it.group === g.id || (!knownIds.has(it.group) && g.id === "approach"))),
    })).filter((g) => g.items.length);

    jumpHtml = `<nav class="faq-jump" aria-label="FAQ sections">${grouped
      .map(
        (g) =>
          `<a class="faq-jump-chip" href="#faq-${g.id}" data-en="${escHtml(g.num + " · " + g.en)}" data-vi="${escHtml(g.num + " · " + g.vi)}">${escHtml(g.num + " · " + (lang === "vi" ? g.vi : g.en))}</a>`,
      )
      .join("")}</nav>`;

    sectionsHtml = grouped
      .map((g) => {
        const listHtml = g.items
          .map(
            (item) => `
            <details>
              <summary data-en="${escHtml(item.qEn || "")}" data-vi="${escHtml(item.qVi || "")}">${escHtml(lang === "vi" ? item.qVi || item.qEn : item.qEn || item.qVi)}</summary>
              <p data-en="${escHtml(item.aEn || "")}" data-vi="${escHtml(item.aVi || "")}">${escHtml(lang === "vi" ? item.aVi || item.aEn : item.aEn || item.aVi)}</p>
            </details>`,
          )
          .join("");
        return `
          <div class="faq-group" id="faq-${g.id}">
            <div class="faq-group-head">
              <span class="eyebrow">${g.num}</span>
              <h2 data-en="${escHtml(g.en)}" data-vi="${escHtml(g.vi)}">${escHtml(lang === "vi" ? g.vi : g.en)}</h2>
            </div>
            ${listHtml}
          </div>`;
      })
      .join("");
  } else {
    sectionsHtml = items
      .map(
        (item) => `
        <details>
          <summary data-en="${escHtml(item.qEn || "")}" data-vi="${escHtml(item.qVi || "")}">${escHtml(lang === "vi" ? item.qVi || item.qEn : item.qEn || item.qVi)}</summary>
          <p data-en="${escHtml(item.aEn || "")}" data-vi="${escHtml(item.aVi || "")}">${escHtml(lang === "vi" ? item.aVi || item.aEn : item.aEn || item.aVi)}</p>
        </details>`,
      )
      .join("");
  }

  $("main").innerHTML = `
    <section id="faq" class="section faq">
      <div class="page-lead">
        <span class="eyebrow" data-en="FAQ · FREQUENTLY ASKED QUESTIONS" data-vi="FAQ · CÂU HỎI THƯỜNG GẶP">FAQ · FREQUENTLY ASKED QUESTIONS</span>
        <h1 data-en="A few things you might wonder." data-vi="Những điều bạn có thể muốn biết.">A few things you might wonder.</h1>
        <p class="muted" data-en="Clear answers on our documentary photography &amp; wedding films, Vietnam destinations, transparent pricing with zero hidden fees, backup safety, and delivery timelines." data-vi="Giải đáp rõ ràng về phong cách chụp &amp; quay phóng sự cưới, lịch trình tại Sài Gòn &amp; các tỉnh thành, cam kết không phí ẩn, sao lưu dữ liệu và thời gian bàn giao.">Clear answers on our documentary photography &amp; wedding films, Vietnam destinations, transparent pricing with zero hidden fees, backup safety, and delivery timelines.</p>
      </div>
      ${jumpHtml}
      ${sectionsHtml}
      <div class="faq-cta-row">
        <a class="btn" href="/contact/" data-en="Ask us directly" data-vi="Đặt câu hỏi riêng cho chúng tôi">Ask us directly</a>
        <a class="btn light" href="/services/" data-en="View Services &amp; Pricing" data-vi="Xem Dịch vụ &amp; Bảng giá">View Services &amp; Pricing</a>
      </div>
    </section>`;
}

function renderContactPage() {
  $("main").innerHTML = `
    <section id="contact-pricing" class="services">
      <div class="section">
        <div class="page-lead">
          <span class="eyebrow" data-en="SERVICES &amp; PRICING" data-vi="DỊCH VỤ &amp; BẢNG GIÁ">SERVICES &amp; PRICING</span>
          <h2 data-en="Indicative Starting Packages" data-vi="Các Gói Chụp Tham Khảo">Indicative Starting Packages</h2>
          <p class="muted" data-en="* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details." data-vi="* Mức giá khởi điểm mang tính tham khảo. Báo giá chính thức phụ thuộc vào concept, ngày chụp và địa điểm, vui lòng liên hệ để nhận tư vấn chi tiết.">* Indicative starting prices. Final quotes depend on concept, dates and location, contact us for details.</p>
        </div>
        <div class="services-grid" id="contact-packages-grid"></div>
      </div>
    </section>
    <section id="contact" class="section contact">
      <div>
        <span class="eyebrow" data-en="IT STARTS WITH HELLO" data-vi="BẮT ĐẦU TỪ MỘT LỜI CHÀO">IT STARTS WITH HELLO</span>
        <h1 data-en="Your story begins here." data-vi="Câu chuyện của hai bạn bắt đầu ở đây.">Your story begins here.</h1>
        <p data-en="Tell me a little about yourselves, your dates, and where you're dreaming of celebrating. We reply in English or Vietnamese within 24 hours." data-vi="Hãy kể một chút về hai bạn, ngày dự kiến và không gian mà hai bạn mong chờ. Chúng tôi phản hồi song ngữ trong vòng 24 giờ.">Tell me a little about yourselves, your dates, and where you're dreaming of celebrating. We reply in English or Vietnamese within 24 hours.</p>
        <div class="contact-links" id="page-contact-channels"></div>
      </div>
      <div id="page-contact-form-wrap"></div>
    </section>`;
  renderPackagesGrid("contact-packages-grid");
  renderContactChannels("page-contact-channels");
  $("page-contact-form-wrap").innerHTML = contactFormHtml();
  bindContactForm();
}

function renderFollowPage() {
  const c = CFG.contact || {};
  const fbUrl = c.facebookUrl || "https://www.facebook.com/share/1HGpPk5Zco/?mibextid=wwXIfr";
  const fbHandle = c.facebookHandle || "SINX PHOTO";
  const igUrl = c.instagramUrl || "https://www.instagram.com/sinx.photo/";
  const igHandle = c.instagramHandle || "@sinx.photo";
  const pinUrl = c.pinterestUrl || "https://www.pinterest.com/sinxphoto/";
  const pinHandle = c.pinterestHandle || "@sinxphoto";
  const ytUrl = c.youtubeUrl || "https://www.youtube.com/@sinxphoto";
  const ytHandle = c.youtubeHandle || "@sinxphoto";
  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="FOLLOW US" data-vi="THEO DÕI CHÚNG TÔI">FOLLOW US</span>
        <h2 data-en="Stay close to our latest stories." data-vi="Đồng hành cùng những câu chuyện mới nhất.">Stay close to our latest stories.</h2>
        <p class="muted" data-en="Recent weddings, documentary films, curated Pinterest boards, and direct messages from Saigon and beyond." data-vi="Cập nhật những bộ ảnh cưới, phim cưới phóng sự trên YouTube, bảng ý tưởng Pinterest và nhắn tin trực tiếp cùng SINX PHOTO.">Recent weddings, documentary films, curated Pinterest boards, and direct messages from Saigon and beyond.</p>
      </div>
      <div class="portfolio-choices">
        <a class="portfolio-choice" href="${escHtml(igUrl)}" target="_blank" rel="noopener noreferrer">
          ${pictureMarkup("saigon-balcony", "SINX PHOTO on Instagram")}
          <div>
            <span class="eyebrow">INSTAGRAM</span>
            <h3>${escHtml(igHandle)}</h3>
            <p class="muted" data-en="Selected frames, monochrome series, and quick direct messages." data-vi="Những khung hình chọn lọc, bộ ảnh đen trắng và kênh nhắn tin nhanh.">Selected frames, monochrome series, and quick direct messages.</p>
          </div>
        </a>
        <a class="portfolio-choice" href="${escHtml(fbUrl)}" target="_blank" rel="noopener noreferrer">
          ${pictureMarkup("saigon-apartment", "SINX PHOTO on Facebook")}
          <div>
            <span class="eyebrow">FACEBOOK</span>
            <h3>${escHtml(fbHandle)}</h3>
            <p class="muted" data-en="Full wedding albums, client stories, and seasonal availability updates." data-vi="Các album cưới đầy đủ, chia sẻ từ cặp đôi và lịch chụp theo mùa.">Full wedding albums, client stories, and seasonal availability updates.</p>
          </div>
        </a>
        <a class="portfolio-choice" href="${escHtml(pinUrl)}" target="_blank" rel="noopener noreferrer">
          ${pictureMarkup("saigon-blossoms", "SINX PHOTO on Pinterest")}
          <div>
            <span class="eyebrow">PINTEREST</span>
            <h3>${escHtml(pinHandle)}</h3>
            <p class="muted" data-en="Curated wedding inspiration boards, Saigon Ao Dai lookbooks, and destination venues." data-vi="Các bảng cảm hứng cưới chọn lọc, ý tưởng Áo Dài Sài Gòn và địa điểm tiệc cưới đẹp.">Curated wedding inspiration boards, Saigon Ao Dai lookbooks, and destination venues.</p>
          </div>
        </a>
        <a class="portfolio-choice" href="${escHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">
          ${pictureMarkup("saigon-riverside", "SINX PHOTO on YouTube")}
          <div>
            <span class="eyebrow">YOUTUBE</span>
            <h3>${escHtml(ytHandle)}</h3>
            <p class="muted" data-en="Documentary wedding films, heartfelt vows, and full-motion stories across Vietnam." data-vi="Những thước phim cưới phóng sự, lời thề nguyện và câu chuyện chuyển động khắp Việt Nam.">Documentary wedding films, heartfelt vows, and full-motion stories across Vietnam.</p>
          </div>
        </a>
      </div>
    </section>`;
}

function renderPrivacyPage() {
  const c = CFG.contact || {};
  const email = c.email || "sinx.photo@gmail.com";
  $("main").innerHTML = `
    <section class="section">
      <div class="page-lead">
        <span class="eyebrow" data-en="PRIVACY POLICY" data-vi="CHÍNH SÁCH BẢO MẬT">PRIVACY POLICY</span>
        <h2 data-en="Your privacy &amp; photographs matter." data-vi="Quyền riêng tư &amp; hình ảnh của bạn luôn được tôn trọng.">Your privacy &amp; photographs matter.</h2>
        <p class="muted" data-en="Effective 2026 · SINX PHOTO (Saigon, Vietnam)" data-vi="Hiệu lực từ 2026 · SINX PHOTO (Sài Gòn, Việt Nam)">Effective 2026 · SINX PHOTO (Saigon, Vietnam)</p>
      </div>
      <div class="faq-list">
        <div class="faq-item">
          <h3 data-en="1. Information you share with us" data-vi="1. Thông tin bạn cung cấp">1. Information you share with us</h3>
          <p class="muted" data-en="When you send an inquiry through our contact form, email, WhatsApp, Instagram, or Facebook, we collect only the details you choose to share (such as your names, email address, phone/WhatsApp number, event date, and location) solely to respond to your booking request and plan your session." data-vi="Khi bạn gửi yêu cầu tư vấn qua biểu mẫu liên hệ, email, WhatsApp, Instagram hoặc Facebook, chúng tôi chỉ tiếp nhận những thông tin bạn chủ động cung cấp (tên, email, số điện thoại/WhatsApp, ngày và địa điểm chụp) nhằm phản hồi và chuẩn bị cho buổi chụp của bạn.">When you send an inquiry through our contact form, email, WhatsApp, Instagram, or Facebook, we collect only the details you choose to share (such as your names, email address, phone/WhatsApp number, event date, and location) solely to respond to your booking request and plan your session.</p>
        </div>
        <div class="faq-item">
          <h3 data-en="2. Private client galleries &amp; photo usage" data-vi="2. Thư viện ảnh riêng tư &amp; quyền sử dụng ảnh">2. Private client galleries &amp; photo usage</h3>
          <p class="muted" data-en="Private client galleries are accessible only with your dedicated access code. Your favorite selections are stored locally in your browser until you send them to us. We never sell or share your personal details with third parties, and we respect all client privacy preferences regarding portfolio publication." data-vi="Thư viện ảnh khách hàng chỉ mở bằng mã truy cập riêng. Danh sách ảnh yêu thích được lưu trực tiếp trên trình duyệt của bạn cho đến khi bạn gửi về cho chúng tôi. Chúng tôi không bao giờ bán hay chia sẻ dữ liệu cá nhân cho bên thứ ba và luôn tôn trọng yêu cầu riêng tư về việc đăng tải hình ảnh.">Private client galleries are accessible only with your dedicated access code. Your favorite selections are stored locally in your browser until you send them to us. We never sell or share your personal details with third parties, and we respect all client privacy preferences regarding portfolio publication.</p>
        </div>
        <div class="faq-item">
          <h3 data-en="3. Questions or removal requests" data-vi="3. Liên hệ hoặc yêu cầu gỡ bỏ dữ liệu">3. Questions or removal requests</h3>
          <p class="muted" data-en="If you would like to update or remove any personal information or gallery photographs, simply email us directly at ${escHtml(email)}." data-vi="Nếu bạn muốn cập nhật hoặc yêu cầu xóa thông tin cá nhân hay hình ảnh đã đăng tải, vui lòng gửi email trực tiếp về ${escHtml(email)}.">If you would like to update or remove any personal information or gallery photographs, simply email us directly at ${escHtml(email)}.</p>
        </div>
      </div>
    </section>`;
}

/* ==========================================================================
   Portfolio Filters, Navigation & Multilingual Sync
   ========================================================================== */

function bindPortfolioControls() {
  if ($("filters")) {
    $("filters").onclick = (e) => {
      const b = e.target.closest("[data-filter]");
      if (b) setFilter(b.dataset.filter, true);
    };
    setFilter(filter, false);
  }
}

function bindInquiryButtons() {
  document.querySelectorAll(".inquiry").forEach((b) => {
    b.onclick = () => {
      const targetHref = pageUrl("/contact/", { service: b.dataset.service });
      if (currentRoute.pathname === "/contact/" && $("contactform")) {
        if (isHttp) history.replaceState(null, "", targetHref);
        currentRoute = parseInternalUrl(targetHref);
        bindContactForm();
        const formEl = $("contact");
        if (formEl) formEl.scrollIntoView({ behavior: "smooth", block: "start" });
        const nameInput = $("names");
        if (nameInput) setTimeout(() => nameInput.focus({ preventScroll: true }), 350);
        return;
      }
      navigateTo(targetHref);
    };
  });
}

function setFilter(value, scrollChip = false) {
  filter = value;
  document.querySelectorAll(".filter").forEach((x) => {
    const active = x.dataset.filter === value;
    x.classList.toggle("active", active);
    x.setAttribute("aria-pressed", String(active));
    if (scrollChip && active && mobileMedia.matches) {
      const bar = x.closest("#filters");
      if (bar && typeof bar.scrollTo === "function") {
        const targetLeft = Math.max(0, x.offsetLeft - (bar.clientWidth - x.offsetWidth) / 2);
        bar.scrollTo({ left: targetLeft, behavior: "smooth" });
      }
    }
  });
  renderStoryGrid();
}

function storyCardInnerHtml(s) {
  const count = Array.isArray(s.photos) && s.photos.length ? s.photos.length : Number(s.photoCount) || 0;
  const countLabel = lang === "vi" ? `${count} ảnh` : `${count} photos`;
  const openBadge = lang === "vi" ? "Xem bộ ảnh →" : "Open gallery →";
  return `<div class="story-media">${pictureMarkup(s.img, s[lang], {
    sizes: "(max-width:767px) 92vw, 620px",
    mono: Boolean(s.mono),
  })}<span class="story-media-badge">${openBadge}</span></div><div class="story-meta-row"><span class="eyebrow">${escHtml(
    lang === "vi" ? s.labelVi : s.labelEn,
  )}</span><span class="story-count">${countLabel}</span></div><h3>${escHtml(s[lang])}</h3><div class="rich-copy" style="color:var(--muted);font-size:15px;line-height:1.68">${sanitizeRichHtml(
    s[lang === "vi" ? "dv" : "de"],
  )}</div>`;
}

function renderStoryGrid() {
  if (cleanupStoryCarousel) {
    cleanupStoryCarousel();
    cleanupStoryCarousel = null;
  }
  const grid = $("storygrid");
  if (!grid) return;
  const list = CFG.stories || [];
  const visible = filter === "all" ? list : list.filter((s) => s.cat === filter);
  const useCarousel = currentRoute.pathname === "/";
  const perPage = mobileMedia.matches ? 1 : 2;
  lastStoriesCarouselMode = mobileMedia.matches;
  grid.classList.toggle("is-carousel", useCarousel);
  grid.classList.toggle("is-two-up-carousel", useCarousel && perPage === 2);

  if (!useCarousel) {
    grid.replaceChildren(
      ...visible.map((s) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "story";
        b.innerHTML = storyCardInnerHtml(s);
        b.onclick = () => navigateTo(pageUrl("/portfolio/story/", { id: s.slug }));
        return b;
      }),
    );
    return;
  }

  if (!visible.length) {
    grid.replaceChildren();
    return;
  }

  const pages = [];
  for (let i = 0; i < visible.length; i += perPage) {
    pages.push(visible.slice(i, i + perPage));
  }

  const hasMultiple = pages.length > 1;
  let slideIndex = hasMultiple ? 1 : 0;
  let autoTimer = null;
  let lastSwipeAt = 0;
  let hovered = false;

  const slides = hasMultiple ? [pages[pages.length - 1], ...pages, pages[0]] : [...pages];
  const pad = (n) => String(n).padStart(2, "0");
  const initialCountText =
    perPage === 2 && pages[0].length > 1
      ? `${pad(1)}–${pad(pages[0].length)} / ${pad(visible.length)}`
      : `${pad(1)} / ${pad(visible.length)}`;

  const wrap = document.createElement("div");
  wrap.className = "story-carousel" + (perPage === 2 ? " is-two-up" : "");
  wrap.innerHTML = `
    <div class="story-viewport" id="story-viewport">
      <div class="story-track" id="story-track">
        ${slides
          .map(
            (page) =>
              `<div class="story-slide"><div class="story-slide-grid${perPage === 2 ? " is-two-up" : ""}">${page
                .map(
                  (s) =>
                    `<article class="story" data-slug="${escHtml(s.slug)}"><a class="story-link" href="${escHtml(
                      pageUrl("/portfolio/story/", { id: s.slug }),
                    )}">${storyCardInnerHtml(s)}</a></article>`,
                )
                .join("")}</div></div>`,
          )
          .join("")}
      </div>
      <div class="story-arrow-layer">
        <button type="button" class="story-arrow story-prev" id="story-prev" aria-label="Previous gallery"${hasMultiple ? "" : " hidden"}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button type="button" class="story-arrow story-next" id="story-next" aria-label="Next gallery"${hasMultiple ? "" : " hidden"}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
    <div class="story-carousel-bar"${hasMultiple ? "" : " hidden"}>
      <span class="story-carousel-count" id="story-carousel-count">${initialCountText}</span>
      <div class="story-dots" id="story-dots" role="group" aria-label="Album slide navigation"></div>
    </div>`;
  grid.replaceChildren(wrap);

  const viewport = wrap.querySelector("#story-viewport");
  const track = wrap.querySelector("#story-track");
  const countEl = wrap.querySelector("#story-carousel-count");
  const dotsEl = wrap.querySelector("#story-dots");
  const prevBtn = wrap.querySelector("#story-prev");
  const nextBtn = wrap.querySelector("#story-next");

  dotsEl.replaceChildren(
    ...pages.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "story-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", (perPage === 2 ? "Page " : "Album ") + (i + 1));
      if (i === 0) dot.setAttribute("aria-current", "true");
      dot.onclick = () => {
        slideIndex = hasMultiple ? i + 1 : 0;
        applyTransform(true, 0.55);
        startAuto();
      };
      return dot;
    }),
  );

  function updateMeta() {
    const realIdx = hasMultiple ? (slideIndex - 1 + pages.length) % pages.length : 0;
    if (countEl) {
      if (perPage === 2) {
        const startNum = realIdx * 2 + 1;
        const endNum = Math.min(visible.length, startNum + pages[realIdx].length - 1);
        countEl.textContent =
          startNum === endNum ? `${pad(startNum)} / ${pad(visible.length)}` : `${pad(startNum)}–${pad(endNum)} / ${pad(visible.length)}`;
      } else {
        countEl.textContent = `${pad(realIdx + 1)} / ${pad(visible.length)}`;
      }
    }
    dotsEl.querySelectorAll(".story-dot").forEach((d, i) => {
      const isCurrent = i === realIdx;
      d.classList.toggle("active", isCurrent);
      if (isCurrent) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
  }

  function applyTransform(animate, durationSec = 0.6) {
    track.style.transition = animate ? `transform ${durationSec}s cubic-bezier(.22,1,.36,1)` : "none";
    track.style.transform = `translate3d(-${slideIndex * 100}%, 0, 0)`;
    updateMeta();
  }

  function normalizeEdge() {
    if (!hasMultiple) return;
    if (slideIndex >= pages.length + 1) {
      slideIndex = 1;
      applyTransform(false);
    } else if (slideIndex <= 0) {
      slideIndex = pages.length;
      applyTransform(false);
    }
  }

  function stepNext() {
    if (!hasMultiple) return;
    if (slideIndex >= pages.length) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          slideIndex = Math.min(slideIndex + 1, pages.length + 1);
          applyTransform(true, 0.55);
        }),
      );
      return;
    }
    slideIndex += 1;
    applyTransform(true, 0.55);
  }

  function stepPrev() {
    if (!hasMultiple) return;
    if (slideIndex <= 1) {
      normalizeEdge();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          slideIndex = Math.max(slideIndex - 1, 0);
          applyTransform(true, 0.55);
        }),
      );
      return;
    }
    slideIndex -= 1;
    applyTransform(true, 0.55);
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function startAuto() {
    stopAuto();
    if (hasMultiple && !hovered) autoTimer = setInterval(stepNext, perPage === 2 ? 6500 : 5200);
  }

  track.ontransitionend = (e) => {
    if (e && e.target !== track) return;
    normalizeEdge();
  };

  track.onclick = (e) => {
    if (Date.now() - lastSwipeAt < 240) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const card = e.target.closest("[data-slug]");
    if (card) {
      e.preventDefault();
      e.stopPropagation();
      navigateTo(pageUrl("/portfolio/story/", { id: card.dataset.slug }));
    }
  };

  if (prevBtn) {
    prevBtn.onclick = (e) => {
      e.stopPropagation();
      stepPrev();
      startAuto();
    };
  }
  if (nextBtn) {
    nextBtn.onclick = (e) => {
      e.stopPropagation();
      stepNext();
      startAuto();
    };
  }

  const onMouseEnter = () => {
    hovered = true;
    stopAuto();
  };
  const onMouseLeave = () => {
    hovered = false;
    startAuto();
  };

  let dragging = false;
  let lockAxis = null;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let startTime = 0;

  const onTouchStart = (e) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    if (e.target && e.target.closest && e.target.closest(".story-arrow")) return;
    stopAuto();
    normalizeEdge();
    dragging = true;
    lockAxis = null;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    deltaX = 0;
    startTime = Date.now();
  };

  const onTouchMove = (e) => {
    if (!dragging || !e.touches.length) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (!lockAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        lockAxis = "y";
        dragging = false;
        startAuto();
        return;
      }
      lockAxis = "x";
    }
    if (lockAxis === "x") {
      if (e.cancelable) e.preventDefault();
      const width = viewport.clientWidth || window.innerWidth || 1;
      deltaX = Math.max(-width * 0.92, Math.min(width * 0.92, dx));
      track.style.transition = "none";
      track.style.transform = `translate3d(calc(${-slideIndex * 100}% + ${deltaX}px), 0, 0)`;
      lastSwipeAt = Date.now();
    }
  };

  const onTouchEnd = () => {
    if (!dragging) return;
    dragging = false;
    if (lockAxis === "x") {
      const width = viewport.clientWidth || window.innerWidth || 1;
      const elapsed = Math.max(1, Date.now() - startTime);
      const velocity = Math.abs(deltaX) / elapsed;
      const threshold = Math.min(72, width * 0.14);
      if (Math.abs(deltaX) > threshold || (Math.abs(deltaX) > 24 && velocity > 0.3)) {
        slideIndex += deltaX < 0 ? 1 : -1;
      }
      applyTransform(true, 0.5);
      lastSwipeAt = Date.now();
    }
    lockAxis = null;
    deltaX = 0;
    startAuto();
  };

  if (hasMultiple) {
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchmove", onTouchMove, { passive: false });
    viewport.addEventListener("touchend", onTouchEnd, { passive: true });
    viewport.addEventListener("touchcancel", onTouchEnd, { passive: true });
    wrap.addEventListener("mouseenter", onMouseEnter);
    wrap.addEventListener("mouseleave", onMouseLeave);
  }

  applyTransform(false);
  startAuto();

  cleanupStoryCarousel = () => {
    stopAuto();
    if (hasMultiple) {
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchmove", onTouchMove);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("touchcancel", onTouchEnd);
      wrap.removeEventListener("mouseenter", onMouseEnter);
      wrap.removeEventListener("mouseleave", onMouseLeave);
    }
  };
}

function updateActiveNav() {
  document.querySelectorAll('nav a[aria-current="page"]').forEach((a) => a.removeAttribute("aria-current"));
  const p = currentRoute.pathname;
  const activeCat = currentRoute.searchParams.get("category") || "";
  document.querySelectorAll('nav a[href^="/"], nav a[href^="#/"]').forEach((a) => {
    const parsed = parseInternalUrl(a.getAttribute("href"));
    const linkCat = parsed.searchParams.get("category") || "";
    const isExact = parsed.pathname === p && (linkCat ? linkCat === activeCat : !activeCat || p !== "/portfolio/photography/");
    const isPortfolioChild =
      parsed.pathname === "/portfolio/" &&
      (p === "/portfolio/photography/" || p === "/portfolio/videography/" || p === "/portfolio/story/");
    const isInfoChild =
      parsed.pathname === "/info/" &&
      (p === "/about-us/" ||
        p === "/faq/" ||
        p === "/services/" ||
        p === "/clients/" ||
        p === "/international/" ||
        p === "/ho-chi-minh-city-couple-photographer/" ||
        p === "/vietnam-surprise-proposal-photographer/" ||
        p === "/ao-dai-photoshoot-saigon/" ||
        p === "/saigon-wedding-photographer/" ||
        p === "/vietnam-destination-wedding-photographer/");
    if (isExact || isPortfolioChild || isInfoChild) a.setAttribute("aria-current", "page");
  });
}

function renderRoute(scrollTop = true) {
  if (featuredTimer) {
    clearInterval(featuredTimer);
    featuredTimer = null;
  }
  if (cleanupFeaturedDrag) {
    cleanupFeaturedDrag();
    cleanupFeaturedDrag = null;
  }
  if (cleanupStoryCarousel) {
    cleanupStoryCarousel();
    cleanupStoryCarousel = null;
  }
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
  if (cleanupHeroDrag) {
    cleanupHeroDrag();
    cleanupHeroDrag = null;
  }
  if (cleanupInstagramFeed) {
    cleanupInstagramFeed();
    cleanupInstagramFeed = null;
  }
  stopSlideshow();
  const p = currentRoute.pathname;
  const hasFullCover = p === "/" || p === "/portfolio/story/";
  if (p !== "/portfolio/story/") activeStorySlug = null;

  document.body.classList.toggle("inner-page", !hasFullCover);
  masthead.classList.toggle("inner-header", !hasFullCover);

  if (p === "/") renderHome();
  else if (p === "/portfolio/") renderPortfolioOverview();
  else if (p === "/portfolio/photography/") renderPhotographyPage();
  else if (p === "/portfolio/story/") renderStoryPage();
  else if (p === "/portfolio/videography/") renderVideographyPage();
  else if (p === "/clients/") renderClientPage();
  else if (p === "/international/") renderInternationalPage();
  else if (p === "/ho-chi-minh-city-couple-photographer/") renderHcmcCouplePage();
  else if (p === "/vietnam-surprise-proposal-photographer/") renderVietnamProposalPage();
  else if (p === "/ao-dai-photoshoot-saigon/") renderAoDaiSaigonPage();
  else if (p === "/saigon-wedding-photographer/") renderSaigonWeddingPage();
  else if (p === "/vietnam-destination-wedding-photographer/") renderVietnamDestinationWeddingPage();
  else if (p === "/blog/") renderBlogPage();
  else if (p === "/info/") renderInfoPage();
  else if (p === "/about-us/") renderAboutPage();
  else if (p === "/faq/") renderFaqPage();
  else if (p === "/services/") renderServicesPage();
  else if (p === "/contact/") renderContactPage();
  else if (p === "/follow/") renderFollowPage();
  else if (p === "/privacy/") renderPrivacyPage();
  else renderHome();

  updateActiveNav();
  renderLanguageContent();
  syncMasthead();

  if (currentRoute.hash) {
    const target = document.querySelector(currentRoute.hash);
    if (target) {
      target.scrollIntoView();
      return;
    }
  }
  if (scrollTop) {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
  }
}

function renderLanguageContent() {
  document.documentElement.lang = lang;
  const titleObj = pageTitles[currentRoute.pathname] || pageTitles["/"];
  document.title = titleObj[lang] || titleObj.en;

  document.querySelectorAll("[data-vi][data-en]").forEach((el) => {
    if (el.dataset.rich === "1") {
      el.innerHTML = sanitizeRichHtml(el.dataset[lang]);
    } else if (el.dataset.multiline === "1") {
      let html = escHtml(el.dataset[lang] || "").replace(/\r?\n/g, "<br>");
      if (el.classList.contains("eyebrow")) {
        html = html.replace(/(\S+)\s+&amp;\s+(\S+)/g, '<span class="eb-keep">$1 &amp; $2</span>');
      }
      el.innerHTML = html;
    } else {
      el.textContent = el.dataset[lang];
    }
  });
  document.querySelectorAll("[data-language]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.language === lang));
  });
  syncGlobalChromeFromConfig();

  updateFeaturedMeta();
  renderStoryGrid();
  if ($("blog-grid")) renderBlogCards();
  if ($("film-grid")) renderVideographyList();
  if ($("services-packages-grid")) renderPackagesGrid("services-packages-grid");
  if ($("contact-packages-grid")) renderPackagesGrid("contact-packages-grid");
  if ($("home-testimonials-grid")) renderTestimonialsGrid("home-testimonials-grid");
  if ($("services-testimonials-grid")) renderTestimonialsGrid("services-testimonials-grid");
  if ($("home-contact-channels")) renderContactChannels("home-contact-channels");
  if ($("page-contact-channels")) renderContactChannels("page-contact-channels");
  if ($("home-contact-form-wrap")) {
    $("home-contact-form-wrap").innerHTML = contactFormHtml();
    bindContactForm();
  }
  if ($("page-contact-form-wrap")) {
    $("page-contact-form-wrap").innerHTML = contactFormHtml();
    bindContactForm();
  }
  if ($("home-video-player")) renderHomeVideography();
  if ($("home-instagram")) renderHomeInstagram();
  if (currentRoute.pathname === "/clients/") renderClientPage();
  if (currentRoute.pathname === "/international/") renderInternationalPage();
  if (currentRoute.pathname === "/ho-chi-minh-city-couple-photographer/") renderHcmcCouplePage();
  if (currentRoute.pathname === "/vietnam-surprise-proposal-photographer/") renderVietnamProposalPage();
  if (currentRoute.pathname === "/ao-dai-photoshoot-saigon/") renderAoDaiSaigonPage();
  if (currentRoute.pathname === "/saigon-wedding-photographer/") renderSaigonWeddingPage();
  if (currentRoute.pathname === "/vietnam-destination-wedding-photographer/") renderVietnamDestinationWeddingPage();
  if (activeBlogId && currentRoute.pathname === "/blog/") renderBlogPage();
  if (activeStorySlug && currentRoute.pathname === "/portfolio/story/") renderStoryPage();
  if ($("gallery") && $("gallery").open) showGallery();
}

const sinxLoader = $("sinx-loader");
const LOADER_DURATION_MS = 700;
const LOADER_EXIT_MS = 560;
let loaderSwapTimer = null;
let loaderHideTimer = null;
let loaderCleanupTimer = null;

function clearLoaderTimers() {
  clearTimeout(loaderSwapTimer);
  clearTimeout(loaderHideTimer);
  clearTimeout(loaderCleanupTimer);
}

function restartLoaderBar() {
  if (!sinxLoader) return;
  sinxLoader.classList.remove("is-animating");
  requestAnimationFrame(() => {
    if (sinxLoader.classList.contains("is-visible")) {
      sinxLoader.classList.add("is-animating");
    }
  });
}

function hideSinxLoader() {
  if (!sinxLoader) return;
  sinxLoader.classList.add("is-leaving");
  sinxLoader.setAttribute("aria-hidden", "true");
  loaderCleanupTimer = setTimeout(() => {
    sinxLoader.classList.remove("is-visible", "is-leaving", "is-animating");
  }, LOADER_EXIT_MS);
}

const IS_SEARCH_CRAWLER =
  /googlebot|google-inspectiontool|adsbot-google|storebot-google|bingbot|yandex|baiduspider|duckduckbot|slurp|naver|yeti|pinterest|applebot|facebookexternalhit|twitterbot|linkedinbot|oai-searchbot|gptbot|claudebot|perplexitybot|chrome-lighthouse|lighthouse/i.test(
    navigator.userAgent || "",
  );

function showInitialSinxLoader() {
  if (!sinxLoader) return;
  clearLoaderTimers();
  if (IS_SEARCH_CRAWLER) {
    sinxLoader.classList.remove("is-visible", "is-leaving", "is-animating");
    sinxLoader.setAttribute("aria-hidden", "true");
    return;
  }
  sinxLoader.classList.remove("is-leaving");
  sinxLoader.classList.add("is-visible");
  sinxLoader.setAttribute("aria-hidden", "false");
  restartLoaderBar();
  loaderHideTimer = setTimeout(hideSinxLoader, LOADER_DURATION_MS);
}

function transitionWithSinxLogo(onSwap) {
  if (!sinxLoader) {
    onSwap();
    return;
  }
  clearLoaderTimers();
  sinxLoader.classList.remove("is-leaving");
  sinxLoader.classList.add("is-visible");
  sinxLoader.setAttribute("aria-hidden", "false");
  restartLoaderBar();
  loaderSwapTimer = setTimeout(() => {
    onSwap();
  }, 160);
  loaderHideTimer = setTimeout(hideSinxLoader, LOADER_DURATION_MS);
}

function routeKey(r) {
  return [
    r.pathname,
    r.searchParams.get("id") || "",
    r.searchParams.get("post") || "",
    r.searchParams.get("category") || "",
  ].join("|");
}

function navigateTo(href, push = true) {
  const parsed = parseInternalUrl(href);
  if (currentRoute.searchParams.get("view") === "desktop" && !parsed.searchParams.has("view")) {
    parsed.searchParams.set("view", "desktop");
  }
  const prevLang = lang;
  if (parsed.explicitLang && parsed.explicitLang !== lang) {
    lang = parsed.explicitLang;
    try {
      localStorage.setItem("sinx-language", lang);
    } catch {}
  }
  const targetLang = parsed.explicitLang || lang;
  const samePage = routeKey(parsed) === routeKey(currentRoute) && prevLang === targetLang && !parsed.hash;

  closeDesktopDropdowns();
  togglePortfolio(false);
  setMobileMenu(false);
  if (!searchDialog.hidden) closeSearch(false);

  const applyNavigation = () => {
    currentRoute = parsed;
    if (push) {
      const targetUrl = buildBrowserUrl(parsed, targetLang);
      lastAppliedUrl = targetUrl;
      try {
        if (isHttp && history && typeof history.pushState === "function") {
          history.pushState({ route: targetUrl }, "", targetUrl);
        } else {
          location.hash = targetUrl;
        }
      } catch {}
    }
    renderRoute(true);
  };

  if (samePage) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  transitionWithSinxLogo(applyNavigation);
}

/* ==========================================================================
   Event Listeners (Dropdowns, Mobile Menu, Search, Lightbox Keyboard)
   ========================================================================== */

document.querySelectorAll("[data-language]").forEach((b) => {
  b.onclick = () => {
    lang = b.dataset.language;
    try {
      localStorage.setItem("sinx-language", lang);
    } catch {}
    if (isHttp && history && typeof history.replaceState === "function") {
      const cleanUrl = buildBrowserUrl(currentRoute, lang);
      lastAppliedUrl = cleanUrl;
      try {
        history.replaceState({ route: cleanUrl }, "", cleanUrl);
      } catch {}
    }
    renderLanguageContent();
  };
});

function togglePortfolio(open) {
  portfolioToggle.setAttribute("aria-expanded", String(open));
  portfolioOptions.hidden = !open;
}
function toggleDesktopDropdown(group, open) {
  group.querySelector("button").setAttribute("aria-expanded", String(open));
  group.querySelector(".desktop-dropdown-options").hidden = !open;
}
function closeDesktopDropdowns(except = null) {
  desktopDropdowns.forEach((g) => {
    if (g !== except) toggleDesktopDropdown(g, false);
  });
}

desktopDropdowns.forEach((group) => {
  const button = group.querySelector("button");
  button.onclick = () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    closeDesktopDropdowns(group);
    togglePortfolio(false);
    toggleDesktopDropdown(group, open);
  };
  group.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeDesktopDropdowns()));
});

portfolioToggle.onclick = () => {
  closeDesktopDropdowns();
  togglePortfolio(portfolioOptions.hidden);
};

document.addEventListener("click", (e) => {
  if (!e.target.closest(".desktop-dropdown")) closeDesktopDropdowns();
  if (!e.target.closest(".portfolio-menu")) togglePortfolio(false);
});

const hoverQuery = matchMedia("(min-width:768px) and (hover:hover) and (pointer:fine)");
let hoverCloseTimer;
const portfolioGroup = portfolioToggle.closest(".portfolio-menu");
[portfolioGroup, ...desktopDropdowns].forEach((group) => {
  group.addEventListener("pointerenter", (e) => {
    if (!hoverQuery.matches || e.pointerType !== "mouse") return;
    clearTimeout(hoverCloseTimer);
    if (group === portfolioGroup) {
      closeDesktopDropdowns();
      togglePortfolio(true);
    } else {
      togglePortfolio(false);
      closeDesktopDropdowns(group);
      toggleDesktopDropdown(group, true);
    }
  });
  group.addEventListener("pointerleave", (e) => {
    if (!hoverQuery.matches || e.pointerType !== "mouse") return;
    clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => {
      if (!group.matches(":hover")) {
        if (group === portfolioGroup) togglePortfolio(false);
        else toggleDesktopDropdown(group, false);
      }
    }, 160);
  });
});

function setMobilePortfolio(open) {
  if (!mobilePortfolioToggle || !mobilePortfolioSub) return;
  mobilePortfolioToggle.setAttribute("aria-expanded", String(open));
  mobilePortfolioSub.hidden = !open;
}
if (mobilePortfolioToggle) {
  mobilePortfolioToggle.onclick = () => setMobilePortfolio(mobilePortfolioSub.hidden);
}

function setMobileInfo(open) {
  if (!mobileInfoToggle || !mobileInfoSub) return;
  mobileInfoToggle.setAttribute("aria-expanded", String(open));
  mobileInfoSub.hidden = !open;
}
if (mobileInfoToggle) {
  mobileInfoToggle.onclick = () => setMobileInfo(mobileInfoSub.hidden);
}

function setInertState(el, state) {
  if (!el) return;
  el.inert = state;
  if (state) el.setAttribute("inert", "");
  else el.removeAttribute("inert");
}

function setFloatingChat(open, returnFocus = false) {
  const wrap = $("floating-chat");
  const btn = $("floating-msg");
  const menu = $("floating-chat-menu");
  if (!wrap || !btn || !menu) return;
  open = Boolean(open);
  wrap.classList.toggle("is-open", open);
  btn.setAttribute("aria-expanded", String(open));
  btn.setAttribute(
    "aria-label",
    lang === "vi"
      ? open
        ? "Đóng kênh nhắn tin"
        : "Nhắn tin cho SINX PHOTO"
      : open
        ? "Close messaging options"
        : "Message SINX PHOTO",
  );
  setInertState(menu, !open);
  menu.setAttribute("aria-hidden", String(!open));
  if (!open && returnFocus) btn.focus();
}

const floatingChatBtn = $("floating-msg");
const floatingChatWrap = $("floating-chat");
if (floatingChatBtn && floatingChatWrap) {
  floatingChatBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setFloatingChat(!floatingChatWrap.classList.contains("is-open"));
  });
  floatingChatWrap.querySelectorAll(".floating-chat-item").forEach((item) => {
    item.addEventListener("click", () => setFloatingChat(false));
  });
  document.addEventListener("click", (e) => {
    if (floatingChatWrap.classList.contains("is-open") && !floatingChatWrap.contains(e.target)) {
      setFloatingChat(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && floatingChatWrap.classList.contains("is-open")) {
      setFloatingChat(false, true);
    }
  });
}

function setMobileMenu(open) {
  const isMobileVisible = mobileMedia.matches || getComputedStyle(menuButton).display !== "none";
  open = Boolean(open && isMobileVisible);
  masthead.classList.toggle("menu-open", open);
  document.body.classList.toggle("mobile-menu-active", open);
  setInertState(mobileNav, !open);
  menuButton.setAttribute("aria-expanded", String(open));
  if (open) setFloatingChat(false);
  for (const el of [document.querySelector("main"), document.querySelector("footer"), document.querySelector(".floating-chat")]) {
    setInertState(el, open);
  }
  if (!open) {
    togglePortfolio(false);
    setMobilePortfolio(false);
    setMobileInfo(false);
  }
}

menuButton.onclick = () => {
  if (!searchDialog.hidden) closeSearch(false);
  setMobileMenu(menuButton.getAttribute("aria-expanded") !== "true");
};
mobileMedia.addEventListener("change", () => setMobileMenu(false));
window.addEventListener("pageshow", () => setMobileMenu(false));

document.addEventListener(
  "click",
  (e) => {
    const node = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    const a = node ? node.closest('a[href^="/"], a[href^="#/"]') : null;
    if (!a || a.target === "_blank" || a.hasAttribute("download") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute("href") || "";
    if (/^\/(?:admin|api|media|assets|sitemap\.xml|rss\.xml|llms\.txt|robots\.txt)/i.test(href)) return;
    e.preventDefault();
    navigateTo(href);
  },
  true,
);

window.addEventListener("popstate", (e) => {
  const target = (e.state && e.state.route) || (isHttp ? location.pathname + location.search + location.hash : location.hash);
  if (target) {
    const nextRoute = parseInternalUrl(target);
    if (isHttp) {
      const nextLang = nextRoute.explicitLang === "vi" || location.pathname === "/vi" || location.pathname.startsWith("/vi/") ? "vi" : "en";
      if (nextLang !== lang) {
        lang = nextLang;
        try {
          localStorage.setItem("sinx-language", lang);
        } catch {}
      }
    }
    if (routeKey(nextRoute) !== routeKey(currentRoute)) {
      transitionWithSinxLogo(() => {
        currentRoute = nextRoute;
        renderRoute(false);
      });
    } else {
      currentRoute = nextRoute;
      renderRoute(false);
    }
  }
});

// Lightbox Events, Live GPU Touch Swipe, Slideshow & Keyboard Navigation
$("gallery").querySelector(".close").onclick = closeGalleryDialog;
$("gallery").addEventListener("click", (e) => {
  if (Date.now() - lbState.lastDragAt < 340) return;
  const t = e.target;
  if (
    t === $("gallery") ||
    t === $("lb-stage") ||
    t === $("lb-viewport") ||
    t === $("lb-track") ||
    (t && t.classList && t.classList.contains("lb-slide"))
  ) {
    closeGalleryDialog();
  }
});
$("gallery").addEventListener("close", () => {
  stopSlideshow();
  resetLightboxMotion();
});
if ($("gallery-slideshow")) {
  $("gallery-slideshow").onclick = toggleSlideshow;
}
$("prev").onclick = () => stepLightbox(-1, false);
$("next").onclick = () => stepLightbox(1, false);

if ($("lb-stage")) {
  const lbStage = $("lb-stage");

  const snapLightboxBack = () => {
    if (!lbState.track) return;
    lbState.track.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
    lbState.track.style.transform = "translate3d(0, 0, 0)";
  };

  lbStage.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) {
        if (lbState.dragging) {
          lbState.dragging = false;
          snapLightboxBack();
        }
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".lb-arrow")) return;
      if (!ensureLightboxTrack()) return;
      if (lbState.animating) finishPendingLightboxSlide();
      lbState.dragging = true;
      lbState.lockAxis = null;
      lbState.startX = e.touches[0].clientX;
      lbState.startY = e.touches[0].clientY;
      lbState.deltaX = 0;
      lbState.startTime = Date.now();
      lbState.track.style.transition = "none";
    },
    { passive: true },
  );

  lbStage.addEventListener(
    "touchmove",
    (e) => {
      if (!lbState.dragging || !lbState.track) return;
      if (e.touches.length !== 1) {
        lbState.dragging = false;
        snapLightboxBack();
        return;
      }
      const dx = e.touches[0].clientX - lbState.startX;
      const dy = e.touches[0].clientY - lbState.startY;
      if (!lbState.lockAxis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        lbState.lockAxis = Math.abs(dx) >= Math.abs(dy) * 0.9 ? "x" : "y";
      }
      if (lbState.lockAxis !== "x") return;
      e.preventDefault();
      lbState.deltaX = dx;
      lbState.lastDragAt = Date.now();
      const offset = galleryItems.length > 1 ? dx : dx * 0.22;
      lbState.track.style.transform = `translate3d(${offset}px, 0, 0)`;
    },
    { passive: false },
  );

  const finishTouchSwipe = (cancelled = false) => {
    if (!lbState.dragging) return;
    lbState.dragging = false;
    if (lbState.lockAxis !== "x") return;
    lbState.lastDragAt = Date.now();
    const dx = lbState.deltaX;
    if (cancelled || galleryItems.length <= 1) {
      snapLightboxBack();
      return;
    }
    const elapsed = Math.max(16, Date.now() - lbState.startTime);
    const velocity = Math.abs(dx) / elapsed;
    const stageW = (lbState.viewport && lbState.viewport.clientWidth) || window.innerWidth || 390;
    const threshold = Math.min(82, stageW * 0.18);
    if (Math.abs(dx) > threshold || (velocity > 0.34 && Math.abs(dx) > 18)) {
      stepLightbox(dx < 0 ? 1 : -1, true);
    } else {
      snapLightboxBack();
    }
  };

  lbStage.addEventListener("touchend", () => finishTouchSwipe(false), { passive: true });
  lbStage.addEventListener("touchcancel", () => finishTouchSwipe(true), { passive: true });
}

document.addEventListener("keydown", (e) => {
  if ($("gallery") && $("gallery").open) {
    if (e.key === "ArrowLeft") $("prev").click();
    else if (e.key === "ArrowRight") $("next").click();
    else if (e.key === " ") {
      e.preventDefault();
      toggleSlideshow();
    } else if (e.key === "Escape") closeGalleryDialog();
    return;
  }
  if (e.key === "Escape") {
    if (!searchDialog.hidden) closeSearch();
    if (menuButton.getAttribute("aria-expanded") === "true") setMobileMenu(false);
    closeDesktopDropdowns();
    togglePortfolio(false);
  }
});

// Search Engine
const searchPages = [
  { en: "Saigon Wedding Photographer (Documentary & Tea Ceremony)", vi: "Chụp Phóng Sự Cưới Sài Gòn (TP.HCM) & Lễ Gia Tiên", path: "/saigon-wedding-photographer/", terms: "saigon wedding photographer ho chi minh city documentary wedding tea ceremony le gia tien gem center chloe gallery the myst rex hotel white palace sde photo video chụp phóng sự cưới sài gòn tp hcm lễ gia tiên tiệc cưới" },
  { en: "Vietnam Destination Wedding Photographer (Da Nang, Phu Quoc, Da Lat)", vi: "Chụp Phóng Sự Đám Cưới Điểm Đến Việt Nam (Đà Nẵng, Phú Quốc, Đà Lạt)", path: "/vietnam-destination-wedding-photographer/", terms: "vietnam destination wedding photographer da nang beach wedding phu quoc hoi an ho tram da lat elopement intercontinental melia resort chụp đám cưới biển đà nẵng phú quốc hội an hồ tràm đà lạt" },
  { en: "Ho Chi Minh City Couple & Engagement Photographer", vi: "Chụp Ảnh Cặp Đôi & Đính Hôn TP.HCM (Sài Gòn)", path: "/ho-chi-minh-city-couple-photographer/", terms: "ho chi minh city couple photographer saigon engagement photoshoot honeymoon vacation ao dai surprise proposal routes chụp ảnh cặp đôi sài gòn đính hôn" },
  { en: "Vietnam Surprise Proposal Photographer", vi: "Chụp Ảnh Cầu Hôn Bất Ngờ Việt Nam", path: "/vietnam-surprise-proposal-photographer/", terms: "vietnam surprise proposal photographer secret undercover proposal saigon ho chi minh city da nang hoi an phu quoc da lat rooftop beach chụp ảnh cầu hôn bất ngờ kín đáo sài gòn đà nẵng phú quốc" },
  { en: "Ao Dai Photoshoot Saigon (Ho Chi Minh City)", vi: "Chụp Ảnh Áo Dài Sài Gòn (TP.HCM)", path: "/ao-dai-photoshoot-saigon/", terms: "ao dai photoshoot saigon ho chi minh city traditional vietnamese dress rental makeup fine arts museum heritage couple portrait chụp ảnh áo dài sài gòn tp hcm thuê áo dài bảo tàng mỹ thuật" },
  { en: "Client Gallery (Access Code)", vi: "Thư viện ảnh khách hàng (Nhập mã)", path: "/clients/", terms: "client gallery album download password access code ảnh khách hàng tải ảnh" },
  { en: "For International Couples", vi: "Dành cho Khách Quốc Tế", path: "/international/", terms: "international foreign overseas travel vietnam ao dai saigon hoi an da lat phu quoc khách quốc tế" },
  { en: "Services & Pricing (USD / VND)", vi: "Dịch vụ & Bảng giá", path: "/services/", terms: "pricing price package quote usd vnd cost bảng giá gói chụp chi phí" },
  { en: "Photography Portfolio", vi: "Bộ sưu tập Nhiếp ảnh", path: "/portfolio/photography/", terms: "photography photo wedding couple proposal engagement ao dai pre-wedding elopement analog film ảnh cưới cầu hôn đính hôn" },
  { en: "Couple & Proposal Photography", vi: "Chụp ảnh Cặp đôi & Cầu hôn", path: "/portfolio/photography/?category=couple", terms: "couple proposal surprise proposal engagement ao dai saigon hoi an cặp đôi cầu hôn đính hôn áo dài" },
  { en: "Analog Film Photography", vi: "Ảnh Analog Film", path: "/portfolio/photography/?category=film", terms: "analog film 35mm medium format monochrome đen trắng máy phim" },
  { en: "Videography (Documentary Wedding Films)", vi: "Quay phim phóng sự cưới", path: "/portfolio/videography/", terms: "video film movie trailer videographer sde same day edit combo couple pre-wedding elopement documentary wedding quay phim phong su cuoi" },
  { en: "Journal & Guides (Blog)", vi: "Nhật ký & Cẩm nang", path: "/blog/", terms: "blog guide tips ao dai light nhật ký hướng dẫn" },
  { en: "About Us", vi: "Về chúng tôi", path: "/about-us/", terms: "about photographer sinx saigon giới thiệu" },
  { en: "Contact & Booking", vi: "Liên hệ & Đặt lịch", path: "/contact/", terms: "contact book inquiry whatsapp email instagram liên hệ đặt lịch" },
  { en: "FAQ", vi: "Câu hỏi thường gặp", path: "/faq/", terms: "faq questions answers deposit payment hỏi đáp" },
];

function getSearchIndex() {
  const storyItems = (CFG.stories || []).map((s) => ({
    en: s.en,
    vi: s.vi,
    path: pageUrl("/portfolio/story/", { id: s.slug }),
    terms: `${s.labelEn} ${s.labelVi} ${s.de} ${s.dv}`,
  }));
  const postItems = (CFG.blogPosts || []).map((p) => ({
    en: p.en,
    vi: p.vi,
    path: pageUrl("/blog/", { post: p.id }),
    terms: `blog ${p.date} ${p.de} ${p.dv}`,
  }));
  return [...searchPages, ...storyItems, ...postItems];
}

function normalizeSearch(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function updateSearch() {
  const q = normalizeSearch(searchInput.value);
  const tokens = q.split(/\s+/).filter(Boolean);
  searchResults.replaceChildren();
  $("search-hint").hidden = !!q;
  searchResults.hidden = !q;
  $("search-status").textContent = "";
  if (!q) return;

  const results = getSearchIndex().filter((item) =>
    tokens.every((t) => normalizeSearch(`${item.en} ${item.vi} ${item.terms}`).includes(t)),
  );
  $("search-status").textContent = lang === "en" ? `${results.length} results` : `${results.length} kết quả`;

  for (const item of results) {
    const b = document.createElement("button");
    b.className = "search-result";
    b.type = "button";
    b.textContent = item[lang];
    b.onclick = () => {
      closeSearch(false);
      navigateTo(item.path);
    };
    searchResults.append(b);
  }
  if (!results.length) {
    const p = document.createElement("p");
    p.textContent = lang === "en" ? "No results. Try another keyword." : "Không tìm thấy. Hãy thử từ khóa khác.";
    searchResults.append(p);
  }
}

function positionSearchBox() {
  if (!searchDialog || searchDialog.hidden) return;
  const toggle = $("search-toggle");
  if (!toggle || !masthead) return;
  if (window.innerWidth <= 767) {
    searchDialog.style.left = "";
    searchDialog.style.right = "";
    searchDialog.style.top = "";
    searchDialog.style.width = "";
    return;
  }
  const headerRect = masthead.getBoundingClientRect();
  const btnRect = toggle.getBoundingClientRect();
  const toolsEl = masthead.querySelector(".tools");
  const toolsRect = toolsEl ? toolsEl.getBoundingClientRect() : null;
  const maxRight = toolsRect ? Math.min(toolsRect.right, window.innerWidth - 16) : window.innerWidth - 16;
  const boxWidth = Math.min(420, Math.max(toolsRect ? Math.round(toolsRect.width) : 420, 420), window.innerWidth - 32);
  const desiredLeft = Math.round(btnRect.left - 10);
  const left = Math.max(16, Math.min(desiredLeft, Math.round(maxRight - boxWidth)));
  const top = Math.round(btnRect.bottom - headerRect.top + 6);
  searchDialog.style.left = `${left - Math.round(headerRect.left)}px`;
  searchDialog.style.right = "auto";
  searchDialog.style.top = `${top}px`;
  searchDialog.style.width = `${boxWidth}px`;
}

function closeSearch(restoreFocus = true) {
  searchDialog.hidden = true;
  $("search-toggle").setAttribute("aria-expanded", "false");
  if (restoreFocus) $("search-toggle").focus({ preventScroll: true });
}

$("search-toggle").onclick = () => {
  if (!searchDialog.hidden) {
    closeSearch();
    return;
  }
  closeDesktopDropdowns();
  togglePortfolio(false);
  setMobileMenu(false);
  searchInput.value = "";
  searchInput.placeholder =
    lang === "en" ? "Search by location, topic, or client gallery..." : "Tìm theo địa điểm, gói chụp hoặc ảnh khách hàng...";
  updateSearch();
  searchDialog.hidden = false;
  positionSearchBox();
  $("search-toggle").setAttribute("aria-expanded", "true");
  searchInput.focus({ preventScroll: true });
};
$("search-close").onclick = () => closeSearch();
document.addEventListener("click", (e) => {
  if (!searchDialog.hidden && !searchDialog.contains(e.target) && !$("search-toggle").contains(e.target)) closeSearch(false);
});
searchInput.addEventListener("input", updateSearch);
$("site-search-form").onsubmit = (e) => {
  e.preventDefault();
  const first = searchResults.querySelector("button");
  if (first) first.click();
};

let lastMobileHeroWidth = 0;

function syncMobileHeroHeight(force = false) {
  const root = document.documentElement;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobilePortrait = w <= 767 && h >= w;
  const isIOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (!isMobilePortrait || !isIOS) {
    root.style.removeProperty("--mobile-hero-h");
    root.style.removeProperty("--hero-bottom-offset");
    lastMobileHeroWidth = 0;
    return;
  }

  if (!force && lastMobileHeroWidth === w) return;
  lastMobileHeroWidth = w;

  const screenPortraitH = Math.max(window.screen.height || 0, window.screen.width || 0);
  const fullH = Math.max(h, screenPortraitH - 20);
  const bottomOffset = Math.max(0, fullH - h);
  root.style.setProperty("--mobile-hero-h", `${fullH}px`);
  root.style.setProperty("--hero-bottom-offset", `${bottomOffset}px`);
}

function handleViewportResize() {
  scheduleSyncMasthead();
  positionSearchBox();
  syncMobileHeroHeight(false);
  if (currentRoute.pathname === "/" && mobileMedia.matches !== lastStoriesCarouselMode) {
    renderStoryGrid();
  }
  if (currentRoute.pathname === "/portfolio/story/" && activeStorySlug && getMasonryColumnCount() !== lastMasonryCols) {
    const st = (CFG.stories || []).find((s) => s.slug === activeStorySlug);
    if (st) renderStoryGallery(st);
  }
}

window.addEventListener("scroll", scheduleSyncMasthead, { passive: true });
window.addEventListener("resize", handleViewportResize, { passive: true });
window.addEventListener("orientationchange", () => {
  setTimeout(() => {
    syncMobileHeroHeight(true);
    positionSearchBox();
  }, 240);
});
if (typeof ResizeObserver !== "undefined") new ResizeObserver(scheduleSyncMasthead).observe(masthead);
if ($("mobile-back-top")) {
  $("mobile-back-top").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
}

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
syncMobileHeroHeight(true);
applyCachedSiteData();
syncGlobalChromeFromConfig();
renderRoute(!currentRoute.hash);
showInitialSinxLoader();
if (!IS_INLINE_BOOT) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => loadLiveSiteData(), { timeout: 2500 });
  } else {
    setTimeout(loadLiveSiteData, 1200);
  }
}
