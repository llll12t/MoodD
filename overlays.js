(function () {
  const ACCENT = "#FF5A1F";

  function flippedBox(box, isFlipped) {
    if (!isFlipped) return box;
    return { x: 100 - (box.x + box.w), y: box.y, w: box.w, h: box.h };
  }

  // Scale Y from normalized 0..100 into actual proportional viewBox height H
  function sy(yPercent, H) {
    return (yPercent / 100) * H;
  }

  function line(x1, y1, x2, y2, opacity = 0.28, dash = "", width = 1) {
    const d = dash ? `stroke-dasharray="${dash}"` : "";
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,${opacity})" stroke-width="${width}" ${d} vector-effect="non-scaling-stroke" />`;
  }

  function tickRulerH(y, xStart, xEnd, count = 16, tickH = 1.6, opacity = 0.45) {
    const parts = [line(xStart, y, xEnd, y, opacity * 0.75, "", 0.9)];
    for (let i = 0; i <= count; i++) {
      const x = xStart + ((xEnd - xStart) * i) / count;
      const major = i % 4 === 0;
      const h = major ? tickH * 1.5 : tickH;
      parts.push(line(x, y - h / 2, x, y + h / 2, major ? opacity : opacity * 0.65, "", 0.9));
    }
    return parts.join("");
  }

  function tickRulerV(x, yStart, yEnd, count = 14, tickW = 1.6, opacity = 0.45) {
    const parts = [line(x, yStart, x, yEnd, opacity * 0.75, "", 0.9)];
    for (let i = 0; i <= count; i++) {
      const y = yStart + ((yEnd - yStart) * i) / count;
      const major = i % 4 === 0;
      const w = major ? tickW * 1.5 : tickW;
      parts.push(line(x - w / 2, y, x + w / 2, y, major ? opacity : opacity * 0.65, "", 0.9));
    }
    return parts.join("");
  }

  function crossTick(x, y, r = 2.2, opacity = 0.55) {
    return (
      line(x - r, y, x + r, y, opacity, "", 1.1) +
      line(x, y - r, x, y + r, opacity, "", 1.1)
    );
  }

  function orangeAnchor(x, y, label = "") {
    const badge = label
      ? `<text x="${x}" y="${y - 4.4}" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-size="2.7" font-weight="700" font-family="-apple-system, SF Mono, monospace" letter-spacing="0.4">${label}</text>`
      : "";
    return `
      <circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${ACCENT}" stroke-width="1.2" opacity="0.85" vector-effect="non-scaling-stroke" />
      <circle cx="${x}" cy="${y}" r="1.25" fill="${ACCENT}" />
      ${badge}
    `;
  }

  function microTag(x, y, text, align = "start") {
    return `<text x="${x}" y="${y}" text-anchor="${align}" fill="rgba(255,255,255,0.78)" font-size="2.6" font-weight="600" font-family="-apple-system, SF Mono, monospace" letter-spacing="0.5">${text}</text>`;
  }

  // Sleek frosted viewfinder frame with precision rounded corner brackets
  function viewfinderZone(x, y, w, h, tag = "", softFill = true) {
    const r = 4.2;
    const arm = Math.min(w, h) * 0.22;
    const x2 = x + w;
    const y2 = y + h;

    const fillRect = softFill
      ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.22)" stroke-width="0.9" vector-effect="non-scaling-stroke" />`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.9" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" />`;

    const corners = [
      `M ${x} ${y + arm} V ${y + r} Q ${x} ${y} ${x + r} ${y} H ${x + arm}`,
      `M ${x2 - arm} ${y} H ${x2 - r} Q ${x2} ${y} ${x2} ${y + r} V ${y + arm}`,
      `M ${x} ${y2 - arm} V ${y2 - r} Q ${x} ${y2} ${x + r} ${y2} H ${x + arm}`,
      `M ${x2 - arm} ${y2} H ${x2 - r} Q ${x2} ${y2} ${x2} ${y2 - r} V ${y2 - arm}`
    ].join(" ");

    const label = tag ? microTag(x + 2.4, y + 4.8, tag) : "";
    return `
      ${fillRect}
      <path d="${corners}" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="1.7" stroke-linecap="round" vector-effect="non-scaling-stroke" />
      ${label}
    `;
  }

  function ruleOfThirds(H) {
    const y1 = H / 3;
    const y2 = (H * 2) / 3;
    return [
      line(33.33, 0, 33.33, H, 0.22, "", 0.8),
      line(66.66, 0, 66.66, H, 0.22, "", 0.8),
      line(0, y1, 100, y1, 0.22, "", 0.8),
      line(0, y2, 100, y2, 0.22, "", 0.8),
      crossTick(33.33, y1, 2.1, 0.55),
      crossTick(66.66, y1, 2.1, 0.55),
      crossTick(33.33, y2, 2.1, 0.55),
      crossTick(66.66, y2, 2.1, 0.55)
    ].join("");
  }

  window.renderFramingOverlay = function (svgEl, template, isFlipped) {
    const rect = svgEl.getBoundingClientRect();
    const aspect = rect.width > 10 && rect.height > 10 ? rect.height / rect.width : 1.25;
    const H = Math.round(100 * aspect * 10) / 10;
    svgEl.setAttribute("viewBox", `0 0 100 ${H}`);
    svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");

    const bRaw = flippedBox(template.box, isFlipped);
    const b = {
      x: bRaw.x,
      y: sy(bRaw.y, H),
      w: bRaw.w,
      h: sy(bRaw.h, H)
    };
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    const parts = [];

    switch (template.style) {
      case "soloRuleOfThirds": {
        const eyeY = b.y + b.h * 0.18;
        parts.push(
          ruleOfThirds(H),
          viewfinderZone(b.x, b.y, b.w, b.h, "SUBJECT 1/3"),
          line(b.x + 3, eyeY, b.x + b.w - 3, eyeY, 0.55, "2 2", 1),
          orangeAnchor(cx, eyeY, "EYE LEVEL")
        );
        break;
      }

      case "soloFullBody": {
        const headY = sy(20, H);
        const feetY = sy(90, H);
        parts.push(
          tickRulerH(headY, 12, 88, 12, 1.4, 0.4),
          microTag(88, headY - 2, "HEADROOM", "end"),
          tickRulerH(feetY, 10, 90, 16, 1.8, 0.72),
          microTag(88, feetY - 2.4, "FEET LINE", "end"),
          viewfinderZone(b.x, b.y, b.w, b.h, "FULL BODY"),
          orangeAnchor(cx, b.y + b.h * 0.14, "HEAD")
        );
        break;
      }

      case "soloCandidHalf": {
        const leadX = isFlipped ? 22 : 78;
        parts.push(
          ruleOfThirds(H),
          viewfinderZone(b.x, b.y, b.w, b.h, "FACE"),
          orangeAnchor(cx, cy, "FOCUS"),
          microTag(leadX, sy(33, H) - 2.2, "LEAD ROOM", "middle"),
          line(isFlipped ? b.x - 2 : b.x + b.w + 2, cy, leadX, cy, 0.45, "2 2", 1)
        );
        break;
      }

      case "propForeground": {
        const propX = isFlipped ? 62 : 12;
        const propY = sy(58, H);
        const propH = sy(24, H);
        parts.push(
          ruleOfThirds(H),
          viewfinderZone(b.x, b.y, b.w, b.h, "FACE"),
          orangeAnchor(cx, cy, "EYE"),
          viewfinderZone(propX, propY, 26, propH, "PROP", false),
          orangeAnchor(propX + 13, propY + propH / 2)
        );
        break;
      }

      case "propTabletop": {
        const tableY = sy(64, H);
        const itemY = sy(68, H);
        const itemH = sy(16, H);
        parts.push(
          tickRulerH(tableY, 8, 92, 16, 1.6, 0.6),
          microTag(92, tableY - 2.2, "TABLE", "end"),
          viewfinderZone(b.x, b.y, b.w, b.h, "PORTRAIT"),
          orangeAnchor(cx, b.y + b.h * 0.24, "FACE"),
          viewfinderZone(34, itemY, 32, itemH, "OBJECT", false)
        );
        break;
      }

      case "propShowcase": {
        const itemX = isFlipped ? 12 : 62;
        const itemY = sy(42, H);
        const itemH = sy(26, H);
        parts.push(
          ruleOfThirds(H),
          viewfinderZone(b.x, b.y, b.w, b.h, "MODEL"),
          viewfinderZone(itemX, itemY, 26, itemH, "HERO ITEM", false),
          orangeAnchor(itemX + 13, itemY + itemH / 2, "PRODUCT")
        );
        break;
      }

      case "objectCenterHero": {
        const midY = H / 2;
        parts.push(
          line(50, 8, 50, H - 8, 0.25, "2 3", 0.9),
          line(8, midY, 92, midY, 0.25, "2 3", 0.9),
          viewfinderZone(b.x, b.y, b.w, b.h, "CENTER HERO"),
          orangeAnchor(50, midY, "CENTER")
        );
        break;
      }

      case "objectFlatLay": {
        const p1Y = sy(20, H);
        const p2Y = sy(80, H);
        parts.push(
          ruleOfThirds(H),
          viewfinderZone(b.x, b.y, b.w, b.h, "MAIN 90°"),
          orangeAnchor(50, H / 2, "TOP VIEW"),
          `<circle cx="16" cy="${p1Y}" r="6.5" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-dasharray="2.5 2.5" vector-effect="non-scaling-stroke" />`,
          `<circle cx="84" cy="${p2Y}" r="6.5" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-dasharray="2.5 2.5" vector-effect="non-scaling-stroke" />`
        );
        break;
      }

      case "objectDiagonal": {
        const yTop = sy(16, H);
        const yBot = sy(84, H);
        const x1 = isFlipped ? 88 : 12;
        const x2 = isFlipped ? 12 : 88;
        parts.push(
          line(x1, yTop, x2, yBot, 0.5, "3 3", 1.1),
          viewfinderZone(b.x, b.y, b.w, b.h, "DIAGONAL"),
          orangeAnchor(50, H / 2),
          `<circle cx="${isFlipped ? 74 : 26}" cy="${sy(32, H)}" r="2" fill="rgba(255,255,255,0.7)" />`,
          `<circle cx="${isFlipped ? 26 : 74}" cy="${sy(68, H)}" r="2" fill="rgba(255,255,255,0.7)" />`
        );
        break;
      }

      case "viewTinySubject": {
        const horizonY = sy(66, H);
        parts.push(
          tickRulerH(horizonY, 6, 94, 20, 1.6, 0.65),
          microTag(94, horizonY - 2.4, "HORIZON 1/3", "end"),
          microTag(50, sy(24, H), "SKY / SCENERY", "middle"),
          viewfinderZone(b.x, b.y, b.w, b.h, "SUBJECT"),
          orangeAnchor(cx, b.y + b.h * 0.25)
        );
        break;
      }

      case "viewBackView": {
        const horizonY = sy(42, H);
        parts.push(
          tickRulerH(horizonY, 6, 94, 20, 1.6, 0.6),
          microTag(94, horizonY - 2.4, "HORIZON", "end"),
          viewfinderZone(b.x, b.y, b.w, b.h, "BACK VIEW"),
          orangeAnchor(cx, b.y + b.h * 0.22, "LOOK OUT")
        );
        break;
      }

      case "viewLeadingLines": {
        const vpY = sy(42, H);
        parts.push(
          line(0, sy(92, H), 50, vpY, 0.45, "3 3", 1),
          line(100, sy(92, H), 50, vpY, 0.45, "3 3", 1),
          line(0, sy(22, H), 50, vpY, 0.3, "3 3", 0.9),
          line(100, sy(22, H), 50, vpY, 0.3, "3 3", 0.9),
          viewfinderZone(b.x, b.y, b.w, b.h, "FOCAL POINT"),
          orangeAnchor(50, vpY, "VANISHING PT")
        );
        break;
      }

      case "cafeWindowSeat": {
        const tableY = sy(64, H);
        const winX = isFlipped ? 12 : 88;
        parts.push(
          tickRulerV(winX, sy(14, H), sy(84, H), 14, 1.6, 0.55),
          microTag(isFlipped ? winX + 3 : winX - 3, sy(18, H), "LIGHT", isFlipped ? "start" : "end"),
          tickRulerH(tableY, 8, 92, 16, 1.4, 0.5),
          viewfinderZone(b.x, b.y, b.w, b.h, "SEAT"),
          orangeAnchor(cx, b.y + b.h * 0.24, "FACE"),
          viewfinderZone(36, sy(68, H), 28, sy(15, H), "CUP", false)
        );
        break;
      }

      case "cafeStorefront": {
        const signY = sy(15, H);
        const signH = sy(13, H);
        parts.push(
          viewfinderZone(14, signY, 72, signH, "CAFE SIGN", false),
          viewfinderZone(b.x, b.y, b.w, b.h, "STANDING"),
          orangeAnchor(cx, b.y + b.h * 0.18, "SUBJECT")
        );
        break;
      }

      case "cafeCoffeeVibe": {
        const vibeY = sy(44, H);
        parts.push(
          tickRulerH(vibeY, 10, 90, 14, 1.4, 0.45),
          microTag(50, sy(24, H), "CAFE AMBIENCE", "middle"),
          viewfinderZone(b.x, b.y, b.w, b.h, "COFFEE CUP"),
          orangeAnchor(cx, cy, "FOCUS")
        );
        break;
      }
    }

    svgEl.innerHTML = parts.join("");
  };
})();
