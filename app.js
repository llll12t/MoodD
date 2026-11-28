(function () {
  // Register Service Worker for offline PWA support
  if ("serviceWorker" in navigator) {
    let hasReloadedForSW = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hasReloadedForSW) return;
      hasReloadedForSW = true;
      window.location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  const ASPECT_MODES = [
    { id: "full", label: "เต็มจอ", ratio: null },
    { id: "4:5", label: "4:5", ratio: 4 / 5 },
    { id: "9:16", label: "9:16", ratio: 9 / 16 },
    { id: "1:1", label: "1:1", ratio: 1 }
  ];

  const TIMER_MODES = [0, 3, 5];
  const FILTER_SAMPLE_IMG = "./filter-sample.jpg";

  const state = {
    guideEnabled: false,
    categoryId: window.MOODD_CATEGORIES[0].id,
    template: window.MOODD_TEMPLATES[0],
    isFlipped: false,
    opacity: 0.85,
    aspectIndex: 0,
    timerIndex: 0,
    facingMode: "environment",
    filterId: "normal",
    blurMode: "off", // "off" | "focus" | "portrait"
    blurIntensity: 55,
    focusNorm: { x: 0.5, y: 0.45 },
    stream: null,
    isCountingDown: false,
    rawCaptureCanvas: null,
    capturedThumbUrl: null
  };

  // DOM Elements
  const videoEl = document.getElementById("cameraVideo");
  const cropFrameEl = document.getElementById("cropFrame");
  const overlaySvg = document.getElementById("framingOverlay");
  const focusRingEl = document.getElementById("focusRing");
  const shutterFlashEl = document.getElementById("shutterFlash");
  const countdownEl = document.getElementById("countdownOverlay");
  const fallbackEl = document.getElementById("cameraFallback");
  const fallbackMsgEl = document.getElementById("fallbackMessage");
  const retryCameraBtn = document.getElementById("retryCameraBtn");

  const aspectBtn = document.getElementById("aspectBtn");
  const modeToggleBtn = document.getElementById("modeToggleBtn");
  const modeDrawer = document.getElementById("modeDrawer");
  const filterToggleBtn = document.getElementById("filterToggleBtn");
  const filterDrawer = document.getElementById("filterDrawer");
  const filterStrip = document.getElementById("filterStrip");
  const filmVignette = document.getElementById("filmVignette");
  const activeModeChip = document.getElementById("activeModeChip");
  const activeFilterChip = document.getElementById("activeFilterChip");
  const timerBtn = document.getElementById("timerBtn");
  const timerLabel = document.getElementById("timerLabel");
  const blurToggleBtn = document.getElementById("blurToggleBtn");
  const blurLabel = document.getElementById("blurLabel");
  const flipBtn = document.getElementById("flipBtn");
  const opacityBtn = document.getElementById("opacityBtn");
  const cameraCardEl = document.querySelector(".camera-card");

  const blurPanel = document.getElementById("blurPanel");
  const opacityPanel = document.getElementById("opacityPanel");
  const blurSlider = document.getElementById("blurSlider");
  const blurValue = document.getElementById("blurValue");
  const opacitySlider = document.getElementById("opacitySlider");
  const opacityValue = document.getElementById("opacityValue");
  const tipPill = document.getElementById("tipPill");

  const templateStrip = document.getElementById("templateStrip");
  const categoryStrip = document.getElementById("categoryStrip");
  const lastPhotoBtn = document.getElementById("lastPhotoBtn");
  const lastPhotoImg = document.getElementById("lastPhotoImg");
  const lastPhotoPlaceholder = document.getElementById("lastPhotoPlaceholder");
  const shutterBtn = document.getElementById("shutterBtn");
  const switchCamBtn = document.getElementById("switchCamBtn");

  const previewModal = document.getElementById("previewModal");
  const previewCanvas = document.getElementById("previewCanvas");
  const previewStatus = document.getElementById("previewStatus");
  const processingBadge = document.getElementById("processingBadge");
  const closePreviewBtn = document.getElementById("closePreviewBtn");
  const savePhotoBtn = document.getElementById("savePhotoBtn");

  // MARK: - Camera Management
  async function startCamera() {
    stopCamera();
    fallbackEl.classList.add("hidden");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showFallback("เบราว์เซอร์ไม่รองรับกล้อง หรือไม่ได้เปิดผ่าน HTTPS");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: state.facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });

      state.stream = stream;
      videoEl.srcObject = stream;
      videoEl.classList.toggle("mirrored", state.facingMode === "user");
      await videoEl.play();
    } catch (err) {
      showFallback("ไม่สามารถเปิดกล้องได้ กรุณากดอนุญาตสิทธิ์กล้องใน Safari แล้วลองอีกครั้ง");
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
  }

  function showFallback(message) {
    fallbackMsgEl.textContent = message;
    fallbackEl.classList.remove("hidden");
  }

  // MARK: - Layout & Aspect Ratio
  function updateCropFrameSize() {
    const mode = ASPECT_MODES[state.aspectIndex];
    aspectBtn.textContent = mode.label;

    const cardRect = cameraCardEl ? cameraCardEl.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    const vw = cardRect.width || window.innerWidth;
    const vh = cardRect.height || window.innerHeight;

    if (!mode.ratio) {
      cropFrameEl.style.width = `${Math.round(vw)}px`;
      cropFrameEl.style.height = `${Math.round(vh)}px`;
      return;
    }

    let w = vw;
    let h = w / mode.ratio;

    if (h > vh) {
      h = vh;
      w = h * mode.ratio;
    }

    cropFrameEl.style.width = `${Math.round(w)}px`;
    cropFrameEl.style.height = `${Math.round(h)}px`;
    if (state.guideEnabled) {
      window.renderFramingOverlay(overlaySvg, state.template, state.isFlipped);
    }
  }

  function updateOverlay() {
    if (!state.guideEnabled) {
      overlaySvg.innerHTML = "";
      overlaySvg.style.opacity = "0";
      tipPill.classList.add("hidden");
      if (activeModeChip) activeModeChip.classList.add("hidden");
      modeToggleBtn.classList.remove("has-active");
      updateFocusRingPosition();
      return;
    }

    window.renderFramingOverlay(overlaySvg, state.template, state.isFlipped);
    overlaySvg.style.opacity = String(state.opacity);
    tipPill.textContent = state.template.tip;
    tipPill.classList.remove("hidden");
    const cat = window.MOODD_CATEGORIES.find((c) => c.id === state.categoryId);
    if (activeModeChip) {
      activeModeChip.textContent = `${cat ? cat.title : ""} • ${state.template.title}`;
      activeModeChip.classList.remove("hidden");
    }
    modeToggleBtn.classList.add("has-active");
    updateFocusRingPosition();
  }

  function updateFocusRingPosition() {
    if (state.blurMode !== "focus") {
      focusRingEl.classList.add("hidden");
      return;
    }
    focusRingEl.classList.remove("hidden");
    focusRingEl.style.left = `${state.focusNorm.x * 100}%`;
    focusRingEl.style.top = `${state.focusNorm.y * 100}%`;
  }

  function setDefaultFocusFromTemplate() {
    const b = state.template.box;
    const x = state.isFlipped ? 100 - (b.x + b.w / 2) : b.x + b.w / 2;
    const y = b.y + b.h / 2;
    state.focusNorm = { x: x / 100, y: y / 100 };
    updateFocusRingPosition();
  }

  // MARK: - Category & Template Pickers
  function renderCategories() {
    categoryStrip.innerHTML = "";

    // "ปิดไกด์" option to shoot cleanly without framing overlay
    const offBtn = document.createElement("button");
    offBtn.className = `category-tab ${!state.guideEnabled ? "active" : ""}`;
    offBtn.innerHTML = `<span class="category-dot"></span><span>ปิดไกด์</span>`;
    offBtn.addEventListener("click", () => {
      state.guideEnabled = false;
      renderCategories();
      renderTemplates();
      updateOverlay();
      requestAnimationFrame(updateCropFrameSize);
    });
    categoryStrip.appendChild(offBtn);

    window.MOODD_CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.className = `category-tab ${state.guideEnabled && cat.id === state.categoryId ? "active" : ""}`;
      btn.innerHTML = `<span class="category-dot"></span><span>${cat.title}</span>`;
      btn.addEventListener("click", () => {
        state.guideEnabled = true;
        state.categoryId = cat.id;
        const first = window.MOODD_TEMPLATES.find((t) => t.category === cat.id);
        if (first) state.template = first;
        setDefaultFocusFromTemplate();
        renderCategories();
        renderTemplates();
        updateOverlay();
      });
      categoryStrip.appendChild(btn);
    });
  }

  function renderTemplates() {
    templateStrip.innerHTML = "";
    if (!state.guideEnabled) {
      templateStrip.classList.add("hidden");
      return;
    }
    templateStrip.classList.remove("hidden");
    const list = window.MOODD_TEMPLATES.filter((t) => t.category === state.categoryId);
    list.forEach((tpl) => {
      const btn = document.createElement("button");
      btn.className = `template-chip ${tpl.id === state.template.id ? "active" : ""}`;
      btn.textContent = tpl.title;
      btn.addEventListener("click", () => {
        state.template = tpl;
        setDefaultFocusFromTemplate();
        renderTemplates();
        updateOverlay();
      });
      templateStrip.appendChild(btn);
    });
  }

  // MARK: - Capture & Post-Blur Processing
  function triggerShutter() {
    if (state.isCountingDown || !videoEl.videoWidth) return;

    const seconds = TIMER_MODES[state.timerIndex];
    if (seconds === 0) {
      capturePhotoNow();
      return;
    }

    state.isCountingDown = true;
    let remaining = seconds;
    countdownEl.textContent = String(remaining);
    countdownEl.classList.remove("hidden");

    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        countdownEl.textContent = String(remaining);
      } else {
        clearInterval(interval);
        countdownEl.classList.add("hidden");
        state.isCountingDown = false;
        capturePhotoNow();
      }
    }, 1000);
  }

  async function capturePhotoNow() {
    // Flash animation
    shutterFlashEl.classList.add("active");
    setTimeout(() => shutterFlashEl.classList.remove("active"), 130);

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (!vw || !vh) return;

    // Determine crop rectangle matching visible aspect ratio
    const mode = ASPECT_MODES[state.aspectIndex];
    const targetRatio = mode.ratio || window.innerWidth / window.innerHeight;
    const videoRatio = vw / vh;

    let sx = 0, sy = 0, sw = vw, sh = vh;
    if (videoRatio > targetRatio) {
      sw = Math.round(vh * targetRatio);
      sx = Math.round((vw - sw) / 2);
    } else {
      sh = Math.round(vw / targetRatio);
      sy = Math.round((vh - sh) / 2);
    }

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = sw;
    rawCanvas.height = sh;
    const ctx = rawCanvas.getContext("2d");

    if (state.facingMode === "user") {
      ctx.translate(sw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, sw, sh);

    state.rawCaptureCanvas = rawCanvas;
    openPreviewModal();
  }

  async function openPreviewModal() {
    if (!state.rawCaptureCanvas) return;
    previewModal.classList.remove("hidden");
    await renderPreviewCanvas();
  }

  async function renderPreviewCanvas() {
    if (!state.rawCaptureCanvas) return;

    if (state.blurMode === "portrait") {
      processingBadge.textContent = "กำลังประมวลผล AI เบลอหลัง...";
      processingBadge.classList.remove("hidden");
    }

    const blurredCanvas = document.createElement("canvas");
    const result = await window.MoodDBlur.render(
      state.rawCaptureCanvas,
      blurredCanvas,
      state.blurMode,
      state.focusNorm,
      state.blurIntensity,
      (msg) => {
        processingBadge.textContent = msg;
      }
    );

    window.MoodDFilters.applyToCanvas(blurredCanvas, previewCanvas, state.filterId);

    processingBadge.classList.add("hidden");
    if (result.usedFallback) {
      previewStatus.textContent = result.reason || "ใช้เบลอโฟกัสจุดแทน (ต้องใช้เน็ตครั้งแรกสำหรับ AI)";
    } else if (result.aiSuccess) {
      const preset = window.MoodDFilters.getPreset(state.filterId);
      previewStatus.textContent = preset.id === "normal" ? "AI Portrait เบลอหลัง" : `AI Portrait • ${preset.label}`;
    } else {
      const preset = window.MoodDFilters.getPreset(state.filterId);
      previewStatus.textContent = preset.id === "normal" ? "พรีวิวภาพ" : `พรีวิว • ${preset.label}`;
    }

    // Update bottom-left thumbnail
    try {
      const dataUrl = previewCanvas.toDataURL("image/jpeg", 0.7);
      lastPhotoImg.src = dataUrl;
      lastPhotoImg.classList.remove("hidden");
      lastPhotoPlaceholder.classList.add("hidden");
    } catch (_) {}
  }

  async function saveOrSharePhoto() {
    previewCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const filename = `MoodD-${Date.now()}.jpg`;
      const file = new File([blob], filename, { type: "image/jpeg" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: "MoodD Photo"
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }

      // Fallback direct download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/jpeg", 0.92);
  }

  // MARK: - UI Sync Helpers
  function applyLiveFilter() {
    const preset = window.MoodDFilters.getPreset(state.filterId);
    videoEl.style.filter = preset.cssFilter;

    if (preset.vignette > 0) {
      const v = preset.vignette;
      const tintLayer = preset.tint ? `linear-gradient(${preset.tint}, ${preset.tint}), ` : "";
      filmVignette.style.background = `${tintLayer}radial-gradient(circle, rgba(0,0,0,0) 46%, rgba(0,0,0,${(v * 0.45).toFixed(2)}) 78%, rgba(0,0,0,${v.toFixed(2)}) 100%)`;
      filmVignette.style.opacity = "1";
    } else {
      filmVignette.style.background = "none";
      filmVignette.style.opacity = "0";
    }

    const isActive = preset.id !== "normal";
    filterToggleBtn.classList.toggle("has-active", isActive);
    if (activeFilterChip) {
      activeFilterChip.textContent = preset.label;
      activeFilterChip.classList.toggle("hidden", !isActive);
    }
  }

  function renderFilterStrips() {
    if (!filterStrip) return;
    filterStrip.innerHTML = "";
    window.MoodDFilters.PRESETS.forEach((preset) => {
      const card = document.createElement("button");
      card.className = `filter-thumb-card ${preset.id === state.filterId ? "active" : ""}`;

      const vStyle =
        preset.vignette > 0
          ? `background:${preset.tint ? `linear-gradient(${preset.tint},${preset.tint}),` : ""}radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${preset.vignette}) 100%);`
          : "";

      card.innerHTML = `
        <span class="filter-thumb-box">
          <img class="filter-thumb-img" src="${FILTER_SAMPLE_IMG}" alt="${preset.label}" style="filter:${preset.cssFilter};" />
          <span class="filter-thumb-vignette" style="${vStyle}"></span>
        </span>
        <span class="filter-thumb-label">${preset.label}</span>
      `;

      card.addEventListener("click", () => {
        state.filterId = preset.id;
        applyLiveFilter();
        renderFilterStrips();
      });
      filterStrip.appendChild(card);
    });
  }

  function syncBlurUI() {
    const isActive = state.blurMode !== "off";
    blurToggleBtn.classList.toggle("active", isActive);
    if (state.blurMode === "off") blurLabel.textContent = "เบลอ";
    if (state.blurMode === "focus") blurLabel.textContent = "โฟกัส";
    if (state.blurMode === "portrait") blurLabel.textContent = "AI คน";

    document.querySelectorAll("[data-blur-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.blurMode === state.blurMode);
    });
    blurSlider.value = String(state.blurIntensity);
    blurValue.textContent = `${state.blurIntensity}%`;
    updateFocusRingPosition();
  }

  // MARK: - Event Listeners
  aspectBtn.addEventListener("click", () => {
    state.aspectIndex = (state.aspectIndex + 1) % ASPECT_MODES.length;
    updateCropFrameSize();
  });

  timerBtn.addEventListener("click", () => {
    state.timerIndex = (state.timerIndex + 1) % TIMER_MODES.length;
    const sec = TIMER_MODES[state.timerIndex];
    timerLabel.textContent = String(sec);
    timerLabel.classList.toggle("hidden", sec === 0);
    timerBtn.classList.toggle("active", sec > 0);
  });

  function closeAllDrawers() {
    modeDrawer.classList.add("hidden");
    filterDrawer.classList.add("hidden");
    modeToggleBtn.classList.remove("open");
    filterToggleBtn.classList.remove("open");
    requestAnimationFrame(updateCropFrameSize);
  }

  modeToggleBtn.addEventListener("click", () => {
    const willOpen = modeDrawer.classList.contains("hidden");
    blurPanel.classList.add("hidden");
    opacityPanel.classList.add("hidden");
    opacityBtn.classList.remove("active");
    filterDrawer.classList.add("hidden");
    filterToggleBtn.classList.remove("open");

    modeDrawer.classList.toggle("hidden", !willOpen);
    modeToggleBtn.classList.toggle("open", willOpen);
    requestAnimationFrame(updateCropFrameSize);
  });

  filterToggleBtn.addEventListener("click", () => {
    const willOpen = filterDrawer.classList.contains("hidden");
    blurPanel.classList.add("hidden");
    opacityPanel.classList.add("hidden");
    opacityBtn.classList.remove("active");
    modeDrawer.classList.add("hidden");
    modeToggleBtn.classList.remove("open");

    filterDrawer.classList.toggle("hidden", !willOpen);
    filterToggleBtn.classList.toggle("open", willOpen);
    requestAnimationFrame(updateCropFrameSize);
  });

  blurToggleBtn.addEventListener("click", () => {
    closeAllDrawers();
    opacityPanel.classList.add("hidden");
    opacityBtn.classList.remove("active");
    blurPanel.classList.toggle("hidden");
    requestAnimationFrame(updateCropFrameSize);
  });

  opacityBtn.addEventListener("click", () => {
    closeAllDrawers();
    blurPanel.classList.add("hidden");
    opacityPanel.classList.toggle("hidden");
    opacityBtn.classList.toggle("active", !opacityPanel.classList.contains("hidden"));
    requestAnimationFrame(updateCropFrameSize);
  });

  flipBtn.addEventListener("click", () => {
    state.isFlipped = !state.isFlipped;
    flipBtn.classList.toggle("active", state.isFlipped);
    setDefaultFocusFromTemplate();
    updateOverlay();
  });

  document.querySelectorAll("[data-blur-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.blurMode = btn.dataset.blurMode;
      syncBlurUI();
    });
  });

  blurSlider.addEventListener("input", () => {
    state.blurIntensity = Number(blurSlider.value);
    blurValue.textContent = `${state.blurIntensity}%`;
  });

  opacitySlider.addEventListener("input", () => {
    state.opacity = Number(opacitySlider.value) / 100;
    opacityValue.textContent = `${opacitySlider.value}%`;
    overlaySvg.style.opacity = String(state.opacity);
  });

  cropFrameEl.addEventListener("click", (e) => {
    if (!modeDrawer.classList.contains("hidden") || !filterDrawer.classList.contains("hidden")) {
      closeAllDrawers();
      return;
    }
    if (state.blurMode !== "focus") return;
    const rect = cropFrameEl.getBoundingClientRect();
    const x = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
    state.focusNorm = { x, y };
    updateFocusRingPosition();
  });

  shutterBtn.addEventListener("click", triggerShutter);

  switchCamBtn.addEventListener("click", () => {
    state.facingMode = state.facingMode === "environment" ? "user" : "environment";
    startCamera();
  });

  lastPhotoBtn.addEventListener("click", () => {
    if (state.rawCaptureCanvas) {
      openPreviewModal();
    }
  });

  closePreviewBtn.addEventListener("click", () => {
    previewModal.classList.add("hidden");
  });

  savePhotoBtn.addEventListener("click", saveOrSharePhoto);

  retryCameraBtn.addEventListener("click", startCamera);
  window.addEventListener("resize", updateCropFrameSize);

  // MARK: - Boot
  renderCategories();
  renderTemplates();
  renderFilterStrips();
  applyLiveFilter();
  updateCropFrameSize();
  setDefaultFocusFromTemplate();
  syncBlurUI();
  updateOverlay();
  startCamera();
})();
