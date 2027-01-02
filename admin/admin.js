/* ==========================================================================
   SINX PHOTO — Admin Studio (Cloudflare Workers + R2 Full Visual CMS)
   Zero-code self-service CMS for Albums, Hero & Slogans, About Us,
   Videography, Blog, Testimonials, Pricing Packages, FAQ, Contact & Social,
   Private Client Galleries, R2 Media Library, and JSON Backup/Restore.
   ========================================================================== */

(() => {
  const DEFAULT_CFG = window.SINX_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  const CATEGORIES = [
    { id: "couple", label: "Couple & Proposal", labelVi: "Cặp đôi & Cầu hôn" },
    { id: "wedding", label: "Wedding Day", labelVi: "Ngày cưới" },
    { id: "pre", label: "Pre-Wedding & Elopement", labelVi: "Pre-Wedding & Elopement" },
    { id: "film", label: "Analog Film", labelVi: "Analog Film" },
  ];

  const WEDDING_SETS = [
    { id: "highlights", en: "Highlights", vi: "Highlights" },
    { id: "getting-ready", en: "Getting Ready", vi: "Chuẩn bị" },
    { id: "vietnamese-traditional-ceremony", en: "Vietnamese Traditional Ceremony", vi: "Lễ gia tiên" },
    { id: "ceremony", en: "Ceremony", vi: "Nghi lễ" },
    { id: "portraits", en: "Portraits", vi: "Chân dung" },
    { id: "reception", en: "Reception", vi: "Tiệc tối" },
  ];

  const SIMPLE_SETS = [{ id: "highlights", en: "Highlights", vi: "Highlights" }];

  const FOCAL_PRESETS = [
    { label: "Giữa khung hình (mặc định)", value: "50% 45%" },
    { label: "Ưu tiên phần trên (chân dung)", value: "50% 25%" },
    { label: "Ưu tiên phần dưới", value: "50% 72%" },
    { label: "Lệch sang trái", value: "30% 45%" },
    { label: "Lệch sang phải", value: "70% 45%" },
  ];

  let mediaOrigin = "/media";
  let state = null;
  let usageInfo = { files: 0, bytes: 0, limitBytes: 10 * 1024 * 1024 * 1024 };
  let activeTab = "albums";
  let albumFilter = "all";
  let editingStorySlug = null;
  let editingBlogId = null;
  let editingClientIdx = null;
  let heroPreviewIdx = 0;
  let heroPreviewDevice = "pc";
  let heroPreviewLang = "en";
  let dirty = false;
  let saving = false;
  let uploading = false;
  let pickerCallback = null;
  let toastTimer = null;

  const supportsWebPEncode = (() => {
    try {
      const c = document.createElement("canvas");
      c.width = 2;
      c.height = 2;
      return c.toDataURL("image/webp").startsWith("data:image/webp");
    } catch {
      return false;
    }
  })();

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(str) {
    return (
      String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || `album-${Date.now().toString(36)}`
    );
  }

  function genId(prefix = "p") {
    const rand = Math.random().toString(36).slice(2, 7);
    return `${prefix}-${Date.now().toString(36)}-${rand}`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 MB";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function showToast(msg, kind = "") {
    const el = $("admin-toast");
    el.textContent = msg;
    el.className = `toast show ${kind}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = "toast";
    }, 3400);
  }

  function markDirty(isDirty = true) {
    dirty = isDirty;
    $("dirty-indicator").hidden = !dirty;
  }

  function normalizeMediaUrl(u) {
    if (typeof u !== "string") return u;
    return u
      .replace(/^https?:\/\/media\.sinxphoto\.com\//i, "/media/")
      .replace(/^\/assets\/(photos|videos)\//i, "/media/$1/");
  }

  function extractR2PhotoRelBase(meta) {
    if (!meta || !meta.base) return "";
    const norm = normalizeMediaUrl(meta.base);
    if (norm.startsWith("/media/photos/")) {
      return norm.slice("/media/".length); // "photos/<id>"
    }
    if (mediaOrigin && norm.startsWith(`${mediaOrigin}/photos/`)) {
      return norm.slice(mediaOrigin.length + 1);
    }
    return "";
  }

  function getPhotoMeta(key) {
    const map = (state && state.photos) || {};
    const raw = map[key] || DEFAULT_CFG.photos?.[key] || { base: "/media/photos/saigon-blossoms" };
    const base = raw.base ? normalizeMediaUrl(raw.base) : raw.base;
    const url = raw.url ? normalizeMediaUrl(raw.url) : raw.url;
    if (base !== raw.base || url !== raw.url) {
      return { ...raw, base, url };
    }
    return raw;
  }

  function thumbUrl(key) {
    const meta = getPhotoMeta(key);
    if (meta.url) return normalizeMediaUrl(meta.url);
    if (meta.format === "jpg") return `${meta.base}-900.jpg`;
    return `${meta.base}-900.webp`;
  }

  function fallbackThumbUrl(key) {
    const meta = getPhotoMeta(key);
    if (meta.url) return normalizeMediaUrl(meta.url);
    return `${meta.base}-1600.jpg`;
  }

  function catLabel(catId) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? found.label : catId;
  }

  function setsForCategory(catId) {
    return catId === "wedding" ? clone(WEDDING_SETS) : clone(SIMPLE_SETS);
  }

  function buildInitialState(saved) {
    const base = {
      heroCoverRevision: Number(DEFAULT_CFG.heroCoverRevision || 2),
      videoRevision: Number(DEFAULT_CFG.videoRevision || 2),
      featuredVideoRevision: Number(DEFAULT_CFG.featuredVideoRevision || 2),
      storiesRevision: Number(DEFAULT_CFG.storiesRevision || 30),
      aboutRevision: Number(DEFAULT_CFG.aboutRevision || 3),
      blogRevision: Number(DEFAULT_CFG.blogRevision || 18),
      packagesRevision: Number(DEFAULT_CFG.packagesRevision || 3),
      faqRevision: Number(DEFAULT_CFG.faqRevision || 6),
      photos: clone(DEFAULT_CFG.photos || {}),
      featuredPhotos: clone(DEFAULT_CFG.featuredPhotos || []),
      stories: clone(DEFAULT_CFG.stories || []),
      featuredVideo: clone(DEFAULT_CFG.featuredVideo || {}),
      weddingFilms: clone(DEFAULT_CFG.weddingFilms || []),
      about: clone(
        DEFAULT_CFG.about || {
          photo: "saigon-balcony",
          titleEn: "Present, quiet, and intentional.",
          titleVi: "Hiện diện, lặng lẽ và chân thành.",
          body1En: "",
          body1Vi: "",
          body2En: "",
          body2Vi: "",
        },
      ),
      homeCopy: clone(
        DEFAULT_CFG.homeCopy || {
          heroEyebrowEn: "VIETNAM WEDDING PHOTOGRAPHER · HO CHI MINH CITY COUPLE PHOTOGRAPHER",
          heroEyebrowVi: "CHỤP PHÓNG SỰ CƯỚI SÀI GÒN (TP.HCM) & VIỆT NAM",
          heroTitleEn: "HONEST LOVE, TIMELESS MOMENTS",
          heroTitleVi: "Cảm xúc chân thật,\nkhoảnh khắc vượt thời gian",
          heroDescEn: "",
          heroDescVi: "",
          bannerEyebrowEn: "A LITTLE LESS POSING, A LITTLE MORE LIVING.",
          bannerEyebrowVi: "ÍT TẠO DÁNG HƠN, TẬN HƯỞNG NHIỀU HƠN.",
          bannerTitleEn: "You live it. I'll remember it.",
          bannerTitleVi: "Hãy cứ yêu. Tôi sẽ lưu giữ.",
          bannerDescEn: "",
          bannerDescVi: "",
        },
      ),
      homeStyle: clone(
        DEFAULT_CFG.homeStyle || {
          heroPosMode: "grid",
          heroAnchor: "bottom-left",
          heroX: 10,
          heroY: 82,
          heroAlign: "left",
          heroMaxWidth: 64,
          heroMobilePosMode: "auto",
          heroMobileX: 50,
          heroMobileY: 82,
          heroMobileAlign: "auto",
          heroEyebrowNoWrap: false,
          heroTitleScale: 100,
          heroTitleBold: false,
          heroTitleItalic: false,
          heroTitleNoWrap: false,
          heroDescScale: 100,
          heroDescBold: false,
          heroDescItalic: false,
          heroDescNoWrap: false,
          heroTextColor: "#ffffff",
          heroOverlay: 55,
          bannerAlign: "center",
          bannerTitleScale: 100,
          bannerTitleBold: false,
          bannerTitleItalic: false,
          bannerDescScale: 100,
          bannerDescBold: false,
          bannerDescItalic: false,
          bannerBg: "#30392d",
          bannerTextColor: "#f8f6f0",
        },
      ),
      blogPosts: clone(DEFAULT_CFG.blogPosts || []),
      packages: clone(DEFAULT_CFG.packages || []),
      testimonials: clone(DEFAULT_CFG.testimonials || []),
      faqItems: clone(DEFAULT_CFG.faqItems || []),
      clientGalleries: clone(DEFAULT_CFG.clientGalleries || []),
      contact: clone(DEFAULT_CFG.contact || {}),
      instagramFeed: clone(DEFAULT_CFG.instagramFeed || { handle: "@sinx.photo", profileUrl: "", feedJsonUrl: "", posts: [] }),
    };

    if (!saved || typeof saved !== "object") return base;

    const savedFv = saved.featuredVideo && typeof saved.featuredVideo === "object" ? saved.featuredVideo : {};
    const mergedFv = {
      ...base.featuredVideo,
      ...savedFv,
      mp4Url: savedFv.mp4Url ? normalizeMediaUrl(savedFv.mp4Url) : base.featuredVideo.mp4Url || "",
      titleEn: savedFv.titleEn || savedFv.en || base.featuredVideo.titleEn || "",
      titleVi: savedFv.titleVi || savedFv.vi || base.featuredVideo.titleVi || "",
      descEn: savedFv.descEn != null ? savedFv.descEn : savedFv.de != null ? savedFv.de : base.featuredVideo.descEn || "",
      descVi: savedFv.descVi != null ? savedFv.descVi : savedFv.dv != null ? savedFv.dv : base.featuredVideo.descVi || "",
    };
    delete mergedFv.en;
    delete mergedFv.vi;
    delete mergedFv.de;
    delete mergedFv.dv;

    const rawTestimonials = Array.isArray(saved.testimonials) ? saved.testimonials : base.testimonials;
    const normalizedTestimonials = rawTestimonials.map((t) => {
      const next = { ...t };
      if (!next.originEn && next.contextEn) next.originEn = next.contextEn;
      if (!next.originVi && next.contextVi) next.originVi = next.contextVi;
      delete next.contextEn;
      delete next.contextVi;
      return next;
    });

    const savedIg = saved.instagramFeed && typeof saved.instagramFeed === "object" ? saved.instagramFeed : {};
    const mergedIg = {
      ...base.instagramFeed,
      ...savedIg,
      posts: Array.isArray(savedIg.posts) && savedIg.posts.length ? savedIg.posts : base.instagramFeed.posts || [],
    };

    const mergedPhotos = { ...base.photos, ...(saved.photos || {}) };
    for (const k of Object.keys(mergedPhotos)) {
      const p = mergedPhotos[k];
      if (p && typeof p === "object") {
        if (p.base) p.base = normalizeMediaUrl(p.base);
        if (p.url) p.url = normalizeMediaUrl(p.url);
      }
    }

    const LEGACY_HERO_KEYS = new Set(["saigon-blossoms", "saigon-riverside", "saigon-balcony", "saigon-apartment"]);
    const isUntouchedLegacyHero =
      Number(saved.heroCoverRevision || 0) < 2 &&
      Array.isArray(saved.featuredPhotos) &&
      saved.featuredPhotos.length === 4 &&
      saved.featuredPhotos.every((item) => item && LEGACY_HERO_KEYS.has(item.photo));

    const LEGACY_FILM_IDS = new Set([
      "ceremony-saigon",
      "prewedding-old-saigon",
      "elopement-vietnam",
      "highlight-blossoms",
    ]);
    const isUntouchedLegacyFilms =
      Number(saved.videoRevision || 0) < 2 &&
      Array.isArray(saved.weddingFilms) &&
      saved.weddingFilms.length === 4 &&
      saved.weddingFilms.every(
        (item) => item && LEGACY_FILM_IDS.has(item.id) && !item.youtubeUrl && !item.vimeoUrl && !item.mp4Url,
      );

    const isUntouchedLegacyFv =
      Number(saved.featuredVideoRevision || 0) < 2 &&
      (!savedFv.youtubeUrl &&
        !savedFv.vimeoUrl &&
        (!savedFv.mp4Url || savedFv.mp4Url === "/assets/videos/sinx-featured-film.mp4"));

    let mergedStories = Array.isArray(saved.stories) && saved.stories.length ? saved.stories.slice() : base.stories;
    const savedStoriesRev = Number(saved.storiesRevision || 0);
    if (savedStoriesRev < 2) {
      const benLily = (base.stories || []).find((s) => s.slug === "ben-lily-saigon");
      if (benLily && !mergedStories.some((s) => s && s.slug === "ben-lily-saigon")) {
        mergedStories = mergedStories.some((s) => s && s.slug === "saigon-ao-dai-couple")
          ? mergedStories.map((s) => (s && s.slug === "saigon-ao-dai-couple" ? benLily : s))
          : [benLily, ...mergedStories];
      }
    }
    if (savedStoriesRev < 3) {
      const bhuvanChetna = (base.stories || []).find((s) => s.slug === "bhuvan-chetna-saigon");
      if (bhuvanChetna && !mergedStories.some((s) => s && s.slug === "bhuvan-chetna-saigon")) {
        const blIdx = mergedStories.findIndex((s) => s && s.slug === "ben-lily-saigon");
        if (blIdx >= 0) mergedStories.splice(blIdx + 1, 0, bhuvanChetna);
        else mergedStories.unshift(bhuvanChetna);
      }
    }
    if (savedStoriesRev < 4) {
      const binhHa = (base.stories || []).find((s) => s.slug === "binh-ha-dalat");
      if (binhHa && !mergedStories.some((s) => s && s.slug === "binh-ha-dalat")) {
        mergedStories = mergedStories.some((s) => s && s.slug === "pre-wedding-vietnam")
          ? mergedStories.map((s) => (s && s.slug === "pre-wedding-vietnam" ? binhHa : s))
          : [...mergedStories, binhHa];
      }
    }
    if (savedStoriesRev < 5) {
      const phongThanh = (base.stories || []).find((s) => s.slug === "phong-thanh-saigon");
      if (phongThanh && !mergedStories.some((s) => s && s.slug === "phong-thanh-saigon")) {
        mergedStories = mergedStories.some((s) => s && s.slug === "wedding-day-saigon")
          ? mergedStories.map((s) => (s && s.slug === "wedding-day-saigon" ? phongThanh : s))
          : [...mergedStories, phongThanh];
      }
    }
    if (savedStoriesRev < 6) {
      const irfanAtikah = (base.stories || []).find((s) => s.slug === "irfan-atikah-danang-hoian");
      if (irfanAtikah && !mergedStories.some((s) => s && s.slug === "irfan-atikah-danang-hoian")) {
        const bcIdx = mergedStories.findIndex((s) => s && s.slug === "bhuvan-chetna-saigon");
        const blIdx = mergedStories.findIndex((s) => s && s.slug === "ben-lily-saigon");
        const anchorIdx = bcIdx >= 0 ? bcIdx : blIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, irfanAtikah);
        else mergedStories.unshift(irfanAtikah);
      }
    }
    if (savedStoriesRev < 7) {
      const minhUyen = (base.stories || []).find((s) => s.slug === "minh-uyen-saigon");
      if (minhUyen && !mergedStories.some((s) => s && s.slug === "minh-uyen-saigon")) {
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        if (ptIdx >= 0) mergedStories.splice(ptIdx + 1, 0, minhUyen);
        else mergedStories.unshift(minhUyen);
      }
    }
    if (savedStoriesRev < 8) {
      const nhatKhanh = (base.stories || []).find((s) => s.slug === "nhat-khanh-special-ceremony");
      if (nhatKhanh && !mergedStories.some((s) => s && s.slug === "nhat-khanh-special-ceremony")) {
        const muIdx = mergedStories.findIndex((s) => s && s.slug === "minh-uyen-saigon");
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        const anchorIdx = muIdx >= 0 ? muIdx : ptIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, nhatKhanh);
        else mergedStories.unshift(nhatKhanh);
      }
    }
    if (savedStoriesRev < 9) {
      const huyDiu = (base.stories || []).find((s) => s.slug === "huy-diu-dak-nong");
      if (huyDiu && !mergedStories.some((s) => s && s.slug === "huy-diu-dak-nong")) {
        const bhIdx = mergedStories.findIndex((s) => s && s.slug === "binh-ha-dalat");
        if (bhIdx >= 0) mergedStories.splice(bhIdx + 1, 0, huyDiu);
        else mergedStories.push(huyDiu);
      }
    }
    if (savedStoriesRev < 10) {
      const jackJenna = (base.stories || []).find((s) => s.slug === "jack-jenna-danang");
      if (jackJenna && !mergedStories.some((s) => s && s.slug === "jack-jenna-danang")) {
        const nkIdx = mergedStories.findIndex((s) => s && s.slug === "nhat-khanh-special-ceremony");
        const muIdx = mergedStories.findIndex((s) => s && s.slug === "minh-uyen-saigon");
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        const anchorIdx = nkIdx >= 0 ? nkIdx : muIdx >= 0 ? muIdx : ptIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, jackJenna);
        else mergedStories.unshift(jackJenna);
      }
    }
    if (savedStoriesRev < 11) {
      const hoangDuyen = (base.stories || []).find((s) => s.slug === "hoang-duyen-saigon");
      if (hoangDuyen && !mergedStories.some((s) => s && s.slug === "hoang-duyen-saigon")) {
        const jjIdx = mergedStories.findIndex((s) => s && s.slug === "jack-jenna-danang");
        const nkIdx = mergedStories.findIndex((s) => s && s.slug === "nhat-khanh-special-ceremony");
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        const anchorIdx = jjIdx >= 0 ? jjIdx : nkIdx >= 0 ? nkIdx : ptIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, hoangDuyen);
        else mergedStories.unshift(hoangDuyen);
      }
    }
    if (savedStoriesRev < 12) {
      const ngocNguyet = (base.stories || []).find((s) => s.slug === "ngoc-nguyet-saigon");
      if (ngocNguyet && !mergedStories.some((s) => s && s.slug === "ngoc-nguyet-saigon")) {
        const hdIdx = mergedStories.findIndex((s) => s && s.slug === "hoang-duyen-saigon");
        const jjIdx = mergedStories.findIndex((s) => s && s.slug === "jack-jenna-danang");
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        const anchorIdx = hdIdx >= 0 ? hdIdx : jjIdx >= 0 ? jjIdx : ptIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, ngocNguyet);
        else mergedStories.unshift(ngocNguyet);
      }
    }
    if (savedStoriesRev < 13) {
      const quanThuy = (base.stories || []).find((s) => s.slug === "quan-thuy-saigon");
      if (quanThuy && !mergedStories.some((s) => s && s.slug === "quan-thuy-saigon")) {
        const nnIdx = mergedStories.findIndex((s) => s && s.slug === "ngoc-nguyet-saigon");
        const hdIdx = mergedStories.findIndex((s) => s && s.slug === "hoang-duyen-saigon");
        const ptIdx = mergedStories.findIndex((s) => s && s.slug === "phong-thanh-saigon");
        const anchorIdx = nnIdx >= 0 ? nnIdx : hdIdx >= 0 ? hdIdx : ptIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, quanThuy);
        else mergedStories.unshift(quanThuy);
      }
    }
    if (savedStoriesRev < 14) {
      mergedStories = mergedStories.map((s) => {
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
    if (savedStoriesRev < 15) {
      const defBySlug = new Map((base.stories || []).map((d) => [d.slug, d]));
      mergedStories = mergedStories.map((s) => {
        const def = s && defBySlug.get(s.slug);
        return def ? { ...s, en: def.en, vi: def.vi } : s;
      });
    }
    if (savedStoriesRev < 16) {
      const venueSlugs = new Set([
        "bhuvan-chetna-saigon",
        "phong-thanh-saigon",
        "minh-uyen-saigon",
        "jack-jenna-danang",
        "hoang-duyen-saigon",
        "ngoc-nguyet-saigon",
        "quan-thuy-saigon",
      ]);
      const defBySlug = new Map((base.stories || []).map((d) => [d.slug, d]));
      mergedStories = mergedStories.map((s) => {
        const def = s && venueSlugs.has(s.slug) ? defBySlug.get(s.slug) : null;
        return def ? { ...s, en: def.en, vi: def.vi, de: def.de, dv: def.dv } : s;
      });
    }
    if (savedStoriesRev < 17) {
      const defNn = (base.stories || []).find((d) => d.slug === "ngoc-nguyet-saigon");
      if (defNn) {
        mergedStories = mergedStories.map((s) =>
          s && s.slug === "ngoc-nguyet-saigon" ? { ...s, en: defNn.en, de: defNn.de } : s,
        );
      }
    }
    if (savedStoriesRev < 18) {
      const defHd = (base.stories || []).find((d) => d.slug === "huy-diu-dak-nong");
      if (defHd) {
        mergedStories = mergedStories.map((s) => {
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
    if (savedStoriesRev < 19) {
      const henryKathy = (base.stories || []).find((s) => s.slug === "henry-kathy-saigon");
      if (henryKathy && !mergedStories.some((s) => s && s.slug === "henry-kathy-saigon")) {
        const qtIdx = mergedStories.findIndex((s) => s && s.slug === "quan-thuy-saigon");
        const nnIdx = mergedStories.findIndex((s) => s && s.slug === "ngoc-nguyet-saigon");
        const anchorIdx = qtIdx >= 0 ? qtIdx : nnIdx;
        if (anchorIdx >= 0) mergedStories.splice(anchorIdx + 1, 0, henryKathy);
        else mergedStories.unshift(henryKathy);
      }
    }
    if (savedStoriesRev < 20) {
      const coupleSlugs = new Set(["bhuvan-chetna-saigon", "irfan-atikah-danang-hoian"]);
      const defBySlug = new Map((base.stories || []).map((d) => [d.slug, d]));
      mergedStories = mergedStories.map((s) => {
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
    if (savedStoriesRev < 21) {
      const heStory = (base.stories || []).find((s) => s.slug === "harmuqri-erza-saigon");
      if (heStory && !mergedStories.some((s) => s && s.slug === "harmuqri-erza-saigon")) {
        const iaIdx = mergedStories.findIndex((s) => s && s.slug === "irfan-atikah-danang-hoian");
        const bcIdx = mergedStories.findIndex((s) => s && s.slug === "bhuvan-chetna-saigon");
        const anchor = iaIdx >= 0 ? iaIdx : bcIdx;
        if (anchor >= 0) mergedStories.splice(anchor + 1, 0, heStory);
        else mergedStories.unshift(heStory);
      }
      const tnStory = (base.stories || []).find((s) => s.slug === "thanh-nhi-saigon");
      if (tnStory && !mergedStories.some((s) => s && s.slug === "thanh-nhi-saigon")) {
        const hdIdx = mergedStories.findIndex((s) => s && s.slug === "huy-diu-dak-nong");
        const bhIdx = mergedStories.findIndex((s) => s && s.slug === "binh-ha-dalat");
        const anchor = hdIdx >= 0 ? hdIdx : bhIdx;
        if (anchor >= 0) mergedStories.splice(anchor + 1, 0, tnStory);
        else mergedStories.push(tnStory);
      }
    }
    if (savedStoriesRev < 22) {
      const bnStory = (base.stories || []).find((s) => s.slug === "bruno-nhung-saigon");
      if (bnStory && !mergedStories.some((s) => s && s.slug === "bruno-nhung-saigon")) {
        const heIdx = mergedStories.findIndex((s) => s && s.slug === "harmuqri-erza-saigon");
        const iaIdx = mergedStories.findIndex((s) => s && s.slug === "irfan-atikah-danang-hoian");
        const anchor = heIdx >= 0 ? heIdx : iaIdx;
        if (anchor >= 0) mergedStories.splice(anchor + 1, 0, bnStory);
        else mergedStories.unshift(bnStory);
      }
      const atStory = (base.stories || []).find((s) => s.slug === "anh-tran-lieng-chi-nha");
      if (atStory && !mergedStories.some((s) => s && s.slug === "anh-tran-lieng-chi-nha")) {
        const tnIdx = mergedStories.findIndex((s) => s && s.slug === "thanh-nhi-saigon");
        const hdIdx = mergedStories.findIndex((s) => s && s.slug === "huy-diu-dak-nong");
        const anchor = tnIdx >= 0 ? tnIdx : hdIdx;
        if (anchor >= 0) mergedStories.splice(anchor + 1, 0, atStory);
        else mergedStories.push(atStory);
      }
    }
    if (savedStoriesRev < 23) {
      const bhwStory = (base.stories || []).find((s) => s.slug === "binh-ha-saigon");
      if (bhwStory && !mergedStories.some((s) => s && s.slug === "binh-ha-saigon")) {
        const hkIdx = mergedStories.findIndex((s) => s && s.slug === "henry-kathy-saigon");
        const qtIdx = mergedStories.findIndex((s) => s && s.slug === "quan-thuy-saigon");
        const anchor = hkIdx >= 0 ? hkIdx : qtIdx;
        if (anchor >= 0) mergedStories.splice(anchor + 1, 0, bhwStory);
        else mergedStories.push(bhwStory);
      }
    }

    const savedAbout = saved.about && typeof saved.about === "object" ? saved.about : {};
    const defaultPillars = Array.isArray(base.about && base.about.pillars) ? clone(base.about.pillars) : [];
    const savedAboutRev = Number(saved.aboutRevision || 0);
    const mergedAbout =
      savedAboutRev >= 3
        ? {
            ...base.about,
            ...savedAbout,
            pillars: Array.isArray(savedAbout.pillars) ? clone(savedAbout.pillars) : defaultPillars,
          }
        : savedAboutRev >= 2
          ? {
              ...base.about,
              ...savedAbout,
              body1Vi: base.about.body1Vi,
              pillars: defaultPillars,
            }
          : {
              ...base.about,
              photo: savedAbout.photo || base.about.photo,
              pillars: defaultPillars,
            };

    const savedBlogRev = Number(saved.blogRevision || 0);
    let mergedBlogs = Array.isArray(saved.blogPosts) ? clone(saved.blogPosts) : clone(base.blogPosts);
    if (savedBlogRev < 12) {
      const defMap = new Map((base.blogPosts || []).map((p) => [p.id, p]));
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
      mergedBlogs = mergedBlogs
        .filter((b) => b && !removedSlugs.has(b.id))
        .map((b) => (b && syncSlugs.has(b.id) && defMap.has(b.id) ? clone(defMap.get(b.id)) : b));
      const seenIds = new Set(mergedBlogs.map((b) => b && b.id).filter(Boolean));
      for (const defPost of base.blogPosts || []) {
        if (defPost && defPost.id && !seenIds.has(defPost.id)) {
          mergedBlogs.push(clone(defPost));
          seenIds.add(defPost.id);
        }
      }
    }

    const savedPkgRev = Number(saved.packagesRevision || 0);
    let mergedPackages = Array.isArray(saved.packages) ? clone(saved.packages) : clone(base.packages);
    if (savedPkgRev < 3) {
      const defById = new Map((base.packages || []).map((p) => [p.id, p]));
      mergedPackages = mergedPackages.map((p) => {
        const def = p && defById.get(p.id);
        if (!def) return p;
        const next = { ...p, priceEn: def.priceEn, priceVi: def.priceVi };
        if (p.id === "Couple Session" && Array.isArray(def.includesEn) && Array.isArray(def.includesVi)) {
          next.includesEn = Array.isArray(p.includesEn) && p.includesEn.length ? [def.includesEn[0], ...p.includesEn.slice(1)] : clone(def.includesEn);
          next.includesVi = Array.isArray(p.includesVi) && p.includesVi.length ? [def.includesVi[0], ...p.includesVi.slice(1)] : clone(def.includesVi);
        }
        return next;
      });
    }

    const savedFaqRev = Number(saved.faqRevision || 0);
    const mergedFaqItems = savedFaqRev >= 6 && Array.isArray(saved.faqItems) ? clone(saved.faqItems) : clone(base.faqItems);

    return {
      heroCoverRevision: Number(DEFAULT_CFG.heroCoverRevision || 2),
      videoRevision: Number(DEFAULT_CFG.videoRevision || 2),
      featuredVideoRevision: Number(DEFAULT_CFG.featuredVideoRevision || 2),
      storiesRevision: Number(DEFAULT_CFG.storiesRevision || 30),
      aboutRevision: Number(DEFAULT_CFG.aboutRevision || 3),
      blogRevision: Number(DEFAULT_CFG.blogRevision || 18),
      packagesRevision: Number(DEFAULT_CFG.packagesRevision || 3),
      faqRevision: Number(DEFAULT_CFG.faqRevision || 6),
      photos: mergedPhotos,
      featuredPhotos:
        Array.isArray(saved.featuredPhotos) && saved.featuredPhotos.length && !isUntouchedLegacyHero
          ? saved.featuredPhotos
          : base.featuredPhotos,
      stories: mergedStories,
      featuredVideo: isUntouchedLegacyFv ? base.featuredVideo : mergedFv,
      weddingFilms:
        Array.isArray(saved.weddingFilms) && !isUntouchedLegacyFilms ? saved.weddingFilms : base.weddingFilms,
      about: mergedAbout,
      homeCopy: { ...base.homeCopy, ...(saved.homeCopy || {}) },
      homeStyle: { ...base.homeStyle, ...(saved.homeStyle || {}) },
      blogPosts: mergedBlogs,
      packages: mergedPackages,
      testimonials: normalizedTestimonials,
      faqItems: mergedFaqItems,
      clientGalleries: Array.isArray(saved.clientGalleries) ? saved.clientGalleries : base.clientGalleries,
      contact: { ...base.contact, ...(saved.contact || {}) },
      instagramFeed: mergedIg,
    };
  }

  function photoImgStyle(key, device = "desktop") {
    const meta = getPhotoMeta(key);
    const isMob = device === "mobile";
    const pos = isMob ? meta.posMobile || meta.pos || "50% 45%" : meta.pos || "50% 45%";
    const z = Number(isMob ? meta.zoomMobile || meta.zoom : meta.zoom);
    const zoom = Number.isFinite(z) && z >= 1 && z <= 2 ? z : 1;
    return zoom > 1.005 ? `object-position:${pos};transform:scale(${zoom});transform-origin:${pos}` : `object-position:${pos}`;
  }

  const ABOUT_RATIO_OPTIONS = [
    { id: "4/5", css: "4 / 5", short: "4:5", label: "4:5 (Dọc chân dung)" },
    { id: "3/4", css: "3 / 4", short: "3:4", label: "3:4 (Dọc)" },
    { id: "2/3", css: "2 / 3", short: "2:3", label: "2:3 (Ảnh dọc 35mm)" },
    { id: "1/1", css: "1 / 1", short: "1:1", label: "1:1 (Vuông)" },
    { id: "4/3", css: "4 / 3", short: "4:3", label: "4:3 (Ngang)" },
    { id: "3/2", css: "3 / 2", short: "3:2", label: "3:2 (Ngang rộng)" },
    { id: "auto", css: "auto", short: "Gốc", label: "Nguyên bản (không cắt)" },
  ];

  function resolveAboutRatioSpec(ratioId, photoKey) {
    const opt = ABOUT_RATIO_OPTIONS.find((r) => r.id === ratioId) || ABOUT_RATIO_OPTIONS[0];
    if (opt.id !== "auto") return { css: opt.css, short: opt.short, numeric: evalRatioNum(opt.css) };
    const meta = getPhotoMeta(photoKey);
    const w = Number(meta.w) || 4;
    const h = Number(meta.h) || 5;
    return { css: `${w} / ${h}`, short: "Nguyên bản", numeric: w / h };
  }

  function evalRatioNum(ratioCss) {
    const m = String(ratioCss || "").match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    if (!m) return 0.8;
    const a = Number(m[1]);
    const b = Number(m[2]);
    return b > 0 ? a / b : 0.8;
  }

  function getAboutFocalFrameOpts(aboutObj, photoKey) {
    const a = aboutObj || state.about || {};
    const pc = resolveAboutRatioSpec(a.photoRatioPc || "4/5", photoKey);
    const mob = resolveAboutRatioSpec(a.photoRatioMobile || "4/5", photoKey);
    return {
      pcRatio: pc.css,
      mobileRatio: mob.css,
      pcLabel: `PC (Khung ${pc.short})`,
      mobileLabel: `Mobile (Khung ${mob.short})`,
    };
  }

  function photoFocalSummary(key) {
    const meta = getPhotoMeta(key);
    const pos = meta.pos || "50% 45%";
    const posM = meta.posMobile || pos;
    const z = Math.round((Number(meta.zoom) || 1) * 100);
    const zM = Math.round((Number(meta.zoomMobile) || Number(meta.zoom) || 1) * 100);
    return `PC: ${pos} (${z}%) · Mobile: ${posM} (${zM}%)`;
  }

  function updateStoragePill() {
    const pill = $("storage-pill");
    if (!pill) return;
    const pct = ((usageInfo.bytes / (usageInfo.limitBytes || 1)) * 100).toFixed(1);
    pill.textContent = `Kho R2: ${formatBytes(usageInfo.bytes)} / 10 GB (${pct}%)`;
  }

  /* ------------------------------------------------------------------------
     Client-Side Image Compression & R2 Upload
     ------------------------------------------------------------------------ */

  function setUploadBanner(visible, text = "", pct = 0) {
    const banner = $("upload-banner");
    banner.hidden = !visible;
    if (visible) {
      $("upload-status-text").textContent = text;
      $("upload-percent").textContent = `${Math.round(pct)}%`;
      $("upload-progress-fill").style.width = `${Math.max(4, Math.min(100, pct))}%`;
    }
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith("image/")) return true;
    return /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name || "");
  }

  async function decodeImageFile(file) {
    if (typeof createImageBitmap === "function") {
      try {
        const bmp = await createImageBitmap(file);
        return {
          width: bmp.width,
          height: bmp.height,
          draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
          close: () => bmp.close && bmp.close(),
        };
      } catch {
        // Fallback to HTMLImageElement below
      }
    }
    const url = URL.createObjectURL(file);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
          close: () => URL.revokeObjectURL(url),
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Không đọc được định dạng ảnh này — vui lòng xuất ảnh sang JPEG hoặc PNG rồi tải lại"));
      };
      img.src = url;
    });
  }

  function renderScaledBlob(source, maxEdge, mimeType, quality) {
    const longest = Math.max(source.width, source.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const w = Math.max(1, Math.round(source.width * scale));
    const h = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    source.draw(ctx, w, h);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) reject(new Error("Lỗi nén ảnh"));
          else resolve(blob);
        },
        mimeType,
        quality,
      );
    });
  }

  async function uploadBinaryToR2(key, blob, contentType) {
    const res = await fetch(`/api/admin/upload?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": contentType || blob.type || "application/octet-stream" },
      body: blob,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || `Upload lỗi (${res.status})`);
    }
    usageInfo.files += 1;
    usageInfo.bytes += json.bytes || blob.size || 0;
    return json;
  }

  function isGenericCameraFilename(name) {
    const clean = String(name || "").trim();
    if (!clean || clean.length < 4) return true;
    return /^(img|dsc|dsf|pxl|r\d|a7|_?mg|photo|image|pic|copy|screenshot|sinx|z\d|file|untitled|raw|edit|export|web|fb_img|whatsapp)[\s_-]*\d*([\s_-]+\d+)*$/i.test(
      clean,
    ) || /^\d+([ _-]\d+)*$/.test(clean);
  }

  function buildSmartPhotoAlt(fileName, seoContext) {
    const rawName = String(fileName || "")
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const meaningfulFile = !isGenericCameraFilename(rawName) ? rawName : "";
    const ctx = seoContext && typeof seoContext === "object" ? seoContext : {};

    if (ctx.altEn || ctx.altVi) {
      const enParts = [ctx.altEn || ctx.altVi];
      const viParts = [ctx.altVi || ctx.altEn];
      if (ctx.setEn) enParts.push(ctx.setEn);
      if (ctx.setVi) viParts.push(ctx.setVi);
      if (meaningfulFile && !enParts.join(" ").toLowerCase().includes(meaningfulFile.toLowerCase())) {
        enParts.push(meaningfulFile);
        viParts.push(meaningfulFile);
      }
      const ensureBrand = (arr) => {
        const joined = arr.filter(Boolean).join(" — ");
        return /sinx\s*photo/i.test(joined) ? joined : `${joined} | SINX PHOTO`;
      };
      return {
        altEn: ensureBrand(enParts),
        altVi: ensureBrand(viParts),
      };
    }

    if (meaningfulFile) {
      return {
        altEn: `${meaningfulFile} | SINX PHOTO`,
        altVi: `${meaningfulFile} | SINX PHOTO`,
      };
    }
    return {
      altEn: "Documentary Wedding & Couple Photography in Vietnam | SINX PHOTO",
      altVi: "Chụp ảnh phóng sự cưới & cặp đôi tại Sài Gòn, Việt Nam | SINX PHOTO",
    };
  }

  async function uploadPhotoToR2(file, prefix = "img", seoContext = null) {
    const source = await decodeImageFile(file);
    const id = genId(prefix);
    try {
      const w = source.width;
      const h = source.height;
      const sizes = [900, 1600, 2400];
      let savedFormat = "jpg";

      if (supportsWebPEncode) {
        const firstWebp = await renderScaledBlob(source, 900, "image/webp", 0.84);
        if (firstWebp.type === "image/webp") {
          savedFormat = "webp";
          await uploadBinaryToR2(`photos/${id}-900.webp`, firstWebp, "image/webp");
          for (const sz of [1600, 2400]) {
            const blob = await renderScaledBlob(source, sz, "image/webp", 0.86);
            await uploadBinaryToR2(`photos/${id}-${sz}.webp`, blob, "image/webp");
          }
          const jpgFallback = await renderScaledBlob(source, 1600, "image/jpeg", 0.86);
          await uploadBinaryToR2(`photos/${id}-1600.jpg`, jpgFallback, "image/jpeg");
        }
      }

      if (savedFormat === "jpg") {
        for (const sz of sizes) {
          const blob = await renderScaledBlob(source, sz, "image/jpeg", sz === 900 ? 0.84 : 0.87);
          await uploadBinaryToR2(`photos/${id}-${sz}.jpg`, blob, "image/jpeg");
        }
      }

      const smartAlt = buildSmartPhotoAlt(file.name, seoContext);

      state.photos[id] = {
        base: `${mediaOrigin}/photos/${id}`,
        format: savedFormat,
        w,
        h,
        pos: "50% 45%",
        posMobile: "50% 45%",
        altEn: smartAlt.altEn,
        altVi: smartAlt.altVi,
      };
      updateStoragePill();
      return id;
    } finally {
      source.close();
    }
  }

  async function runBatchPhotoUpload(fileList, prefix, onEachPhotoId, seoContext = null) {
    const files = Array.from(fileList || []).filter(isImageFile);
    if (!files.length) {
      if (fileList && fileList.length) {
        showToast("Vui lòng chọn file ảnh định dạng JPEG, PNG hoặc WebP.", "err");
      }
      return [];
    }
    if (uploading) {
      showToast("Đang tải ảnh khác, vui lòng chờ xong nhé!", "err");
      return [];
    }
    uploading = true;
    const uploadedIds = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const pct = (i / files.length) * 100;
        setUploadBanner(true, `Đang nén & tải lên ${i + 1} / ${files.length} ảnh (${files[i].name})...`, pct);
        const photoId = await uploadPhotoToR2(files[i], prefix, seoContext);
        uploadedIds.push(photoId);
        if (onEachPhotoId) onEachPhotoId(photoId, files[i]);
      }
      setUploadBanner(true, `Đang lưu ${uploadedIds.length} ảnh mới lên sinxphoto.com...`, 96);
      const savedOk = await saveState(true);
      if (savedOk) {
        showToast(`Đã tải & lưu ${uploadedIds.length} ảnh lên sinxphoto.com thành công!`, "ok");
      }
    } catch (err) {
      showToast(`Lỗi tải ảnh: ${err.message}`, "err");
    } finally {
      uploading = false;
      setUploadBanner(false);
      render();
    }
    return uploadedIds;
  }

  async function uploadMp4ToR2(file) {
    if (!file) return null;
    if (file.size > 24 * 1024 * 1024) {
      showToast("File MP4 vượt quá 24 MB. Với video dài hãy dùng link YouTube hoặc Vimeo để tải nhanh nhất!", "err");
      return null;
    }
    uploading = true;
    setUploadBanner(true, `Đang tải video ${file.name} lên R2...`, 40);
    try {
      const id = genId("film");
      const res = await uploadBinaryToR2(`videos/${id}.mp4`, file, "video/mp4");
      setUploadBanner(true, "Đang lưu cấu hình video...", 95);
      state.featuredVideo.mp4Url = res.url;
      state.featuredVideo.youtubeUrl = "";
      state.featuredVideo.vimeoUrl = "";
      await saveState(true);
      showToast("Đã tải video MP4 lên kho R2 & cập nhật trang chủ!", "ok");
      return res.url;
    } catch (err) {
      showToast(`Lỗi tải video: ${err.message}`, "err");
      return null;
    } finally {
      uploading = false;
      setUploadBanner(false);
      render();
    }
  }

  /* ------------------------------------------------------------------------
     API Calls (Auth & Persistence)
     ------------------------------------------------------------------------ */

  const TAB_SESSION_KEY = "sinx_admin_tab_session";

  function hasActiveTabSession() {
    try {
      return sessionStorage.getItem(TAB_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setActiveTabSession(active) {
    try {
      if (active) sessionStorage.setItem(TAB_SESSION_KEY, "1");
      else sessionStorage.removeItem(TAB_SESSION_KEY);
    } catch {
      // ignore storage restriction
    }
  }

  async function checkStatus() {
    try {
      const res = await fetch("/api/admin/status", { cache: "no-store" });
      if (!res.ok) throw new Error("API unavailable");
      const st = await res.json();
      if (st.mediaOrigin) mediaOrigin = st.mediaOrigin;

      if (!st.configured) {
        $("auth-screen").hidden = false;
        $("admin-app").hidden = true;
        $("setup-notice").hidden = false;
        $("login-form").hidden = true;
        return;
      }

      if (st.authenticated && !st.remember && !hasActiveTabSession()) {
        await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
        st.authenticated = false;
      }

      if (!st.authenticated) {
        setActiveTabSession(false);
        $("auth-screen").hidden = false;
        $("admin-app").hidden = true;
        $("setup-notice").hidden = true;
        $("login-form").hidden = false;
        $("login-password").focus();
        return;
      }

      $("auth-screen").hidden = true;
      $("admin-app").hidden = false;
      await loadAdminData();
    } catch {
      $("auth-screen").hidden = false;
      $("admin-app").hidden = true;
      $("setup-notice").hidden = false;
      $("login-form").hidden = true;
    }
  }

  async function loadAdminData() {
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.status === 401) {
        await checkStatus();
        return;
      }
      const json = await res.json();
      if (json.mediaOrigin) mediaOrigin = json.mediaOrigin;
      if (json.usage) usageInfo = json.usage;
      state = buildInitialState(json.data);
      markDirty(false);
      updateStoragePill();
      render();
    } catch (err) {
      showToast(`Không tải được dữ liệu: ${err.message}`, "err");
    }
  }

  async function saveState(silent = false) {
    if (saving || !state) return false;
    saving = true;
    const btn = $("save-all-btn");
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Đang lưu...";
    try {
      const res = await fetch("/api/admin/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: state }),
      });
      if (res.status === 401) {
        showToast("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại.", "err");
        await checkStatus();
        return false;
      }
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Lưu thất bại");
      }
      try {
        localStorage.removeItem("sinx-cms-cache-v1");
      } catch {
        // ignore
      }
      markDirty(false);
      $("view-site-link").href = `/?v=${Date.now().toString(36)}`;
      if (!silent) {
        showToast("Đã lưu & đăng trực tiếp lên sinxphoto.com!", "ok");
      }
      return true;
    } catch (err) {
      showToast(`Lỗi lưu dữ liệu: ${err.message}`, "err");
      return false;
    } finally {
      saving = false;
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  /* ------------------------------------------------------------------------
     Photo Picker Modal
     ------------------------------------------------------------------------ */

  function openPhotoPicker(onSelect) {
    pickerCallback = onSelect;
    const dialog = $("photo-picker-dialog");
    renderPickerGrid();
    dialog.showModal();
  }

  function renderPickerGrid() {
    const grid = $("picker-grid");
    const keys = Object.keys(state.photos || {}).reverse();
    grid.innerHTML = keys
      .map(
        (key) => `
      <button type="button" class="picker-item" data-pick-key="${esc(key)}">
        <img src="${esc(thumbUrl(key))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(key))}'" alt="${esc(key)}" loading="lazy" />
        <span>${esc(key)}</span>
      </button>`,
      )
      .join("");

    grid.querySelectorAll("[data-pick-key]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-pick-key");
        $("photo-picker-dialog").close();
        if (pickerCallback) pickerCallback(key);
        pickerCallback = null;
      };
    });
  }

  /* ------------------------------------------------------------------------
     Visual Focal Point & Zoom Editor (PC 16:9 + Mobile 9:16)
     ------------------------------------------------------------------------ */

  let focalState = {
    photoKey: null,
    mode: "desktop",
    syncMobile: false,
    dx: 50,
    dy: 45,
    dz: 100,
    mx: 50,
    my: 45,
    mz: 100,
    onApplied: null,
  };

  function parsePos(posStr, fallbackX = 50, fallbackY = 45) {
    const m = String(posStr || "").match(/(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/);
    if (!m) return { x: fallbackX, y: fallbackY };
    return {
      x: Math.max(0, Math.min(100, Math.round(Number(m[1])))),
      y: Math.max(0, Math.min(100, Math.round(Number(m[2])))),
    };
  }

  function syncFocalUi() {
    const isMob = focalState.mode === "mobile";
    const x = isMob ? focalState.mx : focalState.dx;
    const y = isMob ? focalState.my : focalState.dy;
    const z = isMob ? focalState.mz : focalState.dz;

    $("focal-mode-desktop").classList.toggle("active", !isMob);
    $("focal-mode-mobile").classList.toggle("active", isMob);
    $("focal-card-desktop").classList.toggle("active", !isMob);
    $("focal-card-mobile").classList.toggle("active", isMob);
    $("focal-sync-mobile").checked = focalState.syncMobile;

    const pin = $("focal-pin");
    pin.style.left = `${x}%`;
    pin.style.top = `${y}%`;

    $("focal-zoom-range").value = String(z);
    $("focal-zoom-val").textContent = `${z}%`;
    $("focal-coord-val").textContent = `Tâm (${isMob ? "Mobile" : "PC"}): X ${x}% · Y ${y}%`;

    const dPos = `${focalState.dx}% ${focalState.dy}%`;
    const mPos = `${focalState.mx}% ${focalState.my}%`;
    const dImg = $("focal-prev-desktop");
    const mImg = $("focal-prev-mobile");
    dImg.style.objectPosition = dPos;
    dImg.style.transformOrigin = dPos;
    dImg.style.transform = `scale(${focalState.dz / 100})`;

    mImg.style.objectPosition = mPos;
    mImg.style.transformOrigin = mPos;
    mImg.style.transform = `scale(${focalState.mz / 100})`;
  }

  function openFocalEditor(photoKey, subtitle = "", onApplied = null, frameOpts = null) {
    if (!photoKey) return;
    if (!state.photos[photoKey]) {
      const def = getPhotoMeta(photoKey);
      state.photos[photoKey] = clone(def);
    }
    const meta = state.photos[photoKey];
    const dPos = parsePos(meta.pos, 50, 45);
    const mPos = parsePos(meta.posMobile || meta.pos, dPos.x, dPos.y);
    const dz = Math.max(100, Math.min(160, Math.round((Number(meta.zoom) || 1) * 100)));
    const mz = Math.max(100, Math.min(160, Math.round((Number(meta.zoomMobile || meta.zoom) || 1) * 100)));

    const opts = frameOpts || {};
    const pcRatio = opts.pcRatio || "16 / 9";
    const mobileRatio = opts.mobileRatio || "9 / 16";
    const pcLabel = opts.pcLabel || "PC (Ngang 16:9)";
    const mobileLabel = opts.mobileLabel || "Mobile (Dọc 9:16)";
    const pcNum = evalRatioNum(pcRatio);
    const mobNum = evalRatioNum(mobileRatio);

    $("focal-mode-desktop").textContent = pcLabel;
    $("focal-mode-mobile").textContent = mobileLabel;
    if ($("focal-label-desktop")) $("focal-label-desktop").textContent = `Xem trước ${pcLabel}`;
    if ($("focal-label-mobile")) $("focal-label-mobile").textContent = `Xem trước ${mobileLabel}`;

    const pcFrame = $("focal-frame-pc");
    if (pcFrame) {
      pcFrame.style.aspectRatio = pcRatio;
      pcFrame.classList.toggle("is-tall", pcNum <= 1.05);
    }
    const mobFrame = $("focal-frame-mobile");
    if (mobFrame) {
      mobFrame.style.aspectRatio = mobileRatio;
      mobFrame.classList.toggle("is-wide", mobNum >= 1.0);
      mobFrame.classList.toggle("is-portrait-box", mobNum > 0.62 && mobNum < 1.0);
    }

    focalState = {
      photoKey,
      mode: opts.initialMode === "mobile" ? "mobile" : "desktop",
      syncMobile: dPos.x === mPos.x && dPos.y === mPos.y && dz === mz,
      dx: dPos.x,
      dy: dPos.y,
      dz,
      mx: mPos.x,
      my: mPos.y,
      mz,
      onApplied,
    };

    const src = thumbUrl(photoKey);
    const fb = fallbackThumbUrl(photoKey);
    for (const id of ["focal-source-img", "focal-prev-desktop", "focal-prev-mobile"]) {
      const img = $(id);
      img.onerror = () => {
        img.onerror = null;
        img.src = fb;
      };
      img.src = src;
    }
    $("focal-subtitle").textContent =
      subtitle || "Chạm hoặc kéo chấm tròn trực tiếp trên ảnh để chọn vùng muốn hiện rõ nhất trên PC & Mobile";

    syncFocalUi();
    $("focal-editor-dialog").showModal();
  }

  function initFocalModalEvents() {
    const stage = $("focal-stage");
    let dragging = false;

    function updateFromClient(clientX, clientY) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
      const y = Math.max(0, Math.min(100, Math.round(((clientY - rect.top) / rect.height) * 100)));
      if (focalState.mode === "mobile") {
        focalState.mx = x;
        focalState.my = y;
        focalState.syncMobile = false;
      } else {
        focalState.dx = x;
        focalState.dy = y;
        if (focalState.syncMobile) {
          focalState.mx = x;
          focalState.my = y;
        }
      }
      syncFocalUi();
    }

    stage.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      dragging = true;
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      updateFromClient(e.clientX, e.clientY);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      e.preventDefault();
      updateFromClient(e.clientX, e.clientY);
    });
    const endDrag = () => {
      dragging = false;
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    $("focal-mode-desktop").onclick = () => {
      focalState.mode = "desktop";
      syncFocalUi();
    };
    $("focal-mode-mobile").onclick = () => {
      focalState.mode = "mobile";
      syncFocalUi();
    };
    $("focal-card-desktop").onclick = () => {
      focalState.mode = "desktop";
      syncFocalUi();
    };
    $("focal-card-mobile").onclick = () => {
      focalState.mode = "mobile";
      syncFocalUi();
    };

    $("focal-sync-mobile").onchange = (e) => {
      focalState.syncMobile = e.target.checked;
      if (focalState.syncMobile) {
        focalState.mx = focalState.dx;
        focalState.my = focalState.dy;
        focalState.mz = focalState.dz;
      }
      syncFocalUi();
    };

    $("focal-zoom-range").oninput = (e) => {
      const val = Number(e.target.value) || 100;
      if (focalState.mode === "mobile") {
        focalState.mz = val;
        focalState.syncMobile = false;
      } else {
        focalState.dz = val;
        if (focalState.syncMobile) focalState.mz = val;
      }
      syncFocalUi();
    };

    const applyFocalPreset = (px, py, pz = null) => {
      if (focalState.mode === "mobile") {
        focalState.mx = px;
        focalState.my = py;
        if (pz !== null) focalState.mz = pz;
        focalState.syncMobile = false;
      } else {
        focalState.dx = px;
        focalState.dy = py;
        if (pz !== null) focalState.dz = pz;
        if (focalState.syncMobile) {
          focalState.mx = px;
          focalState.my = py;
          if (pz !== null) focalState.mz = pz;
        }
      }
      syncFocalUi();
    };

    if ($("focal-preset-top")) {
      $("focal-preset-top").onclick = () => applyFocalPreset(50, 28, 100);
    }
    if ($("focal-preset-center")) {
      $("focal-preset-center").onclick = () => applyFocalPreset(50, 50, 100);
    }
    $("focal-reset-btn").onclick = () => applyFocalPreset(50, 45, 100);

    const closeModal = () => $("focal-editor-dialog").close();
    $("focal-close").onclick = closeModal;
    $("focal-cancel-btn").onclick = closeModal;

    $("focal-apply-btn").onclick = () => {
      const meta = state.photos[focalState.photoKey];
      if (meta) {
        meta.pos = `${focalState.dx}% ${focalState.dy}%`;
        meta.posMobile = `${focalState.mx}% ${focalState.my}%`;
        meta.zoom = Number((focalState.dz / 100).toFixed(2));
        meta.zoomMobile = Number((focalState.mz / 100).toFixed(2));
        markDirty(true);
      }
      closeModal();
      if (focalState.onApplied) focalState.onApplied();
      else render();
      showToast("Đã cập nhật vùng hiển thị & Zoom — nhớ bấm 'Lưu & Đăng lên Web'!", "ok");
    };
  }

  /* ------------------------------------------------------------------------
     Rich Text Editor (Bold, Italic, Underline, Font Size, Align, List, Link)
     ------------------------------------------------------------------------ */

  function sanitizeAdminHtml(input) {
    const raw = String(input == null ? "" : input);
    if (!raw) return "";
    if (!/[<&]/.test(raw)) return esc(raw).replace(/\n/g, "<br>");
    const ALLOWED = new Set(["STRONG", "B", "EM", "I", "U", "BR", "P", "DIV", "SPAN", "UL", "OL", "LI", "H3", "H4", "A"]);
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
      if (!ALLOWED.has(tag)) {
        const frag = document.createDocumentFragment();
        for (const ch of Array.from(node.childNodes)) frag.appendChild(walk(ch));
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      const st = cleanStyle(node.getAttribute("style"));
      if (st) el.setAttribute("style", st);
      if (tag === "A") {
        const href = (node.getAttribute("href") || "").trim();
        if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(href)) {
          el.setAttribute("href", href);
          if (/^https?:\/\//i.test(href)) {
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
          }
        }
      }
      for (const ch of Array.from(node.childNodes)) el.appendChild(walk(ch));
      return el;
    }

    const wrap = document.createElement("div");
    for (const ch of Array.from(tpl.content.childNodes)) wrap.appendChild(walk(ch));
    return wrap.innerHTML;
  }

  function rteFieldHtml(id, label, initialHtml, opts = {}) {
    const tallCls = opts.tall ? " tall" : "";
    const safeInitial = sanitizeAdminHtml(initialHtml || "");
    return `
      <div class="field">
        <span>${esc(label)}</span>
        <div class="rte-wrap" id="${esc(id)}-wrap">
          <div class="rte-toolbar" role="toolbar" aria-label="Định dạng chữ">
            <button type="button" class="rte-btn" data-rte-cmd="bold" title="In đậm (Ctrl+B)"><strong>B</strong></button>
            <button type="button" class="rte-btn" data-rte-cmd="italic" title="In nghiêng (Ctrl+I)"><em>I</em></button>
            <button type="button" class="rte-btn" data-rte-cmd="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button>
            <span class="rte-sep"></span>
            <select class="rte-select" data-rte-size aria-label="Cỡ chữ">
              <option value="">Cỡ chữ</option>
              <option value="13px">Nhỏ (13px)</option>
              <option value="15px">Chuẩn (15px)</option>
              <option value="18px">Vừa (18px)</option>
              <option value="22px">Lớn (22px)</option>
              <option value="28px">Tiêu đề (28px)</option>
            </select>
            <span class="rte-sep"></span>
            <button type="button" class="rte-btn" data-rte-cmd="justifyLeft" title="Canh trái">⬅</button>
            <button type="button" class="rte-btn" data-rte-cmd="justifyCenter" title="Canh giữa">⬌</button>
            <button type="button" class="rte-btn" data-rte-cmd="justifyRight" title="Canh phải">➡</button>
            ${
              opts.full
                ? `<span class="rte-sep"></span>
                   <button type="button" class="rte-btn" data-rte-cmd="insertUnorderedList" title="Danh sách gạch đầu dòng">• List</button>
                   <button type="button" class="rte-btn" data-rte-link title="Chèn đường dẫn">🔗</button>`
                : ""
            }
            <button type="button" class="rte-btn" data-rte-cmd="removeFormat" title="Xóa định dạng">Tx</button>
          </div>
          <div class="rte-surface${tallCls}" id="${esc(id)}" contenteditable="true" spellcheck="false">${safeInitial}</div>
        </div>
      </div>`;
  }

  function bindRte(id, onChange) {
    const wrap = $(`${id}-wrap`);
    const surface = $(id);
    if (!wrap || !surface) return;
    let savedRange = null;

    const saveSelection = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && surface.contains(sel.anchorNode)) {
        savedRange = sel.getRangeAt(0).cloneRange();
      }
    };

    const restoreSelection = () => {
      surface.focus();
      if (!savedRange) return;
      const sel = window.getSelection();
      if (!sel) return;
      sel.removeAllRanges();
      sel.addRange(savedRange);
    };

    const emit = () => {
      const cleaned = sanitizeAdminHtml(surface.innerHTML);
      onChange(cleaned);
      markDirty(true);
    };

    surface.addEventListener("keyup", saveSelection);
    surface.addEventListener("mouseup", saveSelection);
    surface.addEventListener("touchend", saveSelection);
    surface.addEventListener("input", emit);
    surface.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData("text/plain") || "";
      document.execCommand("insertText", false, text);
      emit();
    });

    wrap.querySelectorAll("[data-rte-cmd]").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => e.preventDefault());
      btn.onclick = () => {
        restoreSelection();
        document.execCommand(btn.dataset.rteCmd, false, null);
        saveSelection();
        emit();
      };
    });

    const sizeSel = wrap.querySelector("[data-rte-size]");
    if (sizeSel) {
      sizeSel.onchange = () => {
        const px = sizeSel.value;
        sizeSel.value = "";
        if (!px) return;
        restoreSelection();
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) {
          document.execCommand("fontSize", false, "7");
          surface.querySelectorAll('font[size="7"]').forEach((fontEl) => {
            const span = document.createElement("span");
            span.style.fontSize = px;
            span.innerHTML = fontEl.innerHTML;
            fontEl.replaceWith(span);
          });
        } else {
          // Apply size to whole surface block if no selection
          surface.innerHTML = `<span style="font-size:${px}">${surface.innerHTML}</span>`;
        }
        saveSelection();
        emit();
      };
    }

    const linkBtn = wrap.querySelector("[data-rte-link]");
    if (linkBtn) {
      linkBtn.addEventListener("mousedown", (e) => e.preventDefault());
      linkBtn.onclick = () => {
        restoreSelection();
        const url = prompt("Dán đường dẫn (VD: https://sinxphoto.com/contact/ hoặc /contact/):", "https://");
        if (!url) return;
        const trimmed = url.trim();
        if (!/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) {
          showToast("Đường dẫn phải bắt đầu bằng https://, http://, mailto: hoặc /", "err");
          return;
        }
        document.execCommand("createLink", false, trimmed);
        saveSelection();
        emit();
      };
    }
  }

  /* ------------------------------------------------------------------------
     Photo Usage Counter (for safe R2 Media cleanup)
     ------------------------------------------------------------------------ */

  function countPhotoUsage(key) {
    let n = 0;
    if ((state.about || {}).photo === key) n++;
    if ((state.featuredVideo || {}).posterPhoto === key) n++;
    for (const h of state.featuredPhotos || []) {
      if (h.photo === key) n++;
    }
    for (const s of state.stories || []) {
      if (s.img === key) n++;
      for (const p of s.photos || []) {
        if (p.photo === key) n++;
      }
    }
    for (const f of state.weddingFilms || []) {
      if (f.photo === key) n++;
    }
    for (const b of state.blogPosts || []) {
      if (b.img === key) n++;
    }
    for (const g of state.clientGalleries || []) {
      if (g.cover === key) n++;
      for (const p of g.photos || []) {
        if (p.photo === key) n++;
      }
    }
    for (const ig of (state.instagramFeed && state.instagramFeed.posts) || []) {
      if (ig.photo === key) n++;
    }
    return n;
  }

  function r2KeysForPhoto(key, meta) {
    const relBase = extractR2PhotoRelBase(meta);
    if (!relBase) return [];
    return [
      `${relBase}-900.webp`,
      `${relBase}-1600.webp`,
      `${relBase}-2400.webp`,
      `${relBase}-900.jpg`,
      `${relBase}-1600.jpg`,
      `${relBase}-2400.jpg`,
    ];
  }

  /* ------------------------------------------------------------------------
     Tab Renderers
     ------------------------------------------------------------------------ */

  function render() {
    if (!state) return;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeTab);
    });
    const root = $("admin-content");
    if (activeTab === "albums") renderAlbumsTab(root);
    else if (activeTab === "hero") renderHeroTab(root);
    else if (activeTab === "about") renderAboutTab(root);
    else if (activeTab === "video") renderVideoTab(root);
    else if (activeTab === "blog") renderBlogTab(root);
    else if (activeTab === "testimonials") renderTestimonialsTab(root);
    else if (activeTab === "packages") renderPackagesTab(root);
    else if (activeTab === "faq") renderFaqTab(root);
    else if (activeTab === "contact") renderContactTab(root);
    else if (activeTab === "clients") renderClientsTab(root);
    else if (activeTab === "media") renderMediaTab(root);
  }

  /* --- 1. ALBUMS (PHOTOGRAPHY) --- */

  function renderAlbumsTab(root) {
    if (editingStorySlug) {
      const story = (state.stories || []).find((s) => s.slug === editingStorySlug);
      if (story) {
        renderAlbumEditor(root, story);
        return;
      }
      editingStorySlug = null;
    }

    const stories = state.stories || [];
    const filtered = albumFilter === "all" ? stories : stories.filter((s) => s.cat === albumFilter);

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Quản lý Albums (Photography)</h1>
          <p>Tạo bộ ảnh mới, chọn hàng loạt ảnh từ máy tính hoặc iPhone, chia tab con và tự đăng lên sinxphoto.com.</p>
        </div>
        <div class="panel-actions">
          <button type="button" id="new-album-btn" class="btn primary">+ Tạo bộ ảnh mới</button>
        </div>
      </div>

      <div class="chips-row">
        <button type="button" class="chip ${albumFilter === "all" ? "active" : ""}" data-af="all">Tất cả (${stories.length})</button>
        ${CATEGORIES.map((c) => {
          const count = stories.filter((s) => s.cat === c.id).length;
          return `<button type="button" class="chip ${albumFilter === c.id ? "active" : ""}" data-af="${c.id}">${esc(c.label)} (${count})</button>`;
        }).join("")}
      </div>

      <div class="albums-grid">
        ${filtered
          .map((s) => {
            const idx = stories.indexOf(s);
            const count = (s.photos || []).length;
            return `
            <article class="album-card">
              <div class="album-card-cover" data-open-story="${esc(s.slug)}">
                <img src="${esc(thumbUrl(s.img))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(s.img))}'" alt="${esc(s.en)}" loading="lazy" />
                <span class="album-card-cat">${esc(catLabel(s.cat))}</span>
                <span class="album-card-count">${count} ảnh</span>
              </div>
              <div class="album-card-body">
                <h2 class="album-card-title">${esc(s.en || s.vi || "Untitled")}</h2>
                <p class="album-card-sub">${esc(s.vi || "")} · ${esc(s.dateVi || s.dateEn || "")}</p>
                <div class="album-card-foot">
                  <button type="button" class="btn primary small" data-open-story="${esc(s.slug)}">Mở &amp; Thêm ảnh</button>
                  <div class="item-btns">
                    <button type="button" class="icon-btn" data-move-story="${idx}" data-dir="-1" title="Đẩy lên trước" ${idx === 0 ? "disabled" : ""}>←</button>
                    <button type="button" class="icon-btn" data-move-story="${idx}" data-dir="1" title="Đẩy ra sau" ${idx === stories.length - 1 ? "disabled" : ""}>→</button>
                  </div>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>`;

    root.querySelectorAll("[data-af]").forEach((btn) => {
      btn.onclick = () => {
        albumFilter = btn.dataset.af;
        render();
      };
    });

    root.querySelectorAll("[data-open-story]").forEach((el) => {
      el.onclick = () => {
        editingStorySlug = el.dataset.openStory;
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      };
    });

    root.querySelectorAll("[data-move-story]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.moveStory);
        const dir = Number(btn.dataset.dir);
        const j = i + dir;
        if (j < 0 || j >= stories.length) return;
        [stories[i], stories[j]] = [stories[j], stories[i]];
        markDirty(true);
        render();
      };
    });

    $("new-album-btn").onclick = () => {
      const cat = albumFilter === "all" ? "couple" : albumFilter;
      const slug = `album-${Date.now().toString(36)}`;
      const fallbackCover = Object.keys(state.photos || {})[0] || "saigon-blossoms";
      const newStory = {
        slug,
        img: fallbackCover,
        cat,
        mono: cat === "film",
        dateEn: "2026 · Saigon, Vietnam",
        dateVi: "2026 · Sài Gòn, Việt Nam",
        labelEn: `${catLabel(cat)} · Saigon`,
        labelVi: `${catLabel(cat)} · Sài Gòn`,
        metaEn: `Saigon · ${catLabel(cat)}`,
        metaVi: `Sài Gòn · ${catLabel(cat)}`,
        en: "New Story Title",
        vi: "Tên bộ ảnh mới",
        de: "A documentary story captured in natural light.",
        dv: "Câu chuyện ghi lại bằng ánh sáng tự nhiên và cảm xúc chân thật.",
        sets: setsForCategory(cat),
        photos: [],
      };
      state.stories.unshift(newStory);
      editingStorySlug = slug;
      markDirty(true);
      render();
      showToast("Đã tạo bộ ảnh mới — hãy đặt tên & thêm ảnh bên dưới rồi bấm Lưu!", "ok");
    };
  }

  function renderAlbumEditor(root, story) {
    const sets = story.sets && story.sets.length ? story.sets : setsForCategory(story.cat);
    story.sets = sets;
    const photos = story.photos || [];
    story.photos = photos;

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <button type="button" id="back-albums-btn" class="btn subtle small" style="margin-bottom:8px;padding-left:0">← Quay lại danh sách Albums</button>
          <h1>${esc(story.en || story.vi || "Chỉnh sửa bộ ảnh")}</h1>
          <p>Đường dẫn công khai: <strong>sinxphoto.com/portfolio/${esc(story.slug)}/</strong></p>
        </div>
        <div class="panel-actions">
          <a href="/portfolio/${encodeURIComponent(story.slug)}/" target="_blank" rel="noopener" class="btn ghost small">Xem Gallery ↗</a>
          <button type="button" id="delete-story-btn" class="btn danger small">Xóa bộ ảnh này</button>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">1. Thông tin bộ ảnh &amp; ảnh bìa</h2>
        <div class="split-preview">
          <div>
            <div class="preview-box landscape">
              <img src="${esc(thumbUrl(story.img))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(story.img))}'" style="${esc(photoImgStyle(story.img))}" alt="${esc(story.en)}" />
            </div>
            <div class="preview-actions">
              <button type="button" id="focal-story-cover" class="btn small">✂ Chỉnh vùng ảnh</button>
              <button type="button" id="pick-story-cover" class="btn small">Đổi ảnh bìa</button>
              <label class="btn primary small file-btn">
                + Tải bìa mới
                <input type="file" id="upload-story-cover" accept="image/*" hidden />
              </label>
            </div>
          </div>

          <div class="stack-list">
            <div class="grid-2">
              <label class="field">
                <span>Mục Photography (Category)</span>
                <select id="st-cat">
                  ${CATEGORIES.map((c) => `<option value="${c.id}" ${story.cat === c.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}
                </select>
              </label>
              <label class="field">
                <span>Đường dẫn rút gọn (Slug)</span>
                <input type="text" id="st-slug" value="${esc(story.slug)}" />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Tên bộ ảnh (Tiếng Anh)</span>
                <input type="text" id="st-en" value="${esc(story.en)}" placeholder="VD: Minh &amp; An — Saigon Wedding" />
              </label>
              <label class="field">
                <span>Tên bộ ảnh (Tiếng Việt)</span>
                <input type="text" id="st-vi" value="${esc(story.vi)}" placeholder="VD: Minh &amp; An — Lễ cưới Sài Gòn" />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Thời gian &amp; Địa điểm (EN)</span>
                <input type="text" id="st-date-en" value="${esc(story.dateEn || "")}" placeholder="Spring 2026 · Saigon, Vietnam" />
              </label>
              <label class="field">
                <span>Thời gian &amp; Địa điểm (VI)</span>
                <input type="text" id="st-date-vi" value="${esc(story.dateVi || "")}" placeholder="Mùa xuân 2026 · Sài Gòn, Việt Nam" />
              </label>
            </div>

            <div class="grid-2">
              ${rteFieldHtml("st-de", "Mô tả ngắn (EN — có B/I/Cỡ chữ)", story.de || "")}
              ${rteFieldHtml("st-dv", "Mô tả ngắn (VI — có B/I/Cỡ chữ)", story.dv || "")}
            </div>

            <label class="check-field">
              <input type="checkbox" id="st-mono" ${story.mono ? "checked" : ""} />
              <span>Hiệu ứng phim đen trắng (Mono / B&amp;W)</span>
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">2. Tải nhiều ảnh vào bộ ảnh (${photos.length} ảnh hiện có)</h2>
        <div id="album-dropzone" class="dropzone">
          <strong>Kéo thả nhiều ảnh JPEG vào đây hoặc bấm nút bên dưới để chọn từ máy tính / iPhone</strong>
          <p class="hint" style="margin:6px 0 0">
            Ảnh tự nén siêu nét sang ${supportsWebPEncode ? "WebP + JPG" : "JPG tối ưu"} đa kích thước, giữ nguyên đúng tỉ lệ ngang/dọc gốc.
          </p>
          <div class="dropzone-controls">
            <select id="upload-target-set" aria-label="Gắn ảnh tải lên vào tab">
              <option value="highlights">Gắn vào tab: Highlights (hiện ở cả All &amp; Highlights)</option>
              ${sets
                .filter((s) => s.id !== "highlights")
                .map((s) => `<option value="${esc(s.id)}">Gắn vào tab: ${esc(s.en)} (${esc(s.vi)})</option>`)
                .join("")}
              <option value="">Chỉ hiện ở tab All (không gắn tab con)</option>
            </select>
            <label class="btn primary file-btn">
              + Chọn ảnh tải lên
              <input type="file" id="album-bulk-input" accept="image/*" multiple hidden />
            </label>
            <button type="button" id="album-add-existing" class="btn">Chọn từ kho có sẵn</button>
          </div>
        </div>

        <div class="photos-grid">
          ${photos
            .map((p, i) => {
              const isCover = story.img === p.photo;
              return `
              <div class="photo-tile">
                <div class="photo-tile-thumb">
                  <img src="${esc(thumbUrl(p.photo))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(p.photo))}'" alt="" loading="lazy" />
                  <span class="photo-tile-badge">${isCover ? "★ Ảnh bìa" : `#${i + 1}`}</span>
                </div>
                <div class="photo-tile-body">
                  <select data-photo-set="${i}" aria-label="Chọn tab cho ảnh">
                    <option value="" ${!p.set ? "selected" : ""}>Chỉ ở tab All</option>
                    ${sets
                      .map(
                        (s) =>
                          `<option value="${esc(s.id)}" ${p.set === s.id ? "selected" : ""}>${esc(s.en)}</option>`,
                      )
                      .join("")}
                  </select>
                  <div class="photo-tile-actions">
                    <button type="button" class="btn small" data-set-cover="${i}" ${isCover ? "disabled" : ""}>Làm bìa</button>
                    <div class="item-btns">
                      <button type="button" class="icon-btn" data-pmove="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""}>←</button>
                      <button type="button" class="icon-btn" data-pmove="${i}" data-dir="1" ${i === photos.length - 1 ? "disabled" : ""}>→</button>
                      <button type="button" class="icon-btn danger" data-pdel="${i}" title="Xóa ảnh khỏi album">×</button>
                    </div>
                  </div>
                </div>
              </div>`;
            })
            .join("")}
        </div>
      </div>`;

    $("back-albums-btn").onclick = () => {
      editingStorySlug = null;
      render();
    };

    $("delete-story-btn").onclick = () => {
      if (!confirm(`Xóa bộ ảnh "${story.en || story.vi}" khỏi website?`)) return;
      state.stories = state.stories.filter((s) => s.slug !== story.slug);
      editingStorySlug = null;
      markDirty(true);
      render();
      showToast("Đã xóa bộ ảnh. Hãy bấm 'Lưu & Đăng lên Web' để áp dụng.");
    };

    $("pick-story-cover").onclick = () => {
      openPhotoPicker((photoKey) => {
        story.img = photoKey;
        markDirty(true);
        render();
      });
    };

    $("focal-story-cover").onclick = () => {
      openFocalEditor(story.img, `Chỉnh vùng hiển thị & Zoom ảnh bìa bộ ảnh "${story.en || story.vi}"`);
    };

    $("upload-story-cover").onchange = async (e) => {
      const files = e.target.files;
      if (!files || !files.length) return;
      const coverPrefix = slugify(`${story.slug || "album"}-cover`).slice(0, 32);
      await runBatchPhotoUpload(
        [files[0]],
        coverPrefix,
        (photoId) => {
          story.img = photoId;
        },
        {
          altEn: story.en || story.vi || "Vietnam Wedding Story",
          altVi: story.vi || story.en || "Album ảnh cưới Việt Nam",
        },
      );
      e.target.value = "";
    };

    const bindInput = (id, fn) => {
      $(id).addEventListener("input", () => {
        fn($(id).value);
        markDirty(true);
      });
    };

    $("st-cat").onchange = (e) => {
      story.cat = e.target.value;
      story.sets = setsForCategory(story.cat);
      story.labelEn = `${catLabel(story.cat)} · Saigon`;
      story.labelVi = `${catLabel(story.cat)} · Sài Gòn`;
      story.metaEn = `Saigon · ${catLabel(story.cat)}`;
      story.metaVi = `Sài Gòn · ${catLabel(story.cat)}`;
      markDirty(true);
      render();
    };

    $("st-slug").onchange = (e) => {
      const next = slugify(e.target.value);
      story.slug = next;
      editingStorySlug = next;
      e.target.value = next;
      markDirty(true);
    };

    bindInput("st-en", (v) => {
      story.en = v;
    });
    bindInput("st-vi", (v) => {
      story.vi = v;
    });
    bindInput("st-date-en", (v) => {
      story.dateEn = v;
    });
    bindInput("st-date-vi", (v) => {
      story.dateVi = v;
    });
    bindRte("st-de", (html) => {
      story.de = html;
    });
    bindRte("st-dv", (html) => {
      story.dv = html;
    });
    $("st-mono").onchange = (e) => {
      story.mono = e.target.checked;
      markDirty(true);
    };

    const handleBulkFiles = async (fileList) => {
      const targetSet = $("upload-target-set").value;
      const setObj =
        targetSet && Array.isArray(story.sets) ? story.sets.find((s) => s && s.id === targetSet) : null;
      const seoPrefix = slugify(`${story.slug || "wedding"}${targetSet ? "-" + targetSet : ""}`).slice(0, 32);
      await runBatchPhotoUpload(
        fileList,
        seoPrefix,
        (photoId) => {
          const entry = {
            id: genId("ph"),
            photo: photoId,
            en: "",
            vi: "",
          };
          if (targetSet) entry.set = targetSet;
          story.photos.push(entry);
          if (story.photos.length === 1) {
            story.img = photoId;
          }
        },
        {
          altEn: story.en || story.vi || "Vietnam Wedding Photography",
          altVi: story.vi || story.en || "Chụp ảnh phóng sự cưới Việt Nam",
          setEn: setObj ? setObj.en || "" : "",
          setVi: setObj ? setObj.vi || setObj.en || "" : "",
        },
      );
    };

    $("album-bulk-input").onchange = async (e) => {
      await handleBulkFiles(e.target.files);
      e.target.value = "";
    };

    const dz = $("album-dropzone");
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("is-dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", async (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files) {
        await handleBulkFiles(e.dataTransfer.files);
      }
    });

    $("album-add-existing").onclick = () => {
      const targetSet = $("upload-target-set").value;
      openPhotoPicker((photoKey) => {
        const entry = {
          id: genId("ph"),
          photo: photoKey,
          en: "",
          vi: "",
        };
        if (targetSet) entry.set = targetSet;
        story.photos.push(entry);
        markDirty(true);
        render();
      });
    };

    root.querySelectorAll("[data-photo-set]").forEach((sel) => {
      sel.onchange = () => {
        const idx = Number(sel.dataset.photoSet);
        const val = sel.value;
        if (val) story.photos[idx].set = val;
        else delete story.photos[idx].set;
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-set-cover]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.setCover);
        story.img = story.photos[idx].photo;
        markDirty(true);
        render();
        showToast("Đã đặt làm ảnh bìa bộ ảnh!");
      };
    });

    root.querySelectorAll("[data-pmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.pmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= story.photos.length) return;
        [story.photos[i], story.photos[j]] = [story.photos[j], story.photos[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-pdel]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.pdel);
        story.photos.splice(i, 1);
        markDirty(true);
        render();
      };
    });
  }

  /* --- 2. HERO COVER PHOTOS & HOME SLOGANS --- */

  function renderHeroTab(root) {
    const list = state.featuredPhotos || [];
    const hc = state.homeCopy || {};
    state.homeCopy = hc;
    const hs = state.homeStyle || {};
    state.homeStyle = hs;

    if (heroPreviewIdx >= list.length) heroPreviewIdx = Math.max(0, list.length - 1);
    if (heroPreviewIdx < 0) heroPreviewIdx = 0;
    const activeSlidePhotoKey = (list[heroPreviewIdx] && list[heroPreviewIdx].photo) || "hero-cover-01";
    const ANCHORS = [
      { id: "top-left", icon: "↖", label: "Trên trái", x: 10, y: 16 },
      { id: "top-center", icon: "↑", label: "Trên giữa", x: 50, y: 16 },
      { id: "top-right", icon: "↗", label: "Trên phải", x: 90, y: 16 },
      { id: "center-left", icon: "←", label: "Giữa trái", x: 10, y: 50 },
      { id: "center", icon: "●", label: "Chính giữa", x: 50, y: 50 },
      { id: "center-right", icon: "→", label: "Giữa phải", x: 90, y: 50 },
      { id: "bottom-left", icon: "↙", label: "Dưới trái", x: 10, y: 84 },
      { id: "bottom-center", icon: "↓", label: "Dưới giữa", x: 50, y: 84 },
      { id: "bottom-right", icon: "↘", label: "Dưới phải", x: 90, y: 84 },
    ];
    const HERO_COLORS = ["#ffffff", "#f7f1e3", "#e6d5b8", "#242a23"];
    const BANNER_BGS = ["#30392d", "#20261f", "#4c3e34", "#f3efe6"];
    const BANNER_TXTS = ["#f8f6f0", "#ffffff", "#242a23"];

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Ảnh bìa &amp; Slogan trang chủ</h1>
          <p>Kéo đặt vị trí chữ trực tiếp trên ảnh bìa, chỉnh cỡ chữ, in đậm/nghiêng và kéo chọn vùng hiển thị ảnh riêng cho PC &amp; Mobile.</p>
        </div>
        <div class="panel-actions">
          <label class="btn primary file-btn">
            + Tải ảnh bìa mới
            <input type="file" id="hero-upload-input" accept="image/*" multiple hidden />
          </label>
          <button type="button" id="hero-pick-btn" class="btn">Chọn từ kho ảnh</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="item-toolbar" style="margin-bottom:14px">
          <h2 class="card-title" style="margin:0">1. Thiết kế vị trí &amp; kiểu chữ trên Ảnh bìa (Hero)</h2>
          <button type="button" id="hs-reset-hero" class="btn small">Đặt lại mặc định</button>
        </div>

        <div class="hero-studio">
          <div>
            <div class="hero-stage-toolbar">
              <div class="fmt-group" role="group" aria-label="Xem trước thiết bị">
                <button type="button" class="fmt-btn${heroPreviewDevice === "pc" ? " active" : ""}" data-hdev="pc">🖥 PC (16:9)</button>
                <button type="button" class="fmt-btn${heroPreviewDevice === "mobile" ? " active" : ""}" data-hdev="mobile">📱 Mobile (9:16)</button>
              </div>
              <div class="fmt-group" role="group" aria-label="Xem trước ngôn ngữ">
                <button type="button" class="fmt-btn${heroPreviewLang === "en" ? " active" : ""}" data-hlang="en">EN</button>
                <button type="button" class="fmt-btn${heroPreviewLang === "vi" ? " active" : ""}" data-hlang="vi">VI</button>
              </div>
            </div>
            <div id="hero-stage" class="hero-stage${heroPreviewDevice === "mobile" ? " is-mobile" : ""}">
              <img id="hero-stage-img" class="hero-stage-img" src="${esc(thumbUrl(activeSlidePhotoKey))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(activeSlidePhotoKey))}'" style="${esc(photoImgStyle(activeSlidePhotoKey, heroPreviewDevice === "mobile" ? "mobile" : "desktop"))}" alt="" />
              <div id="hero-stage-scrim" class="hero-stage-scrim"></div>
              <span class="hero-stage-hint" id="hero-stage-pos-badge">Kéo khung chữ để di chuyển tự do</span>
              <div id="hero-stage-copy" class="hero-stage-copy">
                <span id="hero-stage-eb" class="hero-stage-eyebrow"></span>
                <div id="hero-stage-h1" class="hero-stage-title"></div>
                <div id="hero-stage-desc" class="hero-stage-desc"></div>
              </div>
            </div>
            ${
              list.length > 1
                ? `<div class="hero-stage-switcher" aria-label="Chọn ảnh bìa để xem trước và chỉnh khung">
                    <button type="button" id="hero-stage-prev" class="hero-stage-nav" aria-label="Ảnh bìa trước">‹</button>
                    <div class="hero-stage-thumbs" id="hero-stage-thumbs">
                      ${list
                        .map(
                          (item, idx) => `
                        <button type="button" class="hero-stage-thumb${idx === heroPreviewIdx ? " active" : ""}" data-stage-slide="${idx}" aria-label="Xem ảnh bìa #${idx + 1}">
                          <img src="${esc(thumbUrl(item.photo))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(item.photo))}'" style="${esc(photoImgStyle(item.photo))}" alt="" />
                          <span class="hero-stage-thumb-num">#${idx + 1}</span>
                        </button>`,
                        )
                        .join("")}
                    </div>
                    <button type="button" id="hero-stage-next" class="hero-stage-nav" aria-label="Ảnh bìa tiếp theo">›</button>
                  </div>`
                : ""
            }
            <div class="preview-actions">
              <button type="button" id="hero-stage-focal-btn" class="btn primary small">✂ Chỉnh vùng hiển thị ảnh bìa #${heroPreviewIdx + 1}</button>
              <button type="button" id="hero-jump-list-btn" class="btn small">Danh sách ${list.length} ảnh bìa ↓</button>
              <span class="hint" style="align-self:center;flex-basis:100%">Chuyển PC / Mobile hoặc EN / VI ở trên để xem &amp; kéo đặt vị trí riêng, hoặc kéo thanh trượt X / Y bên phải.</span>
            </div>
          </div>

          <div class="studio-controls">
            <div class="studio-row">
              <div>
                <div class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Vị trí nhanh (9 góc / giữa)</div>
                <div class="anchor-grid-9" id="hs-anchor-grid">
                  ${ANCHORS.map(
                    (a) =>
                      `<button type="button" class="anchor-btn${hs.heroPosMode !== "free" && (hs.heroAnchor || "bottom-left") === a.id ? " active" : ""}" data-anchor="${a.id}" title="${esc(a.label)}">${a.icon}</button>`,
                  ).join("")}
                </div>
              </div>

              <div>
                <div class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px" id="hs-align-label">${heroPreviewDevice === "mobile" ? "Canh lề trên Mobile" : "Canh lề chữ (PC)"}</div>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${(hs.heroAlign || "left") === "left" ? " active" : ""}" data-halign="left">Trái</button>
                  <button type="button" class="fmt-btn${hs.heroAlign === "center" ? " active" : ""}" data-halign="center">Giữa</button>
                  <button type="button" class="fmt-btn${hs.heroAlign === "right" ? " active" : ""}" data-halign="right">Phải</button>
                </div>
                <button type="button" id="hs-mobile-sync" class="btn small" style="margin-top:8px;${heroPreviewDevice === "mobile" && hs.heroMobilePosMode === "custom" ? "" : "display:none"}">↺ Dùng vị trí giống PC</button>
              </div>
            </div>

            <div class="hero-xy-grid">
              <div>
                <div class="range-row">
                  <span>Ngang X: <strong id="hs-x-val">${Math.round(heroPreviewDevice === "mobile" && hs.heroMobilePosMode === "custom" ? hs.heroMobileX ?? 50 : hs.heroX ?? 10)}%</strong></span>
                </div>
                <input type="range" id="hs-x" min="2" max="98" step="1" value="${Math.round(heroPreviewDevice === "mobile" && hs.heroMobilePosMode === "custom" ? hs.heroMobileX ?? 50 : hs.heroX ?? 10)}" />
              </div>
              <div>
                <div class="range-row">
                  <span>Dọc Y: <strong id="hs-y-val">${Math.round(heroPreviewDevice === "mobile" && hs.heroMobilePosMode === "custom" ? hs.heroMobileY ?? 82 : hs.heroY ?? 82)}%</strong></span>
                </div>
                <input type="range" id="hs-y" min="8" max="94" step="1" value="${Math.round(heroPreviewDevice === "mobile" && hs.heroMobilePosMode === "custom" ? hs.heroMobileY ?? 82 : hs.heroY ?? 82)}" />
              </div>
            </div>

            <div>
              <div class="range-row">
                <span>Độ rộng khung chữ (PC): <strong id="hs-maxw-val">${hs.heroMaxWidth || 64}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn" data-hmaxw="50" title="Khung hẹp gọn">Hẹp</button>
                  <button type="button" class="fmt-btn" data-hmaxw="64" title="Khung tiêu chuẩn">Vừa</button>
                  <button type="button" class="fmt-btn" data-hmaxw="92" title="Mở rộng toàn hàng ngang">Rộng</button>
                </div>
              </div>
              <input type="range" id="hs-maxw" min="40" max="96" step="1" value="${hs.heroMaxWidth || 64}" />
            </div>

            <div class="hero-sub-card">
              <div class="range-row">
                <span>Dòng phụ (trên tiêu đề): <strong id="hs-eb-scale-val">${hs.heroEyebrowScale || 100}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${hs.heroEyebrowBold ? " active" : ""}" id="hs-eb-bold" title="In đậm dòng phụ"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${hs.heroEyebrowItalic ? " active" : ""}" id="hs-eb-italic" title="In nghiêng dòng phụ"><em>I</em></button>
                  <button type="button" class="fmt-btn${hs.heroEyebrowUppercase !== false ? " active" : ""}" id="hs-eb-upper" title="Bật/tắt tự động viết IN HOA dòng phụ">AA</button>
                  <button type="button" class="fmt-btn${hs.heroEyebrowNoWrap ? " active" : ""}" id="hs-eb-nowrap" title="Giữ dòng phụ nằm trên cùng 1 hàng">1 hàng</button>
                </div>
              </div>
              <input type="range" id="hs-eb-scale" min="60" max="200" step="1" value="${hs.heroEyebrowScale || 100}" />

              <div class="hero-eb-fine-grid">
                <div>
                  <div class="range-row">
                    <span>Giãn chữ: <strong id="hs-eb-track-val">${((hs.heroEyebrowTracking != null ? hs.heroEyebrowTracking : 22) / 100).toFixed(2)}em</strong></span>
                  </div>
                  <input type="range" id="hs-eb-track" min="0" max="45" step="1" value="${hs.heroEyebrowTracking != null ? hs.heroEyebrowTracking : 22}" />
                </div>
                <div>
                  <div class="range-row">
                    <span>Dịch ngang X: <strong id="hs-eb-ox-val">${Math.round(hs.heroEyebrowOffsetX || 0)}px</strong></span>
                  </div>
                  <input type="range" id="hs-eb-ox" min="-150" max="150" step="2" value="${Math.round(hs.heroEyebrowOffsetX || 0)}" />
                </div>
                <div>
                  <div class="range-row">
                    <span>Dịch dọc Y: <strong id="hs-eb-oy-val">${Math.round(hs.heroEyebrowOffsetY || 0)}px</strong></span>
                  </div>
                  <input type="range" id="hs-eb-oy" min="-120" max="120" step="2" value="${Math.round(hs.heroEyebrowOffsetY || 0)}" />
                </div>
              </div>

              <div class="hero-eb-color-row">
                <span class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em">Màu riêng</span>
                <div class="color-swatches">
                  <button type="button" class="fmt-btn${!hs.heroEyebrowColor ? " active" : ""}" id="hs-eb-color-auto" title="Dùng chung màu chữ ảnh bìa">Theo màu chung</button>
                  ${HERO_COLORS.map(
                    (col) =>
                      `<button type="button" class="swatch-btn${(hs.heroEyebrowColor || "").toLowerCase() === col ? " active" : ""}" data-hebcolor="${col}" style="background:${col}" title="${col}"></button>`,
                  ).join("")}
                  <input type="color" id="hs-eb-color" class="color-input" value="${esc(hs.heroEyebrowColor || hs.heroTextColor || "#ffffff")}" aria-label="Chọn màu riêng cho dòng phụ" />
                </div>
                <button type="button" class="btn small" id="hs-eb-reset" title="Đặt lại riêng dòng phụ về mặc định">↺ Mặc định dòng phụ</button>
              </div>
            </div>

            <div>
              <div class="range-row">
                <span>Tiêu đề chính: <strong id="hs-tscale-val">${hs.heroTitleScale || 100}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${hs.heroTitleBold ? " active" : ""}" id="hs-tbold" title="In đậm tiêu đề"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${hs.heroTitleItalic ? " active" : ""}" id="hs-titalic" title="In nghiêng tiêu đề"><em>I</em></button>
                  <button type="button" class="fmt-btn${hs.heroTitleNoWrap ? " active" : ""}" id="hs-tnowrap" title="Giữ tiêu đề trên cùng 1 hàng (trừ chỗ bạn bấm Enter xuống dòng)">1 hàng</button>
                </div>
              </div>
              <input type="range" id="hs-tscale" min="55" max="150" step="1" value="${hs.heroTitleScale || 100}" />
            </div>

            <div>
              <div class="range-row">
                <span>Mô tả bìa: <strong id="hs-dscale-val">${hs.heroDescScale || 100}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${hs.heroDescBold ? " active" : ""}" id="hs-dbold" title="In đậm mô tả"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${hs.heroDescItalic ? " active" : ""}" id="hs-ditalic" title="In nghiêng mô tả"><em>I</em></button>
                  <button type="button" class="fmt-btn${hs.heroDescNoWrap ? " active" : ""}" id="hs-dnowrap" title="Giữ mô tả nằm trên cùng 1 hàng trên PC">1 hàng</button>
                </div>
              </div>
              <input type="range" id="hs-dscale" min="80" max="140" step="1" value="${hs.heroDescScale || 100}" />
            </div>

            <div>
              <div class="range-row">
                <span>Độ tối lớp phủ ảnh bìa (giúp chữ rõ hơn): <strong id="hs-ov-val">${hs.heroOverlay != null ? hs.heroOverlay : 55}%</strong></span>
              </div>
              <input type="range" id="hs-ov" min="0" max="85" step="1" value="${hs.heroOverlay != null ? hs.heroOverlay : 55}" />
            </div>

            <div class="studio-row">
              <span class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em">Màu chữ</span>
              <div class="color-swatches">
                ${HERO_COLORS.map(
                  (col) =>
                    `<button type="button" class="swatch-btn${(hs.heroTextColor || "#ffffff").toLowerCase() === col ? " active" : ""}" data-hcolor="${col}" style="background:${col}" title="${col}"></button>`,
                ).join("")}
                <input type="color" id="hs-color" class="color-input" value="${esc(hs.heroTextColor || "#ffffff")}" aria-label="Chọn màu chữ tùy ý" />
              </div>
            </div>
          </div>
        </div>

        <div class="sub-heading">Nội dung chữ trên Ảnh bìa (Song ngữ EN / VI)</div>
        <div class="hint" style="margin-bottom:10px">Mẹo: Bấm <strong>Enter</strong> trong ô Dòng phụ hoặc Tiêu đề chính để xuống dòng viết riêng; bật nút <strong>1 hàng</strong> ở trên để chữ không bị tự động gãy dòng.</div>
        <div class="stack-list">
          <div class="grid-2">
            <label class="field">
              <span>Dòng phụ trên ảnh bìa (EN — bấm Enter để xuống dòng)</span>
              <textarea id="hc-hero-eyebrow-en" class="hero-multiline-input" rows="2">${esc(hc.heroEyebrowEn || "")}</textarea>
            </label>
            <label class="field">
              <span>Dòng phụ trên ảnh bìa (VI — bấm Enter để xuống dòng)</span>
              <textarea id="hc-hero-eyebrow-vi" class="hero-multiline-input" rows="2">${esc(hc.heroEyebrowVi || "")}</textarea>
            </label>
          </div>
          <div class="grid-2">
            <label class="field">
              <span>Tiêu đề chính / Slogan ảnh bìa (EN — bấm Enter để xuống dòng)</span>
              <textarea id="hc-hero-title-en" class="hero-multiline-input" rows="2">${esc(hc.heroTitleEn || "")}</textarea>
            </label>
            <label class="field">
              <span>Tiêu đề chính / Slogan ảnh bìa (VI — bấm Enter để xuống dòng)</span>
              <textarea id="hc-hero-title-vi" class="hero-multiline-input" rows="2">${esc(hc.heroTitleVi || "")}</textarea>
            </label>
          </div>
          <div class="grid-2">
            ${rteFieldHtml("hc-hero-desc-en", "Mô tả dưới tiêu đề bìa (EN — có Enter xuống dòng, B/I/Cỡ chữ)", hc.heroDescEn || "")}
            ${rteFieldHtml("hc-hero-desc-vi", "Mô tả dưới tiêu đề bìa (VI — có Enter xuống dòng, B/I/Cỡ chữ)", hc.heroDescVi || "")}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="item-toolbar" style="margin-bottom:12px">
          <h2 class="card-title" style="margin:0">Mục About Us ngay dưới Ảnh bìa Trang chủ</h2>
          <span class="status-pill${state.about && state.about.showOnHome === false ? " is-off" : ""}">${state.about && state.about.showOnHome === false ? "Đang ẩn trên Trang chủ" : "Đang hiện trên Trang chủ"}</span>
        </div>
        <div class="home-about-shortcut">
          <div class="home-about-shortcut-thumb">
            <img src="${esc(thumbUrl((state.about && state.about.photo) || "saigon-balcony"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl((state.about && state.about.photo) || "saigon-balcony"))}'" style="${esc(photoImgStyle((state.about && state.about.photo) || "saigon-balcony"))}" alt="About Us" />
          </div>
          <div>
            <div style="font-weight:600;font-size:14px;margin-bottom:4px">${esc((state.about && (state.about.titleVi || state.about.titleEn)) || "About Us")}</div>
            <div class="hint" style="margin-bottom:4px">Khung ảnh hiện tại: <strong>PC ${esc((state.about && state.about.photoRatioPc) || "4/5")} · Mobile ${esc((state.about && state.about.photoRatioMobile) || "4/5")}</strong></div>
            <div class="hint">Vùng ảnh: <strong>${esc(photoFocalSummary((state.about && state.about.photo) || "saigon-balcony"))}</strong></div>
          </div>
          <div class="home-about-shortcut-actions" style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="home-about-focal-btn" class="btn small">✂ Cân chỉnh ảnh</button>
            <button type="button" id="home-about-edit-btn" class="btn primary small">Chỉnh hiển thị &amp; nội dung About Us →</button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <h2 class="card-title">2. Banner trích dẫn giữa trang (Chữ, Màu &amp; Canh lề)</h2>
        <div id="banner-preview-box" class="banner-preview-box">
          <span id="bp-eb" class="bp-eb"></span>
          <div id="bp-h2" class="bp-h2"></div>
          <div id="bp-p" class="bp-p"></div>
        </div>

        <div class="studio-controls" style="margin-bottom:14px">
          <div class="studio-row">
            <div class="fmt-group">
              <span class="hint" style="margin-right:6px;font-weight:700">Canh lề:</span>
              <button type="button" class="fmt-btn${hs.bannerAlign === "left" ? " active" : ""}" data-balign="left">Trái</button>
              <button type="button" class="fmt-btn${(hs.bannerAlign || "center") === "center" ? " active" : ""}" data-balign="center">Giữa</button>
              <button type="button" class="fmt-btn${hs.bannerAlign === "right" ? " active" : ""}" data-balign="right">Phải</button>
            </div>
            <div class="color-swatches">
              <span class="hint" style="font-weight:700">Nền:</span>
              ${BANNER_BGS.map(
                (col) =>
                  `<button type="button" class="swatch-btn${(hs.bannerBg || "#30392d").toLowerCase() === col ? " active" : ""}" data-bbg="${col}" style="background:${col}"></button>`,
              ).join("")}
              <input type="color" id="bs-bg" class="color-input" value="${esc(hs.bannerBg || "#30392d")}" aria-label="Màu nền Banner" />
              <span class="hint" style="font-weight:700;margin-left:6px">Chữ:</span>
              ${BANNER_TXTS.map(
                (col) =>
                  `<button type="button" class="swatch-btn${(hs.bannerTextColor || "#f8f6f0").toLowerCase() === col ? " active" : ""}" data-btxt="${col}" style="background:${col}"></button>`,
              ).join("")}
              <input type="color" id="bs-txt" class="color-input" value="${esc(hs.bannerTextColor || "#f8f6f0")}" aria-label="Màu chữ Banner" />
            </div>
          </div>

          <div class="grid-2">
            <div>
              <div class="range-row">
                <span>Tiêu đề Banner: <strong id="bs-tscale-val">${hs.bannerTitleScale || 100}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${hs.bannerTitleBold ? " active" : ""}" id="bs-tbold"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${hs.bannerTitleItalic ? " active" : ""}" id="bs-titalic"><em>I</em></button>
                </div>
              </div>
              <input type="range" id="bs-tscale" min="70" max="145" step="1" value="${hs.bannerTitleScale || 100}" />
            </div>
            <div>
              <div class="range-row">
                <span>Mô tả Banner: <strong id="bs-dscale-val">${hs.bannerDescScale || 100}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${hs.bannerDescBold ? " active" : ""}" id="bs-dbold"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${hs.bannerDescItalic ? " active" : ""}" id="bs-ditalic"><em>I</em></button>
                </div>
              </div>
              <input type="range" id="bs-dscale" min="80" max="135" step="1" value="${hs.bannerDescScale || 100}" />
            </div>
          </div>
        </div>

        <div class="stack-list">
          <div class="grid-2">
            <label class="field">
              <span>Dòng phụ Banner (EN)</span>
              <input type="text" id="hc-banner-eyebrow-en" value="${esc(hc.bannerEyebrowEn || "")}" />
            </label>
            <label class="field">
              <span>Dòng phụ Banner (VI)</span>
              <input type="text" id="hc-banner-eyebrow-vi" value="${esc(hc.bannerEyebrowVi || "")}" />
            </label>
          </div>
          <div class="grid-2">
            <label class="field">
              <span>Câu tiêu đề Banner (EN)</span>
              <input type="text" id="hc-banner-title-en" value="${esc(hc.bannerTitleEn || "")}" />
            </label>
            <label class="field">
              <span>Câu tiêu đề Banner (VI)</span>
              <input type="text" id="hc-banner-title-vi" value="${esc(hc.bannerTitleVi || "")}" />
            </label>
          </div>
          <div class="grid-2">
            ${rteFieldHtml("hc-banner-desc-en", "Mô tả Banner (EN)", hc.bannerDescEn || "")}
            ${rteFieldHtml("hc-banner-desc-vi", "Mô tả Banner (VI)", hc.bannerDescVi || "")}
          </div>
        </div>
      </div>

      <h2 id="hero-slides-section" class="card-title" style="margin:6px 0 12px">3. Slide ảnh bìa trang chủ (${list.length} tấm)</h2>
      <div class="stack-list">
        ${list
          .map((item, idx) => {
            return `
            <div class="card">
              <div class="item-toolbar">
                <span class="item-index">Slide #${idx + 1}</span>
                <div class="item-btns">
                  <button type="button" class="btn primary small" data-hero-focal="${idx}">✂ Vùng &amp; Zoom</button>
                  <button type="button" class="btn small" data-hero-swap="${idx}">Đổi ảnh</button>
                  <button type="button" class="icon-btn" data-hmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                  <button type="button" class="icon-btn" data-hmove="${idx}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
                  <button type="button" class="icon-btn danger" data-hdel="${idx}" ${list.length <= 1 ? "disabled" : ""}>×</button>
                </div>
              </div>
              <div class="hero-item">
                <div class="hero-thumb">
                  <img src="${esc(thumbUrl(item.photo))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(item.photo))}'" style="${esc(photoImgStyle(item.photo))}" alt="" />
                </div>
                <div class="stack-list">
                  <div class="grid-2">
                    <label class="field">
                      <span>Chú thích Tiếng Anh</span>
                      <input type="text" data-hen="${idx}" value="${esc(item.en || "")}" />
                    </label>
                    <label class="field">
                      <span>Chú thích Tiếng Việt</span>
                      <input type="text" data-hvi="${idx}" value="${esc(item.vi || "")}" />
                    </label>
                  </div>
                  <div class="hint">Khung hiển thị hiện tại: <strong>${esc(photoFocalSummary(item.photo))}</strong></div>
                </div>
              </div>
            </div>`;
          })
          .join("")}
      </div>`;

    function syncHeroStage() {
      const stage = $("hero-stage");
      const copy = $("hero-stage-copy");
      const scrim = $("hero-stage-scrim");
      if (!stage || !copy || !scrim) return;

      const isMobile = heroPreviewDevice === "mobile";
      const isVi = heroPreviewLang === "vi";
      stage.classList.toggle("is-mobile", isMobile);

      const ov = hs.heroOverlay != null ? Number(hs.heroOverlay) : 55;
      const ovR = ov / 55;
      const ovTop = Math.min(0.85, 0.3 * ovR).toFixed(3);
      const ovMid = ov > 65 ? Math.min(0.5, ((ov - 65) / 23) * 0.32).toFixed(3) : "0";
      const ovBot = Math.min(0.92, 0.75 * ovR).toFixed(3);
      scrim.style.background = `linear-gradient(180deg, rgba(13,19,13,${ovTop}) 0%, rgba(13,19,13,${ovMid}) 34%, rgba(13,19,13,${ovBot}) 100%)`;

      let px = Number(hs.heroX);
      let py = Number(hs.heroY);
      if (hs.heroPosMode !== "free") {
        const a = ANCHORS.find((it) => it.id === (hs.heroAnchor || "bottom-left")) || ANCHORS[6];
        px = a.x;
        py = a.y;
      } else {
        px = Number.isFinite(px) ? Math.max(2, Math.min(98, px)) : 10;
        py = Number.isFinite(py) ? Math.max(8, Math.min(94, py)) : 82;
      }

      let activeX = px;
      let activeY = py;
      let activeAlign = hs.heroAlign || "left";
      if (isMobile) {
        if (hs.heroMobilePosMode === "custom") {
          activeX = Number.isFinite(Number(hs.heroMobileX)) ? Math.max(4, Math.min(96, Number(hs.heroMobileX))) : 50;
          activeY = Number.isFinite(Number(hs.heroMobileY)) ? Math.max(10, Math.min(94, Number(hs.heroMobileY))) : 82;
          $("hero-stage-pos-badge").textContent = `Mobile riêng: X ${Math.round(activeX)}% · Y ${Math.round(activeY)}%`;
        } else {
          $("hero-stage-pos-badge").textContent = `Mobile theo PC: X ${Math.round(activeX)}% · Y ${Math.round(activeY)}% (kéo để chỉnh riêng)`;
        }
        if (["left", "center", "right"].includes(hs.heroMobileAlign)) {
          activeAlign = hs.heroMobileAlign;
        }
      } else if (hs.heroPosMode !== "free") {
        const a = ANCHORS.find((it) => it.id === (hs.heroAnchor || "bottom-left")) || ANCHORS[6];
        $("hero-stage-pos-badge").textContent = `PC: ${a.label} (X ${Math.round(activeX)}% · Y ${Math.round(activeY)}%)`;
      } else {
        $("hero-stage-pos-badge").textContent = `PC tự do: X ${Math.round(activeX)}% · Y ${Math.round(activeY)}%`;
      }

      const maxW = Math.max(40, Math.min(96, Number(hs.heroMaxWidth) || 64));
      const anyNoWrap = !isMobile && Boolean(hs.heroEyebrowNoWrap || hs.heroTitleNoWrap || hs.heroDescNoWrap);
      copy.style.left = `${activeX}%`;
      copy.style.top = `${activeY}%`;
      copy.style.transform = `translate(-${activeX}%, -${activeY}%)`;
      copy.style.textAlign = activeAlign;
      copy.style.color = hs.heroTextColor || "#ffffff";
      copy.style.maxWidth = isMobile ? "92%" : anyNoWrap ? "96%" : `${maxW}%`;
      copy.style.width = anyNoWrap ? "max-content" : "";

      const ebText = isVi ? hc.heroEyebrowVi ?? "" : hc.heroEyebrowEn ?? "";
      const titleText = isVi ? hc.heroTitleVi ?? "" : hc.heroTitleEn ?? "";
      const descHtml = isVi ? hc.heroDescVi ?? "" : hc.heroDescEn ?? "";

      const ebEl = $("hero-stage-eb");
      ebEl.innerHTML = esc(ebText).replace(/\r?\n/g, "<br>");
      ebEl.style.display = ebText.trim() ? "inline-block" : "none";
      const baseEbPx = isMobile ? 7.5 : 9;
      const ebScale = Math.max(60, Math.min(200, Number(hs.heroEyebrowScale) || 100)) / 100;
      const ebTrack = (hs.heroEyebrowTracking != null ? Number(hs.heroEyebrowTracking) : 22) / 100;
      const ebOx = Math.round((Number(hs.heroEyebrowOffsetX) || 0) * (isMobile ? 0.55 : 0.45));
      const ebOy = Math.round((Number(hs.heroEyebrowOffsetY) || 0) * (isMobile ? 0.55 : 0.45));
      ebEl.style.fontSize = `${(baseEbPx * ebScale).toFixed(1)}px`;
      ebEl.style.fontWeight = hs.heroEyebrowBold ? "700" : "500";
      ebEl.style.fontStyle = hs.heroEyebrowItalic ? "italic" : "normal";
      ebEl.style.textTransform = hs.heroEyebrowUppercase === false ? "none" : "uppercase";
      ebEl.style.letterSpacing = `${ebTrack.toFixed(2)}em`;
      ebEl.style.color = hs.heroEyebrowColor || hs.heroTextColor || "#ffffff";
      ebEl.style.transform = `translate(${ebOx}px, ${ebOy}px)`;
      ebEl.classList.toggle("is-nowrap", Boolean(hs.heroEyebrowNoWrap));

      const h1El = $("hero-stage-h1");
      h1El.innerHTML = esc(titleText || (isVi ? "Cảm xúc chân thật,\nkhoảnh khắc vượt thời gian" : "HONEST LOVE, TIMELESS MOMENTS")).replace(/\r?\n/g, "<br>");
      const baseTitlePx = isMobile ? 16 : 22;
      h1El.style.fontSize = `${Math.round(baseTitlePx * ((hs.heroTitleScale || 100) / 100))}px`;
      h1El.style.fontWeight = hs.heroTitleBold ? "600" : "300";
      h1El.style.fontStyle = hs.heroTitleItalic ? "italic" : "normal";
      h1El.classList.toggle("is-nowrap", !isMobile && Boolean(hs.heroTitleNoWrap));

      const dEl = $("hero-stage-desc");
      dEl.innerHTML = sanitizeAdminHtml(descHtml);
      dEl.style.display = descHtml.trim() ? "block" : "none";
      const baseDescPx = isMobile ? 9.5 : 11;
      dEl.style.fontSize = `${Math.round(baseDescPx * ((hs.heroDescScale || 100) / 100))}px`;
      dEl.style.fontWeight = hs.heroDescBold ? "600" : "400";
      dEl.style.fontStyle = hs.heroDescItalic ? "italic" : "normal";
      dEl.classList.toggle("is-nowrap", !isMobile && Boolean(hs.heroDescNoWrap));

      // Keep controls synced
      const xSlider = $("hs-x");
      const ySlider = $("hs-y");
      if (xSlider) xSlider.value = String(Math.round(activeX));
      if (ySlider) ySlider.value = String(Math.round(activeY));
      if ($("hs-x-val")) $("hs-x-val").textContent = `${Math.round(activeX)}%`;
      if ($("hs-y-val")) $("hs-y-val").textContent = `${Math.round(activeY)}%`;
      if ($("hs-maxw-val")) $("hs-maxw-val").textContent = `${Math.round(maxW)}%`;
      if ($("hs-maxw")) $("hs-maxw").value = String(Math.round(maxW));
      if ($("hs-align-label")) $("hs-align-label").textContent = isMobile ? "Canh lề trên Mobile" : "Canh lề chữ (PC)";
      const mSyncBtn = $("hs-mobile-sync");
      if (mSyncBtn) mSyncBtn.style.display = isMobile && (hs.heroMobilePosMode === "custom" || ["left", "center", "right"].includes(hs.heroMobileAlign)) ? "" : "none";
      root.querySelectorAll("[data-halign]").forEach((b) => b.classList.toggle("active", b.dataset.halign === activeAlign));
      root.querySelectorAll("[data-anchor]").forEach((b) => {
        const act = !isMobile && hs.heroPosMode !== "free" && (hs.heroAnchor || "bottom-left") === b.dataset.anchor;
        b.classList.toggle("active", act);
      });
    }

    function syncBannerPreview() {
      const box = $("banner-preview-box");
      if (!box) return;
      box.style.background = hs.bannerBg || "#30392d";
      box.style.color = hs.bannerTextColor || "#f8f6f0";
      box.style.textAlign = hs.bannerAlign || "center";

      $("bp-eb").textContent = hc.bannerEyebrowEn || hc.bannerEyebrowVi || "";
      const h2 = $("bp-h2");
      h2.textContent = hc.bannerTitleEn || hc.bannerTitleVi || "You live it. I'll remember it.";
      h2.style.fontSize = `${Math.round(22 * ((hs.bannerTitleScale || 100) / 100))}px`;
      h2.style.fontWeight = hs.bannerTitleBold ? "600" : "300";
      h2.style.fontStyle = hs.bannerTitleItalic ? "italic" : "normal";

      const p = $("bp-p");
      p.innerHTML = sanitizeAdminHtml(hc.bannerDescEn || hc.bannerDescVi || "");
      p.style.fontSize = `${Math.round(13 * ((hs.bannerDescScale || 100) / 100))}px`;
      p.style.fontWeight = hs.bannerDescBold ? "600" : "400";
      p.style.fontStyle = hs.bannerDescItalic ? "italic" : "normal";
    }

    syncHeroStage();
    syncBannerPreview();

    // Smooth delta-based dragging directly on the visual stage (supports PC & Mobile separately)
    const stageEl = $("hero-stage");
    const copyEl = $("hero-stage-copy");
    let heroDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOrigX = 10;
    let dragOrigY = 82;

    copyEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      heroDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      if (heroPreviewDevice === "mobile") {
        if (hs.heroMobilePosMode === "custom") {
          dragOrigX = Number(hs.heroMobileX ?? 50);
          dragOrigY = Number(hs.heroMobileY ?? 82);
        } else {
          const a = ANCHORS.find((it) => it.id === (hs.heroAnchor || "bottom-left")) || ANCHORS[6];
          dragOrigX = hs.heroPosMode === "free" ? Number(hs.heroX ?? 10) : a.x;
          dragOrigY = hs.heroPosMode === "free" ? Number(hs.heroY ?? 82) : a.y;
        }
      } else {
        const a = ANCHORS.find((it) => it.id === (hs.heroAnchor || "bottom-left")) || ANCHORS[6];
        dragOrigX = hs.heroPosMode === "free" ? Number(hs.heroX ?? 10) : a.x;
        dragOrigY = hs.heroPosMode === "free" ? Number(hs.heroY ?? 82) : a.y;
      }
      copyEl.classList.add("is-dragging");
      try {
        copyEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    });
    copyEl.addEventListener("pointermove", (e) => {
      if (!heroDragging) return;
      e.preventDefault();
      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dxPct = ((e.clientX - dragStartX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragStartY) / rect.height) * 100;
      if (heroPreviewDevice === "mobile") {
        hs.heroMobilePosMode = "custom";
        hs.heroMobileX = Math.max(4, Math.min(96, Math.round(dragOrigX + dxPct)));
        hs.heroMobileY = Math.max(10, Math.min(94, Math.round(dragOrigY + dyPct)));
      } else {
        hs.heroPosMode = "free";
        hs.heroX = Math.max(2, Math.min(98, Math.round(dragOrigX + dxPct)));
        hs.heroY = Math.max(8, Math.min(94, Math.round(dragOrigY + dyPct)));
      }
      markDirty(true);
      syncHeroStage();
    });
    const endHeroDrag = () => {
      heroDragging = false;
      copyEl.classList.remove("is-dragging");
    };
    copyEl.addEventListener("pointerup", endHeroDrag);
    copyEl.addEventListener("pointercancel", endHeroDrag);

    // PC / Mobile & EN / VI preview switches
    root.querySelectorAll("[data-hdev]").forEach((btn) => {
      btn.onclick = () => {
        heroPreviewDevice = btn.dataset.hdev === "mobile" ? "mobile" : "pc";
        root.querySelectorAll("[data-hdev]").forEach((b) => b.classList.toggle("active", b.dataset.hdev === heroPreviewDevice));
        const currentKey = (list[heroPreviewIdx] && list[heroPreviewIdx].photo) || activeSlidePhotoKey;
        const stageImg = $("hero-stage-img");
        if (stageImg) {
          stageImg.setAttribute("style", photoImgStyle(currentKey, heroPreviewDevice === "mobile" ? "mobile" : "desktop"));
        }
        syncHeroStage();
      };
    });
    root.querySelectorAll("[data-hlang]").forEach((btn) => {
      btn.onclick = () => {
        heroPreviewLang = btn.dataset.hlang === "vi" ? "vi" : "en";
        root.querySelectorAll("[data-hlang]").forEach((b) => b.classList.toggle("active", b.dataset.hlang === heroPreviewLang));
        syncHeroStage();
      };
    });

    function setHeroPreviewSlide(nextIdx) {
      if (!list.length) return;
      heroPreviewIdx = ((nextIdx % list.length) + list.length) % list.length;
      const item = list[heroPreviewIdx];
      const key = (item && item.photo) || activeSlidePhotoKey;
      const stageImg = $("hero-stage-img");
      if (stageImg) {
        stageImg.onerror = () => {
          stageImg.onerror = null;
          stageImg.src = fallbackThumbUrl(key);
        };
        stageImg.src = thumbUrl(key);
        stageImg.setAttribute("style", photoImgStyle(key, heroPreviewDevice === "mobile" ? "mobile" : "desktop"));
      }
      const focalBtn = $("hero-stage-focal-btn");
      if (focalBtn) {
        focalBtn.textContent = `✂ Chỉnh vùng hiển thị ảnh bìa #${heroPreviewIdx + 1}`;
      }
      const thumbsWrap = $("hero-stage-thumbs");
      root.querySelectorAll("[data-stage-slide]").forEach((btn) => {
        const isAct = Number(btn.dataset.stageSlide) === heroPreviewIdx;
        btn.classList.toggle("active", isAct);
        if (isAct && thumbsWrap) {
          const targetLeft = btn.offsetLeft - thumbsWrap.clientWidth / 2 + btn.clientWidth / 2;
          thumbsWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
        }
      });
    }

    const initThumbsWrap = $("hero-stage-thumbs");
    const initActiveThumb = initThumbsWrap && initThumbsWrap.querySelector(".hero-stage-thumb.active");
    if (initThumbsWrap && initActiveThumb && heroPreviewIdx > 0) {
      initThumbsWrap.scrollLeft = Math.max(
        0,
        initActiveThumb.offsetLeft - initThumbsWrap.clientWidth / 2 + initActiveThumb.clientWidth / 2,
      );
    }

    root.querySelectorAll("[data-stage-slide]").forEach((btn) => {
      btn.onclick = () => setHeroPreviewSlide(Number(btn.dataset.stageSlide));
    });
    const stagePrev = $("hero-stage-prev");
    if (stagePrev) stagePrev.onclick = () => setHeroPreviewSlide(heroPreviewIdx - 1);
    const stageNext = $("hero-stage-next");
    if (stageNext) stageNext.onclick = () => setHeroPreviewSlide(heroPreviewIdx + 1);

    $("hero-stage-focal-btn").onclick = () => {
      const currentKey = (list[heroPreviewIdx] && list[heroPreviewIdx].photo) || activeSlidePhotoKey;
      openFocalEditor(currentKey, `Chỉnh vùng hiển thị & Zoom cho Ảnh bìa #${heroPreviewIdx + 1} (PC & Mobile)`);
    };

    const jumpListBtn = $("hero-jump-list-btn");
    if (jumpListBtn) {
      jumpListBtn.onclick = () => {
        const sec = $("hero-slides-section");
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    }

    root.querySelectorAll("[data-anchor]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.anchor;
        const a = ANCHORS.find((it) => it.id === id);
        const autoAlign = id.endsWith("-left") ? "left" : id.endsWith("-right") ? "right" : "center";
        if (heroPreviewDevice === "mobile") {
          hs.heroMobilePosMode = "custom";
          if (a) {
            hs.heroMobileX = a.x;
            hs.heroMobileY = a.y;
          }
          hs.heroMobileAlign = autoAlign;
        } else {
          hs.heroPosMode = "grid";
          hs.heroAnchor = id;
          if (a) {
            hs.heroX = a.x;
            hs.heroY = a.y;
          }
          hs.heroAlign = autoAlign;
        }
        markDirty(true);
        syncHeroStage();
      };
    });

    root.querySelectorAll("[data-halign]").forEach((btn) => {
      btn.onclick = () => {
        if (heroPreviewDevice === "mobile") {
          hs.heroMobileAlign = btn.dataset.halign;
        } else {
          hs.heroAlign = btn.dataset.halign;
        }
        markDirty(true);
        syncHeroStage();
      };
    });

    const mSyncBtn = $("hs-mobile-sync");
    if (mSyncBtn) {
      mSyncBtn.onclick = () => {
        hs.heroMobilePosMode = "auto";
        hs.heroMobileAlign = "auto";
        markDirty(true);
        syncHeroStage();
        showToast("Đã đồng bộ vị trí Mobile theo PC!");
      };
    }

    $("hs-x").oninput = () => {
      const val = Number($("hs-x").value);
      if (heroPreviewDevice === "mobile") {
        hs.heroMobilePosMode = "custom";
        hs.heroMobileX = Math.max(4, Math.min(96, val));
        if (!Number.isFinite(Number(hs.heroMobileY))) hs.heroMobileY = Number(hs.heroY ?? 82);
      } else {
        hs.heroPosMode = "free";
        hs.heroX = Math.max(2, Math.min(98, val));
      }
      markDirty(true);
      syncHeroStage();
    };

    $("hs-y").oninput = () => {
      const val = Number($("hs-y").value);
      if (heroPreviewDevice === "mobile") {
        hs.heroMobilePosMode = "custom";
        hs.heroMobileY = Math.max(10, Math.min(94, val));
        if (!Number.isFinite(Number(hs.heroMobileX))) hs.heroMobileX = Number(hs.heroX ?? 50);
      } else {
        hs.heroPosMode = "free";
        hs.heroY = Math.max(8, Math.min(94, val));
      }
      markDirty(true);
      syncHeroStage();
    };

    $("hs-maxw").oninput = () => {
      hs.heroMaxWidth = Number($("hs-maxw").value);
      markDirty(true);
      syncHeroStage();
    };
    root.querySelectorAll("[data-hmaxw]").forEach((btn) => {
      btn.onclick = () => {
        hs.heroMaxWidth = Number(btn.dataset.hmaxw);
        markDirty(true);
        syncHeroStage();
      };
    });

    $("hs-eb-scale").oninput = () => {
      hs.heroEyebrowScale = Number($("hs-eb-scale").value);
      $("hs-eb-scale-val").textContent = `${hs.heroEyebrowScale}%`;
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-bold").onclick = () => {
      hs.heroEyebrowBold = !hs.heroEyebrowBold;
      $("hs-eb-bold").classList.toggle("active", hs.heroEyebrowBold);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-italic").onclick = () => {
      hs.heroEyebrowItalic = !hs.heroEyebrowItalic;
      $("hs-eb-italic").classList.toggle("active", hs.heroEyebrowItalic);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-upper").onclick = () => {
      hs.heroEyebrowUppercase = hs.heroEyebrowUppercase === false;
      $("hs-eb-upper").classList.toggle("active", hs.heroEyebrowUppercase !== false);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-nowrap").onclick = () => {
      hs.heroEyebrowNoWrap = !hs.heroEyebrowNoWrap;
      $("hs-eb-nowrap").classList.toggle("active", hs.heroEyebrowNoWrap);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-track").oninput = () => {
      hs.heroEyebrowTracking = Number($("hs-eb-track").value);
      $("hs-eb-track-val").textContent = `${(hs.heroEyebrowTracking / 100).toFixed(2)}em`;
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-ox").oninput = () => {
      hs.heroEyebrowOffsetX = Number($("hs-eb-ox").value);
      $("hs-eb-ox-val").textContent = `${Math.round(hs.heroEyebrowOffsetX)}px`;
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-oy").oninput = () => {
      hs.heroEyebrowOffsetY = Number($("hs-eb-oy").value);
      $("hs-eb-oy-val").textContent = `${Math.round(hs.heroEyebrowOffsetY)}px`;
      markDirty(true);
      syncHeroStage();
    };
    const setHeroEyebrowColor = (col) => {
      hs.heroEyebrowColor = col || "";
      $("hs-eb-color").value = col || hs.heroTextColor || "#ffffff";
      $("hs-eb-color-auto").classList.toggle("active", !hs.heroEyebrowColor);
      root.querySelectorAll("[data-hebcolor]").forEach((b) => {
        b.classList.toggle("active", Boolean(hs.heroEyebrowColor) && b.dataset.hebcolor === hs.heroEyebrowColor.toLowerCase());
      });
      markDirty(true);
      syncHeroStage();
    };
    $("hs-eb-color-auto").onclick = () => setHeroEyebrowColor("");
    root.querySelectorAll("[data-hebcolor]").forEach((btn) => {
      btn.onclick = () => setHeroEyebrowColor(btn.dataset.hebcolor);
    });
    $("hs-eb-color").oninput = () => setHeroEyebrowColor($("hs-eb-color").value);
    $("hs-eb-reset").onclick = () => {
      Object.assign(hs, {
        heroEyebrowScale: 100,
        heroEyebrowBold: false,
        heroEyebrowItalic: false,
        heroEyebrowUppercase: true,
        heroEyebrowNoWrap: false,
        heroEyebrowTracking: 22,
        heroEyebrowOffsetX: 0,
        heroEyebrowOffsetY: 0,
        heroEyebrowColor: "",
      });
      markDirty(true);
      render();
      showToast("Đã đặt lại riêng Dòng phụ về mặc định!");
    };

    $("hs-tscale").oninput = () => {
      hs.heroTitleScale = Number($("hs-tscale").value);
      $("hs-tscale-val").textContent = `${hs.heroTitleScale}%`;
      markDirty(true);
      syncHeroStage();
    };
    $("hs-tbold").onclick = () => {
      hs.heroTitleBold = !hs.heroTitleBold;
      $("hs-tbold").classList.toggle("active", hs.heroTitleBold);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-titalic").onclick = () => {
      hs.heroTitleItalic = !hs.heroTitleItalic;
      $("hs-titalic").classList.toggle("active", hs.heroTitleItalic);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-tnowrap").onclick = () => {
      hs.heroTitleNoWrap = !hs.heroTitleNoWrap;
      $("hs-tnowrap").classList.toggle("active", hs.heroTitleNoWrap);
      markDirty(true);
      syncHeroStage();
    };

    $("hs-dscale").oninput = () => {
      hs.heroDescScale = Number($("hs-dscale").value);
      $("hs-dscale-val").textContent = `${hs.heroDescScale}%`;
      markDirty(true);
      syncHeroStage();
    };
    $("hs-dbold").onclick = () => {
      hs.heroDescBold = !hs.heroDescBold;
      $("hs-dbold").classList.toggle("active", hs.heroDescBold);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-ditalic").onclick = () => {
      hs.heroDescItalic = !hs.heroDescItalic;
      $("hs-ditalic").classList.toggle("active", hs.heroDescItalic);
      markDirty(true);
      syncHeroStage();
    };
    $("hs-dnowrap").onclick = () => {
      hs.heroDescNoWrap = !hs.heroDescNoWrap;
      $("hs-dnowrap").classList.toggle("active", hs.heroDescNoWrap);
      markDirty(true);
      syncHeroStage();
    };

    $("hs-ov").oninput = () => {
      hs.heroOverlay = Number($("hs-ov").value);
      $("hs-ov-val").textContent = `${hs.heroOverlay}%`;
      markDirty(true);
      syncHeroStage();
    };

    const setHeroColor = (col) => {
      hs.heroTextColor = col;
      $("hs-color").value = col;
      if (!hs.heroEyebrowColor && $("hs-eb-color")) $("hs-eb-color").value = col;
      root.querySelectorAll("[data-hcolor]").forEach((b) => b.classList.toggle("active", b.dataset.hcolor === col.toLowerCase()));
      markDirty(true);
      syncHeroStage();
    };
    root.querySelectorAll("[data-hcolor]").forEach((btn) => {
      btn.onclick = () => setHeroColor(btn.dataset.hcolor);
    });
    $("hs-color").oninput = () => setHeroColor($("hs-color").value);

    $("hs-reset-hero").onclick = () => {
      Object.assign(hs, {
        heroPosMode: "grid",
        heroAnchor: "bottom-left",
        heroX: 10,
        heroY: 82,
        heroAlign: "left",
        heroMaxWidth: 64,
        heroMobilePosMode: "auto",
        heroMobileX: 50,
        heroMobileY: 82,
        heroMobileAlign: "auto",
        heroEyebrowScale: 100,
        heroEyebrowBold: false,
        heroEyebrowItalic: false,
        heroEyebrowUppercase: true,
        heroEyebrowNoWrap: false,
        heroEyebrowTracking: 22,
        heroEyebrowOffsetX: 0,
        heroEyebrowOffsetY: 0,
        heroEyebrowColor: "",
        heroTitleScale: 100,
        heroTitleBold: false,
        heroTitleItalic: false,
        heroTitleNoWrap: false,
        heroDescScale: 100,
        heroDescBold: false,
        heroDescItalic: false,
        heroDescNoWrap: false,
        heroTextColor: "#ffffff",
        heroOverlay: 55,
      });
      markDirty(true);
      render();
      showToast("Đã đặt lại kiểu chữ & vị trí Ảnh bìa về mặc định!");
    };

    // Banner styling controls
    root.querySelectorAll("[data-balign]").forEach((btn) => {
      btn.onclick = () => {
        hs.bannerAlign = btn.dataset.balign;
        root.querySelectorAll("[data-balign]").forEach((b) => b.classList.toggle("active", b.dataset.balign === hs.bannerAlign));
        markDirty(true);
        syncBannerPreview();
      };
    });
    const setBannerBg = (col) => {
      hs.bannerBg = col;
      $("bs-bg").value = col;
      root.querySelectorAll("[data-bbg]").forEach((b) => b.classList.toggle("active", b.dataset.bbg === col.toLowerCase()));
      markDirty(true);
      syncBannerPreview();
    };
    root.querySelectorAll("[data-bbg]").forEach((btn) => {
      btn.onclick = () => setBannerBg(btn.dataset.bbg);
    });
    $("bs-bg").oninput = () => setBannerBg($("bs-bg").value);

    const setBannerTxt = (col) => {
      hs.bannerTextColor = col;
      $("bs-txt").value = col;
      root.querySelectorAll("[data-btxt]").forEach((b) => b.classList.toggle("active", b.dataset.btxt === col.toLowerCase()));
      markDirty(true);
      syncBannerPreview();
    };
    root.querySelectorAll("[data-btxt]").forEach((btn) => {
      btn.onclick = () => setBannerTxt(btn.dataset.btxt);
    });
    $("bs-txt").oninput = () => setBannerTxt($("bs-txt").value);

    $("bs-tscale").oninput = () => {
      hs.bannerTitleScale = Number($("bs-tscale").value);
      $("bs-tscale-val").textContent = `${hs.bannerTitleScale}%`;
      markDirty(true);
      syncBannerPreview();
    };
    $("bs-tbold").onclick = () => {
      hs.bannerTitleBold = !hs.bannerTitleBold;
      $("bs-tbold").classList.toggle("active", hs.bannerTitleBold);
      markDirty(true);
      syncBannerPreview();
    };
    $("bs-titalic").onclick = () => {
      hs.bannerTitleItalic = !hs.bannerTitleItalic;
      $("bs-titalic").classList.toggle("active", hs.bannerTitleItalic);
      markDirty(true);
      syncBannerPreview();
    };
    $("bs-dscale").oninput = () => {
      hs.bannerDescScale = Number($("bs-dscale").value);
      $("bs-dscale-val").textContent = `${hs.bannerDescScale}%`;
      markDirty(true);
      syncBannerPreview();
    };
    $("bs-dbold").onclick = () => {
      hs.bannerDescBold = !hs.bannerDescBold;
      $("bs-dbold").classList.toggle("active", hs.bannerDescBold);
      markDirty(true);
      syncBannerPreview();
    };
    $("bs-ditalic").onclick = () => {
      hs.bannerDescItalic = !hs.bannerDescItalic;
      $("bs-ditalic").classList.toggle("active", hs.bannerDescItalic);
      markDirty(true);
      syncBannerPreview();
    };

    const bindHc = (id, key, onLive) => {
      $(id).oninput = () => {
        hc[key] = $(id).value;
        markDirty(true);
        if (onLive) onLive();
      };
    };
    bindHc("hc-hero-eyebrow-en", "heroEyebrowEn", syncHeroStage);
    bindHc("hc-hero-eyebrow-vi", "heroEyebrowVi", syncHeroStage);
    bindHc("hc-hero-title-en", "heroTitleEn", syncHeroStage);
    bindHc("hc-hero-title-vi", "heroTitleVi", syncHeroStage);
    bindRte("hc-hero-desc-en", (html) => {
      hc.heroDescEn = html;
      syncHeroStage();
    });
    bindRte("hc-hero-desc-vi", (html) => {
      hc.heroDescVi = html;
      syncHeroStage();
    });

    bindHc("hc-banner-eyebrow-en", "bannerEyebrowEn", syncBannerPreview);
    bindHc("hc-banner-eyebrow-vi", "bannerEyebrowVi", syncBannerPreview);
    bindHc("hc-banner-title-en", "bannerTitleEn", syncBannerPreview);
    bindHc("hc-banner-title-vi", "bannerTitleVi", syncBannerPreview);
    bindRte("hc-banner-desc-en", (html) => {
      hc.bannerDescEn = html;
      syncBannerPreview();
    });
    bindRte("hc-banner-desc-vi", (html) => {
      hc.bannerDescVi = html;
      syncBannerPreview();
    });

    $("hero-upload-input").onchange = async (e) => {
      await runBatchPhotoUpload(
        e.target.files,
        "sinx-vietnam-wedding-hero",
        (photoId) => {
          state.featuredPhotos.push({
            photo: photoId,
            en: "",
            vi: "",
          });
          heroPreviewIdx = state.featuredPhotos.length - 1;
        },
        {
          altEn: "Vietnam Documentary Wedding & Couple Photography Saigon",
          altVi: "Chụp ảnh phóng sự cưới & cặp đôi tại Sài Gòn, Việt Nam",
        },
      );
      e.target.value = "";
    };

    $("hero-pick-btn").onclick = () => {
      openPhotoPicker((photoKey) => {
        state.featuredPhotos.push({
          photo: photoKey,
          en: "",
          vi: "",
        });
        heroPreviewIdx = state.featuredPhotos.length - 1;
        markDirty(true);
        render();
      });
    };

    root.querySelectorAll("[data-hero-focal]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.heroFocal);
        heroPreviewIdx = i;
        openFocalEditor(list[i].photo, `Chỉnh vùng hiển thị & Zoom cho Slide ảnh bìa #${i + 1}`);
      };
    });

    root.querySelectorAll("[data-hero-swap]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.heroSwap);
        openPhotoPicker((photoKey) => {
          state.featuredPhotos[i].photo = photoKey;
          markDirty(true);
          render();
        });
      };
    });

    root.querySelectorAll("[data-hmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.hmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-hdel]").forEach((btn) => {
      btn.onclick = () => {
        if (list.length <= 1) return;
        list.splice(Number(btn.dataset.hdel), 1);
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-hen]").forEach((inp) => {
      inp.oninput = () => {
        list[Number(inp.dataset.hen)].en = inp.value;
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-hvi]").forEach((inp) => {
      inp.oninput = () => {
        list[Number(inp.dataset.hvi)].vi = inp.value;
        markDirty(true);
      };
    });

    if ($("home-about-focal-btn")) {
      $("home-about-focal-btn").onclick = () => {
        const ab = state.about || {};
        const key = ab.photo || "saigon-balcony";
        openFocalEditor(
          key,
          "Chỉnh vùng hiển thị & Zoom ảnh About Us trên Trang chủ & Trang About Us",
          () => render(),
          getAboutFocalFrameOpts(ab, key),
        );
      };
    }

    if ($("home-about-edit-btn")) {
      $("home-about-edit-btn").onclick = () => {
        activeTab = "about";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
  }

  /* --- 3. ABOUT US --- */

  let aboutPreviewDevice = "desktop";
  let aboutPreviewContext = "home";
  let aboutPreviewLang = "vi";

  function renderAboutTab(root) {
    const a = state.about || {};
    state.about = a;
    if (!Array.isArray(a.pillars)) {
      a.pillars = clone((DEFAULT_CFG.about && DEFAULT_CFG.about.pillars) || []);
    }
    const aboutPhoto = a.photo || "saigon-balcony";
    const ratioPc = a.photoRatioPc || "4/5";
    const ratioMobile = a.photoRatioMobile || "4/5";
    const photoSide = a.homePhotoSide === "right" ? "right" : "left";
    const align = ["left", "center", "right"].includes(a.textAlign) ? a.textAlign : "left";
    const titleScale = Number(a.titleScale) || 100;
    const bodyScale = Number(a.bodyScale) || 100;
    const showOnHome = a.showOnHome !== false;
    const homeShowBody1 = a.homeShowBody1 !== false;
    const homeShowBody2 = a.homeShowBody2 !== false;
    const homeShowQuotes = a.homeShowQuotes === true;
    const showPillars = a.showPillars !== false;

    const ratioSelectOpts = (selected) =>
      ABOUT_RATIO_OPTIONS.map(
        (opt) => `<option value="${opt.id}"${selected === opt.id ? " selected" : ""}>${esc(opt.label)}</option>`,
      ).join("");

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>About Us (Trang chủ &amp; Trang /about-us/)</h1>
          <p>Chỉnh bố cục hiển thị trên Trang chủ, tỷ lệ khung ảnh &amp; vùng cắt riêng cho PC/Mobile, nội dung giới thiệu và phần 3 cột giá trị cuối trang About Us.</p>
        </div>
        <div class="panel-actions">
          <a href="/about-us/" target="_blank" rel="noopener" class="btn ghost small">Xem trang /about-us/ ↗</a>
        </div>
      </div>

      <div class="card">
        <div class="item-toolbar" style="margin-bottom:14px">
          <h2 class="card-title" style="margin:0">1. Hiển thị trên Trang chủ, Khung ảnh &amp; Kiểu chữ (Xem trước trực tiếp)</h2>
          <button type="button" id="ab-reset-style" class="btn small">Đặt lại kiểu mặc định</button>
        </div>

        <div class="about-studio-grid">
          <div>
            <div class="about-stage-bar">
              <div class="segmented" role="tablist" aria-label="Thiết bị xem trước">
                <button type="button" class="seg-btn${aboutPreviewDevice === "desktop" ? " active" : ""}" data-ab-dev="desktop">Xem trước PC</button>
                <button type="button" class="seg-btn${aboutPreviewDevice === "mobile" ? " active" : ""}" data-ab-dev="mobile">Xem trước Mobile</button>
              </div>
              <div class="segmented" role="tablist" aria-label="Ngữ cảnh xem trước">
                <button type="button" class="seg-btn${aboutPreviewContext === "home" ? " active" : ""}" data-ab-ctx="home">Trang chủ</button>
                <button type="button" class="seg-btn${aboutPreviewContext === "page" ? " active" : ""}" data-ab-ctx="page">Trang About Us</button>
              </div>
              <div class="segmented" role="tablist" aria-label="Ngôn ngữ xem trước">
                <button type="button" class="seg-btn${aboutPreviewLang === "vi" ? " active" : ""}" data-ab-lang="vi">VI</button>
                <button type="button" class="seg-btn${aboutPreviewLang === "en" ? " active" : ""}" data-ab-lang="en">EN</button>
              </div>
            </div>

            <div id="ab-stage-shell" class="about-stage-shell">
              <div id="ab-stage-hidden-note" class="about-stage-hidden-note" hidden>
                Mục About Us hiện đang TẮT trên Trang chủ (vẫn hiển thị bình thường ở trang /about-us/).
              </div>
              <div id="ab-stage" class="about-stage">
                <div id="ab-stage-photo" class="about-stage-photo">
                  <img id="ab-stage-img" src="${esc(thumbUrl(aboutPhoto))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(aboutPhoto))}'" alt="About Us" />
                </div>
                <div id="ab-stage-copy" class="about-stage-copy">
                  <span id="ab-stage-eb" class="about-stage-eyebrow"></span>
                  <div id="ab-stage-title" class="about-stage-title"></div>
                  <div id="ab-stage-b1" class="about-stage-body"></div>
                  <div id="ab-stage-b2" class="about-stage-body muted"></div>
                  <div id="ab-stage-quotes"></div>
                  <div id="ab-stage-btns" class="about-stage-btns"></div>
                </div>
              </div>
            </div>

            <div class="preview-actions">
              <button type="button" id="about-focal" class="btn primary small">✂ Cân chỉnh vùng &amp; Zoom ảnh (PC / Mobile)</button>
              <label class="btn small file-btn">
                + Tải ảnh mới
                <input type="file" id="about-upload" accept="image/*" hidden />
              </label>
              <button type="button" id="about-pick" class="btn small">Chọn từ kho</button>
              <span class="hint" id="ab-focal-summary" style="flex-basis:100%">Vùng ảnh hiện tại: <strong>${esc(photoFocalSummary(aboutPhoto))}</strong></span>
            </div>
          </div>

          <div class="studio-controls">
            <div class="check-stack">
              <label class="check-field">
                <input type="checkbox" id="ab-show-home"${showOnHome ? " checked" : ""} />
                <span>Hiện mục About Us trên Trang chủ</span>
              </label>
              <label class="check-field">
                <input type="checkbox" id="ab-home-b1"${homeShowBody1 ? " checked" : ""} />
                <span>Hiện đoạn giới thiệu 1 trên Trang chủ</span>
              </label>
              <label class="check-field">
                <input type="checkbox" id="ab-home-b2"${homeShowBody2 ? " checked" : ""} />
                <span>Hiện đoạn giới thiệu 2 trên Trang chủ</span>
              </label>
              <label class="check-field">
                <input type="checkbox" id="ab-home-quotes"${homeShowQuotes ? " checked" : ""} />
                <span>Hiện thêm 2 đoạn Triết lý trên Trang chủ</span>
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Tỷ lệ khung ảnh trên PC</span>
                <select id="ab-ratio-pc">${ratioSelectOpts(ratioPc)}</select>
              </label>
              <label class="field">
                <span>Tỷ lệ khung ảnh trên Mobile</span>
                <select id="ab-ratio-mobile">${ratioSelectOpts(ratioMobile)}</select>
              </label>
            </div>

            <div class="studio-row">
              <div>
                <div class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Vị trí ảnh trên PC</div>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${photoSide === "left" ? " active" : ""}" data-ab-side="left">Ảnh bên trái</button>
                  <button type="button" class="fmt-btn${photoSide === "right" ? " active" : ""}" data-ab-side="right">Ảnh bên phải</button>
                </div>
              </div>

              <div>
                <div class="hint" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Canh lề chữ</div>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${align === "left" ? " active" : ""}" data-ab-align="left">Trái</button>
                  <button type="button" class="fmt-btn${align === "center" ? " active" : ""}" data-ab-align="center">Giữa</button>
                  <button type="button" class="fmt-btn${align === "right" ? " active" : ""}" data-ab-align="right">Phải</button>
                </div>
              </div>
            </div>

            <div>
              <div class="range-row">
                <span>Cỡ chữ tiêu đề: <strong id="ab-tscale-val">${titleScale}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${a.titleBold ? " active" : ""}" id="ab-tbold" title="In đậm tiêu đề"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${a.titleItalic ? " active" : ""}" id="ab-titalic" title="In nghiêng tiêu đề"><em>I</em></button>
                </div>
              </div>
              <input type="range" id="ab-tscale" min="70" max="140" step="1" value="${titleScale}" />
            </div>

            <div>
              <div class="range-row">
                <span>Cỡ chữ nội dung: <strong id="ab-bscale-val">${bodyScale}%</strong></span>
                <div class="fmt-group">
                  <button type="button" class="fmt-btn${a.bodyBold ? " active" : ""}" id="ab-bbold" title="In đậm nội dung"><strong>B</strong></button>
                  <button type="button" class="fmt-btn${a.bodyItalic ? " active" : ""}" id="ab-bitalic" title="In nghiêng nội dung"><em>I</em></button>
                </div>
              </div>
              <input type="range" id="ab-bscale" min="80" max="130" step="1" value="${bodyScale}" />
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">2. Nội dung Giới thiệu, Triết lý &amp; Nút bấm (Song ngữ EN / VI)</h2>
        <div class="stack-list">
          <div class="grid-2">
            <label class="field">
              <span>Dòng phụ nhỏ trên Trang chủ (EN)</span>
              <input type="text" id="ab-eb-home-en" value="${esc(a.eyebrowHomeEn !== undefined ? a.eyebrowHomeEn : "BEHIND THE LENS")}" />
            </label>
            <label class="field">
              <span>Dòng phụ nhỏ trên Trang chủ (VI)</span>
              <input type="text" id="ab-eb-home-vi" value="${esc(a.eyebrowHomeVi !== undefined ? a.eyebrowHomeVi : "SAU ỐNG KÍNH")}" />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Dòng phụ nhỏ trên trang /about-us/ (EN)</span>
              <input type="text" id="ab-eb-page-en" value="${esc(a.eyebrowPageEn !== undefined ? a.eyebrowPageEn : "ABOUT US · BEHIND THE LENS")}" />
            </label>
            <label class="field">
              <span>Dòng phụ nhỏ trên trang /about-us/ (VI)</span>
              <input type="text" id="ab-eb-page-vi" value="${esc(a.eyebrowPageVi !== undefined ? a.eyebrowPageVi : "VỀ CHÚNG TÔI · SAU ỐNG KÍNH")}" />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Tiêu đề chính (Tiếng Anh)</span>
              <input type="text" id="ab-title-en" value="${esc(a.titleEn || "")}" />
            </label>
            <label class="field">
              <span>Tiêu đề chính (Tiếng Việt)</span>
              <input type="text" id="ab-title-vi" value="${esc(a.titleVi || "")}" />
            </label>
          </div>

          <div class="grid-2">
            ${rteFieldHtml("ab-b1-en", "Đoạn giới thiệu 1 (EN)", a.body1En || "", { full: true })}
            ${rteFieldHtml("ab-b1-vi", "Đoạn giới thiệu 1 (VI)", a.body1Vi || "", { full: true })}
          </div>

          <div class="grid-2">
            ${rteFieldHtml("ab-b2-en", "Đoạn giới thiệu 2 (EN)", a.body2En || "", { full: true })}
            ${rteFieldHtml("ab-b2-vi", "Đoạn giới thiệu 2 (VI)", a.body2Vi || "", { full: true })}
          </div>

          <div class="grid-2">
            ${rteFieldHtml("ab-q1-en", "Triết lý 1 — Phóng sự & Điện ảnh (EN)", a.quote1En || "", { full: true })}
            ${rteFieldHtml("ab-q1-vi", "Triết lý 1 — Phóng sự & Điện ảnh (VI)", a.quote1Vi || "", { full: true })}
          </div>

          <div class="grid-2">
            ${rteFieldHtml("ab-q2-en", "Triết lý 2 — Cinema on your wedding day (EN)", a.quote2En || "", { full: true })}
            ${rteFieldHtml("ab-q2-vi", "Triết lý 2 — Cinema on your wedding day (VI)", a.quote2Vi || "", { full: true })}
          </div>

          <div class="sub-heading">Nhãn các nút bấm (để trống cả EN &amp; VI nếu muốn ẩn nút)</div>
          <div class="grid-2">
            <label class="field">
              <span>Nút chính → Liên hệ (EN)</span>
              <input type="text" id="ab-cta1-en" value="${esc(a.ctaPrimaryEn !== undefined ? a.ctaPrimaryEn : "Let's get to know each other")}" />
            </label>
            <label class="field">
              <span>Nút chính → Liên hệ (VI)</span>
              <input type="text" id="ab-cta1-vi" value="${esc(a.ctaPrimaryVi !== undefined ? a.ctaPrimaryVi : "Cùng trò chuyện")}" />
            </label>
          </div>
          <div class="grid-2">
            <label class="field">
              <span>Nút phụ trên Trang chủ → About Us (EN)</span>
              <input type="text" id="ab-cta2-home-en" value="${esc(a.ctaHomeSecondaryEn !== undefined ? a.ctaHomeSecondaryEn : "Our approach")}" />
            </label>
            <label class="field">
              <span>Nút phụ trên Trang chủ → About Us (VI)</span>
              <input type="text" id="ab-cta2-home-vi" value="${esc(a.ctaHomeSecondaryVi !== undefined ? a.ctaHomeSecondaryVi : "Tìm hiểu thêm")}" />
            </label>
          </div>
          <div class="grid-2">
            <label class="field">
              <span>Nút phụ trên trang About Us → Photography (EN)</span>
              <input type="text" id="ab-cta2-page-en" value="${esc(a.ctaPageSecondaryEn !== undefined ? a.ctaPageSecondaryEn : "View Photography")}" />
            </label>
            <label class="field">
              <span>Nút phụ trên trang About Us → Photography (VI)</span>
              <input type="text" id="ab-cta2-page-vi" value="${esc(a.ctaPageSecondaryVi !== undefined ? a.ctaPageSecondaryVi : "Xem Nhiếp ảnh")}" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="item-toolbar" style="margin-bottom:14px">
          <div>
            <h2 class="card-title" style="margin:0 0 4px">3. Phần cột Giá trị cốt lõi ở cuối trang /about-us/ (${a.pillars.length} mục)</h2>
            <div class="hint">Chỉnh sửa nội dung 01 · 02 · 03 (Reportage &amp; Documentary, Cinema on Your Wedding Day, Dedicated Team...) hoặc thêm / xóa / sắp xếp lại.</div>
          </div>
          <div class="item-btns">
            <button type="button" id="ab-add-pillar" class="btn primary small">+ Thêm mục mới</button>
          </div>
        </div>

        <label class="check-field" style="margin-bottom:14px">
          <input type="checkbox" id="ab-show-pillars"${showPillars ? " checked" : ""} />
          <span>Hiển thị phần cột giá trị này ở cuối trang /about-us/</span>
        </label>

        <div class="stack-list">
          ${
            a.pillars.length
              ? a.pillars
                  .map(
                    (p, idx) => `
              <div class="pillar-item-card">
                <div class="item-toolbar" style="margin-bottom:10px">
                  <span class="item-index">Mục #${idx + 1}</span>
                  <div class="item-btns">
                    <button type="button" class="icon-btn" data-pmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""} title="Đưa lên">↑</button>
                    <button type="button" class="icon-btn" data-pmove="${idx}" data-dir="1" ${idx === a.pillars.length - 1 ? "disabled" : ""} title="Đưa xuống">↓</button>
                    <button type="button" class="icon-btn danger" data-pdel="${idx}" title="Xóa mục này">×</button>
                  </div>
                </div>
                <div class="pillar-head-grid">
                  <label class="field">
                    <span>Số / Nhãn nhỏ</span>
                    <input type="text" data-pnum="${idx}" value="${esc(p.num || "")}" placeholder="0${idx + 1}" />
                  </label>
                  <label class="field">
                    <span>Tiêu đề (EN)</span>
                    <input type="text" data-pten="${idx}" value="${esc(p.titleEn || "")}" />
                  </label>
                  <label class="field">
                    <span>Tiêu đề (VI)</span>
                    <input type="text" data-ptvi="${idx}" value="${esc(p.titleVi || "")}" />
                  </label>
                </div>
                <div class="grid-2">
                  ${rteFieldHtml(`ab-pben-${idx}`, "Mô tả chi tiết (EN)", p.bodyEn || "")}
                  ${rteFieldHtml(`ab-pbvi-${idx}`, "Mô tả chi tiết (VI)", p.bodyVi || "")}
                </div>
              </div>`,
                  )
                  .join("")
              : `<div class="hint">Chưa có mục nào. Bấm "+ Thêm mục mới" nếu bạn muốn thêm phần giới thiệu ở cuối trang About Us.</div>`
          }
        </div>
      </div>`;

    function syncAboutPreview() {
      const stage = $("ab-stage");
      const shell = $("ab-stage-shell");
      const photoBox = $("ab-stage-photo");
      const img = $("ab-stage-img");
      const copy = $("ab-stage-copy");
      if (!stage || !photoBox || !img || !copy) return;

      const isMob = aboutPreviewDevice === "mobile";
      const isHomeCtx = aboutPreviewContext === "home";
      const isVi = aboutPreviewLang === "vi";
      const key = a.photo || "saigon-balcony";

      stage.classList.toggle("is-mobile", isMob);
      stage.setAttribute("data-photo-side", a.homePhotoSide === "right" ? "right" : "left");

      const hiddenOnHome = isHomeCtx && a.showOnHome === false;
      shell.classList.toggle("is-hidden-home", hiddenOnHome);
      if ($("ab-stage-hidden-note")) $("ab-stage-hidden-note").hidden = !hiddenOnHome;

      const ratioId = isMob ? a.photoRatioMobile || "4/5" : a.photoRatioPc || "4/5";
      const ratioOpt = ABOUT_RATIO_OPTIONS.find((r) => r.id === ratioId) || ABOUT_RATIO_OPTIONS[0];
      photoBox.classList.toggle("is-auto", ratioOpt.id === "auto");
      photoBox.style.setProperty("--stage-ratio", ratioOpt.id === "auto" ? "auto" : ratioOpt.css);

      img.setAttribute("style", photoImgStyle(key, isMob ? "mobile" : "desktop"));

      const curAlign = ["left", "center", "right"].includes(a.textAlign) ? a.textAlign : "left";
      copy.style.textAlign = curAlign;

      const ebText = isHomeCtx
        ? isVi
          ? a.eyebrowHomeVi !== undefined
            ? a.eyebrowHomeVi
            : "SAU ỐNG KÍNH"
          : a.eyebrowHomeEn !== undefined
            ? a.eyebrowHomeEn
            : "BEHIND THE LENS"
        : isVi
          ? a.eyebrowPageVi !== undefined
            ? a.eyebrowPageVi
            : "VỀ CHÚNG TÔI · SAU ỐNG KÍNH"
          : a.eyebrowPageEn !== undefined
            ? a.eyebrowPageEn
            : "ABOUT US · BEHIND THE LENS";
      const ebEl = $("ab-stage-eb");
      ebEl.textContent = ebText;
      ebEl.hidden = !ebText;

      const tEl = $("ab-stage-title");
      const tScale = (Number(a.titleScale) || 100) / 100;
      tEl.textContent = (isVi ? a.titleVi : a.titleEn) || a.titleEn || a.titleVi || "";
      tEl.style.fontSize = `${Math.round((isMob ? 17 : 18) * tScale)}px`;
      tEl.style.fontWeight = a.titleBold ? "600" : "300";
      tEl.style.fontStyle = a.titleItalic ? "italic" : "normal";

      const bScale = (Number(a.bodyScale) || 100) / 100;
      const bWeight = a.bodyBold ? "600" : "400";
      const bStyle = a.bodyItalic ? "italic" : "normal";

      const b1El = $("ab-stage-b1");
      const b1Html = isVi ? a.body1Vi || "" : a.body1En || "";
      const showB1 = (!isHomeCtx || a.homeShowBody1 !== false) && Boolean(b1Html);
      b1El.innerHTML = sanitizeAdminHtml(b1Html);
      b1El.hidden = !showB1;
      b1El.style.fontSize = `${(11.5 * bScale).toFixed(1)}px`;
      b1El.style.fontWeight = bWeight;
      b1El.style.fontStyle = bStyle;

      const b2El = $("ab-stage-b2");
      const b2Html = isVi ? a.body2Vi || "" : a.body2En || "";
      const showB2 = (!isHomeCtx || a.homeShowBody2 !== false) && Boolean(b2Html);
      b2El.innerHTML = sanitizeAdminHtml(b2Html);
      b2El.hidden = !showB2;
      b2El.style.fontSize = `${(11.5 * bScale).toFixed(1)}px`;
      b2El.style.fontWeight = bWeight;
      b2El.style.fontStyle = bStyle;

      const qWrap = $("ab-stage-quotes");
      const showQ = isHomeCtx && a.homeShowQuotes === true;
      const q1Html = isVi ? a.quote1Vi || "" : a.quote1En || "";
      const q2Html = isVi ? a.quote2Vi || "" : a.quote2En || "";
      qWrap.innerHTML = showQ
        ? [q1Html, q2Html]
            .filter(Boolean)
            .map((h) => `<div class="about-stage-quote">${sanitizeAdminHtml(h)}</div>`)
            .join("")
        : "";

      const c1 = isVi
        ? a.ctaPrimaryVi !== undefined
          ? a.ctaPrimaryVi
          : "Cùng trò chuyện"
        : a.ctaPrimaryEn !== undefined
          ? a.ctaPrimaryEn
          : "Let's get to know each other";
      const c2 = isHomeCtx
        ? isVi
          ? a.ctaHomeSecondaryVi !== undefined
            ? a.ctaHomeSecondaryVi
            : "Tìm hiểu thêm"
          : a.ctaHomeSecondaryEn !== undefined
            ? a.ctaHomeSecondaryEn
            : "Our approach"
        : isVi
          ? a.ctaPageSecondaryVi !== undefined
            ? a.ctaPageSecondaryVi
            : "Xem Nhiếp ảnh"
          : a.ctaPageSecondaryEn !== undefined
            ? a.ctaPageSecondaryEn
            : "View Photography";

      const btnsEl = $("ab-stage-btns");
      btnsEl.style.justifyContent = curAlign === "center" ? "center" : curAlign === "right" ? "flex-end" : "flex-start";
      btnsEl.innerHTML =
        (c1 ? `<span class="about-stage-btn">${esc(c1)}</span>` : "") +
        (c2 ? `<span class="about-stage-btn light">${esc(c2)}</span>` : "");

      if ($("ab-focal-summary")) {
        $("ab-focal-summary").innerHTML = `Vùng ảnh hiện tại: <strong>${esc(photoFocalSummary(key))}</strong>`;
      }
    }

    syncAboutPreview();

    root.querySelectorAll("[data-ab-dev]").forEach((btn) => {
      btn.onclick = () => {
        aboutPreviewDevice = btn.dataset.abDev;
        root.querySelectorAll("[data-ab-dev]").forEach((b) => b.classList.toggle("active", b.dataset.abDev === aboutPreviewDevice));
        syncAboutPreview();
      };
    });
    root.querySelectorAll("[data-ab-ctx]").forEach((btn) => {
      btn.onclick = () => {
        aboutPreviewContext = btn.dataset.abCtx;
        root.querySelectorAll("[data-ab-ctx]").forEach((b) => b.classList.toggle("active", b.dataset.abCtx === aboutPreviewContext));
        syncAboutPreview();
      };
    });
    root.querySelectorAll("[data-ab-lang]").forEach((btn) => {
      btn.onclick = () => {
        aboutPreviewLang = btn.dataset.abLang;
        root.querySelectorAll("[data-ab-lang]").forEach((b) => b.classList.toggle("active", b.dataset.abLang === aboutPreviewLang));
        syncAboutPreview();
      };
    });

    $("about-focal").onclick = () => {
      const key = a.photo || "saigon-balcony";
      openFocalEditor(
        key,
        "Chỉnh vùng hiển thị & Zoom ảnh About Us (xem trước đúng tỷ lệ khung PC & Mobile đang chọn)",
        () => syncAboutPreview(),
        { ...getAboutFocalFrameOpts(a, key), initialMode: aboutPreviewDevice },
      );
    };

    $("about-upload").onchange = async (e) => {
      const files = e.target.files;
      if (!files || !files.length) return;
      await runBatchPhotoUpload([files[0]], "about", (photoId) => {
        a.photo = photoId;
      });
      e.target.value = "";
    };

    $("about-pick").onclick = () => {
      openPhotoPicker((photoKey) => {
        a.photo = photoKey;
        markDirty(true);
        render();
      });
    };

    $("ab-show-home").onchange = (e) => {
      a.showOnHome = e.target.checked;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-home-b1").onchange = (e) => {
      a.homeShowBody1 = e.target.checked;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-home-b2").onchange = (e) => {
      a.homeShowBody2 = e.target.checked;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-home-quotes").onchange = (e) => {
      a.homeShowQuotes = e.target.checked;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-ratio-pc").onchange = (e) => {
      a.photoRatioPc = e.target.value;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-ratio-mobile").onchange = (e) => {
      a.photoRatioMobile = e.target.value;
      markDirty(true);
      syncAboutPreview();
    };

    root.querySelectorAll("[data-ab-side]").forEach((btn) => {
      btn.onclick = () => {
        a.homePhotoSide = btn.dataset.abSide;
        root.querySelectorAll("[data-ab-side]").forEach((b) => b.classList.toggle("active", b.dataset.abSide === a.homePhotoSide));
        markDirty(true);
        syncAboutPreview();
      };
    });

    root.querySelectorAll("[data-ab-align]").forEach((btn) => {
      btn.onclick = () => {
        a.textAlign = btn.dataset.abAlign;
        root.querySelectorAll("[data-ab-align]").forEach((b) => b.classList.toggle("active", b.dataset.abAlign === a.textAlign));
        markDirty(true);
        syncAboutPreview();
      };
    });

    $("ab-tscale").oninput = () => {
      a.titleScale = Number($("ab-tscale").value);
      $("ab-tscale-val").textContent = `${a.titleScale}%`;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-tbold").onclick = () => {
      a.titleBold = !a.titleBold;
      $("ab-tbold").classList.toggle("active", a.titleBold);
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-titalic").onclick = () => {
      a.titleItalic = !a.titleItalic;
      $("ab-titalic").classList.toggle("active", a.titleItalic);
      markDirty(true);
      syncAboutPreview();
    };

    $("ab-bscale").oninput = () => {
      a.bodyScale = Number($("ab-bscale").value);
      $("ab-bscale-val").textContent = `${a.bodyScale}%`;
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-bbold").onclick = () => {
      a.bodyBold = !a.bodyBold;
      $("ab-bbold").classList.toggle("active", a.bodyBold);
      markDirty(true);
      syncAboutPreview();
    };
    $("ab-bitalic").onclick = () => {
      a.bodyItalic = !a.bodyItalic;
      $("ab-bitalic").classList.toggle("active", a.bodyItalic);
      markDirty(true);
      syncAboutPreview();
    };

    $("ab-reset-style").onclick = () => {
      Object.assign(a, {
        showOnHome: true,
        homeShowBody1: true,
        homeShowBody2: true,
        homeShowQuotes: false,
        homePhotoSide: "left",
        photoRatioPc: "4/5",
        photoRatioMobile: "4/5",
        textAlign: "left",
        titleScale: 100,
        titleBold: false,
        titleItalic: false,
        bodyScale: 100,
        bodyBold: false,
        bodyItalic: false,
      });
      markDirty(true);
      render();
      showToast("Đã đặt lại bố cục & kiểu chữ About Us về mặc định!");
    };

    const bind = (id, key) => {
      $(id).oninput = () => {
        a[key] = $(id).value;
        markDirty(true);
        syncAboutPreview();
      };
    };
    bind("ab-eb-home-en", "eyebrowHomeEn");
    bind("ab-eb-home-vi", "eyebrowHomeVi");
    bind("ab-eb-page-en", "eyebrowPageEn");
    bind("ab-eb-page-vi", "eyebrowPageVi");
    bind("ab-title-en", "titleEn");
    bind("ab-title-vi", "titleVi");
    bind("ab-cta1-en", "ctaPrimaryEn");
    bind("ab-cta1-vi", "ctaPrimaryVi");
    bind("ab-cta2-home-en", "ctaHomeSecondaryEn");
    bind("ab-cta2-home-vi", "ctaHomeSecondaryVi");
    bind("ab-cta2-page-en", "ctaPageSecondaryEn");
    bind("ab-cta2-page-vi", "ctaPageSecondaryVi");

    bindRte("ab-b1-en", (html) => {
      a.body1En = html;
      syncAboutPreview();
    });
    bindRte("ab-b1-vi", (html) => {
      a.body1Vi = html;
      syncAboutPreview();
    });
    bindRte("ab-b2-en", (html) => {
      a.body2En = html;
      syncAboutPreview();
    });
    bindRte("ab-b2-vi", (html) => {
      a.body2Vi = html;
      syncAboutPreview();
    });
    bindRte("ab-q1-en", (html) => {
      a.quote1En = html;
      syncAboutPreview();
    });
    bindRte("ab-q1-vi", (html) => {
      a.quote1Vi = html;
      syncAboutPreview();
    });
    bindRte("ab-q2-en", (html) => {
      a.quote2En = html;
      syncAboutPreview();
    });
    bindRte("ab-q2-vi", (html) => {
      a.quote2Vi = html;
      syncAboutPreview();
    });

    // Bottom pillars editor
    $("ab-show-pillars").onchange = (e) => {
      a.showPillars = e.target.checked;
      markDirty(true);
    };

    $("ab-add-pillar").onclick = () => {
      const nextNum = String(a.pillars.length + 1).padStart(2, "0");
      a.pillars.push({
        num: nextNum,
        titleEn: "New highlight",
        titleVi: "Điểm nổi bật mới",
        bodyEn: "",
        bodyVi: "",
      });
      a.showPillars = true;
      markDirty(true);
      render();
    };

    root.querySelectorAll("[data-pmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.pmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= a.pillars.length) return;
        [a.pillars[i], a.pillars[j]] = [a.pillars[j], a.pillars[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-pdel]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.pdel);
        if (!confirm(`Xóa mục "${a.pillars[i].titleVi || a.pillars[i].titleEn || `#${i + 1}`}" ở cuối trang About Us?`)) return;
        a.pillars.splice(i, 1);
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-pnum]").forEach((inp) => {
      inp.oninput = () => {
        a.pillars[Number(inp.dataset.pnum)].num = inp.value;
        markDirty(true);
      };
    });
    root.querySelectorAll("[data-pten]").forEach((inp) => {
      inp.oninput = () => {
        a.pillars[Number(inp.dataset.pten)].titleEn = inp.value;
        markDirty(true);
      };
    });
    root.querySelectorAll("[data-ptvi]").forEach((inp) => {
      inp.oninput = () => {
        a.pillars[Number(inp.dataset.ptvi)].titleVi = inp.value;
        markDirty(true);
      };
    });

    a.pillars.forEach((p, idx) => {
      bindRte(`ab-pben-${idx}`, (html) => {
        p.bodyEn = html;
      });
      bindRte(`ab-pbvi-${idx}`, (html) => {
        p.bodyVi = html;
      });
    });
  }

  /* --- 4. VIDEOGRAPHY (HOME FEATURED + FILM LIST) --- */

  function renderVideoTab(root) {
    const fv = state.featuredVideo || {};
    state.featuredVideo = fv;
    const films = state.weddingFilms || [];
    state.weddingFilms = films;

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Videography (Phim cưới)</h1>
          <p>Chỉnh sửa video phát trực tiếp trên trang chủ và danh sách phim hiển thị ở trang <a href="/portfolio/videography/" target="_blank" rel="noopener" style="text-decoration:underline">/portfolio/videography/</a>.</p>
        </div>
        <div class="panel-actions">
          <a href="/portfolio/videography/" target="_blank" rel="noopener" class="btn ghost small">Xem trang Videography ↗</a>
          <button type="button" id="add-film-btn" class="btn primary">+ Thêm phim mới</button>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">1. Phim nổi bật trên trang chủ (phát ngay tại chỗ)</h2>
        <div class="split-preview">
          <div>
            <div class="preview-box landscape">
              <img src="${esc(thumbUrl(fv.posterPhoto || "saigon-blossoms"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(fv.posterPhoto || "saigon-blossoms"))}'" style="${esc(photoImgStyle(fv.posterPhoto || "saigon-blossoms"))}" alt="Video poster" />
            </div>
            <div class="preview-actions">
              <button type="button" id="vid-poster-focal" class="btn small">✂ Chỉnh vùng ảnh</button>
              <label class="btn primary small file-btn">
                + Tải ảnh bìa video
                <input type="file" id="vid-poster-upload" accept="image/*" hidden />
              </label>
              <button type="button" id="vid-poster-pick" class="btn small">Chọn từ kho</button>
            </div>
          </div>

          <div class="stack-list">
            <div class="grid-2">
              <label class="field">
                <span>Link YouTube (ưu tiên nếu có)</span>
                <input type="url" id="fv-yt" value="${esc(fv.youtubeUrl || "")}" placeholder="https://www.youtube.com/watch?v=..." />
              </label>
              <label class="field">
                <span>Hoặc Link Vimeo</span>
                <input type="url" id="fv-vm" value="${esc(fv.vimeoUrl || "")}" placeholder="https://vimeo.com/..." />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Hoặc Link file MP4 trực tiếp</span>
                <input type="text" id="fv-mp4" value="${esc(fv.mp4Url || "")}" placeholder="/media/videos/..." />
              </label>
              <div class="field">
                <span>Tải file MP4 ngắn lên R2 (≤ 24 MB)</span>
                <label class="btn file-btn" style="height:41px">
                  + Chọn file .MP4 từ máy
                  <input type="file" id="fv-mp4-upload" accept="video/mp4" hidden />
                </label>
              </div>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Tiêu đề video (EN)</span>
                <input type="text" id="fv-title-en" value="${esc(fv.titleEn || "")}" />
              </label>
              <label class="field">
                <span>Tiêu đề video (VI)</span>
                <input type="text" id="fv-title-vi" value="${esc(fv.titleVi || "")}" />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Mô tả ngắn (EN)</span>
                <textarea id="fv-desc-en">${esc(fv.descEn || "")}</textarea>
              </label>
              <label class="field">
                <span>Mô tả ngắn (VI)</span>
                <textarea id="fv-desc-vi">${esc(fv.descVi || "")}</textarea>
              </label>
            </div>

            <div class="grid-3">
              <label class="field">
                <span>Nhãn phụ (EN)</span>
                <input type="text" id="fv-tag-en" value="${esc(fv.tagEn || "")}" />
              </label>
              <label class="field">
                <span>Nhãn phụ (VI)</span>
                <input type="text" id="fv-tag-vi" value="${esc(fv.tagVi || "")}" />
              </label>
              <label class="field">
                <span>Thời lượng</span>
                <input type="text" id="fv-dur" value="${esc(fv.duration || "")}" placeholder="03:45" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <h2 class="card-title" style="margin:22px 0 12px">2. Danh sách phim trong mục Videography (${films.length} phim)</h2>
      <div class="stack-list">
        ${films
          .map((film, idx) => {
            const hint = `${film.id || ""} ${film.tagEn || ""} ${film.en || ""}`;
            const filmCat =
              film.cat === "pre-wedding" || film.cat === "documentary" || film.cat === "couple"
                ? film.cat
                : /couple/i.test(hint)
                  ? "couple"
                  : /pre[- ]?wed|elopement/i.test(hint)
                    ? "pre-wedding"
                    : "documentary";
            const filmCatLabel =
              filmCat === "couple"
                ? "Couple Films"
                : filmCat === "pre-wedding"
                  ? "Pre-Wedding & Elopement Films"
                  : "Documentary Wedding Films";
            return `
          <div class="card">
            <div class="item-toolbar">
              <span class="item-index">Phim #${idx + 1} · ${filmCatLabel}</span>
              <div class="item-btns">
                <button type="button" class="btn small" data-film-focal="${idx}">✂ Chỉnh vùng</button>
                <button type="button" class="btn small" data-film-pick="${idx}">Đổi ảnh bìa</button>
                <label class="btn primary small file-btn">
                  + Tải bìa
                  <input type="file" data-film-upload="${idx}" accept="image/*" hidden />
                </label>
                <button type="button" class="icon-btn" data-fmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="icon-btn" data-fmove="${idx}" data-dir="1" ${idx === films.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="icon-btn danger" data-fdel="${idx}">×</button>
              </div>
            </div>
            <div class="hero-item">
              <div class="hero-thumb">
                <img src="${esc(thumbUrl(film.photo || "saigon-blossoms"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(film.photo || "saigon-blossoms"))}'" style="${esc(photoImgStyle(film.photo || "saigon-blossoms"))}" alt="" />
              </div>
              <div class="stack-list">
                <div class="grid-2">
                  <label class="field">
                    <span>Tab con trong trang Videography</span>
                    <select data-fcat="${idx}">
                      <option value="pre-wedding" ${filmCat === "pre-wedding" ? "selected" : ""}>Pre-Wedding &amp; Elopement Films</option>
                      <option value="documentary" ${filmCat === "documentary" ? "selected" : ""}>Documentary Wedding Films</option>
                      <option value="couple" ${filmCat === "couple" ? "selected" : ""}>Couple Films</option>
                    </select>
                  </label>
                  <label class="field">
                    <span>Thời lượng</span>
                    <input type="text" data-ffield="${idx}" data-key="duration" value="${esc(film.duration || "")}" placeholder="05:30" />
                  </label>
                </div>
                <div class="grid-2">
                  <label class="field">
                    <span>Tên phim (EN)</span>
                    <input type="text" data-ffield="${idx}" data-key="en" value="${esc(film.en || "")}" />
                  </label>
                  <label class="field">
                    <span>Tên phim (VI)</span>
                    <input type="text" data-ffield="${idx}" data-key="vi" value="${esc(film.vi || "")}" />
                  </label>
                </div>
                <label class="field">
                  <span>Link xem phim (YouTube / Vimeo / MP4 — khách bấm vào sẽ mở thẳng video)</span>
                  <input type="url" data-ffield="${idx}" data-key="youtubeUrl" value="${esc(film.youtubeUrl || film.vimeoUrl || film.mp4Url || "")}" placeholder="https://www.youtube.com/watch?v=... hoặc https://vimeo.com/..." />
                </label>
                <div class="grid-2">
                  <label class="field">
                    <span>Mô tả ngắn (EN)</span>
                    <textarea data-ffield="${idx}" data-key="de">${esc(film.de || "")}</textarea>
                  </label>
                  <label class="field">
                    <span>Mô tả ngắn (VI)</span>
                    <textarea data-ffield="${idx}" data-key="dv">${esc(film.dv || "")}</textarea>
                  </label>
                </div>
              </div>
            </div>
          </div>`;
          })
          .join("")}
      </div>`;

    $("vid-poster-focal").onclick = () => {
      openFocalEditor(fv.posterPhoto || "saigon-blossoms", "Chỉnh vùng hiển thị & Zoom ảnh bìa Video trang chủ", null, {
        pcRatio: "16 / 9",
        mobileRatio: "16 / 9",
        pcLabel: "PC (Ngang 16:9)",
        mobileLabel: "Mobile (Ngang 16:9)",
      });
    };

    $("vid-poster-upload").onchange = async (e) => {
      const files = e.target.files;
      if (!files || !files.length) return;
      await runBatchPhotoUpload([files[0]], "vposter", (photoId) => {
        fv.posterPhoto = photoId;
      });
      e.target.value = "";
    };

    $("vid-poster-pick").onclick = () => {
      openPhotoPicker((photoKey) => {
        fv.posterPhoto = photoKey;
        markDirty(true);
        render();
      });
    };

    $("fv-mp4-upload").onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) await uploadMp4ToR2(f);
      e.target.value = "";
    };

    const bind = (id, key) => {
      $(id).oninput = () => {
        fv[key] = $(id).value;
        markDirty(true);
      };
    };
    bind("fv-yt", "youtubeUrl");
    bind("fv-vm", "vimeoUrl");
    bind("fv-mp4", "mp4Url");
    bind("fv-title-en", "titleEn");
    bind("fv-title-vi", "titleVi");
    bind("fv-desc-en", "descEn");
    bind("fv-desc-vi", "descVi");
    bind("fv-tag-en", "tagEn");
    bind("fv-tag-vi", "tagVi");
    bind("fv-dur", "duration");

    $("add-film-btn").onclick = () => {
      films.unshift({
        id: genId("film"),
        cat: "documentary",
        photo: Object.keys(state.photos || {})[0] || "saigon-blossoms",
        tagEn: "DOCUMENTARY WEDDING FILMS",
        tagVi: "DOCUMENTARY WEDDING FILMS",
        duration: "04:30",
        en: "New Wedding Film",
        vi: "Phim cưới mới",
        de: "Honest voices, laughter, and natural light.",
        dv: "Âm thanh thật, tiếng cười và ánh sáng tự nhiên.",
        youtubeUrl: "",
      });
      markDirty(true);
      render();
      showToast("Đã thêm phim mới vào danh sách Videography!", "ok");
    };

    root.querySelectorAll("[data-fcat]").forEach((sel) => {
      sel.onchange = () => {
        const idx = Number(sel.dataset.fcat);
        const val = sel.value === "pre-wedding" || sel.value === "couple" ? sel.value : "documentary";
        films[idx].cat = val;
        const label =
          val === "couple"
            ? "COUPLE FILMS"
            : val === "pre-wedding"
              ? "PRE-WEDDING & ELOPEMENT FILMS"
              : "DOCUMENTARY WEDDING FILMS";
        films[idx].tagEn = label;
        films[idx].tagVi = label;
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-ffield]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.dataset.ffield);
        const key = el.dataset.key;
        films[idx][key] = el.value;
        if (key === "youtubeUrl") {
          delete films[idx].vimeoUrl;
          delete films[idx].mp4Url;
        }
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-film-focal]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.filmFocal);
        openFocalEditor(films[idx].photo || "saigon-blossoms", `Chỉnh vùng hiển thị & Zoom ảnh bìa phim #${idx + 1}`, null, {
          pcRatio: "16 / 9",
          mobileRatio: "16 / 9",
          pcLabel: "PC (Ngang 16:9)",
          mobileLabel: "Mobile (Ngang 16:9)",
        });
      };
    });

    root.querySelectorAll("[data-film-pick]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.filmPick);
        openPhotoPicker((photoKey) => {
          films[idx].photo = photoKey;
          markDirty(true);
          render();
        });
      };
    });

    root.querySelectorAll("[data-film-upload]").forEach((inp) => {
      inp.onchange = async (e) => {
        const idx = Number(inp.dataset.filmUpload);
        const files = e.target.files;
        if (!files || !files.length) return;
        await runBatchPhotoUpload([files[0]], "film", (photoId) => {
          films[idx].photo = photoId;
        });
        e.target.value = "";
      };
    });

    root.querySelectorAll("[data-fmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.fmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= films.length) return;
        [films[i], films[j]] = [films[j], films[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-fdel]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Xóa phim này khỏi trang Videography?")) return;
        films.splice(Number(btn.dataset.fdel), 1);
        markDirty(true);
        render();
      };
    });
  }

  /* --- 5. BLOG ARTICLES --- */

  const BLOG_CATEGORY_OPTIONS = [
    { value: "guides", label: "Guides · Cẩm nang" },
    { value: "wedding-stories", label: "Wedding Stories · Chuyện ngày cưới" },
    { value: "elopements", label: "Elopements · Elopement" },
    { value: "couple-stories", label: "Couple Stories · Chuyện cặp đôi" },
  ];

  function normalizeBlogCat(cat) {
    const val = String(cat || "").trim().toLowerCase();
    return BLOG_CATEGORY_OPTIONS.some((o) => o.value === val) ? val : "guides";
  }

  function blogCategoryShortLabel(cat) {
    const norm = normalizeBlogCat(cat);
    if (norm === "wedding-stories") return "Wedding Stories";
    if (norm === "elopements") return "Elopements";
    if (norm === "couple-stories") return "Couple Stories";
    return "Guides";
  }

  function renderBlogTab(root) {
    const posts = state.blogPosts || [];
    state.blogPosts = posts;

    if (editingBlogId) {
      const post = posts.find((p) => p.id === editingBlogId);
      if (post) {
        renderBlogEditor(root, post);
        return;
      }
      editingBlogId = null;
    }

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Quản lý Blog / Nhật ký ảnh</h1>
          <p>Viết bài chia sẻ kinh nghiệm chụp cưới, hướng dẫn cặp đôi quốc tế, và câu chuyện hậu trường trên <a href="/blog/" target="_blank" rel="noopener" style="text-decoration:underline">/blog/</a>.</p>
        </div>
        <div class="panel-actions">
          <a href="/blog/" target="_blank" rel="noopener" class="btn ghost small">Xem trang Blog ↗</a>
          <button type="button" id="new-blog-btn" class="btn primary">+ Viết bài Blog mới</button>
        </div>
      </div>

      <div class="albums-grid">
        ${posts
          .map(
            (p, idx) => `
          <article class="album-card">
            <div class="album-card-cover" data-open-blog="${esc(p.id)}">
              <img src="${esc(thumbUrl(p.img || "saigon-apartment"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(p.img || "saigon-apartment"))}'" alt="${esc(p.en)}" loading="lazy" />
              <span class="album-card-cat">${esc(blogCategoryShortLabel(p.category))} · ${esc(p.date || "Blog")}</span>
            </div>
            <div class="album-card-body">
              <h2 class="album-card-title">${esc(p.vi || p.en || "Untitled")}</h2>
              <p class="album-card-sub">${esc(p.en || "")}</p>
              <div class="album-card-foot">
                <button type="button" class="btn primary small" data-open-blog="${esc(p.id)}">Chỉnh sửa bài</button>
                <div class="item-btns">
                  <button type="button" class="icon-btn" data-bmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>←</button>
                  <button type="button" class="icon-btn" data-bmove="${idx}" data-dir="1" ${idx === posts.length - 1 ? "disabled" : ""}>→</button>
                </div>
              </div>
            </div>
          </article>`,
          )
          .join("")}
      </div>`;

    $("new-blog-btn").onclick = () => {
      const id = `post-${Date.now().toString(36)}`;
      posts.unshift({
        id,
        category: "guides",
        img: Object.keys(state.photos || {})[0] || "saigon-apartment",
        date: "2027 · Saigon",
        en: "New Journal Entry",
        vi: "Bài viết mới",
        de: "Short summary shown on the blog listing page.",
        dv: "Đoạn tóm tắt ngắn hiển thị ở danh sách bài viết.",
        bodyEn: ["Write your first English paragraph here.", "Separate paragraphs with an empty line."],
        bodyVi: ["Viết đoạn nội dung tiếng Việt đầu tiên tại đây.", "Cách nhau 1 dòng trống để xuống đoạn mới."],
      });
      editingBlogId = id;
      markDirty(true);
      render();
      showToast("Đã tạo bài viết mới — hãy viết nội dung rồi bấm Lưu!", "ok");
    };

    root.querySelectorAll("[data-open-blog]").forEach((el) => {
      el.onclick = () => {
        editingBlogId = el.dataset.openBlog;
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      };
    });

    root.querySelectorAll("[data-bmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.bmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= posts.length) return;
        [posts[i], posts[j]] = [posts[j], posts[i]];
        markDirty(true);
        render();
      };
    });
  }

  function renderBlogEditor(root, post) {
    const bodyEnHtml = Array.isArray(post.bodyEn)
      ? post.bodyEn.map((p) => (/<(p|div|ul|ol|h3|h4)\b/i.test(p) ? p : `<p>${esc(p)}</p>`)).join("")
      : String(post.bodyEn || "");
    const bodyViHtml = Array.isArray(post.bodyVi)
      ? post.bodyVi.map((p) => (/<(p|div|ul|ol|h3|h4)\b/i.test(p) ? p : `<p>${esc(p)}</p>`)).join("")
      : String(post.bodyVi || "");
    const coverKey = post.img || "saigon-apartment";

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <button type="button" id="back-blog-btn" class="btn subtle small" style="margin-bottom:8px;padding-left:0">← Quay lại danh sách Blog</button>
          <h1>${esc(post.vi || post.en || "Chỉnh sửa bài viết")}</h1>
          <p>Xuất bản trong mục Blog (hỗ trợ đầy đủ In đậm, Nghiêng, Gạch chân, Cỡ chữ, Canh lề, Danh sách, Link).</p>
        </div>
        <div class="panel-actions">
          <a href="/blog/" target="_blank" rel="noopener" class="btn ghost small">Xem Blog ↗</a>
          <button type="button" id="del-blog-btn" class="btn danger small">Xóa bài viết</button>
        </div>
      </div>

      <div class="card">
        <div class="split-preview">
          <div>
            <div class="preview-box landscape">
              <img src="${esc(thumbUrl(coverKey))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(coverKey))}'" style="${esc(photoImgStyle(coverKey))}" alt="" />
            </div>
            <div class="preview-actions">
              <button type="button" id="blog-focal-cover" class="btn small">✂ Chỉnh vùng ảnh</button>
              <button type="button" id="blog-pick-cover" class="btn small">Đổi ảnh bìa</button>
              <label class="btn primary small file-btn">
                + Tải ảnh bìa
                <input type="file" id="blog-upload-cover" accept="image/*" hidden />
              </label>
            </div>
          </div>

          <div class="stack-list">
            <div class="grid-2">
              <label class="field">
                <span>Tab phân loại Blog</span>
                <select id="bl-category">
                  ${BLOG_CATEGORY_OPTIONS.map(
                    (o) =>
                      `<option value="${esc(o.value)}" ${normalizeBlogCat(post.category) === o.value ? "selected" : ""}>${esc(o.label)}</option>`,
                  ).join("")}
                </select>
              </label>
              <label class="field">
                <span>Ngày &amp; Nhãn hiển thị trên thẻ bài</span>
                <input type="text" id="bl-date" value="${esc(post.date || "")}" placeholder="2027 · Guide" />
              </label>
            </div>

            <label class="field">
              <span>Mã bài viết (Slug)</span>
              <input type="text" id="bl-id" value="${esc(post.id || "")}" />
            </label>

            <div class="grid-2">
              <label class="field">
                <span>Tiêu đề bài viết (EN)</span>
                <input type="text" id="bl-en" value="${esc(post.en || "")}" />
              </label>
              <label class="field">
                <span>Tiêu đề bài viết (VI)</span>
                <input type="text" id="bl-vi" value="${esc(post.vi || "")}" />
              </label>
            </div>

            <div class="grid-2">
              ${rteFieldHtml("bl-de", "Tóm tắt ngắn (EN)", post.de || "")}
              ${rteFieldHtml("bl-dv", "Tóm tắt ngắn (VI)", post.dv || "")}
            </div>

            <div class="grid-2">
              ${rteFieldHtml("bl-body-en", "Nội dung bài viết (EN)", bodyEnHtml, { tall: true, full: true })}
              ${rteFieldHtml("bl-body-vi", "Nội dung bài viết (VI)", bodyViHtml, { tall: true, full: true })}
            </div>

            <label class="check-field">
              <input type="checkbox" id="bl-mono" ${post.mono ? "checked" : ""} />
              <span>Hiệu ứng ảnh bìa đen trắng (Mono / B&amp;W)</span>
            </label>
          </div>
        </div>
      </div>`;

    $("back-blog-btn").onclick = () => {
      editingBlogId = null;
      render();
    };

    $("del-blog-btn").onclick = () => {
      if (!confirm(`Xóa bài viết "${post.vi || post.en}"?`)) return;
      state.blogPosts = state.blogPosts.filter((p) => p.id !== post.id);
      editingBlogId = null;
      markDirty(true);
      render();
    };

    $("blog-focal-cover").onclick = () => {
      openFocalEditor(post.img || "saigon-apartment", `Chỉnh vùng hiển thị & Zoom ảnh bìa bài viết "${post.vi || post.en}"`, null, {
        pcRatio: "16 / 10",
        mobileRatio: "16 / 10",
        pcLabel: "PC (Ngang 16:10)",
        mobileLabel: "Mobile (Ngang 16:10)",
      });
    };

    $("blog-pick-cover").onclick = () => {
      openPhotoPicker((photoKey) => {
        post.img = photoKey;
        markDirty(true);
        render();
      });
    };

    $("blog-upload-cover").onchange = async (e) => {
      const files = e.target.files;
      if (!files || !files.length) return;
      const blogPrefix = slugify(`${post.id || "journal"}-cover`).slice(0, 32);
      await runBatchPhotoUpload(
        [files[0]],
        blogPrefix,
        (photoId) => {
          post.img = photoId;
        },
        {
          altEn: post.en || post.vi || "Vietnam Wedding Photography Guide",
          altVi: post.vi || post.en || "Cẩm nang chụp ảnh cưới Việt Nam",
        },
      );
      e.target.value = "";
    };

    $("bl-category").onchange = (e) => {
      post.category = normalizeBlogCat(e.target.value);
      markDirty(true);
    };

    $("bl-id").onchange = (e) => {
      const next = slugify(e.target.value);
      post.id = next;
      editingBlogId = next;
      e.target.value = next;
      markDirty(true);
    };

    const bind = (id, key) => {
      $(id).oninput = () => {
        post[key] = $(id).value;
        markDirty(true);
      };
    };
    bind("bl-date", "date");
    bind("bl-en", "en");
    bind("bl-vi", "vi");
    bindRte("bl-de", (html) => {
      post.de = html;
    });
    bindRte("bl-dv", (html) => {
      post.dv = html;
    });
    bindRte("bl-body-en", (html) => {
      post.bodyEn = html;
    });
    bindRte("bl-body-vi", (html) => {
      post.bodyVi = html;
    });
    $("bl-mono").onchange = (e) => {
      post.mono = e.target.checked;
      markDirty(true);
    };
  }

  /* --- 6. TESTIMONIALS --- */

  function renderTestimonialsTab(root) {
    const list = state.testimonials || [];
    state.testimonials = list;
    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Cảm nhận từ các cặp đôi (Kind Words)</h1>
          <p>Hiển thị ngay phía trên mục Instagram trên trang chủ và ở trang Dịch vụ.</p>
        </div>
        <div class="panel-actions">
          <button type="button" id="add-testi-btn" class="btn primary">+ Thêm cảm nhận mới</button>
        </div>
      </div>

      <div class="stack-list">
        ${list
          .map(
            (t, idx) => `
          <div class="card">
            <div class="item-toolbar">
              <span class="item-index">Cảm nhận #${idx + 1}</span>
              <div class="item-btns">
                <button type="button" class="icon-btn" data-tmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="icon-btn" data-tmove="${idx}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="icon-btn danger" data-tdel="${idx}">×</button>
              </div>
            </div>
            <div class="stack-list">
              <div class="grid-2">
                <label class="field">
                  <span>Lời nhắn (Tiếng Anh)</span>
                  <textarea data-tfield="${idx}" data-key="quoteEn">${esc(t.quoteEn || "")}</textarea>
                </label>
                <label class="field">
                  <span>Lời nhắn (Tiếng Việt)</span>
                  <textarea data-tfield="${idx}" data-key="quoteVi">${esc(t.quoteVi || "")}</textarea>
                </label>
              </div>
              <div class="grid-3">
                <label class="field">
                  <span>Tên cặp đôi</span>
                  <input type="text" data-tfield="${idx}" data-key="couple" value="${esc(t.couple || "")}" />
                </label>
                <label class="field">
                  <span>Bối cảnh / Địa điểm (EN)</span>
                  <input type="text" data-tfield="${idx}" data-key="originEn" value="${esc(t.originEn || t.contextEn || "")}" />
                </label>
                <label class="field">
                  <span>Bối cảnh / Địa điểm (VI)</span>
                  <input type="text" data-tfield="${idx}" data-key="originVi" value="${esc(t.originVi || t.contextVi || "")}" />
                </label>
              </div>
            </div>
          </div>`,
          )
          .join("")}
      </div>`;

    $("add-testi-btn").onclick = () => {
      list.unshift({
        quoteEn: "Sinx captured our day so naturally and warmly...",
        quoteVi: "Sinx ghi lại ngày vui của tụi mình thật tự nhiên và ấm áp...",
        couple: "Tên cặp đôi",
        originEn: "Saigon · Wedding Day",
        originVi: "Sài Gòn · Phóng sự cưới",
      });
      markDirty(true);
      render();
    };

    root.querySelectorAll("[data-tfield]").forEach((el) => {
      el.oninput = () => {
        list[Number(el.dataset.tfield)][el.dataset.key] = el.value;
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-tmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.tmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-tdel]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Xóa cảm nhận này?")) return;
        list.splice(Number(btn.dataset.tdel), 1);
        markDirty(true);
        render();
      };
    });
  }

  /* --- 7. PRICING PACKAGES (/services/) --- */

  function renderPackagesTab(root) {
    const list = state.packages || [];
    state.packages = list;

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Bảng giá &amp; Gói dịch vụ (Services)</h1>
          <p>Quản lý các gói chụp hiển thị tại trang <a href="/services/" target="_blank" rel="noopener" style="text-decoration:underline">/services/</a> (không hiện ở trang chủ theo thiết kế của bạn).</p>
        </div>
        <div class="panel-actions">
          <a href="/services/" target="_blank" rel="noopener" class="btn ghost small">Xem trang Bảng giá ↗</a>
          <button type="button" id="add-pkg-btn" class="btn primary">+ Thêm gói dịch vụ</button>
        </div>
      </div>

      <div class="stack-list">
        ${list
          .map(
            (pkg, idx) => `
          <div class="card">
            <div class="item-toolbar">
              <span class="item-index">Gói #${idx + 1} · ${esc(pkg.titleVi || pkg.titleEn || "")}</span>
              <div class="item-btns">
                <button type="button" class="icon-btn" data-pkgmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="icon-btn" data-pkgmove="${idx}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="icon-btn danger" data-pkgdel="${idx}">×</button>
              </div>
            </div>

            <div class="stack-list">
              <div class="grid-3">
                <label class="field">
                  <span>Nhãn trên cùng (EN)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="tagEn" value="${esc(pkg.tagEn || "")}" />
                </label>
                <label class="field">
                  <span>Nhãn trên cùng (VI)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="tagVi" value="${esc(pkg.tagVi || "")}" />
                </label>
                <label class="field">
                  <span>Tên gói gửi Form tư vấn</span>
                  <input type="text" data-pkgfield="${idx}" data-key="id" value="${esc(pkg.id || "")}" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Tên gói (EN)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="titleEn" value="${esc(pkg.titleEn || "")}" />
                </label>
                <label class="field">
                  <span>Tên gói (VI)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="titleVi" value="${esc(pkg.titleVi || "")}" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Mức giá USD (EN)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="priceEn" value="${esc(pkg.priceEn || "")}" placeholder="From $350" />
                </label>
                <label class="field">
                  <span>Mức giá VND (VI)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="priceVi" value="${esc(pkg.priceVi || "")}" placeholder="Từ 6.500.000đ" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Thời lượng / Địa điểm (EN)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="durationEn" value="${esc(pkg.durationEn || "")}" />
                </label>
                <label class="field">
                  <span>Thời lượng / Địa điểm (VI)</span>
                  <input type="text" data-pkgfield="${idx}" data-key="durationVi" value="${esc(pkg.durationVi || "")}" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Mô tả gói (EN)</span>
                  <textarea data-pkgfield="${idx}" data-key="descEn">${esc(pkg.descEn || "")}</textarea>
                </label>
                <label class="field">
                  <span>Mô tả gói (VI)</span>
                  <textarea data-pkgfield="${idx}" data-key="descVi">${esc(pkg.descVi || "")}</textarea>
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Bao gồm (EN — mỗi dòng 1 gạch đầu dòng)</span>
                  <textarea data-pkglist="${idx}" data-key="includesEn">${esc((pkg.includesEn || []).join("\n"))}</textarea>
                </label>
                <label class="field">
                  <span>Bao gồm (VI — mỗi dòng 1 gạch đầu dòng)</span>
                  <textarea data-pkglist="${idx}" data-key="includesVi">${esc((pkg.includesVi || []).join("\n"))}</textarea>
                </label>
              </div>
            </div>
          </div>`,
          )
          .join("")}
      </div>`;

    $("add-pkg-btn").onclick = () => {
      list.push({
        id: "Custom Session",
        tagEn: "CUSTOM PACKAGE",
        tagVi: "GÓI DỊCH VỤ MỚI",
        titleEn: "New Photography Package",
        titleVi: "Gói chụp mới",
        priceEn: "From $450",
        priceVi: "Từ 8.500.000đ",
        durationEn: "3 hours · Saigon",
        durationVi: "3 giờ · Sài Gòn",
        descEn: "Describe what makes this package special.",
        descVi: "Mô tả ngắn gọn về gói chụp này.",
        includesEn: ["150+ edited high-resolution photos", "Private online gallery"],
        includesVi: ["Hơn 150 ảnh chỉnh màu độ phân giải cao", "Thư viện ảnh online riêng"],
      });
      markDirty(true);
      render();
    };

    root.querySelectorAll("[data-pkgfield]").forEach((el) => {
      el.oninput = () => {
        list[Number(el.dataset.pkgfield)][el.dataset.key] = el.value;
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-pkglist]").forEach((el) => {
      el.oninput = () => {
        list[Number(el.dataset.pkglist)][el.dataset.key] = el.value
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        markDirty(true);
      };
    });

    root.querySelectorAll("[data-pkgmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.pkgmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-pkgdel]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Xóa gói dịch vụ này?")) return;
        list.splice(Number(btn.dataset.pkgdel), 1);
        markDirty(true);
        render();
      };
    });
  }

  /* --- 8. FAQ (/faq/) --- */

  function renderFaqTab(root) {
    const list = state.faqItems || [];
    state.faqItems = list;
    const FAQ_GROUP_OPTS = [
      { id: "approach", label: "01 · Phong cách, Số máy & Quay phim" },
      { id: "booking", label: "02 · Bảng giá, Đặt lịch & An toàn dữ liệu" },
      { id: "planning", label: "03 · Đi tỉnh, Áo Dài & Cầu hôn" },
      { id: "delivery", label: "04 · Bàn giao ảnh, File & Quyền riêng tư" },
    ];

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Câu hỏi thường gặp (FAQ)</h1>
          <p>Thêm, sửa, phân nhóm hoặc sắp xếp các câu hỏi hiển thị tại trang <a href="/faq/" target="_blank" rel="noopener" style="text-decoration:underline">/faq/</a>.</p>
        </div>
        <div class="panel-actions">
          <a href="/faq/" target="_blank" rel="noopener" class="btn ghost small">Xem trang FAQ ↗</a>
          <button type="button" id="add-faq-btn" class="btn primary">+ Thêm câu hỏi</button>
        </div>
      </div>

      <div class="stack-list">
        ${list
          .map(
            (item, idx) => `
          <div class="card">
            <div class="item-toolbar">
              <span class="item-index">Câu hỏi #${idx + 1}</span>
              <div class="item-btns">
                <button type="button" class="icon-btn" data-qmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="icon-btn" data-qmove="${idx}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="icon-btn danger" data-qdel="${idx}">×</button>
              </div>
            </div>
            <div class="stack-list">
              <label class="field">
                <span>Nhóm chuyên mục</span>
                <select data-qfield="${idx}" data-key="group">
                  ${FAQ_GROUP_OPTS.map(
                    (g) => `<option value="${g.id}" ${(item.group || "approach") === g.id ? "selected" : ""}>${g.label}</option>`,
                  ).join("")}
                </select>
              </label>
              <div class="grid-2">
                <label class="field">
                  <span>Câu hỏi (Tiếng Anh)</span>
                  <input type="text" data-qfield="${idx}" data-key="qEn" value="${esc(item.qEn || "")}" />
                </label>
                <label class="field">
                  <span>Câu hỏi (Tiếng Việt)</span>
                  <input type="text" data-qfield="${idx}" data-key="qVi" value="${esc(item.qVi || "")}" />
                </label>
              </div>
              <div class="grid-2">
                <label class="field">
                  <span>Câu trả lời (Tiếng Anh)</span>
                  <textarea data-qfield="${idx}" data-key="aEn">${esc(item.aEn || "")}</textarea>
                </label>
                <label class="field">
                  <span>Câu trả lời (Tiếng Việt)</span>
                  <textarea data-qfield="${idx}" data-key="aVi">${esc(item.aVi || "")}</textarea>
                </label>
              </div>
            </div>
          </div>`,
          )
          .join("")}
      </div>`;

    $("add-faq-btn").onclick = () => {
      list.push({
        group: "approach",
        qEn: "New question...",
        qVi: "Câu hỏi mới...",
        aEn: "Write your clear answer here.",
        aVi: "Nhập câu trả lời chi tiết tại đây.",
      });
      markDirty(true);
      render();
    };

    root.querySelectorAll("[data-qfield]").forEach((el) => {
      const syncField = () => {
        list[Number(el.dataset.qfield)][el.dataset.key] = el.value;
        markDirty(true);
      };
      el.oninput = syncField;
      el.onchange = syncField;
    });

    root.querySelectorAll("[data-qmove]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.qmove);
        const j = i + Number(btn.dataset.dir);
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        markDirty(true);
        render();
      };
    });

    root.querySelectorAll("[data-qdel]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Xóa câu hỏi này?")) return;
        list.splice(Number(btn.dataset.qdel), 1);
        markDirty(true);
        render();
      };
    });
  }

  /* --- 9. CONTACT, SOCIAL LINKS & INSTAGRAM FEED --- */

  function renderContactTab(root) {
    const c = state.contact || {};
    state.contact = c;
    const ig = state.instagramFeed || {};
    state.instagramFeed = ig;

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Liên hệ, Mạng xã hội &amp; Instagram Feed</h1>
          <p>Thay đổi tại đây sẽ tự động cập nhật đồng bộ ở Footer (PC &amp; Mobile), Menu, nút Chat nhanh và trang Liên hệ.</p>
        </div>
        <div class="panel-actions">
          <a href="/contact/" target="_blank" rel="noopener" class="btn ghost small">Xem trang Liên hệ ↗</a>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">1. Kênh liên hệ &amp; Mạng xã hội</h2>
        <div class="stack-list">
          <div class="grid-3">
            <label class="field">
              <span>Email hiển thị trên web</span>
              <input type="email" id="ct-email" value="${esc(c.email || "")}" placeholder="sinx.photo@gmail.com" />
            </label>
            <label class="field">
              <span>Số WhatsApp (chỉ nhập số, có mã vùng 84)</span>
              <input type="tel" id="ct-wa" value="${esc(c.whatsapp || "")}" placeholder="84358969306" />
            </label>
            <label class="field">
              <span>Số WhatsApp hiển thị đẹp</span>
              <input type="text" id="ct-wa-disp" value="${esc(c.whatsappDisplay || "")}" placeholder="+84 358 969 306" />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Tên Facebook hiển thị</span>
              <input type="text" id="ct-fb-handle" value="${esc(c.facebookHandle || "")}" placeholder="SINX PHOTO" />
            </label>
            <label class="field">
              <span>Đường dẫn trang Facebook</span>
              <input type="url" id="ct-fb-url" value="${esc(c.facebookUrl || "")}" placeholder="https://www.facebook.com/..." />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Tên Instagram (@handle)</span>
              <input type="text" id="ct-ig-handle" value="${esc(c.instagramHandle || "")}" placeholder="@sinx.photo" />
            </label>
            <label class="field">
              <span>Đường dẫn trang Instagram</span>
              <input type="url" id="ct-ig-url" value="${esc(c.instagramUrl || "")}" placeholder="https://www.instagram.com/sinx.photo/" />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Tên Pinterest (@handle)</span>
              <input type="text" id="ct-pin-handle" value="${esc(c.pinterestHandle || "@sinxphoto")}" placeholder="@sinxphoto" />
            </label>
            <label class="field">
              <span>Đường dẫn trang Pinterest</span>
              <input type="url" id="ct-pin-url" value="${esc(c.pinterestUrl || "https://www.pinterest.com/sinxphoto/")}" placeholder="https://www.pinterest.com/sinxphoto/" />
            </label>
          </div>

          <div class="grid-2">
            <label class="field">
              <span>Tên YouTube (@handle)</span>
              <input type="text" id="ct-yt-handle" value="${esc(c.youtubeHandle || "@sinxphoto")}" placeholder="@sinxphoto" />
            </label>
            <label class="field">
              <span>Đường dẫn kênh YouTube</span>
              <input type="url" id="ct-yt-url" value="${esc(c.youtubeUrl || "https://www.youtube.com/@sinxphoto")}" placeholder="https://www.youtube.com/@sinxphoto" />
            </label>
          </div>

          <div class="grid-3">
            <label class="field">
              <span>Số Zalo (để trống nếu không dùng)</span>
              <input type="tel" id="ct-zalo" value="${esc(c.zalo || "")}" placeholder="0358969306" />
            </label>
            <label class="field">
              <span>Thời gian phản hồi (EN)</span>
              <input type="text" id="ct-resp-en" value="${esc(c.responseTimeEn || "")}" />
            </label>
            <label class="field">
              <span>Thời gian phản hồi (VI)</span>
              <input type="text" id="ct-resp-vi" value="${esc(c.responseTimeVi || "")}" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">2. Dải bài đăng Instagram tự động (Behold.so)</h2>
        <div class="stack-list">
          <div class="grid-2">
            <label class="field">
              <span>Tên hiển thị mục Instagram</span>
              <input type="text" id="ig-handle" value="${esc(ig.handle || c.instagramHandle || "@sinx.photo")}" />
            </label>
            <label class="field">
              <span>Link trang cá nhân Instagram</span>
              <input type="url" id="ig-profile" value="${esc(ig.profileUrl || c.instagramUrl || "")}" />
            </label>
          </div>

          <label class="field">
            <span>Link Behold JSON Feed (tự đồng bộ bài viết mới từ Instagram)</span>
            <input type="url" id="ig-feed-url" value="${esc(ig.feedJsonUrl || "")}" placeholder="https://feeds.behold.so/..." />
          </label>

          <div class="backup-bar">
            <span class="hint">Khi bạn vừa đăng bài mới lên Instagram hoặc đổi link Behold, bấm nút bên phải để làm mới cache trên trình duyệt này.</span>
            <button type="button" id="clear-ig-cache-btn" class="btn small">Làm mới cache Instagram</button>
          </div>
        </div>
      </div>`;

    const bindC = (id, key) => {
      $(id).oninput = () => {
        c[key] = $(id).value;
        markDirty(true);
      };
    };
    bindC("ct-email", "email");
    $("ct-wa").oninput = () => {
      c.whatsapp = $("ct-wa").value.replace(/[^0-9]/g, "");
      $("ct-wa").value = c.whatsapp;
      markDirty(true);
    };
    bindC("ct-wa-disp", "whatsappDisplay");
    bindC("ct-fb-handle", "facebookHandle");
    bindC("ct-fb-url", "facebookUrl");
    bindC("ct-ig-handle", "instagramHandle");
    bindC("ct-ig-url", "instagramUrl");
    bindC("ct-pin-handle", "pinterestHandle");
    bindC("ct-pin-url", "pinterestUrl");
    bindC("ct-yt-handle", "youtubeHandle");
    bindC("ct-yt-url", "youtubeUrl");
    bindC("ct-zalo", "zalo");
    bindC("ct-resp-en", "responseTimeEn");
    bindC("ct-resp-vi", "responseTimeVi");

    $("ig-handle").oninput = () => {
      ig.handle = $("ig-handle").value;
      markDirty(true);
    };
    $("ig-profile").oninput = () => {
      ig.profileUrl = $("ig-profile").value;
      markDirty(true);
    };
    $("ig-feed-url").oninput = () => {
      ig.feedJsonUrl = $("ig-feed-url").value.trim();
      markDirty(true);
    };

    $("clear-ig-cache-btn").onclick = () => {
      try {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith("sinx-ig-cache:")) localStorage.removeItem(k);
        }
        showToast("Đã xóa bộ nhớ đệm Instagram — mở trang chủ sẽ tải bài mới nhất ngay!", "ok");
      } catch {
        showToast("Không thể truy cập localStorage trên trình duyệt này.", "err");
      }
    };
  }

  /* --- 10. PRIVATE CLIENT GALLERIES --- */

  function getClientGalleryLinks(g) {
    let zipUrl = String((g && g.downloadZipUrl) || "").trim();
    let folderUrl = String((g && g.folderUrl) || "").trim();
    const legacy = String((g && g.downloadAllUrl) || "").trim();
    if (!zipUrl && !folderUrl && legacy) {
      if (/\/file\/d\/|[?&]id=|\.zip(\?|$)/i.test(legacy) && !/\/folders\//i.test(legacy)) {
        zipUrl = legacy;
      } else {
        folderUrl = legacy;
      }
    }
    return { zipUrl, folderUrl };
  }

  function describeClientLinkHint(url, mode) {
    const val = String(url || "").trim();
    if (!val) {
      return mode === "zip"
        ? { cls: "hint", text: "Dán link file .zip trên Google Drive (dạng /file/d/...). Web tự chuyển sang chế độ bấm là tải thẳng." }
        : { cls: "hint", text: "Dán link thư mục Google Drive (dạng /drive/folders/...) để khách xem & lưu từng ảnh trên điện thoại." };
    }
    const isDriveFolder = /drive\.google\.com\/drive\/.*folders\//i.test(val);
    const isDriveFile = /drive\.google\.com\/(file\/d\/|open\?id=|uc\?)|drive\.usercontent\.google\.com\/download/i.test(val);
    if (mode === "zip") {
      if (isDriveFolder) {
        return {
          cls: "hint warn",
          text: "⚠ Đây là link thư mục (/folders/). Hãy dán link này sang ô Link thư mục bên phải, còn ô này dành cho link file .zip (/file/d/...).",
        };
      }
      if (isDriveFile) {
        return {
          cls: "hint ok",
          text: "✓ Đã nhận link file Google Drive — web tự chuyển sang chế độ bấm là tải thẳng về máy.",
        };
      }
      return {
        cls: "hint ok",
        text: "✓ Đã gắn link tải trực tiếp.",
      };
    }
    if (isDriveFile) {
      return {
        cls: "hint warn",
        text: "⚠ Đây là link 1 file lẻ (/file/d/). Nếu đây là file .zip, hãy dán vào ô Link file .zip bên trái.",
      };
    }
    if (isDriveFolder) {
      return {
        cls: "hint ok",
        text: "✓ Đã nhận link thư mục Google Drive — khách mở trên điện thoại xem & tải từng tấm rất tiện.",
      };
    }
    return {
      cls: "hint ok",
      text: "✓ Đã gắn link xem ảnh trực tuyến.",
    };
  }

  function renderClientsTab(root) {
    const list = state.clientGalleries || [];
    state.clientGalleries = list;

    if (editingClientIdx !== null && list[editingClientIdx]) {
      const g = list[editingClientIdx];
      g.photos = g.photos || [];
      const links = getClientGalleryLinks(g);
      if (g.downloadZipUrl === undefined && links.zipUrl) g.downloadZipUrl = links.zipUrl;
      if (g.folderUrl === undefined && links.folderUrl) g.folderUrl = links.folderUrl;
      const zipHint = describeClientLinkHint(g.downloadZipUrl, "zip");
      const folderHint = describeClientLinkHint(g.folderUrl, "folder");
      const coverKey = g.cover || (g.photos[0] && g.photos[0].photo) || "saigon-blossoms";
      const makeShareUrl = (code) => `https://sinxphoto.com/clients/?code=${encodeURIComponent(code || "")}`;
      const shareUrl = makeShareUrl(g.code);
      root.innerHTML = `
        <div class="panel-head">
          <div>
            <button type="button" id="back-clients-btn" class="btn subtle small" style="margin-bottom:8px;padding-left:0">← Danh sách Album khách</button>
            <h1 id="cg-head-title">${esc(g.couple || "Album khách riêng")}</h1>
            <p>Link gửi khách: <strong id="cg-share-url">${esc(shareUrl)}</strong></p>
          </div>
          <div class="panel-actions">
            <button type="button" id="copy-client-link" class="btn small">Sao chép link gửi khách</button>
            <a id="open-client-preview" href="/clients/?code=${encodeURIComponent(g.code || "")}" target="_blank" rel="noopener" class="btn ghost small">Mở xem ↗</a>
            <button type="button" id="del-client-btn" class="btn danger small">Xóa album khách</button>
          </div>
        </div>

        <div class="card">
          <div class="split-preview">
            <div>
              <div class="preview-box landscape">
                <img src="${esc(thumbUrl(coverKey))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(coverKey))}'" style="${esc(photoImgStyle(coverKey))}" alt="" />
              </div>
              <div class="preview-actions">
                <button type="button" id="cg-focal-cover" class="btn small">✂ Chỉnh vùng ảnh</button>
                <button type="button" id="cg-pick-cover" class="btn small">Đổi ảnh bìa</button>
                <label class="btn primary small file-btn">
                  + Tải bìa mới
                  <input type="file" id="cg-upload-cover" accept="image/*" hidden />
                </label>
              </div>
            </div>

            <div class="stack-list">
              <div class="grid-3">
                <label class="field">
                  <span>Tên cặp đôi</span>
                  <input type="text" id="cg-couple" value="${esc(g.couple || "")}" />
                </label>
                <label class="field">
                  <span>Mã truy cập (viết liền, in hoa)</span>
                  <input type="text" id="cg-code" value="${esc(g.code || "")}" />
                </label>
                <label class="field">
                  <span>Ngày chụp (VI / EN)</span>
                  <input type="text" id="cg-date" value="${esc(g.dateVi || g.dateEn || "")}" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Tiêu đề bộ ảnh (EN)</span>
                  <input type="text" id="cg-title-en" value="${esc(g.titleEn || "")}" placeholder="Wedding Day · Saigon" />
                </label>
                <label class="field">
                  <span>Tiêu đề bộ ảnh (VI)</span>
                  <input type="text" id="cg-title-vi" value="${esc(g.titleVi || "")}" placeholder="Phóng sự cưới · Sài Gòn" />
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Link file .zip tải toàn bộ (Bấm là tải về máy luôn)</span>
                  <input type="url" id="cg-zip-url" value="${esc(g.downloadZipUrl || "")}" placeholder="https://drive.google.com/file/d/.../view" />
                  <small id="cg-zip-hint" class="${esc(zipHint.cls)}" style="margin-top:4px;display:block;line-height:1.45">${esc(zipHint.text)}</small>
                </label>
                <label class="field">
                  <span>Link thư mục Google Drive (Xem &amp; tải từng ảnh trên điện thoại)</span>
                  <input type="url" id="cg-folder-url" value="${esc(g.folderUrl || "")}" placeholder="https://drive.google.com/drive/folders/..." />
                  <small id="cg-folder-hint" class="${esc(folderHint.cls)}" style="margin-top:4px;display:block;line-height:1.45">${esc(folderHint.text)}</small>
                </label>
              </div>

              <div class="grid-2">
                <label class="field">
                  <span>Lời nhắn cho cặp đôi (EN)</span>
                  <textarea id="cg-note-en">${esc(g.noteEn || "")}</textarea>
                </label>
                <label class="field">
                  <span>Lời nhắn cho cặp đôi (VI)</span>
                  <textarea id="cg-note-vi">${esc(g.noteVi || "")}</textarea>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">Ảnh xem trước trên web — Tùy chọn (${g.photos.length} tấm)</h2>
          <p class="hint" style="margin:-6px 0 14px">
            <strong>Không bắt buộc:</strong> Nếu để trống (0 tấm), khi khách nhập mã, trang sẽ hiển thị dạng <strong>thiệp bàn giao tối giản</strong> chỉ gồm ảnh bìa, thông tin, lời nhắn và các nút tải ảnh (không tốn dung lượng R2).
          </p>
          <div class="dropzone">
            <strong>Chỉ cần tải lên khi bạn muốn khách xem ảnh trực tiếp &amp; thả tim chọn ảnh in ngay trên web</strong>
            <div class="dropzone-controls">
              <label class="btn primary file-btn">
                + Chọn nhiều ảnh từ máy
                <input type="file" id="cg-bulk-upload" accept="image/*" multiple hidden />
              </label>
            </div>
          </div>
          <div class="photos-grid">
            ${g.photos
              .map(
                (p, i) => `
              <div class="photo-tile">
                <div class="photo-tile-thumb">
                  <img src="${esc(thumbUrl(p.photo))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(p.photo))}'" alt="" loading="lazy" />
                  <span class="photo-tile-badge">${esc(p.id || `#${i + 1}`)}</span>
                </div>
                <div class="photo-tile-body">
                  <div class="photo-tile-actions">
                    <span class="hint">${esc(p.id || "")}</span>
                    <button type="button" class="icon-btn danger" data-cgdel="${i}">×</button>
                  </div>
                </div>
              </div>`,
              )
              .join("")}
          </div>
        </div>`;

      $("back-clients-btn").onclick = () => {
        editingClientIdx = null;
        render();
      };
      $("copy-client-link").onclick = async () => {
        const currentUrl = makeShareUrl(g.code);
        try {
          await navigator.clipboard.writeText(currentUrl);
          showToast("Đã sao chép link gửi khách!", "ok");
        } catch {
          showToast(currentUrl);
        }
      };
      $("del-client-btn").onclick = () => {
        if (!confirm(`Xóa album riêng của ${g.couple}?`)) return;
        list.splice(editingClientIdx, 1);
        editingClientIdx = null;
        markDirty(true);
        render();
      };
      $("cg-focal-cover").onclick = () => {
        openFocalEditor(coverKey, `Chỉnh vùng hiển thị & Zoom ảnh bìa khách "${g.couple}"`, null, {
          pcRatio: "16 / 10",
          mobileRatio: "4 / 3",
          pcLabel: "PC (Ngang 16:10)",
          mobileLabel: "Mobile (Ngang 4:3)",
        });
      };
      $("cg-pick-cover").onclick = () => {
        openPhotoPicker((photoKey) => {
          g.cover = photoKey;
          markDirty(true);
          render();
        });
      };
      $("cg-upload-cover").onchange = async (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;
        await runBatchPhotoUpload([files[0]], "clcov", (photoId) => {
          g.cover = photoId;
        });
        e.target.value = "";
      };
      $("cg-couple").oninput = (e) => {
        g.couple = e.target.value;
        const headTitle = $("cg-head-title");
        if (headTitle) headTitle.textContent = g.couple || "Album khách riêng";
        markDirty(true);
      };
      $("cg-code").oninput = (e) => {
        g.code = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
        e.target.value = g.code;
        const urlEl = $("cg-share-url");
        if (urlEl) urlEl.textContent = makeShareUrl(g.code);
        const prevEl = $("open-client-preview");
        if (prevEl) prevEl.href = `/clients/?code=${encodeURIComponent(g.code || "")}`;
        markDirty(true);
      };
      $("cg-date").oninput = (e) => {
        g.dateEn = e.target.value;
        g.dateVi = e.target.value;
        markDirty(true);
      };
      $("cg-title-en").oninput = (e) => {
        g.titleEn = e.target.value;
        markDirty(true);
      };
      $("cg-title-vi").oninput = (e) => {
        g.titleVi = e.target.value;
        markDirty(true);
      };
      const syncLinkHint = (id, val, mode) => {
        const el = $(id);
        if (!el) return;
        const h = describeClientLinkHint(val, mode);
        el.className = h.cls;
        el.textContent = h.text;
      };
      $("cg-zip-url").oninput = (e) => {
        g.downloadZipUrl = e.target.value.trim();
        g.downloadAllUrl = g.downloadZipUrl || g.folderUrl || "";
        syncLinkHint("cg-zip-hint", g.downloadZipUrl, "zip");
        markDirty(true);
      };
      $("cg-folder-url").oninput = (e) => {
        g.folderUrl = e.target.value.trim();
        g.downloadAllUrl = g.downloadZipUrl || g.folderUrl || "";
        syncLinkHint("cg-folder-hint", g.folderUrl, "folder");
        markDirty(true);
      };
      $("cg-note-en").oninput = (e) => {
        g.noteEn = e.target.value;
        markDirty(true);
      };
      $("cg-note-vi").oninput = (e) => {
        g.noteVi = e.target.value;
        markDirty(true);
      };
      $("cg-bulk-upload").onchange = async (e) => {
        await runBatchPhotoUpload(e.target.files, `cl-${slugify(g.code || "gal").slice(0, 8)}`, (photoId, file) => {
          const num = String(g.photos.length + 1).padStart(3, "0");
          g.photos.push({
            id: `SINX-${num}`,
            photo: photoId,
            captionEn: file.name.replace(/\.[^.]+$/, ""),
            captionVi: file.name.replace(/\.[^.]+$/, ""),
          });
          if (!g.cover) g.cover = photoId;
        });
        e.target.value = "";
      };
      root.querySelectorAll("[data-cgdel]").forEach((btn) => {
        btn.onclick = () => {
          g.photos.splice(Number(btn.dataset.cgdel), 1);
          markDirty(true);
          render();
        };
      });
      return;
    }

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Album riêng cho khách (Client Galleries)</h1>
          <p>Tạo mã truy cập riêng kèm link file .zip tải nhanh và link thư mục Google Drive để bàn giao cho khách.</p>
        </div>
        <div class="panel-actions">
          <button type="button" id="new-client-btn" class="btn primary">+ Tạo album khách mới</button>
        </div>
      </div>

      <div class="albums-grid">
        ${list
          .map((g, i) => {
            const links = getClientGalleryLinks(g);
            const photoCount = (g.photos || []).length;
            const badge =
              photoCount > 0
                ? `${photoCount} ảnh`
                : links.zipUrl && links.folderUrl
                  ? "ZIP + Folder"
                  : links.zipUrl
                    ? "File .zip"
                    : links.folderUrl
                      ? "Drive Folder"
                      : "Chưa gắn link";
            return `
          <article class="album-card">
            <div class="album-card-cover" data-open-cg="${i}">
              <img src="${esc(thumbUrl(g.cover || (g.photos && g.photos[0] && g.photos[0].photo) || "saigon-blossoms"))}" alt="" loading="lazy" />
              <span class="album-card-cat">MÃ: ${esc(g.code)}</span>
              <span class="album-card-count">${esc(badge)}</span>
            </div>
            <div class="album-card-body">
              <h2 class="album-card-title">${esc(g.couple)}</h2>
              <p class="album-card-sub">${esc(g.dateVi || g.dateEn || "")}</p>
              <div class="album-card-foot">
                <button type="button" class="btn primary small" data-open-cg="${i}">Chỉnh sửa</button>
                <a href="/clients/?code=${encodeURIComponent(g.code)}" target="_blank" rel="noopener" class="btn ghost small">Mở xem ↗</a>
              </div>
            </div>
          </article>`;
          })
          .join("")}
      </div>`;

    $("new-client-btn").onclick = () => {
      const code = `SINX${Math.floor(100 + Math.random() * 900)}`;
      list.unshift({
        code,
        couple: "Cặp đôi mới",
        dateEn: "2026 · Saigon",
        dateVi: "2026 · Sài Gòn",
        titleEn: "Wedding Gallery · Saigon",
        titleVi: "Album Ảnh Cưới · Sài Gòn",
        downloadZipUrl: "",
        folderUrl: "",
        downloadAllUrl: "",
        noteEn: "Thank you for trusting SINX PHOTO to preserve your story. Your full high-resolution gallery is ready below.",
        noteVi: "Cảm ơn hai bạn đã tin tưởng SINX PHOTO lưu giữ những khoảnh khắc trọn vẹn nhất. Trọn bộ ảnh gốc độ phân giải cao đã sẵn sàng bên dưới.",
        cover: Object.keys(state.photos || {})[0] || "saigon-blossoms",
        photos: [],
      });
      editingClientIdx = 0;
      markDirty(true);
      render();
    };

    root.querySelectorAll("[data-open-cg]").forEach((el) => {
      el.onclick = () => {
        editingClientIdx = Number(el.dataset.openCg);
        render();
      };
    });
  }

  /* --- 11. R2 MEDIA LIBRARY & JSON BACKUP/RESTORE --- */

  function renderMediaTab(root) {
    const keys = Object.keys(state.photos || {}).reverse();
    const pct = Math.min(100, (usageInfo.bytes / (usageInfo.limitBytes || 1)) * 100);

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Kho ảnh Cloudflare R2 &amp; Sao lưu</h1>
          <p>Đang dùng <strong>${formatBytes(usageInfo.bytes)} / 10 GB</strong> miễn phí (${usageInfo.files} file trên kho Cloudflare R2 — phân phối trực tiếp tại sinxphoto.com/media).</p>
        </div>
        <div class="panel-actions">
          <label class="btn primary file-btn">
            + Tải ảnh lên kho R2
            <input type="file" id="media-bulk-upload" accept="image/*" multiple hidden />
          </label>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <h2 class="card-title">Sao lưu &amp; Khôi phục toàn bộ nội dung website (.JSON)</h2>
        <div class="backup-bar">
          <span class="hint">Tải về 1 file JSON chứa toàn bộ albums, chữ, bảng giá, blog, FAQ, cảm nhận và cấu hình liên hệ để cất giữ an toàn bất cứ lúc nào.</span>
          <div class="panel-actions">
            <button type="button" id="export-json-btn" class="btn small">⬇ Tải bản sao lưu (.json)</button>
            <label class="btn ghost small file-btn">
              ⬆ Khôi phục từ file (.json)
              <input type="file" id="import-json-input" accept="application/json,.json" hidden />
            </label>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:8px">
          <span>Dung lượng R2 Free (10 GB / tháng — Miễn phí băng thông 100%)</span>
          <strong>${pct.toFixed(1)}%</strong>
        </div>
        <div class="progress-track" style="background:#ece8de;height:8px">
          <div class="progress-fill" style="width:${Math.max(1, pct)}%;background:var(--accent)"></div>
        </div>
      </div>

      <div class="photos-grid">
        ${keys
          .map((key) => {
            const meta = state.photos[key];
            const uses = countPhotoUsage(key);
            const isR2 = Boolean(extractR2PhotoRelBase(meta));
            const dims = meta && meta.w && meta.h ? `${meta.w}×${meta.h}` : isR2 ? "R2" : "Mẫu sẵn";
            return `
            <div class="photo-tile">
              <div class="photo-tile-thumb">
                <img src="${esc(thumbUrl(key))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(key))}'" alt="${esc(key)}" loading="lazy" />
                <span class="photo-tile-badge">${esc(dims)}</span>
              </div>
              <div class="photo-tile-body">
                <div class="hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(key)}">${esc(key)}</div>
                <div class="photo-tile-actions">
                  <span class="hint">${uses > 0 ? `Đang dùng (${uses})` : "Chưa dùng"}</span>
                  ${
                    isR2
                      ? `<button type="button" class="btn danger small" data-rm-media="${esc(key)}" ${uses > 0 ? 'title="Hãy gỡ khỏi album trước khi xóa file R2" disabled' : ""}>Xóa R2</button>`
                      : `<span class="hint">Ảnh gốc</span>`
                  }
                </div>
              </div>
            </div>`;
          })
          .join("")}
      </div>`;

    $("export-json-btn").onclick = () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        site: "sinxphoto.com",
        data: state,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sinxphoto-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Đã tải file sao lưu JSON về máy!", "ok");
    };

    $("import-json-input").onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const rawData = parsed && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
        if (!rawData || typeof rawData !== "object" || (!rawData.stories && !rawData.photos && !rawData.homeCopy)) {
          throw new Error("File JSON không đúng định dạng sao lưu SINX PHOTO.");
        }
        if (!confirm("Khôi phục dữ liệu từ file sao lưu này? Bạn vẫn cần bấm 'Lưu & Đăng lên Web' sau đó để áp dụng lên website.")) {
          return;
        }
        state = buildInitialState(rawData);
        markDirty(true);
        render();
        showToast("Đã nạp bản sao lưu — hãy kiểm tra rồi bấm 'Lưu & Đăng lên Web'!", "ok");
      } catch (err) {
        showToast(`Lỗi đọc file sao lưu: ${err.message}`, "err");
      }
    };

    $("media-bulk-upload").onchange = async (e) => {
      await runBatchPhotoUpload(e.target.files, "lib");
      e.target.value = "";
    };

    root.querySelectorAll("[data-rm-media]").forEach((btn) => {
      btn.onclick = async () => {
        const key = btn.dataset.rmMedia;
        if (!confirm(`Xóa vĩnh viễn ảnh "${key}" khỏi kho Cloudflare R2?`)) return;
        const r2Keys = r2KeysForPhoto(key, state.photos[key]);
        btn.disabled = true;
        try {
          if (r2Keys.length) {
            await fetch("/api/admin/delete-media", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ keys: r2Keys }),
            });
          }
          delete state.photos[key];
          await saveState(true);
          showToast("Đã xóa file khỏi R2 và giải phóng dung lượng!", "ok");
          render();
        } catch (err) {
          showToast(`Lỗi xóa R2: ${err.message}`, "err");
          btn.disabled = false;
        }
      };
    });
  }

  /* ------------------------------------------------------------------------
     Global Event Wiring
     ------------------------------------------------------------------------ */

  $("toggle-pw").onclick = () => {
    const inp = $("login-password");
    const showing = inp.type === "text";
    inp.type = showing ? "password" : "text";
    $("toggle-pw").textContent = showing ? "Hiện" : "Ẩn";
  };

  $("retry-status-btn").onclick = () => checkStatus();

  $("login-form").onsubmit = async (e) => {
    e.preventDefault();
    const errEl = $("login-error");
    const submitBtn = $("login-submit");
    const rememberEl = $("login-remember");
    const remember = Boolean(rememberEl && rememberEl.checked);
    errEl.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang kiểm tra...";
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: $("login-password").value,
          remember,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        errEl.textContent = json.error || "Mật khẩu không đúng.";
        errEl.hidden = false;
        return;
      }
      setActiveTabSession(!remember);
      await checkStatus();
      $("login-password").value = "";
      showToast(
        remember
          ? "Đã đăng nhập & ghi nhớ trên trình duyệt này!"
          : "Đã đăng nhập (phiên tạm — sẽ hỏi mật khẩu lại lần sau).",
        "ok",
      );
    } catch {
      errEl.textContent = "Không thể kết nối máy chủ Cloudflare.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Đăng nhập Admin Studio";
    }
  };

  $("logout-btn").onclick = async () => {
    if (dirty && !confirm("Bạn có thay đổi chưa lưu. Vẫn muốn đăng xuất?")) return;
    setActiveTabSession(false);
    await fetch("/api/admin/logout", { method: "POST" });
    dirty = false;
    state = null;
    $("login-password").value = "";
    if ($("login-remember")) $("login-remember").checked = false;
    await checkStatus();
  };

  $("save-all-btn").onclick = () => saveState(false);

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.tab;
      editingStorySlug = null;
      editingBlogId = null;
      editingClientIdx = null;
      render();
    };
  });

  $("picker-close").onclick = () => $("photo-picker-dialog").close();

  $("picker-file-input").onchange = async (e) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    $("photo-picker-dialog").close();
    const ids = await runBatchPhotoUpload([files[0]], "pick");
    e.target.value = "";
    if (ids.length && pickerCallback) {
      pickerCallback(ids[0]);
      pickerCallback = null;
      markDirty(true);
      render();
    }
  };

  window.addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  initFocalModalEvents();
  checkStatus();
})();
