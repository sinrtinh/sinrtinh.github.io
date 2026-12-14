/* ==========================================================================
   SINX PHOTO — Admin Studio (Cloudflare Workers + R2 Media Manager)
   Zero-code visual CMS for Hero, Photography Albums, About Us, Videography,
   Testimonials, Private Client Galleries, and Cloudflare R2 Media Library.
   ========================================================================== */

(() => {
  const DEFAULT_CFG = window.SINX_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  const CATEGORIES = [
    { id: "couple", label: "Couple", labelVi: "Cặp đôi" },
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
  ];

  const SIMPLE_SETS = [{ id: "highlights", en: "Highlights", vi: "Highlights" }];

  const FOCAL_PRESETS = [
    { label: "Giữa khung hình (mặc định)", value: "50% 45%" },
    { label: "Ưu tiên phần trên (chân dung)", value: "50% 25%" },
    { label: "Ưu tiên phần dưới", value: "50% 72%" },
    { label: "Lệch sang trái", value: "30% 45%" },
    { label: "Lệch sang phải", value: "70% 45%" },
  ];

  let mediaOrigin = "https://media.sinxphoto.com";
  let state = null;
  let usageInfo = { files: 0, bytes: 0, limitBytes: 10 * 1024 * 1024 * 1024 };
  let activeTab = "albums";
  let albumFilter = "all";
  let editingStorySlug = null;
  let editingClientIdx = null;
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

  function getPhotoMeta(key) {
    const map = (state && state.photos) || {};
    return map[key] || DEFAULT_CFG.photos?.[key] || { base: "/assets/photos/saigon-blossoms" };
  }

  function thumbUrl(key) {
    const meta = getPhotoMeta(key);
    if (meta.url) return meta.url;
    if (meta.format === "jpg") return `${meta.base}-900.jpg`;
    return `${meta.base}-900.webp`;
  }

  function fallbackThumbUrl(key) {
    const meta = getPhotoMeta(key);
    if (meta.url) return meta.url;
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
      photos: clone(DEFAULT_CFG.photos || {}),
      featuredPhotos: clone(DEFAULT_CFG.featuredPhotos || []),
      stories: clone(DEFAULT_CFG.stories || []),
      featuredVideo: clone(DEFAULT_CFG.featuredVideo || {}),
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
      testimonials: clone(DEFAULT_CFG.testimonials || []),
      clientGalleries: clone(DEFAULT_CFG.clientGalleries || []),
    };

    if (!saved || typeof saved !== "object") return base;
    return {
      photos: { ...base.photos, ...(saved.photos || {}) },
      featuredPhotos: Array.isArray(saved.featuredPhotos) && saved.featuredPhotos.length ? saved.featuredPhotos : base.featuredPhotos,
      stories: Array.isArray(saved.stories) && saved.stories.length ? saved.stories : base.stories,
      featuredVideo: { ...base.featuredVideo, ...(saved.featuredVideo || {}) },
      about: { ...base.about, ...(saved.about || {}) },
      testimonials: Array.isArray(saved.testimonials) ? saved.testimonials : base.testimonials,
      clientGalleries: Array.isArray(saved.clientGalleries) ? saved.clientGalleries : base.clientGalleries,
    };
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
        reject(new Error("Không thể đọc file ảnh"));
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

  async function uploadPhotoToR2(file, prefix = "img") {
    const source = await decodeImageFile(file);
    const id = genId(prefix);
    try {
      const w = source.width;
      const h = source.height;
      const sizes = [900, 1600, 2400];

      if (supportsWebPEncode) {
        for (const sz of sizes) {
          const blob = await renderScaledBlob(source, sz, "image/webp", sz === 900 ? 0.84 : 0.86);
          await uploadBinaryToR2(`photos/${id}-${sz}.webp`, blob, "image/webp");
        }
        const jpgFallback = await renderScaledBlob(source, 1600, "image/jpeg", 0.86);
        await uploadBinaryToR2(`photos/${id}-1600.jpg`, jpgFallback, "image/jpeg");
      } else {
        for (const sz of sizes) {
          const blob = await renderScaledBlob(source, sz, "image/jpeg", sz === 900 ? 0.84 : 0.87);
          await uploadBinaryToR2(`photos/${id}-${sz}.jpg`, blob, "image/jpeg");
        }
      }

      const cleanTitle = (file.name || "")
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim();

      state.photos[id] = {
        base: `${mediaOrigin}/photos/${id}`,
        format: supportsWebPEncode ? "webp" : "jpg",
        w,
        h,
        pos: "50% 45%",
        posMobile: "50% 45%",
        altEn: cleanTitle || "SINX PHOTO",
        altVi: cleanTitle || "SINX PHOTO",
      };
      updateStoragePill();
      return id;
    } finally {
      source.close();
    }
  }

  async function runBatchPhotoUpload(fileList, prefix, onEachPhotoId) {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith("image/"));
    if (!files.length) return [];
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
        const photoId = await uploadPhotoToR2(files[i], prefix);
        uploadedIds.push(photoId);
        if (onEachPhotoId) onEachPhotoId(photoId, files[i]);
      }
      setUploadBanner(true, `Đang lưu ${uploadedIds.length} ảnh mới lên sinxphoto.com...`, 96);
      await saveState(true);
      showToast(`Đã tải & lưu ${uploadedIds.length} ảnh lên kho R2 thành công!`, "ok");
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

      if (!st.authenticated) {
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
    if (saving || !state) return;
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
        return;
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
    } catch (err) {
      showToast(`Lỗi lưu dữ liệu: ${err.message}`, "err");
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
    for (const g of state.clientGalleries || []) {
      if (g.cover === key) n++;
      for (const p of g.photos || []) {
        if (p.photo === key) n++;
      }
    }
    return n;
  }

  function r2KeysForPhoto(key, meta) {
    if (!meta || !meta.base || !meta.base.startsWith(mediaOrigin + "/photos/")) return [];
    const relBase = meta.base.slice(mediaOrigin.length + 1); // "photos/<id>"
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
    else if (activeTab === "testimonials") renderTestimonialsTab(root);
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
          <p>Đường dẫn công khai: <strong>sinxphoto.com/portfolio/story/?id=${esc(story.slug)}</strong></p>
        </div>
        <div class="panel-actions">
          <a href="/portfolio/story/?id=${encodeURIComponent(story.slug)}" target="_blank" rel="noopener" class="btn ghost small">Xem Gallery ↗</a>
          <button type="button" id="delete-story-btn" class="btn danger small">Xóa bộ ảnh này</button>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">1. Thông tin bộ ảnh &amp; ảnh bìa</h2>
        <div class="split-preview">
          <div>
            <div class="preview-box landscape">
              <img src="${esc(thumbUrl(story.img))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(story.img))}'" alt="${esc(story.en)}" />
            </div>
            <div class="preview-actions">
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
              <label class="field">
                <span>Mô tả ngắn (EN)</span>
                <textarea id="st-de">${esc(story.de || "")}</textarea>
              </label>
              <label class="field">
                <span>Mô tả ngắn (VI)</span>
                <textarea id="st-dv">${esc(story.dv || "")}</textarea>
              </label>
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

    $("upload-story-cover").onchange = async (e) => {
      const files = e.target.files;
      if (!files || !files.length) return;
      await runBatchPhotoUpload([files[0]], "cover", (photoId) => {
        story.img = photoId;
      });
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
    bindInput("st-de", (v) => {
      story.de = v;
    });
    bindInput("st-dv", (v) => {
      story.dv = v;
    });
    $("st-mono").onchange = (e) => {
      story.mono = e.target.checked;
      markDirty(true);
    };

    const handleBulkFiles = async (fileList) => {
      const targetSet = $("upload-target-set").value;
      await runBatchPhotoUpload(fileList, slugify(story.slug).slice(0, 14), (photoId) => {
        const entry = {
          id: genId("ph"),
          photo: photoId,
          en: story.en || "",
          vi: story.vi || "",
        };
        if (targetSet) entry.set = targetSet;
        story.photos.push(entry);
        if (story.photos.length === 1) {
          story.img = photoId;
        }
      });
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
          en: story.en || "",
          vi: story.vi || "",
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

  /* --- 2. HERO COVER PHOTOS --- */

  function renderHeroTab(root) {
    const list = state.featuredPhotos || [];
    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Ảnh bìa trang chủ (Hero)</h1>
          <p>Khuyên dùng 4–6 tấm ảnh ngang đẹp nhất. Khách vuốt trái/phải trên điện thoại hoặc bấm mũi tên trên máy tính.</p>
        </div>
        <div class="panel-actions">
          <label class="btn primary file-btn">
            + Tải ảnh bìa mới
            <input type="file" id="hero-upload-input" accept="image/*" multiple hidden />
          </label>
          <button type="button" id="hero-pick-btn" class="btn">Chọn từ kho ảnh</button>
        </div>
      </div>

      <div class="stack-list">
        ${list
          .map((item, idx) => {
            const meta = getPhotoMeta(item.photo);
            const curPos = meta.pos || "50% 45%";
            return `
            <div class="card">
              <div class="item-toolbar">
                <span class="item-index">Slide #${idx + 1}</span>
                <div class="item-btns">
                  <button type="button" class="btn small" data-hero-swap="${idx}">Đổi ảnh</button>
                  <button type="button" class="icon-btn" data-hmove="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>↑</button>
                  <button type="button" class="icon-btn" data-hmove="${idx}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
                  <button type="button" class="icon-btn danger" data-hdel="${idx}" ${list.length <= 1 ? "disabled" : ""}>×</button>
                </div>
              </div>
              <div class="hero-item">
                <div class="hero-thumb">
                  <img src="${esc(thumbUrl(item.photo))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(item.photo))}'" style="object-position:${esc(curPos)}" alt="" />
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
                  <label class="field">
                    <span>Điểm lấy nét khi cắt khung Mobile / PC</span>
                    <select data-hpos="${idx}">
                      ${FOCAL_PRESETS.map((fp) => `<option value="${fp.value}" ${curPos === fp.value ? "selected" : ""}>${esc(fp.label)}</option>`).join("")}
                      ${!FOCAL_PRESETS.some((fp) => fp.value === curPos) ? `<option value="${esc(curPos)}" selected>Tùy chỉnh (${esc(curPos)})</option>` : ""}
                    </select>
                  </label>
                </div>
              </div>
            </div>`;
          })
          .join("")}
      </div>`;

    $("hero-upload-input").onchange = async (e) => {
      await runBatchPhotoUpload(e.target.files, "hero", (photoId) => {
        state.featuredPhotos.push({
          photo: photoId,
          en: "SINX PHOTO · Saigon Wedding & Couple Stories",
          vi: "SINX PHOTO · Phóng sự cưới & Cặp đôi Sài Gòn",
        });
      });
      e.target.value = "";
    };

    $("hero-pick-btn").onclick = () => {
      openPhotoPicker((photoKey) => {
        state.featuredPhotos.push({
          photo: photoKey,
          en: "SINX PHOTO · Saigon",
          vi: "SINX PHOTO · Sài Gòn",
        });
        markDirty(true);
        render();
      });
    };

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

    root.querySelectorAll("[data-hpos]").forEach((sel) => {
      sel.onchange = () => {
        const item = list[Number(sel.dataset.hpos)];
        if (state.photos[item.photo]) {
          state.photos[item.photo].pos = sel.value;
          state.photos[item.photo].posMobile = sel.value;
          markDirty(true);
          render();
        }
      };
    });
  }

  /* --- 3. ABOUT US --- */

  function renderAboutTab(root) {
    const a = state.about || {};
    state.about = a;
    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>About Us (Sau ống kính)</h1>
          <p>Chỉnh sửa ảnh chân dung và đoạn giới thiệu hiển thị trên cả trang chủ lẫn trang About Us.</p>
        </div>
      </div>

      <div class="card">
        <div class="split-preview">
          <div>
            <div class="preview-box">
              <img src="${esc(thumbUrl(a.photo || "saigon-balcony"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(a.photo || "saigon-balcony"))}'" alt="About Us" />
            </div>
            <div class="preview-actions">
              <label class="btn primary small file-btn">
                + Tải ảnh mới
                <input type="file" id="about-upload" accept="image/*" hidden />
              </label>
              <button type="button" id="about-pick" class="btn small">Chọn từ kho</button>
            </div>
          </div>

          <div class="stack-list">
            <div class="grid-2">
              <label class="field">
                <span>Tiêu đề (Tiếng Anh)</span>
                <input type="text" id="ab-title-en" value="${esc(a.titleEn || "")}" />
              </label>
              <label class="field">
                <span>Tiêu đề (Tiếng Việt)</span>
                <input type="text" id="ab-title-vi" value="${esc(a.titleVi || "")}" />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Đoạn giới thiệu 1 (EN)</span>
                <textarea id="ab-b1-en">${esc(a.body1En || "")}</textarea>
              </label>
              <label class="field">
                <span>Đoạn giới thiệu 1 (VI)</span>
                <textarea id="ab-b1-vi">${esc(a.body1Vi || "")}</textarea>
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Đoạn giới thiệu 2 (EN)</span>
                <textarea id="ab-b2-en">${esc(a.body2En || "")}</textarea>
              </label>
              <label class="field">
                <span>Đoạn giới thiệu 2 (VI)</span>
                <textarea id="ab-b2-vi">${esc(a.body2Vi || "")}</textarea>
              </label>
            </div>
          </div>
        </div>
      </div>`;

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

    const bind = (id, key) => {
      $(id).oninput = () => {
        a[key] = $(id).value;
        markDirty(true);
      };
    };
    bind("ab-title-en", "titleEn");
    bind("ab-title-vi", "titleVi");
    bind("ab-b1-en", "body1En");
    bind("ab-b1-vi", "body1Vi");
    bind("ab-b2-en", "body2En");
    bind("ab-b2-vi", "body2Vi");
  }

  /* --- 4. VIDEOGRAPHY --- */

  function renderVideoTab(root) {
    const fv = state.featuredVideo || {};
    state.featuredVideo = fv;
    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Videography (Phim cưới trang chủ)</h1>
          <p>Dán link YouTube hoặc Vimeo (khuyên dùng — tải mượt nhất, không tốn dung lượng), hoặc tải trực tiếp file MP4 ngắn (≤ 24 MB).</p>
        </div>
      </div>

      <div class="card">
        <div class="split-preview">
          <div>
            <div class="preview-box landscape">
              <img src="${esc(thumbUrl(fv.posterPhoto || "saigon-blossoms"))}" onerror="this.onerror=null;this.src='${esc(fallbackThumbUrl(fv.posterPhoto || "saigon-blossoms"))}'" alt="Video poster" />
            </div>
            <div class="preview-actions">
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
                <input type="text" id="fv-mp4" value="${esc(fv.mp4Url || "")}" placeholder="https://media.sinxphoto.com/videos/..." />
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
                <input type="text" id="fv-en" value="${esc(fv.en || "")}" />
              </label>
              <label class="field">
                <span>Tiêu đề video (VI)</span>
                <input type="text" id="fv-vi" value="${esc(fv.vi || "")}" />
              </label>
            </div>

            <div class="grid-2">
              <label class="field">
                <span>Mô tả ngắn (EN)</span>
                <textarea id="fv-de">${esc(fv.de || "")}</textarea>
              </label>
              <label class="field">
                <span>Mô tả ngắn (VI)</span>
                <textarea id="fv-dv">${esc(fv.dv || "")}</textarea>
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
      </div>`;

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
    bind("fv-en", "en");
    bind("fv-vi", "vi");
    bind("fv-de", "de");
    bind("fv-dv", "dv");
    bind("fv-tag-en", "tagEn");
    bind("fv-tag-vi", "tagVi");
    bind("fv-dur", "duration");
  }

  /* --- 5. TESTIMONIALS --- */

  function renderTestimonialsTab(root) {
    const list = state.testimonials || [];
    state.testimonials = list;
    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Cảm nhận từ các cặp đôi (Kind Words)</h1>
          <p>Hiển thị ngay phía trên mục Instagram trên trang chủ.</p>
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
                  <input type="text" data-tfield="${idx}" data-key="contextEn" value="${esc(t.contextEn || "")}" />
                </label>
                <label class="field">
                  <span>Bối cảnh / Địa điểm (VI)</span>
                  <input type="text" data-tfield="${idx}" data-key="contextVi" value="${esc(t.contextVi || "")}" />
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
        contextEn: "Saigon · Wedding Day",
        contextVi: "Sài Gòn · Phóng sự cưới",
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

  /* --- 6. PRIVATE CLIENT GALLERIES --- */

  function renderClientsTab(root) {
    const list = state.clientGalleries || [];
    state.clientGalleries = list;

    if (editingClientIdx !== null && list[editingClientIdx]) {
      const g = list[editingClientIdx];
      g.photos = g.photos || [];
      const shareUrl = `https://sinxphoto.com/clients/?code=${encodeURIComponent(g.code || "")}`;
      root.innerHTML = `
        <div class="panel-head">
          <div>
            <button type="button" id="back-clients-btn" class="btn subtle small" style="margin-bottom:8px;padding-left:0">← Danh sách Album khách</button>
            <h1>${esc(g.couple || "Album khách riêng")}</h1>
            <p>Link gửi khách: <strong>${esc(shareUrl)}</strong></p>
          </div>
          <div class="panel-actions">
            <button type="button" id="copy-client-link" class="btn small">Sao chép link gửi khách</button>
            <button type="button" id="del-client-btn" class="btn danger small">Xóa album khách</button>
          </div>
        </div>

        <div class="card">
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
          <div class="grid-2" style="margin-top:14px">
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

        <div class="card">
          <h2 class="card-title">Ảnh giao cho khách (${g.photos.length} tấm)</h2>
          <div class="dropzone">
            <strong>Tải ảnh lên để khách vào xem, thả tim chọn ảnh và bấm gửi lại cho bạn qua email</strong>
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
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast("Đã sao chép link gửi khách!", "ok");
        } catch {
          showToast(shareUrl);
        }
      };
      $("del-client-btn").onclick = () => {
        if (!confirm(`Xóa album riêng của ${g.couple}?`)) return;
        list.splice(editingClientIdx, 1);
        editingClientIdx = null;
        markDirty(true);
        render();
      };
      $("cg-couple").oninput = (e) => {
        g.couple = e.target.value;
        markDirty(true);
      };
      $("cg-code").oninput = (e) => {
        g.code = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
        e.target.value = g.code;
        markDirty(true);
      };
      $("cg-date").oninput = (e) => {
        g.dateEn = e.target.value;
        g.dateVi = e.target.value;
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
          <p>Tạo mã truy cập riêng để khách vào xem, tải ảnh và thả tim chọn ảnh in / chỉnh sửa.</p>
        </div>
        <div class="panel-actions">
          <button type="button" id="new-client-btn" class="btn primary">+ Tạo album khách mới</button>
        </div>
      </div>

      <div class="albums-grid">
        ${list
          .map(
            (g, i) => `
          <article class="album-card">
            <div class="album-card-cover" data-open-cg="${i}">
              <img src="${esc(thumbUrl(g.cover || (g.photos && g.photos[0] && g.photos[0].photo) || "saigon-blossoms"))}" alt="" loading="lazy" />
              <span class="album-card-cat">MÃ: ${esc(g.code)}</span>
              <span class="album-card-count">${(g.photos || []).length} ảnh</span>
            </div>
            <div class="album-card-body">
              <h2 class="album-card-title">${esc(g.couple)}</h2>
              <p class="album-card-sub">${esc(g.dateVi || g.dateEn || "")}</p>
              <div class="album-card-foot">
                <button type="button" class="btn primary small" data-open-cg="${i}">Quản lý ảnh</button>
                <a href="/clients/?code=${encodeURIComponent(g.code)}" target="_blank" rel="noopener" class="btn ghost small">Mở xem ↗</a>
              </div>
            </div>
          </article>`,
          )
          .join("")}
      </div>`;

    $("new-client-btn").onclick = () => {
      const code = `SINX${Math.floor(100 + Math.random() * 900)}`;
      list.unshift({
        code,
        couple: "Cặp đôi mới",
        dateEn: "2026 · Saigon",
        dateVi: "2026 · Sài Gòn",
        noteEn: "Tap the heart icon on your favorite frames, then click Send Selection.",
        noteVi: "Hãy bấm biểu tượng tim vào những tấm ảnh hai bạn thích nhất rồi gửi lại cho Sinx nhé.",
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

  /* --- 7. R2 MEDIA LIBRARY --- */

  function renderMediaTab(root) {
    const keys = Object.keys(state.photos || {}).reverse();
    const pct = Math.min(100, (usageInfo.bytes / (usageInfo.limitBytes || 1)) * 100);

    root.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>Kho ảnh Cloudflare R2</h1>
          <p>Đang dùng <strong>${formatBytes(usageInfo.bytes)} / 10 GB</strong> miễn phí (${usageInfo.files} file trên media.sinxphoto.com).</p>
        </div>
        <div class="panel-actions">
          <label class="btn primary file-btn">
            + Tải ảnh lên kho R2
            <input type="file" id="media-bulk-upload" accept="image/*" multiple hidden />
          </label>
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
            const isR2 = Boolean(meta && meta.base && meta.base.startsWith(mediaOrigin));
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
    errEl.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang kiểm tra...";
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: $("login-password").value }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        errEl.textContent = json.error || "Mật khẩu không đúng.";
        errEl.hidden = false;
        return;
      }
      $("login-password").value = "";
      await checkStatus();
      showToast("Đăng nhập Admin Studio thành công!", "ok");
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
    await fetch("/api/admin/logout", { method: "POST" });
    dirty = false;
    state = null;
    await checkStatus();
  };

  $("save-all-btn").onclick = () => saveState(false);

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.tab;
      editingStorySlug = null;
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

  checkStatus();
})();
