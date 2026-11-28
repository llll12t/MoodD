(function () {
  const TASKS_VISION_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
  const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  const MODEL_URL =
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

  let segmenter = null;
  let segmenterPromise = null;

  // Cache computed alpha mask per captured sourceCanvas so f-stop slider is instant!
  let cachedSource = null;
  let cachedMaskCanvas = null;

  function supportsCanvasFilter() {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    if (!ctx || typeof ctx.filter !== "string") return false;
    ctx.filter = "blur(2px)";
    return ctx.filter === "blur(2px)";
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // Creamy dual-pass optical bokeh blur (avoids harsh edges and dark borders)
  function createBokehBackground(sourceCanvas, intensityPercent) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const octx = out.getContext("2d");

    const minDim = Math.min(w, h);
    const ratio = Math.max(0.1, Math.min(1.0, intensityPercent / 100));
    const radiusPx = Math.max(4, Math.round(ratio * (minDim * 0.036)));

    if (supportsCanvasFilter()) {
      // Pass 1: downscaled pre-blur for creamy bokeh smoothness
      const downScale = 0.5;
      const dw = Math.max(64, Math.round(w * downScale));
      const dh = Math.max(64, Math.round(h * downScale));
      const pass1 = document.createElement("canvas");
      pass1.width = dw;
      pass1.height = dh;
      const p1ctx = pass1.getContext("2d");
      const r1 = Math.max(2, Math.round(radiusPx * 0.45));
      p1ctx.filter = `blur(${r1}px)`;
      const pad1 = r1 * 2;
      p1ctx.drawImage(sourceCanvas, -pad1, -pad1, dw + pad1 * 2, dh + pad1 * 2);
      p1ctx.filter = "none";

      // Pass 2: upscale with gentle optical finish
      const r2 = Math.max(2, Math.round(radiusPx * 0.35));
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = "high";
      octx.filter = `blur(${r2}px)`;
      const pad2 = r2 * 2;
      octx.drawImage(pass1, -pad2, -pad2, w + pad2 * 2, h + pad2 * 2);
      octx.filter = "none";
      return out;
    }

    // Universal fallback for browsers without ctx.filter
    const scale = Math.max(0.04, 0.24 - ratio * 0.18);
    const sw = Math.max(24, Math.round(w * scale));
    const sh = Math.max(24, Math.round(h * scale));
    const temp = document.createElement("canvas");
    temp.width = sw;
    temp.height = sh;
    const tctx = temp.getContext("2d");
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "high";
    tctx.drawImage(sourceCanvas, 0, 0, sw, sh);

    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(temp, 0, 0, w, h);
    return out;
  }

  // Upgraded smooth elliptical depth-of-field focus blur (great for coffee / objects)
  function applyFocusBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    destCanvas.width = w;
    destCanvas.height = h;
    const ctx = destCanvas.getContext("2d");

    const blurred = createBokehBackground(sourceCanvas, intensityPercent);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(blurred, 0, 0);

    const sharpLayer = document.createElement("canvas");
    sharpLayer.width = w;
    sharpLayer.height = h;
    const sctx = sharpLayer.getContext("2d");
    sctx.drawImage(sourceCanvas, 0, 0);

    const cx = (focusNorm ? focusNorm.x : 0.5) * w;
    const cy = (focusNorm ? focusNorm.y : 0.5) * h;
    const minDim = Math.min(w, h);
    const innerR = minDim * 0.24;
    const outerR = minDim * 0.62;

    const grad = sctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.85)");
    grad.addColorStop(0.82, "rgba(0,0,0,0.28)");
    grad.addColorStop(1, "rgba(0,0,0,0)");

    sctx.globalCompositeOperation = "destination-in";
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);

    ctx.drawImage(sharpLayer, 0, 0);
  }

  async function loadImageSegmenter() {
    if (segmenter) return segmenter;
    if (segmenterPromise) return segmenterPromise;

    segmenterPromise = (async () => {
      const visionModule = await import(TASKS_VISION_URL);
      const { FilesetResolver, ImageSegmenter } = visionModule;
      const wasmFileset = await FilesetResolver.forVisionTasks(WASM_ROOT);

      try {
        segmenter = await ImageSegmenter.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "GPU"
          },
          runningMode: "IMAGE",
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });
      } catch (_) {
        // Fallback cleanly to CPU delegate if WebGL/GPU is restricted
        segmenter = await ImageSegmenter.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "CPU"
          },
          runningMode: "IMAGE",
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });
      }

      return segmenter;
    })();

    try {
      return await segmenterPromise;
    } catch (err) {
      segmenterPromise = null;
      throw err;
    }
  }

  async function computeForegroundAlphaMask(sourceCanvas, onStatus) {
    if (cachedSource === sourceCanvas && cachedMaskCanvas) {
      return cachedMaskCanvas;
    }

    if (onStatus) onStatus("กำลังโหลดโมเดล AI Portrait รุ่นใหม่...");
    const seg = await loadImageSegmenter();

    if (onStatus) onStatus("กำลังแยกตัวคน เส้นผม และฉากหลัง...");
    const result = seg.segment(sourceCanvas);
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      result.close();
      throw new Error("No confidence mask returned");
    }

    // Class 0 is Background confidence (0..1); foreground = 1 - background
    const bgMask = masks[0];
    const mw = bgMask.width;
    const mh = bgMask.height;
    const bgData = bgMask.getAsFloat32Array();

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = mw;
    maskCanvas.height = mh;
    const mctx = maskCanvas.getContext("2d");
    const imgData = mctx.createImageData(mw, mh);
    const pixels = imgData.data;

    let fgPixelCount = 0;
    for (let i = 0; i < bgData.length; i++) {
      const fgConf = 1.0 - bgData[i];
      // Smooth S-curve preserves wispy hair edges while keeping background 100% clean
      const alpha = smoothstep(0.18, 0.78, fgConf);
      if (alpha > 0.5) fgPixelCount++;
      const idx = i * 4;
      pixels[idx] = 255;
      pixels[idx + 1] = 255;
      pixels[idx + 2] = 255;
      pixels[idx + 3] = Math.round(alpha * 255);
    }

    mctx.putImageData(imgData, 0, 0);
    result.close();

    // If almost no person was detected (< 1.5% of frame), signal fallback
    if (fgPixelCount < bgData.length * 0.015) {
      return null;
    }

    cachedSource = sourceCanvas;
    cachedMaskCanvas = maskCanvas;
    return maskCanvas;
  }

  // Halo-free background bokeh: removes foreground subject BEFORE blurring,
  // then un-premultiplies alpha so dark hair never bleeds onto bright walls.
  function createHaloFreeBokehBackground(sourceCanvas, maskCanvas, intensityPercent) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const maxDim = Math.max(w, h);
    const scale = Math.min(0.5, 480 / maxDim);
    const bw = Math.max(64, Math.round(w * scale));
    const bh = Math.max(64, Math.round(h * scale));

    // 1. Keep ONLY background pixels (cut out foreground with destination-out)
    const bgOnly = document.createElement("canvas");
    bgOnly.width = bw;
    bgOnly.height = bh;
    const bctx = bgOnly.getContext("2d");
    bctx.drawImage(sourceCanvas, 0, 0, bw, bh);
    bctx.globalCompositeOperation = "destination-out";
    bctx.drawImage(maskCanvas, 0, 0, bw, bh);
    bctx.globalCompositeOperation = "source-over";

    // 2. Blur background-only premultiplied RGBA
    const ratio = Math.max(0.1, Math.min(1.0, intensityPercent / 100));
    const radiusPx = Math.max(3, Math.round(ratio * (Math.min(bw, bh) * 0.055)));

    const blurredSmall = document.createElement("canvas");
    blurredSmall.width = bw;
    blurredSmall.height = bh;
    const sctx = blurredSmall.getContext("2d");

    if (supportsCanvasFilter()) {
      sctx.filter = `blur(${radiusPx}px)`;
      const pad = radiusPx * 2;
      sctx.drawImage(bgOnly, -pad, -pad, bw + pad * 2, bh + pad * 2);
      sctx.filter = "none";
    } else {
      return createBokehBackground(sourceCanvas, intensityPercent);
    }

    // 3. Un-premultiply RGBA to restore true background color behind hair edges
    const imgData = sctx.getImageData(0, 0, bw, bh);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a > 6 && a < 255) {
        const inv = 255 / a;
        d[i] = Math.min(255, Math.round(d[i] * inv));
        d[i + 1] = Math.min(255, Math.round(d[i + 1] * inv));
        d[i + 2] = Math.min(255, Math.round(d[i + 2] * inv));
        d[i + 3] = 255;
      } else if (a <= 6) {
        d[i + 3] = 0;
      }
    }
    sctx.putImageData(imgData, 0, 0);

    // 4. Composite onto full-size blurred fallback (fills deep interior behind subject cleanly)
    const out = createBokehBackground(sourceCanvas, intensityPercent);
    const octx = out.getContext("2d");
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(blurredSmall, 0, 0, w, h);
    return out;
  }

  async function applyPortraitBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent, onStatus) {
    try {
      const maskCanvas = await computeForegroundAlphaMask(sourceCanvas, onStatus);
      if (!maskCanvas) {
        applyFocusBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent);
        return { usedFallback: true, reason: "ไม่พบตัวคนในภาพ • ใช้เบลอโฟกัสจุดแทน" };
      }

      const w = sourceCanvas.width;
      const h = sourceCanvas.height;
      destCanvas.width = w;
      destCanvas.height = h;
      const ctx = destCanvas.getContext("2d");

      // 1. Halo-free optical bokeh background
      const bokehBg = createHaloFreeBokehBackground(sourceCanvas, maskCanvas, intensityPercent);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bokehBg, 0, 0);

      // 2. Smoothly upscaled feathered foreground alpha mask
      const fgCanvas = document.createElement("canvas");
      fgCanvas.width = w;
      fgCanvas.height = h;
      const fctx = fgCanvas.getContext("2d");
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = "high";

      if (supportsCanvasFilter()) {
        const feather = Math.max(1.5, Math.round(Math.min(w, h) * 0.0025));
        fctx.filter = `blur(${feather}px)`;
      }
      fctx.drawImage(maskCanvas, 0, 0, w, h);
      fctx.filter = "none";

      // 3. Cut out razor-sharp person using feathered continuous alpha mask
      fctx.globalCompositeOperation = "source-in";
      fctx.drawImage(sourceCanvas, 0, 0, w, h);

      // 4. Composite sharp subject over bokeh background
      ctx.drawImage(fgCanvas, 0, 0);
      return { usedFallback: false, aiSuccess: true };
    } catch (err) {
      applyFocusBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent);
      return { usedFallback: true, reason: "โหลด AI ไม่สำเร็จ • ใช้เบลอโฟกัสจุดแทน" };
    }
  }

  window.MoodDBlur = {
    async render(sourceCanvas, destCanvas, mode, focusNorm, intensityPercent, onStatus) {
      if (mode === "off") {
        destCanvas.width = sourceCanvas.width;
        destCanvas.height = sourceCanvas.height;
        const ctx = destCanvas.getContext("2d");
        ctx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
        ctx.drawImage(sourceCanvas, 0, 0);
        return { usedFallback: false };
      }

      if (mode === "focus") {
        applyFocusBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent);
        return { usedFallback: false };
      }

      if (mode === "portrait") {
        return await applyPortraitBlur(sourceCanvas, destCanvas, focusNorm, intensityPercent, onStatus);
      }

      return { usedFallback: false };
    }
  };
})();
