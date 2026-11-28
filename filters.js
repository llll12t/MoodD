(function () {
  const PRESETS = [
    {
      id: "normal",
      label: "ปกติ",
      cssFilter: "none",
      vignette: 0,
      tint: null,
      grain: 0
    },
    {
      id: "leicaClassic",
      label: "Leica Classic",
      cssFilter: "contrast(1.15) saturate(1.12) sepia(0.09) brightness(0.98)",
      vignette: 0.34,
      tint: "rgba(255, 196, 130, 0.08)",
      grain: 0.03
    },
    {
      id: "leicaMono",
      label: "Leica Mono",
      cssFilter: "grayscale(1) contrast(1.30) brightness(1.02)",
      vignette: 0.40,
      tint: null,
      grain: 0.06
    },
    {
      id: "leicaVivid",
      label: "Leica Vivid",
      cssFilter: "contrast(1.18) saturate(1.32) brightness(1.01)",
      vignette: 0.24,
      tint: "rgba(255, 140, 80, 0.05)",
      grain: 0.02
    },
    {
      id: "fujiChrome",
      label: "Fuji Chrome",
      cssFilter: "contrast(1.12) saturate(0.84) sepia(0.08) hue-rotate(-4deg) brightness(0.99)",
      vignette: 0.24,
      tint: "rgba(120, 155, 165, 0.10)",
      grain: 0.03
    },
    {
      id: "ricohGR",
      label: "Ricoh GR",
      cssFilter: "contrast(1.26) saturate(1.28) brightness(0.96)",
      vignette: 0.36,
      tint: "rgba(30, 50, 75, 0.08)",
      grain: 0.04
    },
    {
      id: "hasselblad",
      label: "Hasselblad",
      cssFilter: "contrast(1.08) saturate(1.07) brightness(1.02)",
      vignette: 0.16,
      tint: "rgba(255, 224, 185, 0.06)",
      grain: 0.01
    },
    {
      id: "cinestill",
      label: "CineStill 800T",
      cssFilter: "contrast(1.15) saturate(1.18) hue-rotate(-9deg) brightness(0.98)",
      vignette: 0.32,
      tint: "rgba(70, 150, 210, 0.14)",
      grain: 0.05
    },
    {
      id: "proPortrait",
      label: "Pro Portrait",
      cssFilter: "contrast(1.04) saturate(1.06) sepia(0.05) brightness(1.06)",
      vignette: 0.14,
      tint: "rgba(255, 210, 185, 0.09)",
      grain: 0.01
    },
    {
      id: "filmWarm",
      label: "Film Warm",
      cssFilter: "contrast(1.06) saturate(1.16) sepia(0.24) brightness(1.03)",
      vignette: 0.28,
      tint: "rgba(255, 185, 95, 0.12)",
      grain: 0.05
    },
    {
      id: "cafeMatte",
      label: "Café Matte",
      cssFilter: "contrast(0.94) saturate(0.86) sepia(0.11) brightness(1.05)",
      vignette: 0.20,
      tint: "rgba(218, 205, 190, 0.12)",
      grain: 0.03
    }
  ];

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || PRESETS[0];
  }

  function supportsCanvasFilter() {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    if (!ctx || typeof ctx.filter !== "string") return false;
    ctx.filter = "contrast(1.1)";
    return ctx.filter === "contrast(1.1)";
  }

  // Fallback pixel grading for older Safari without ctx.filter support
  function applyPixelFallback(ctx, w, h, presetId) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (presetId === "leicaMono") {
        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
        lum = (lum - 128) * 1.3 + 130;
        r = g = b = lum;
      } else if (presetId === "leicaClassic") {
        r = (r - 128) * 1.15 + 131;
        g = (g - 128) * 1.14 + 128;
        b = (b - 128) * 1.14 + 122;
      } else if (presetId === "leicaVivid" || presetId === "ricohGR") {
        const sat = presetId === "ricohGR" ? 1.28 : 1.32;
        const con = presetId === "ricohGR" ? 1.24 : 1.16;
        const avg = (r + g + b) / 3;
        r = (avg + (r - avg) * sat - 128) * con + 128;
        g = (avg + (g - avg) * sat - 128) * con + 128;
        b = (avg + (b - avg) * sat - 128) * con + 128;
      } else if (presetId === "fujiChrome") {
        const avg = (r + g + b) / 3;
        r = (avg + (r - avg) * 0.84 - 128) * 1.12 + 129;
        g = (avg + (g - avg) * 0.84 - 128) * 1.12 + 129;
        b = (avg + (b - avg) * 0.84 - 128) * 1.12 + 131;
      } else if (presetId === "cinestill") {
        r = (r - 128) * 1.15 + 126;
        g = (g - 128) * 1.15 + 129;
        b = (b - 128) * 1.15 + 138;
      } else if (presetId === "hasselblad" || presetId === "proPortrait") {
        const lift = presetId === "proPortrait" ? 134 : 130;
        r = (r - 128) * 1.06 + lift + 2;
        g = (g - 128) * 1.06 + lift;
        b = (b - 128) * 1.06 + lift - 1;
      } else if (presetId === "filmWarm") {
        r = r * 1.07 + 8;
        g = g * 1.03 + 3;
        b = b * 0.90;
      } else if (presetId === "cafeMatte") {
        const avg = (r + g + b) / 3;
        r = (avg + (r - avg) * 0.86 - 128) * 0.94 + 136;
        g = (avg + (g - avg) * 0.86 - 128) * 0.94 + 134;
        b = (avg + (b - avg) * 0.86 - 128) * 0.94 + 130;
      }

      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }

    ctx.putImageData(imgData, 0, 0);
  }

  function applyGrain(ctx, w, h, amount) {
    if (!amount || amount <= 0) return;
    const grainCanvas = document.createElement("canvas");
    const gw = 160;
    const gh = 160;
    grainCanvas.width = gw;
    grainCanvas.height = gh;
    const gctx = grainCanvas.getContext("2d");
    const img = gctx.createImageData(gw, gh);
    const data = img.data;
    const alpha = Math.round(amount * 255);

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = alpha;
    }
    gctx.putImageData(img, 0, 0);

    const pattern = ctx.createPattern(grainCanvas, "repeat");
    if (pattern) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function applyVignette(ctx, w, h, strength) {
    if (!strength || strength <= 0) return;
    const cx = w / 2;
    const cy = h / 2;
    const innerR = Math.min(w, h) * 0.36;
    const outerR = Math.hypot(cx, cy) * 1.06;

    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.65, `rgba(0,0,0,${(strength * 0.35).toFixed(3)})`);
    grad.addColorStop(1, `rgba(0,0,0,${strength.toFixed(3)})`);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  window.MoodDFilters = {
    PRESETS,
    getPreset,
    applyToCanvas(sourceCanvas, destCanvas, filterId) {
      const preset = getPreset(filterId);
      const w = sourceCanvas.width;
      const h = sourceCanvas.height;
      destCanvas.width = w;
      destCanvas.height = h;
      const ctx = destCanvas.getContext("2d");

      ctx.clearRect(0, 0, w, h);

      if (preset.id === "normal") {
        ctx.drawImage(sourceCanvas, 0, 0);
        return;
      }

      if (supportsCanvasFilter()) {
        ctx.filter = preset.cssFilter;
        ctx.drawImage(sourceCanvas, 0, 0);
        ctx.filter = "none";
      } else {
        ctx.drawImage(sourceCanvas, 0, 0);
        applyPixelFallback(ctx, w, h, preset.id);
      }

      if (preset.tint) {
        ctx.save();
        ctx.globalCompositeOperation = "soft-light";
        ctx.fillStyle = preset.tint;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      applyVignette(ctx, w, h, preset.vignette);
      applyGrain(ctx, w, h, preset.grain);
    }
  };
})();
