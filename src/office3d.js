/**
 * The Attribution Detective — 3D Digital Marketing Department Engine (v3 Architectural Detail)
 * Pure HTML5 Canvas 3D engine (zero external dependencies).
 * Features:
 * - Fully designed far back wall (z=-10) & rear lobby entrance wall (z=+10),
 *   each with architectural glass-and-walnut doors, badge readers, and bold
 *   illuminated "MARKETING DEPARTMENT" signage directly above the doors
 * - Recessed ceiling beams, sunlit floor light shafts, wood planks, slate carpet runner
 * - Two-layer parallax city skyline with antennas & window sills
 * - Credenza console, live ticking 3D wall clock, Attribution Funnel whiteboard with
 *   sticky notes, water cooler, espresso bar, framed campaign posters, & floating motes
 * - High-detail dual-monitor workstations (desk mats, lamps with glow halos, binders,
 *   sticky notes, PC docks, coffee steam) & expressive head-turning colleagues
 */

(function (globalScope) {
  "use strict";

  const NEAR = 0.25;
  const EYE_HEIGHT = 1.68;
  const ROOM = { minX: -8.2, maxX: 8.2, minZ: -9.4, maxZ: 9.4, height: 4.2 };

  const COLLEAGUE_PROFILES = [
    {
      caseIdx: 0,
      name: "Maya Lin",
      role: "Head of Growth",
      x: -4.4,
      z: 3.5,
      facing: Math.PI / 2,
      walkTo: { x: -1.85, z: 4.15 },
      shirt: "#c9463d",
      sleeve: "#a93730",
      collar: "#fef2f2",
      skin: "#f1c8a5",
      hair: "#1e2230",
      accent: "#f97316",
      glasses: false,
      headset: false,
      hairStyle: "bob",
      helpBubble: "Meta ROAS doubled to 5.6x — CFO won't sign off! Can you check?",
      solvedBubble: "Saved $45k from that duplicate pixel! Thank you!",
    },
    {
      caseIdx: 1,
      name: "Elena Rostova",
      role: "VP of Marketing",
      x: -4.4,
      z: -0.9,
      facing: Math.PI / 2,
      walkTo: { x: -1.85, z: -0.25 },
      shirt: "#0f766e",
      sleeve: "#0d5f59",
      collar: "#ecfeff",
      skin: "#f5d3be",
      hair: "#7c3a21",
      accent: "#14b8a6",
      glasses: true,
      headset: false,
      hairStyle: "bun",
      helpBubble: "Search ROAS jumped to 9.0x, yet total revenue is flat. Got a sec?",
      solvedBubble: "Caught the brand cannibalization! Agency audit underway.",
    },
    {
      caseIdx: 2,
      name: "Marcus Vance",
      role: "CMO",
      x: -4.4,
      z: -5.3,
      facing: Math.PI / 2,
      walkTo: { x: -1.85, z: -4.65 },
      shirt: "#2563eb",
      sleeve: "#1d4ed8",
      collar: "#eff6ff",
      skin: "#c78b63",
      hair: "#18181b",
      accent: "#3b82f6",
      glasses: false,
      headset: false,
      hairStyle: "short",
      helpBubble: "CTR rose 25% but revenue crashed 35%! Should I kill the ads?",
      solvedBubble: "iOS CSS hotfix shipped — glad we kept the creatives live!",
    },
    {
      caseIdx: 3,
      name: "Sam Morales",
      role: "VP of Sales",
      x: 4.4,
      z: 3.5,
      facing: -Math.PI / 2,
      walkTo: { x: 1.85, z: 4.15 },
      shirt: "#c26d10",
      sleeve: "#9a550c",
      collar: "#fffbeb",
      skin: "#dda67c",
      hair: "#292524",
      accent: "#f59e0b",
      glasses: false,
      headset: true,
      hairStyle: "short",
      helpBubble: "440 cheap Display leads, zero pipeline! Come take a look.",
      solvedBubble: "Audience Network bots blocked — SDRs owe you coffee!",
    },
    {
      caseIdx: 4,
      name: "Devon Brooks",
      role: "Head of Finance",
      x: 4.4,
      z: -0.9,
      facing: -Math.PI / 2,
      walkTo: { x: 1.85, z: -0.25 },
      shirt: "#3f4f66",
      sleeve: "#334155",
      collar: "#f8fafc",
      skin: "#8b593c",
      hair: "#111827",
      accent: "#64748b",
      glasses: true,
      headset: false,
      hairStyle: "fade",
      helpBubble: "DSP wants $85k/mo claiming 40% of rev. Check the geo-holdout!",
      solvedBubble: "Cut $85k/mo of view-through mirage. Massive win!",
    },
    {
      caseIdx: 5,
      name: "Omar Haddad",
      role: "Head of Performance",
      x: 4.4,
      z: -5.3,
      facing: -Math.PI / 2,
      walkTo: { x: 1.85, z: -4.65 },
      shirt: "#047857",
      sleeve: "#065f46",
      collar: "#ecfdf5",
      skin: "#d89f78",
      hair: "#171717",
      accent: "#10b981",
      glasses: false,
      headset: false,
      hairStyle: "short",
      helpBubble: "Boss Case: Affiliates tripled while Paid Search tanked! Help!",
      solvedBubble: "Coupon hijackers caught! $110k payout blocked!",
    },
  ];

  const SKYLINE_FAR = [
    { u: 0.00, w: 0.16, h: 0.64 }, { u: 0.15, w: 0.18, h: 0.84 },
    { u: 0.34, w: 0.15, h: 0.56 }, { u: 0.48, w: 0.20, h: 0.88 },
    { u: 0.68, w: 0.16, h: 0.66 }, { u: 0.83, w: 0.17, h: 0.78 },
  ];
  const SKYLINE_LEFT = [
    { u: 0.02, w: 0.14, h: 0.50, spire: false }, { u: 0.14, w: 0.12, h: 0.70, spire: true },
    { u: 0.25, w: 0.16, h: 0.42, spire: false }, { u: 0.39, w: 0.13, h: 0.78, spire: true },
    { u: 0.51, w: 0.15, h: 0.56, spire: false }, { u: 0.65, w: 0.14, h: 0.72, spire: false },
    { u: 0.78, w: 0.12, h: 0.47, spire: false }, { u: 0.88, w: 0.12, h: 0.62, spire: true },
  ];
  const SKYLINE_RIGHT = [
    { u: 0.00, w: 0.15, h: 0.58, spire: false }, { u: 0.13, w: 0.13, h: 0.44, spire: false },
    { u: 0.24, w: 0.15, h: 0.76, spire: true }, { u: 0.38, w: 0.14, h: 0.52, spire: false },
    { u: 0.50, w: 0.16, h: 0.68, spire: true }, { u: 0.65, w: 0.12, h: 0.41, spire: false },
    { u: 0.75, w: 0.15, h: 0.66, spire: false }, { u: 0.88, w: 0.14, h: 0.48, spire: false },
  ];

  // Deterministic ambient sunlit dust motes
  const DUST_MOTES = Array.from({ length: 18 }, (_, i) => ({
    x: -5.5 + ((i * 3.17) % 11),
    y: 0.8 + ((i * 0.93) % 2.6),
    z: -7.0 + ((i * 2.41) % 14),
    phase: i * 1.1,
  }));

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shadeAndFog(hex, shade, fogAmount, fogRgb) {
    const [r, g, b] = hexToRgb(hex);
    const sr = Math.min(255, r * shade);
    const sg = Math.min(255, g * shade);
    const sb = Math.min(255, b * shade);
    const fr = Math.round(sr + (fogRgb[0] - sr) * fogAmount);
    const fg = Math.round(sg + (fogRgb[1] - sg) * fogAmount);
    const fb = Math.round(sb + (fogRgb[2] - sb) * fogAmount);
    return `rgb(${Math.max(0, Math.min(255, fr))},${Math.max(0, Math.min(255, fg))},${Math.max(0, Math.min(255, fb))})`;
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function createOffice3D(options) {
    const { canvas, overlayEl, dataset, getProgress, onOpenCase, onCameraModeChange } = options;
    const ctx = canvas.getContext("2d");

    let rafId = null;
    let paused = false;
    let width = 960;
    let height = 560;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cameraMode = "first_person";

    const player = { x: 0, z: 7.4, yaw: 0, pitch: -0.04, bobPhase: 0 };
    const cam = { x: 0, y: EYE_HEIGHT, z: 7.4, yaw: 0, pitch: -0.04 };

    const keys = Object.create(null);
    let dragging = false;
    let dragMoved = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let autoTarget = null;
    let floorRipple = null;
    let nearestColleague = null;
    let hoveredCaseIdx = null;
    let projectedHits = [];
    let lastTime = performance.now();
    let lastHudKey = "";

    const colliders = COLLEAGUE_PROFILES.map((p) => ({
      minX: p.x - 1.52,
      maxX: p.x + 1.52,
      minZ: p.z - 1.22,
      maxZ: p.z + 1.22,
    }));
    colliders.push({ minX: -7.8, maxX: -5.4, minZ: 6.3, maxZ: 8.7 }); // Espresso bar
    colliders.push({ minX: 6.3, maxX: 7.9, minZ: 5.6, maxZ: 7.2 });   // Water cooler
    colliders.push({ minX: -2.9, maxX: 2.9, minZ: -9.8, maxZ: -8.8 }); // Back wall credenza

    const LIGHT_DIR = (() => {
      const m = Math.hypot(0.32, 0.88, 0.35);
      return [0.32 / m, 0.88 / m, 0.35 / m];
    })();

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(430, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getFov() {
      return height * (cameraMode === "overview" ? 0.82 : 0.76);
    }

    function worldToCam(wx, wy, wz) {
      const dx = wx - cam.x;
      const dy = wy - cam.y;
      const dz = wz - cam.z;
      const cy = Math.cos(cam.yaw);
      const sy = Math.sin(cam.yaw);
      const rx = dx * cy + dz * sy;
      const depth = dx * sy - dz * cy;
      const cp = Math.cos(cam.pitch);
      const sp = Math.sin(cam.pitch);
      return {
        x: rx,
        y: dy * cp - depth * sp,
        z: dy * sp + depth * cp,
      };
    }

    function projectCamPt(p) {
      const fov = getFov();
      return {
        x: width * 0.5 + (p.x / p.z) * fov,
        y: height * 0.5 - (p.y / p.z) * fov,
        z: p.z,
      };
    }

    function projectWorldPt(wx, wy, wz) {
      const cp = worldToCam(wx, wy, wz);
      if (cp.z <= NEAR) return null;
      return projectCamPt(cp);
    }

    function screenToFloor(sx, sy) {
      const fov = getFov();
      const vx = (sx - width * 0.5) / fov;
      const vy = (height * 0.5 - sy) / fov;
      const cp = Math.cos(cam.pitch);
      const sp = Math.sin(cam.pitch);
      const dy = vy * cp + sp;
      const depth = -vy * sp + cp;
      if (dy >= -0.02) return null;
      const cy = Math.cos(cam.yaw);
      const syw = Math.sin(cam.yaw);
      const dx = vx * cy + depth * syw;
      const dz = vx * syw - depth * cy;
      const t = -cam.y / dy;
      if (t <= 0 || t > 28) return null;
      const wx = cam.x + dx * t;
      const wz = cam.z + dz * t;
      if (wx < ROOM.minX + 0.6 || wx > ROOM.maxX - 0.6 || wz < ROOM.minZ + 0.6 || wz > ROOM.maxZ - 0.6) return null;
      return { x: wx, z: wz };
    }

    function clipPolyNear(pts) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const aIn = a.z >= NEAR;
        const bIn = b.z >= NEAR;
        if (aIn && bIn) out.push(b);
        else if (aIn && !bIn) {
          const t = (NEAR - a.z) / (b.z - a.z);
          out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR });
        } else if (!aIn && bIn) {
          const t = (NEAR - a.z) / (b.z - a.z);
          out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR });
          out.push(b);
        }
      }
      return out;
    }

    function isDarkTheme() {
      if (document.documentElement.classList.contains("dark")) return true;
      if (document.documentElement.classList.contains("light")) return false;
      const m = (getComputedStyle(document.body).backgroundColor || "").match(/\d+/g);
      return m && m.length >= 3 ? (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) < 120 : false;
    }

    function pushQuad(polyList, p0, p1, p2, p3, baseHex, opts = {}, fogRgb = [226, 232, 240]) {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      if (!opts.doubleSided) {
        const cx = (p0[0] + p1[0] + p2[0] + p3[0]) * 0.25;
        const cy = (p0[1] + p1[1] + p2[1] + p3[1]) * 0.25;
        const cz = (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25;
        if (nx * (cam.x - cx) + ny * (cam.y - cy) + nz * (cam.z - cz) <= 0) return;
      }

      const camPts = [
        worldToCam(p0[0], p0[1], p0[2]),
        worldToCam(p1[0], p1[1], p1[2]),
        worldToCam(p2[0], p2[1], p2[2]),
        worldToCam(p3[0], p3[1], p3[2]),
      ];
      if (camPts.every((p) => p.z < NEAR)) return;
      const clipped = clipPolyNear(camPts);
      if (clipped.length < 3) return;

      const avgZ = clipped.reduce((a, p) => a + p.z, 0) / clipped.length;
      const fog = opts.noFog ? 0 : Math.max(0, Math.min(0.24, (avgZ - 6.5) / 38));
      let shade = 1.0;
      if (!opts.unlit) {
        const ndl = Math.max(0, nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1] + nz * LIGHT_DIR[2]);
        const rim = Math.max(0, -nz * 0.10);
        shade = 0.64 + 0.36 * ndl + rim;
      }
      const fill = shadeAndFog(baseHex, shade, fog, fogRgb);

      polyList.push({
        pts: clipped.map(projectCamPt),
        z: avgZ + (opts.zBias || 0),
        fill,
        stroke: opts.stroke || null,
        strokeWidth: opts.strokeWidth || 0.75,
        alpha: opts.alpha ?? 1,
      });
    }

    function pushBox(polyList, cx, cy, cz, w, h, d, color, rotY = 0, opts = {}, fogRgb = [226, 232, 240]) {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const c = Math.cos(rotY), s = Math.sin(rotY);
      const v = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
      const p000 = v(-hw, -hh, -hd), p100 = v(hw, -hh, -hd), p110 = v(hw, hh, -hd), p010 = v(-hw, hh, -hd);
      const p001 = v(-hw, -hh, hd), p101 = v(hw, -hh, hd), p111 = v(hw, hh, hd), p011 = v(-hw, hh, hd);

      pushQuad(polyList, p001, p101, p111, p011, color, opts, fogRgb);
      pushQuad(polyList, p100, p000, p010, p110, color, opts, fogRgb);
      pushQuad(polyList, p101, p100, p110, p111, opts.sideColor || color, opts, fogRgb);
      pushQuad(polyList, p000, p001, p011, p010, opts.sideColor || color, opts, fogRgb);
      pushQuad(polyList, p011, p111, p110, p010, opts.topColor || color, opts, fogRgb);
      if (opts.includeBottom) pushQuad(polyList, p000, p100, p101, p001, color, opts, fogRgb);
    }

    function drawPolyList(list) {
      list.sort((a, b) => b.z - a.z);
      for (const poly of list) {
        ctx.save();
        if (poly.alpha < 1) ctx.globalAlpha = poly.alpha;
        ctx.beginPath();
        ctx.moveTo(poly.pts[0].x, poly.pts[0].y);
        for (let i = 1; i < poly.pts.length; i++) ctx.lineTo(poly.pts[i].x, poly.pts[i].y);
        ctx.closePath();
        ctx.fillStyle = poly.fill;
        ctx.fill();
        if (poly.stroke) {
          ctx.strokeStyle = poly.stroke;
          ctx.lineWidth = poly.strokeWidth;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawPanoramicWindow(wx, z0, z1, y0, y1, skyline, dark) {
      const pBL = projectWorldPt(wx, y0, z0);
      const pBR = projectWorldPt(wx, y0, z1);
      const pTR = projectWorldPt(wx, y1, z1);
      const pTL = projectWorldPt(wx, y1, z0);
      if (!pBL || !pBR || !pTR || !pTL) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pBL.x, pBL.y); ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pTR.x, pTR.y); ctx.lineTo(pTL.x, pTL.y);
      ctx.closePath();
      ctx.clip();

      const minY = Math.min(pBL.y, pBR.y, pTR.y, pTL.y);
      const maxY = Math.max(pBL.y, pBR.y, pTR.y, pTL.y);
      const minX = Math.min(pBL.x, pBR.x, pTR.x, pTL.x);
      const maxX = Math.max(pBL.x, pBR.x, pTR.x, pTL.x);
      const wSpan = maxX - minX, hSpan = maxY - minY;
      if (wSpan < 8 || hSpan < 8) { ctx.restore(); return; }

      // Daylight / Twilight sky gradient
      const sky = ctx.createLinearGradient(0, minY, 0, maxY);
      if (dark) {
        sky.addColorStop(0, "#091326");
        sky.addColorStop(0.55, "#162d54");
        sky.addColorStop(1, "#334155");
      } else {
        sky.addColorStop(0, "#60a5fa");
        sky.addColorStop(0.58, "#bae6fd");
        sky.addColorStop(1, "#fef3c7");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(minX, minY, wSpan, hSpan);

      // Soft sun / warm sky glow orb on left windows
      if (wx < 0) {
        const sunX = minX + wSpan * 0.25, sunY = minY + hSpan * 0.22;
        const sg = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, Math.max(18, wSpan * 0.22));
        sg.addColorStop(0, dark ? "rgba(226,232,240,0.45)" : "rgba(255,251,235,0.85)");
        sg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sunX, sunY, Math.max(18, wSpan * 0.22), 0, Math.PI * 2); ctx.fill();
      }

      // Clouds
      ctx.fillStyle = dark ? "rgba(148,163,184,0.12)" : "rgba(255,255,255,0.62)";
      ctx.beginPath();
      ctx.ellipse(minX + wSpan * 0.34, minY + hSpan * 0.24, wSpan * 0.17, hSpan * 0.055, 0, 0, Math.PI * 2);
      ctx.ellipse(minX + wSpan * 0.72, minY + hSpan * 0.33, wSpan * 0.15, hSpan * 0.048, 0, 0, Math.PI * 2);
      ctx.fill();

      const lerp2 = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

      // Far misty city layer
      SKYLINE_FAR.forEach((b) => {
        const bL0 = lerp2(pBL, pBR, b.u), bR0 = lerp2(pBL, pBR, Math.min(1, b.u + b.w));
        const tL = lerp2(pTL, pTR, b.u), tR = lerp2(pTL, pTR, Math.min(1, b.u + b.w));
        const bL1 = lerp2(bL0, tL, b.h * 0.76), bR1 = lerp2(bR0, tR, b.h * 0.76);
        ctx.beginPath(); ctx.moveTo(bL0.x, bL0.y); ctx.lineTo(bR0.x, bR0.y); ctx.lineTo(bR1.x, bR1.y); ctx.lineTo(bL1.x, bL1.y); ctx.closePath();
        ctx.fillStyle = dark ? "rgba(30,41,59,0.65)" : "rgba(148,163,184,0.45)";
        ctx.fill();
      });

      // Near detailed city skyline with spires & subtle office window grids
      skyline.forEach((b, idx) => {
        const bL0 = lerp2(pBL, pBR, b.u), bR0 = lerp2(pBL, pBR, Math.min(1, b.u + b.w));
        const tL = lerp2(pTL, pTR, b.u), tR = lerp2(pTL, pTR, Math.min(1, b.u + b.w));
        const bL1 = lerp2(bL0, tL, b.h * 0.72), bR1 = lerp2(bR0, tR, b.h * 0.72);
        ctx.beginPath(); ctx.moveTo(bL0.x, bL0.y); ctx.lineTo(bR0.x, bR0.y); ctx.lineTo(bR1.x, bR1.y); ctx.lineTo(bL1.x, bL1.y); ctx.closePath();
        ctx.fillStyle = dark ? (idx % 2 === 0 ? "#0f172a" : "#1e293b") : (idx % 2 === 0 ? "#8597ad" : "#a3b3c7");
        ctx.fill();

        // Rooftop antenna spire
        if (b.spire && wSpan > 45) {
          const midTop = lerp2(bL1, bR1, 0.5);
          const midSky = lerp2(tL, tR, 0.5);
          const tip = lerp2(midTop, midSky, 0.22);
          ctx.strokeStyle = dark ? "#475569" : "#64748b";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(midTop.x, midTop.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        }
        // Subtle window specks
        if (wSpan > 55) {
          ctx.fillStyle = dark ? "rgba(253, 224, 71, 0.52)" : "rgba(255, 255, 255, 0.28)";
          for (let wy = 0.22; wy < 0.85; wy += 0.24) {
            const pA = lerp2(bL0, bL1, wy), pB = lerp2(bR0, bR1, wy);
            const m1 = lerp2(pA, pB, 0.34), m2 = lerp2(pA, pB, 0.68);
            ctx.fillRect(m1.x - 1.2, m1.y - 1.2, 2.4, 2);
            ctx.fillRect(m2.x - 1.2, m2.y - 1.2, 2.4, 2);
          }
        }
      });

      // Diagonal glass reflection streaks
      ctx.fillStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.24)";
      const s1 = lerp2(pTL, pTR, 0.12), s2 = lerp2(pTL, pTR, 0.24), s3 = lerp2(pBL, pBR, 0.42), s4 = lerp2(pBL, pBR, 0.30);
      ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.lineTo(s3.x, s3.y); ctx.lineTo(s4.x, s4.y); ctx.closePath(); ctx.fill();

      // Subtle header roller-blind valance at top of window
      const vL = lerp2(pTL, pBL, 0.09), vR = lerp2(pTR, pBR, 0.09);
      ctx.fillStyle = dark ? "rgba(30,41,59,0.72)" : "rgba(226,232,240,0.75)";
      ctx.beginPath(); ctx.moveTo(pTL.x, pTL.y); ctx.lineTo(pTR.x, pTR.y); ctx.lineTo(vR.x, vR.y); ctx.lineTo(vL.x, vL.y); ctx.closePath(); ctx.fill();

      // Window mullions
      ctx.strokeStyle = dark ? "#334155" : "#475569";
      ctx.lineWidth = 2;
      const midT = lerp2(pTL, pTR, 0.5), midB = lerp2(pBL, pBR, 0.5);
      const trL = lerp2(pBL, pTL, 0.74), trR = lerp2(pBR, pTR, 0.74);
      ctx.beginPath(); ctx.moveTo(midT.x, midT.y); ctx.lineTo(midB.x, midB.y); ctx.moveTo(trL.x, trL.y); ctx.lineTo(trR.x, trR.y); ctx.stroke();
      ctx.restore();

      // Outer charcoal steel window frame + inner sill edge
      ctx.save();
      ctx.beginPath(); ctx.moveTo(pBL.x, pBL.y); ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pTR.x, pTR.y); ctx.lineTo(pTL.x, pTL.y); ctx.closePath();
      ctx.strokeStyle = dark ? "#1e293b" : "#334155";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws a detailed architectural glass-and-walnut department door + overhead
     * illuminated "MARKETING DEPARTMENT" sign on either Z wall (-9.93 or +9.93).
     */
    function drawDepartmentDoorAndSign(cfg, dark, timeSec) {
      const { zWall, xMin, xMax, yTop, signTitle, signSub, flipX } = cfg;
      // Order left-to-right in viewer screen space
      const xL = flipX ? xMax : xMin;
      const xR = flipX ? xMin : xMax;

      const dBL = projectWorldPt(xL, 0.02, zWall);
      const dBR = projectWorldPt(xR, 0.02, zWall);
      const dTR = projectWorldPt(xR, yTop, zWall);
      const dTL = projectWorldPt(xL, yTop, zWall);
      if (dBL && dBR && dTR && dTL && dBR.x > dBL.x + 8) {
        const lerp2 = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

        ctx.save();
        // 1. Dark architectural doorframe trim
        ctx.beginPath();
        ctx.moveTo(dBL.x, dBL.y); ctx.lineTo(dBR.x, dBR.y); ctx.lineTo(dTR.x, dTR.y); ctx.lineTo(dTL.x, dTL.y);
        ctx.closePath();
        ctx.fillStyle = dark ? "#1e293b" : "#334155";
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // 2. Two warm walnut double door leaves with inset frosted glass panels
        const drawLeaf = (u0, u1, handleSide) => {
          const lBL = lerp2(dBL, dBR, u0), lBR = lerp2(dBL, dBR, u1);
          const lTL = lerp2(dTL, dTR, u0), lTR = lerp2(dTL, dTR, u1);
          const topBL = lerp2(lBL, lTL, 0.96), topBR = lerp2(lBR, lTR, 0.96);
          const botBL = lerp2(lBL, lTL, 0.02), botBR = lerp2(lBR, lTR, 0.02);

          // Walnut door body
          ctx.beginPath();
          ctx.moveTo(botBL.x, botBL.y); ctx.lineTo(botBR.x, botBR.y);
          ctx.lineTo(topBR.x, topBR.y); ctx.lineTo(topBL.x, topBL.y);
          ctx.closePath();
          ctx.fillStyle = dark ? "#6b4423" : "#8b5a2b";
          ctx.fill();
          ctx.strokeStyle = "rgba(15,23,42,0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Brushed metal bottom kickplate
          const kpTL = lerp2(botBL, topBL, 0.11), kpTR = lerp2(botBR, topBR, 0.11);
          ctx.beginPath();
          ctx.moveTo(botBL.x, botBL.y); ctx.lineTo(botBR.x, botBR.y);
          ctx.lineTo(kpTR.x, kpTR.y); ctx.lineTo(kpTL.x, kpTL.y);
          ctx.closePath();
          ctx.fillStyle = dark ? "#475569" : "#94a3b8";
          ctx.fill();

          // Inset frosted glass pane (with subtle corridor light glow)
          const gU0 = u0 + (u1 - u0) * 0.17, gU1 = u0 + (u1 - u0) * 0.83;
          const glB0 = lerp2(dBL, dBR, gU0), glB1 = lerp2(dBL, dBR, gU1);
          const glT0 = lerp2(dTL, dTR, gU0), glT1 = lerp2(dTL, dTR, gU1);
          const gBL = lerp2(glB0, glT0, 0.24), gBR = lerp2(glB1, glT1, 0.24);
          const gTL = lerp2(glB0, glT0, 0.88), gTR = lerp2(glB1, glT1, 0.88);
          ctx.beginPath();
          ctx.moveTo(gBL.x, gBL.y); ctx.lineTo(gBR.x, gBR.y);
          ctx.lineTo(gTR.x, gTR.y); ctx.lineTo(gTL.x, gTL.y);
          ctx.closePath();
          const glassGrad = ctx.createLinearGradient(gTL.x, gTL.y, gBR.x, gBR.y);
          if (dark) {
            glassGrad.addColorStop(0, "#1e3a5f");
            glassGrad.addColorStop(0.5, "#284b70");
            glassGrad.addColorStop(1, "#1e293b");
          } else {
            glassGrad.addColorStop(0, "#e0f2fe");
            glassGrad.addColorStop(0.5, "#f8fafc");
            glassGrad.addColorStop(1, "#cbd5e1");
          }
          ctx.fillStyle = glassGrad;
          ctx.fill();
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Diagonal sheen stripe across frosted glass
          const sh1 = lerp2(gTL, gTR, 0.18), sh2 = lerp2(gTL, gTR, 0.36);
          const sh3 = lerp2(gBL, gBR, 0.65), sh4 = lerp2(gBL, gBR, 0.47);
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.beginPath(); ctx.moveTo(sh1.x, sh1.y); ctx.lineTo(sh2.x, sh2.y); ctx.lineTo(sh3.x, sh3.y); ctx.lineTo(sh4.x, sh4.y); ctx.closePath(); ctx.fill();

          // Vertical brushed-chrome pull bar handle
          const hu = handleSide === "right" ? u1 - 0.045 : u0 + 0.045;
          const hBot = lerp2(lerp2(dBL, dBR, hu), lerp2(dTL, dTR, hu), 0.36);
          const hTop = lerp2(lerp2(dBL, dBR, hu), lerp2(dTL, dTR, hu), 0.56);
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth = Math.max(2, (dBR.x - dBL.x) * 0.025);
          ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(hBot.x, hBot.y); ctx.lineTo(hTop.x, hTop.y); ctx.stroke();
        };

        drawLeaf(0.04, 0.49, "right");
        drawLeaf(0.51, 0.96, "left");
        ctx.restore();

        // 3. Keycard Badge Reader beside the doorframe with glowing emerald LED
        const padX = flipX ? xMin - 0.24 : xMax + 0.24;
        const bPt = projectWorldPt(padX, 1.22, zWall);
        if (bPt) {
          const bw = Math.max(5, Math.min(12, (dBR.x - dBL.x) * 0.08));
          const bh = bw * 1.45;
          ctx.save();
          ctx.fillStyle = "#0f172a";
          roundRect(ctx, bPt.x - bw / 2, bPt.y - bh / 2, bw, bh, 2);
          ctx.fill();
          ctx.fillStyle = Math.sin(timeSec * 3) > -0.4 ? "#22c55e" : "#15803d";
          ctx.beginPath(); ctx.arc(bPt.x, bPt.y - bh * 0.22, Math.max(1.5, bw * 0.22), 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // 4. Illuminated Overhead "MARKETING DEPARTMENT" Architectural Sign directly above the door!
      const sPad = cfg.signPad ?? 0.45;
      const sxL = flipX ? xMax + sPad : xMin - sPad;
      const sxR = flipX ? xMin - sPad : xMax + sPad;
      const sY0 = yTop + 0.18;
      const sY1 = yTop + 0.96;
      const sBL = projectWorldPt(sxL, sY0, zWall);
      const sBR = projectWorldPt(sxR, sY0, zWall);
      const sTR = projectWorldPt(sxR, sY1, zWall);
      const sTL = projectWorldPt(sxL, sY1, zWall);
      if (sBL && sBR && sTR && sTL && sBR.x > sBL.x + 28) {
        ctx.save();
        ctx.shadowColor = dark ? "rgba(56, 189, 248, 0.38)" : "rgba(37, 99, 235, 0.25)";
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.moveTo(sBL.x, sBL.y); ctx.lineTo(sBR.x, sBR.y); ctx.lineTo(sTR.x, sTR.y); ctx.lineTo(sTL.x, sTL.y);
        ctx.closePath();
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.clip();
        const cx = (sBL.x + sBR.x + sTR.x + sTL.x) * 0.25;
        const cy = (sBL.y + sBR.y + sTR.y + sTL.y) * 0.25;
        const sw = Math.hypot(sBR.x - sBL.x, sBR.y - sBL.y);
        const sh = (Math.abs(sBL.y - sTL.y) + Math.abs(sBR.y - sTR.y)) * 0.5;
        const maxTxtW = Math.max(24, sw - 14);

        // Top glowing brand accent stripe inside plaque
        ctx.fillStyle = "#2563eb";
        ctx.fillRect(Math.min(sTL.x, sBL.x), Math.min(sTL.y, sTR.y), sw + 8, Math.max(2, sh * 0.14));

        if (sw > 42 && sh > 16) {
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          let mainFs = Math.max(8, Math.min(16, sh * 0.34));
          ctx.font = `800 ${mainFs}px system-ui, -apple-system, sans-serif`;
          const mW = ctx.measureText(signTitle).width;
          if (mW > maxTxtW) {
            mainFs = Math.max(7, mainFs * (maxTxtW / mW));
            ctx.font = `800 ${mainFs}px system-ui, -apple-system, sans-serif`;
          }
          ctx.fillText(signTitle, cx, cy + mainFs * 0.08, maxTxtW);

          if (sh > 24 && signSub) {
            ctx.fillStyle = "#7dd3fc";
            let subFs = Math.max(6.5, Math.min(10, sh * 0.21));
            ctx.font = `600 ${subFs}px ui-monospace, monospace`;
            const sW = ctx.measureText(signSub).width;
            if (sW > maxTxtW) {
              subFs = Math.max(6, subFs * (maxTxtW / sW));
              ctx.font = `600 ${subFs}px ui-monospace, monospace`;
            }
            ctx.fillText(signSub, cx, cy + sh * 0.34, maxTxtW);
          }
        }
        ctx.restore();
      }
    }

    function drawWallWhiteboard(dark) {
      const tl = projectWorldPt(-7.15, 3.15, -9.90);
      const tr = projectWorldPt(-3.75, 3.15, -9.90);
      const br = projectWorldPt(-3.75, 1.38, -9.90);
      const bl = projectWorldPt(-7.15, 1.38, -9.90);
      if (!tl || !tr || !br || !bl || tr.x <= tl.x + 12) return;

      ctx.save();
      ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y); ctx.closePath();
      ctx.fillStyle = dark ? "#e2e8f0" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.clip();

      const w = tr.x - tl.x, h = bl.y - tl.y;
      if (w > 54 && h > 30) {
        const cx = tl.x + w * 0.44;
        ctx.fillStyle = "#0f172a";
        ctx.font = `700 ${Math.max(7, Math.min(10.5, h * 0.115))}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.fillText("ATTRIBUTION FUNNEL", cx, tl.y + h * 0.20, Math.max(24, w * 0.84));
        // 3 funnel bars
        [["#f97316", 0.52], ["#3b82f6", 0.36], ["#10b981", 0.22]].forEach(([col, frac], i) => {
          const bw = w * frac;
          ctx.fillStyle = col;
          ctx.fillRect(cx - bw / 2, tl.y + h * (0.30 + i * 0.19), bw, Math.max(4, h * 0.12));
        });
        // Colorful sticky notes clustered on right edge of whiteboard!
        const stickies = [
          { x: 0.76, y: 0.22, col: "#fde047" },
          { x: 0.86, y: 0.28, col: "#fbcfe8" },
          { x: 0.78, y: 0.50, col: "#a5f3fc" },
          { x: 0.87, y: 0.56, col: "#bbf7d0" },
        ];
        const sz = Math.max(5, Math.min(14, w * 0.08));
        stickies.forEach((s) => {
          ctx.fillStyle = s.col;
          ctx.fillRect(tl.x + w * s.x, tl.y + h * s.y, sz, sz);
        });
      }
      ctx.restore();

      // Marker tray bar beneath whiteboard
      const mtL = projectWorldPt(-6.8, 1.35, -9.85), mtR = projectWorldPt(-4.1, 1.35, -9.85);
      if (mtL && mtR) {
        ctx.save();
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(mtL.x, mtL.y); ctx.lineTo(mtR.x, mtR.y); ctx.stroke();
        ctx.restore();
      }
    }

    function drawLiveWallClock(wx, wy, wz, dark) {
      const center = projectWorldPt(wx, wy, wz);
      const edge = projectWorldPt(wx + 0.36, wy, wz);
      if (!center || !edge) return;
      const r = Math.abs(edge.x - center.x);
      if (r < 6 || r > 44) return;

      const now = new Date();
      const sec = now.getSeconds();
      const min = now.getMinutes() + sec / 60;
      const hr = (now.getHours() % 12) + min / 60;

      ctx.save();
      ctx.fillStyle = dark ? "#1e293b" : "#ffffff";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.beginPath(); ctx.arc(center.x, center.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Hour & Minute hands
      const drawHand = (ang, len, col, lw) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(center.x, center.y);
        ctx.lineTo(center.x + Math.sin(ang) * r * len, center.y - Math.cos(ang) * r * len);
        ctx.stroke();
      };
      drawHand((hr / 12) * Math.PI * 2, 0.52, dark ? "#f8fafc" : "#0f172a", Math.max(1.5, r * 0.12));
      drawHand((min / 60) * Math.PI * 2, 0.74, dark ? "#cbd5e1" : "#334155", Math.max(1.2, r * 0.09));
      drawHand((sec / 60) * Math.PI * 2, 0.80, "#ef4444", 1);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(center.x, center.y, Math.max(1.5, r * 0.1), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawFramedPoster(x0, x1, y0, y1, zWall, title, accentHex, dark) {
      const pBL = projectWorldPt(x0, y0, zWall), pBR = projectWorldPt(x1, y0, zWall);
      const pTR = projectWorldPt(x1, y1, zWall), pTL = projectWorldPt(x0, y1, zWall);
      if (!pBL || !pBR || !pTR || !pTL) return;
      const minX = Math.min(pBL.x, pBR.x), maxX = Math.max(pBL.x, pBR.x);
      if (maxX - minX < 18) return;

      ctx.save();
      ctx.beginPath(); ctx.moveTo(pBL.x, pBL.y); ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pTR.x, pTR.y); ctx.lineTo(pTL.x, pTL.y); ctx.closePath();
      ctx.fillStyle = dark ? "#1e293b" : "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.clip();

      const cx = (pBL.x + pBR.x + pTR.x + pTL.x) * 0.25;
      const cy = (pBL.y + pBR.y + pTR.y + pTL.y) * 0.25;
      const w = maxX - minX, h = Math.abs(pBL.y - pTL.y);
      // Graphic art circle + bold accent bars
      ctx.fillStyle = accentHex;
      ctx.beginPath(); ctx.arc(cx, cy - h * 0.08, Math.min(w, h) * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark ? "#e2e8f0" : "#1e293b";
      ctx.font = `700 ${Math.max(7, Math.min(10, w * 0.12))}px ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.fillText(title, cx, cy + h * 0.32);
      ctx.restore();
    }

    function buildDeskAndColleague(polyList, profile, solved, isHighlighted, timeSec, fogRgb, dark) {
      const { x, z, facing } = profile;
      const dir = facing > 0 ? 1 : -1;
      const stroke = dark ? "rgba(2, 6, 23, 0.38)" : "rgba(15, 23, 42, 0.22)";

      // Soft contact shadow + interactive floor highlight ring
      pushQuad(
        polyList,
        [x - 1.44, 0.014, z - 1.24], [x + 1.44, 0.014, z - 1.24],
        [x + 1.44, 0.014, z + 1.24], [x - 1.44, 0.014, z + 1.24],
        "#0f172a",
        { unlit: true, doubleSided: true, alpha: dark ? 0.28 : 0.14, zBias: 0.45, noFog: true },
        fogRgb
      );

      if (isHighlighted) {
        const pulse = 0.28 + 0.14 * Math.sin(timeSec * 5);
        pushQuad(
          polyList,
          [x - 1.54, 0.022, z - 1.34], [x + 1.54, 0.022, z - 1.34],
          [x + 1.54, 0.022, z + 1.34], [x - 1.54, 0.022, z + 1.34],
          solved ? "#22c55e" : "#3b82f6",
          { unlit: true, doubleSided: true, alpha: pulse, zBias: 0.35, noFog: true },
          fogRgb
        );
      }

      const deskX = x + dir * 0.46;
      // Warm walnut tabletop
      pushBox(polyList, deskX, 0.76, z, 0.98, 0.075, 2.06, "#b88454", 0, { topColor: "#d9a976", stroke }, fogRgb);
      // Side drawer pedestal with drawer handle accents
      pushBox(polyList, deskX, 0.38, z + 0.68, 0.78, 0.68, 0.48, "#334155", 0, { topColor: "#475569", stroke }, fogRgb);
      // Sleek under-desk PC workstation tower on opposite side
      pushBox(polyList, deskX + dir * 0.12, 0.26, z - 0.72, 0.44, 0.48, 0.22, "#1e293b", 0, { topColor: "#334155", stroke }, fogRgb);
      pushBox(polyList, deskX - 0.38, 0.37, z - 0.92, 0.065, 0.74, 0.065, "#1e293b", 0, { stroke }, fogRgb);
      pushBox(polyList, deskX + 0.38, 0.37, z - 0.92, 0.065, 0.74, 0.065, "#1e293b", 0, { stroke }, fogRgb);
      // Acoustic felt side privacy panel
      pushBox(polyList, deskX, 1.02, z - 1.00, 0.98, 0.44, 0.055, "#475569", 0, { topColor: "#64748b", stroke }, fogRgb);
      // Desk aisle nameplate
      const plateX = deskX + dir * 0.50;
      pushQuad(polyList, [plateX, 0.72, z - 0.34], [plateX, 0.72, z + 0.34], [plateX, 0.82, z + 0.34], [plateX, 0.82, z - 0.34], solved ? "#15803d" : profile.accent, { unlit: true, doubleSided: true }, fogRgb);

      // Felt desk mat under keyboard & mouse
      pushBox(polyList, deskX - dir * 0.18, 0.802, z + 0.02, 0.36, 0.008, 0.88, "#1e293b", 0, {}, fogRgb);

      // PRIMARY WIDE MONITOR (offset cleanly so colleague face stays visible!)
      const monX = deskX + dir * 0.14;
      const monZ = z - 0.34;
      pushBox(polyList, monX, 0.85, monZ, 0.10, 0.14, 0.10, "#1e293b", 0, { stroke }, fogRgb);
      pushBox(polyList, monX, 0.805, monZ, 0.22, 0.025, 0.26, "#334155", 0, { stroke }, fogRgb);
      pushBox(polyList, monX, 1.11, monZ, 0.07, 0.40, 0.72, "#0f172a", 0, { stroke }, fogRgb);
      // Sticky note stuck to top-right corner of monitor bezel!
      pushBox(polyList, monX - dir * 0.04, 1.29, monZ + 0.31, 0.015, 0.075, 0.075, "#fde047", 0, { unlit: true }, fogRgb);

      const sx = monX - dir * 0.04;
      pushQuad(polyList, [sx, 0.94, monZ - 0.33], [sx, 0.94, monZ + 0.33], [sx, 1.28, monZ + 0.33], [sx, 1.28, monZ - 0.33], "#0f172a", { unlit: true, doubleSided: true }, fogRgb);
      const barCol = solved ? "#22c55e" : "#f97316";
      const barCol2 = solved ? "#34d399" : "#38bdf8";
      for (let bi = 0; bi < 4; bi++) {
        const bz0 = monZ - 0.28 + bi * 0.14;
        const bh = 0.09 + ((bi * 0.06 + 0.05 * Math.sin(timeSec * 2.6 + profile.caseIdx + bi)) % 0.20);
        pushQuad(
          polyList,
          [sx - dir * 0.005, 0.96, bz0], [sx - dir * 0.005, 0.96, bz0 + 0.09],
          [sx - dir * 0.005, 0.96 + bh, bz0 + 0.09], [sx - dir * 0.005, 0.96 + bh, bz0],
          bi % 2 === 0 ? barCol : barCol2,
          { unlit: true, doubleSided: true, noFog: true },
          fogRgb
        );
      }
      // Status LED strip on back of monitor (visible from aisle)
      const backX = monX + dir * 0.04;
      pushQuad(polyList, [backX, 1.20, monZ - 0.27], [backX, 1.20, monZ + 0.27], [backX, 1.25, monZ + 0.27], [backX, 1.25, monZ - 0.27], solved ? "#22c55e" : "#f59e0b", { unlit: true, doubleSided: true, noFog: true }, fogRgb);

      // SECONDARY VERTICAL SLACK MONITOR
      const mon2X = deskX + dir * 0.04;
      const mon2Z = z + 0.62;
      pushBox(polyList, mon2X, 0.85, mon2Z, 0.08, 0.13, 0.08, "#1e293b", 0, {}, fogRgb);
      pushBox(polyList, mon2X, 1.10, mon2Z, 0.06, 0.42, 0.26, "#0f172a", dir * -0.35, { stroke }, fogRgb);

      // Keyboard, Mouse, Stacked Binders, Desk Lamp & Coffee Mug
      pushBox(polyList, deskX - dir * 0.22, 0.815, z - 0.10, 0.17, 0.02, 0.44, "#334155", 0, {}, fogRgb);
      pushBox(polyList, deskX - dir * 0.22, 0.816, z + 0.25, 0.10, 0.025, 0.07, "#64748b", 0, {}, fogRgb); // Mouse
      // Stacked report folders
      pushBox(polyList, deskX - dir * 0.12, 0.815, z - 0.68, 0.26, 0.028, 0.20, "#3b82f6", 0.14, { stroke }, fogRgb);
      pushBox(polyList, deskX - dir * 0.12, 0.844, z - 0.67, 0.25, 0.026, 0.19, "#f8fafc", -0.08, { stroke }, fogRgb);
      // Coffee mug
      pushBox(polyList, deskX - dir * 0.10, 0.86, z + 0.72, 0.10, 0.12, 0.10, profile.accent, 0, { topColor: "#451a03", stroke }, fogRgb);
      // Warm brass desk lamp
      pushBox(polyList, deskX + dir * 0.26, 0.81, z - 0.78, 0.14, 0.03, 0.14, "#334155", 0, {}, fogRgb);
      pushBox(polyList, deskX + dir * 0.26, 1.00, z - 0.78, 0.035, 0.36, 0.035, "#94a3b8", 0, {}, fogRgb);
      pushBox(polyList, deskX + dir * 0.18, 1.16, z - 0.78, 0.18, 0.075, 0.14, "#fbbf24", 0, { unlit: true }, fogRgb);

      // Ergonomic Mesh Office Chair with Armrests
      const charX = x - dir * 0.48;
      pushBox(polyList, charX, 0.05, z, 0.56, 0.05, 0.56, "#1e293b", 0.78, {}, fogRgb);
      pushBox(polyList, charX, 0.26, z, 0.09, 0.42, 0.09, "#334155", 0, {}, fogRgb);
      pushBox(polyList, charX, 0.49, z, 0.50, 0.08, 0.50, "#1e293b", 0, { stroke }, fogRgb);
      pushBox(polyList, charX - dir * 0.02, 0.66, z - 0.26, 0.34, 0.05, 0.06, "#334155", 0, {}, fogRgb); // Left armrest
      pushBox(polyList, charX - dir * 0.02, 0.66, z + 0.26, 0.34, 0.05, 0.06, "#334155", 0, {}, fogRgb); // Right armrest
      pushBox(polyList, charX - dir * 0.24, 0.88, z, 0.07, 0.72, 0.48, "#1e293b", 0, { stroke }, fogRgb);
      pushBox(polyList, charX - dir * 0.24, 1.28, z, 0.07, 0.14, 0.28, "#334155", 0, { stroke }, fogRgb);

      // COLLEAGUE CHARACTER (Expressive eyebrows, eyes, smile/frown, lanyard, head-tracking)
      const distToPlayer = Math.hypot(x - player.x, z - player.z);
      const breath = Math.sin(timeSec * 2.4 + profile.caseIdx * 1.3) * 0.014;
      const waveCycle = Math.sin(timeSec * 4.8 + profile.caseIdx * 2.1);
      const isWaving = !solved && (distToPlayer < 5.0 || Math.sin(timeSec * 0.8 + profile.caseIdx * 1.7) > 0.15);

      // Legs + shoes
      pushBox(polyList, charX + dir * 0.15, 0.46, z - 0.11, 0.44, 0.14, 0.14, "#1e293b", 0, {}, fogRgb);
      pushBox(polyList, charX + dir * 0.15, 0.46, z + 0.11, 0.44, 0.14, 0.14, "#1e293b", 0, {}, fogRgb);
      pushBox(polyList, charX + dir * 0.34, 0.22, z - 0.11, 0.12, 0.38, 0.12, "#1e293b", 0, {}, fogRgb);
      pushBox(polyList, charX + dir * 0.34, 0.22, z + 0.11, 0.12, 0.38, 0.12, "#1e293b", 0, {}, fogRgb);
      // Torso + Collar + Neck + ID Lanyard
      pushBox(polyList, charX, 0.82 + breath, z, 0.29, 0.54, 0.44, profile.shirt, 0, { stroke }, fogRgb);
      pushBox(polyList, charX + dir * 0.04, 1.07 + breath, z, 0.20, 0.06, 0.22, profile.collar, 0, {}, fogRgb);
      pushBox(polyList, charX + dir * 0.03, 1.11 + breath, z, 0.11, 0.07, 0.11, profile.skin, 0, {}, fogRgb);
      pushBox(polyList, charX + dir * 0.155, 0.88 + breath, z + 0.04, 0.02, 0.14, 0.09, "#f8fafc", 0, {}, fogRgb);

      let headRotY = 0;
      if (distToPlayer < 4.8) {
        const angToPlayer = Math.atan2(player.z - z, player.x - charX);
        let rel = -(angToPlayer - (dir > 0 ? 0 : Math.PI));
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        headRotY = Math.max(-0.85, Math.min(0.85, rel));
      }
      const headY = 1.27 + breath + (isWaving ? Math.sin(timeSec * 3.2) * 0.02 : 0);
      const headX = charX + dir * 0.03;

      pushBox(polyList, headX, headY, z, 0.28, 0.29, 0.28, profile.skin, headRotY, { stroke }, fogRgb);
      pushBox(polyList, headX, headY + 0.15, z, 0.30, 0.09, 0.30, profile.hair, headRotY, {}, fogRgb);
      pushBox(polyList, headX - dir * 0.13, headY + 0.02, z, 0.06, 0.24, 0.29, profile.hair, headRotY, {}, fogRgb);
      if (profile.hairStyle === "bun") {
        pushBox(polyList, headX - dir * 0.19, headY + 0.14, z, 0.11, 0.11, 0.12, profile.hair, headRotY, {}, fogRgb);
      } else if (profile.hairStyle === "bob") {
        pushBox(polyList, headX - dir * 0.03, headY - 0.02, z - 0.15, 0.22, 0.26, 0.05, profile.hair, headRotY, {}, fogRgb);
        pushBox(polyList, headX - dir * 0.03, headY - 0.02, z + 0.15, 0.22, 0.26, 0.05, profile.hair, headRotY, {}, fogRgb);
      }

      const ch = Math.cos(headRotY), sh = Math.sin(headRotY);
      const facePt = (lx, ly, lz) => [headX + (lx * dir) * ch + lz * sh, headY + ly, z - (lx * dir) * sh + lz * ch];
      // Eyes & Expressive Eyebrows
      [-0.065, 0.065].forEach((ez) => {
        pushQuad(polyList, facePt(0.146, -0.01, ez - 0.022), facePt(0.146, -0.01, ez + 0.022), facePt(0.146, 0.038, ez + 0.022), facePt(0.146, 0.038, ez - 0.022), "#111827", { unlit: true, doubleSided: true }, fogRgb);
        const browTilt = solved ? 0 : (ez < 0 ? -0.012 : 0.012);
        pushQuad(polyList, facePt(0.147, 0.055 + browTilt, ez - 0.03), facePt(0.147, 0.055 - browTilt, ez + 0.03), facePt(0.147, 0.072 - browTilt, ez + 0.03), facePt(0.147, 0.072 + browTilt, ez - 0.03), profile.hair, { unlit: true, doubleSided: true }, fogRgb);
      });
      // Mouth
      pushQuad(polyList, facePt(0.146, -0.085, -0.045), facePt(0.146, -0.085, 0.045), facePt(0.146, solved ? -0.056 : -0.068, 0.045), facePt(0.146, solved ? -0.056 : -0.068, -0.045), solved ? "#15803d" : "#7c2d12", { unlit: true, doubleSided: true }, fogRgb);

      if (profile.glasses) {
        pushQuad(polyList, facePt(0.152, -0.022, -0.115), facePt(0.152, -0.022, 0.115), facePt(0.152, 0.052, 0.115), facePt(0.152, 0.052, -0.115), "#38bdf8", { unlit: true, doubleSided: true, alpha: 0.25, stroke: "#0f172a", strokeWidth: 1.5 }, fogRgb);
      }
      if (profile.headset) {
        pushBox(polyList, headX, headY + 0.01, z + 0.155, 0.09, 0.11, 0.04, "#1e293b", headRotY, {}, fogRgb);
        pushBox(polyList, headX, headY + 0.01, z - 0.155, 0.09, 0.11, 0.04, "#1e293b", headRotY, {}, fogRgb);
      }

      // Sleeved Arms (typing + waving)
      const tap = Math.sin(timeSec * 9.5 + profile.caseIdx) * 0.02;
      pushBox(polyList, charX + dir * 0.22, 0.84 + tap, z - 0.23, 0.34, 0.11, 0.11, profile.sleeve, 0, { stroke }, fogRgb);
      if (isWaving) {
        pushBox(polyList, charX + dir * 0.05, 1.24 + waveCycle * 0.075, z + 0.28, 0.11, 0.44, 0.11, profile.sleeve, 0, { stroke }, fogRgb);
        pushBox(polyList, charX + dir * 0.05, 1.49 + waveCycle * 0.075, z + 0.28, 0.11, 0.11, 0.11, profile.skin, 0, {}, fogRgb);
      } else {
        pushBox(polyList, charX + dir * 0.22, 0.84 - tap, z + 0.23, 0.34, 0.11, 0.11, profile.sleeve, 0, { stroke }, fogRgb);
      }
    }

    function buildOfficeDecor(polyList, fogRgb, dark) {
      const stroke = dark ? "rgba(2,6,23,0.34)" : "rgba(15,23,42,0.2)";

      // 1. Executive Credenza Console under the central Back-Wall KPI Monitor (z = -9.42)
      pushBox(polyList, 0, 0.38, -9.42, 5.4, 0.76, 0.72, "#784c27", 0, { topColor: "#a16b3b", stroke }, fogRgb);
      // Decorative report binders, golden award trophy & small desk plant on credenza
      pushBox(polyList, -1.8, 0.90, -9.42, 0.22, 0.28, 0.28, "#2563eb", 0, { stroke }, fogRgb);
      pushBox(polyList, -1.55, 0.90, -9.42, 0.18, 0.28, 0.28, "#0f766e", 0, { stroke }, fogRgb);
      pushBox(polyList, -1.32, 0.90, -9.42, 0.20, 0.28, 0.28, "#d97706", 0, { stroke }, fogRgb);
      pushBox(polyList, 0, 0.82, -9.42, 0.24, 0.10, 0.24, "#1e293b", 0, {}, fogRgb); // Trophy base
      pushBox(polyList, 0, 0.98, -9.42, 0.16, 0.24, 0.16, "#eab308", 0.4, { topColor: "#fef08a", stroke }, fogRgb); // Golden ROAS award
      pushBox(polyList, 1.9, 0.88, -9.42, 0.24, 0.22, 0.24, "#f1f5f9", 0, { topColor: "#451a03", stroke }, fogRgb);
      pushBox(polyList, 1.9, 1.12, -9.42, 0.30, 0.28, 0.30, "#16a34a", 0.4, { topColor: "#4ade80", stroke }, fogRgb);

      // 2. Lush Potted Plants
      [
        [-7.35, -8.45], [7.35, -8.45], [7.35, 8.15], [-7.35, 1.3], [7.35, 1.3],
      ].forEach(([px, pz], idx) => {
        pushBox(polyList, px, 0.28, pz, 0.46, 0.56, 0.46, "#f1f5f9", 0, { topColor: "#451a03", stroke }, fogRgb);
        pushBox(polyList, px, 0.80, pz, 0.72, 0.52, 0.72, "#15803d", 0.35 + idx * 0.2, { topColor: "#22c55e", stroke }, fogRgb);
        pushBox(polyList, px, 1.18, pz, 0.52, 0.42, 0.52, "#16a34a", 0.95 + idx * 0.2, { topColor: "#4ade80", stroke }, fogRgb);
        pushBox(polyList, px, 1.46, pz, 0.28, 0.26, 0.28, "#22c55e", 0.2, { topColor: "#86efac", stroke }, fogRgb);
      });

      // 3. Espresso & Cold-Brew Bar (Front-Left)
      pushBox(polyList, -6.6, 0.46, 7.5, 1.9, 0.92, 1.5, "#334155", 0, { topColor: "#e2e8f0", stroke }, fogRgb);
      pushBox(polyList, -6.9, 1.14, 7.2, 0.52, 0.44, 0.48, "#0f172a", 0, { topColor: "#334155", stroke }, fogRgb);
      pushBox(polyList, -6.62, 1.24, 7.2, 0.04, 0.05, 0.14, "#22c55e", 0, { unlit: true }, fogRgb);
      pushBox(polyList, -6.3, 1.01, 7.85, 0.12, 0.14, 0.12, "#f97316", 0, { stroke }, fogRgb);
      pushBox(polyList, -6.55, 1.01, 7.95, 0.12, 0.14, 0.12, "#38bdf8", 0, { stroke }, fogRgb);

      // 4. Office Water Cooler Station (Front-Right)
      pushBox(polyList, 7.1, 0.50, 6.4, 0.58, 1.00, 0.58, "#e2e8f0", 0, { topColor: "#f8fafc", stroke }, fogRgb);
      pushBox(polyList, 7.1, 1.24, 6.4, 0.42, 0.46, 0.42, "#38bdf8", 0, { topColor: "#7dd3fc", alpha: 0.78, stroke }, fogRgb);
      pushBox(polyList, 6.80, 0.80, 6.4, 0.04, 0.18, 0.24, "#1e293b", 0, {}, fogRgb);

      // 5. Rear Entrance Lobby Bookshelf (with visible shelves & colorful book spines facing room!) & Welcome Console
      pushBox(polyList, 5.2, 0.92, 9.48, 2.2, 1.84, 0.55, "#6b4423", 0, { topColor: "#8b5a2b", stroke }, fogRgb);
      // 3 Recessed shelves + colorful books on room-facing side (z = 9.19)
      [0.45, 0.98, 1.48].forEach((sy, sIdx) => {
        pushQuad(polyList, [4.22, sy - 0.18, 9.19], [6.18, sy - 0.18, 9.19], [6.18, sy + 0.18, 9.19], [4.22, sy + 0.18, 9.19], "#3f2715", { unlit: true, doubleSided: true }, fogRgb);
        const bookCols = ["#2563eb", "#dc2626", "#0f766e", "#d97706", "#e2e8f0", "#4f46e5"];
        for (let bi = 0; bi < 6; bi++) {
          const bx0 = 4.30 + bi * 0.28;
          const bh = 0.24 + ((bi + sIdx) % 3) * 0.035;
          pushQuad(polyList, [bx0, sy - 0.17, 9.18], [bx0 + 0.20, sy - 0.17, 9.18], [bx0 + 0.20, sy - 0.17 + bh, 9.18], [bx0, sy - 0.17 + bh, 9.18], bookCols[(bi + sIdx * 2) % bookCols.length], { unlit: true, doubleSided: true }, fogRgb);
        }
      });
      pushBox(polyList, -5.2, 0.42, 9.48, 2.0, 0.84, 0.55, "#334155", 0, { topColor: "#e2e8f0", stroke }, fogRgb);
      // Welcome doormat in front of both doors!
      pushQuad(polyList, [4.35, 0.009, -9.80], [6.35, 0.009, -9.80], [6.35, 0.009, -8.85], [4.35, 0.009, -8.85], "#334155", { unlit: true, doubleSided: true }, fogRgb);
      pushQuad(polyList, [-1.55, 0.009, 8.85], [1.55, 0.009, 8.85], [1.55, 0.009, 9.80], [-1.55, 0.009, 9.80], "#334155", { unlit: true, doubleSided: true }, fogRgb);

      // 6. Architectural Ceiling Cross-Beams + Sleek High-Mounted Linear Pendant Lights
      [-7.4, -3.2, 1.2].forEach((bz) => {
        pushBox(polyList, 0, ROOM.height - 0.08, bz, 16.0, 0.14, 0.22, dark ? "#1e293b" : "#e2e8f0", 0, { stroke }, fogRgb);
      });
      // Suspended sleek LED pendants positioned cleanly above KPI sightline
      [-5.4, -0.8, 3.4].forEach((lz) => {
        pushBox(polyList, -1.05, 3.98, lz, 0.022, 0.36, 0.022, "#64748b", 0, {}, fogRgb);
        pushBox(polyList, 1.05, 3.98, lz, 0.022, 0.36, 0.022, "#64748b", 0, {}, fogRgb);
        pushBox(polyList, 0, 3.78, lz, 2.35, 0.07, 0.18, "#1e293b", 0, { stroke }, fogRgb);
        pushQuad(
          polyList,
          [-1.12, 3.74, lz - 0.07], [1.12, 3.74, lz - 0.07],
          [1.12, 3.74, lz + 0.07], [-1.12, 3.74, lz + 0.07],
          dark ? "#fef9c3" : "#ffffff",
          { unlit: true, doubleSided: true, noFog: true },
          fogRgb
        );
      });
    }

    function renderScene(timeSec) {
      const dark = isDarkTheme();
      const fogRgb = dark ? [15, 23, 42] : [224, 231, 240];
      const progress = getProgress();
      const solvedCount = Object.keys(progress.solved || {}).length;
      const savedTotal = Object.values(progress.solved || {}).reduce((a, s) => a + (s.budgetSaved || 0), 0);

      // 1. Background sky/studio gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (dark) {
        bgGrad.addColorStop(0, "#0b1120");
        bgGrad.addColorStop(0.5, "#172033");
        bgGrad.addColorStop(1, "#0f172a");
      } else {
        bgGrad.addColorStop(0, "#dbeafe");
        bgGrad.addColorStop(0.45, "#e2e8f0");
        bgGrad.addColorStop(1, "#cbd5e1");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Room Shell: Oak Floor Planks, Slate Carpet Runner, Sunlit Floor Light Pools, Walls & Wood Slats
      const roomPolys = [];
      const woodA = dark ? "#242c3c" : "#e3d6c3";
      const woodB = dark ? "#1f2736" : "#dacbb5";
      const runnerCol = dark ? "#27354d" : "#475569";
      const runnerTrim = dark ? "#38bdf8" : "#94a3b8";

      for (let gx = -8; gx < 8; gx += 2) {
        for (let gz = -10; gz < 10; gz += 2) {
          const isAisle = gx >= -2 && gx < 2;
          const col = isAisle ? runnerCol : ((gx + gz) / 2) % 2 === 0 ? woodA : woodB;
          pushQuad(
            roomPolys,
            [gx, 0, gz + 2], [gx + 2, 0, gz + 2], [gx + 2, 0, gz], [gx, 0, gz],
            col,
            { unlit: true, stroke: dark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.06)", strokeWidth: 0.7 },
            fogRgb
          );
          if (isAisle && gx === -2) {
            pushQuad(roomPolys, [-1.96, 0.006, gz + 2], [-1.86, 0.006, gz + 2], [-1.86, 0.006, gz], [-1.96, 0.006, gz], runnerTrim, { unlit: true, alpha: 0.45 }, fogRgb);
          }
          if (isAisle && gx === 0) {
            pushQuad(roomPolys, [1.86, 0.006, gz + 2], [1.96, 0.006, gz + 2], [1.96, 0.006, gz], [1.86, 0.006, gz], runnerTrim, { unlit: true, alpha: 0.45 }, fogRgb);
          }
        }
      }

      // Warm diagonal sunlight light pools cast from left panoramic windows onto the floor!
      if (!dark) {
        [-5.2, -1.2, 2.8].forEach((sz) => {
          pushQuad(
            roomPolys,
            [-7.6, 0.008, sz + 2.4], [-2.2, 0.008, sz + 1.6],
            [-2.2, 0.008, sz - 0.8], [-7.6, 0.008, sz],
            "#fef9c3",
            { unlit: true, doubleSided: true, alpha: 0.22, noFog: true },
            fogRgb
          );
        });
      }

      // Ceiling
      const ceilCol = dark ? "#0f172a" : "#f8fafc";
      for (let gx = -8; gx < 8; gx += 4) {
        for (let gz = -10; gz < 10; gz += 4) {
          pushQuad(roomPolys, [gx, ROOM.height, gz], [gx + 4, ROOM.height, gz], [gx + 4, ROOM.height, gz + 4], [gx, ROOM.height, gz + 4], ceilCol, { unlit: true }, fogRgb);
        }
      }

      // Walls + Wainscoting / Baseboard Trim
      const wallBack = dark ? "#1c2638" : "#f5f1e8";
      const wallSide = dark ? "#182132" : "#ede7dc";
      const baseboard = dark ? "#0f172a" : "#64748b";
      const dadoCol = dark ? "#25334a" : "#e2dacb";

      for (let gx = -8; gx < 8; gx += 4) {
        // Far wall (z = -10)
        pushQuad(roomPolys, [gx, 0, -10], [gx + 4, 0, -10], [gx + 4, ROOM.height, -10], [gx, ROOM.height, -10], wallBack, { unlit: true, stroke: "rgba(15,23,42,0.06)" }, fogRgb);
        pushQuad(roomPolys, [gx, 0.18, -9.98], [gx + 4, 0.18, -9.98], [gx + 4, 1.05, -9.98], [gx, 1.05, -9.98], dadoCol, { unlit: true }, fogRgb);
        pushQuad(roomPolys, [gx, 0, -9.97], [gx + 4, 0, -9.97], [gx + 4, 0.18, -9.97], [gx, 0.18, -9.97], baseboard, { unlit: true }, fogRgb);
        // Rear entrance wall (z = +10)
        pushQuad(roomPolys, [gx + 4, 0, 10], [gx, 0, 10], [gx, ROOM.height, 10], [gx + 4, ROOM.height, 10], wallBack, { unlit: true, stroke: "rgba(15,23,42,0.06)" }, fogRgb);
        pushQuad(roomPolys, [gx + 4, 0.18, 9.98], [gx, 0.18, 9.98], [gx, 1.05, 9.98], [gx + 4, 1.05, 9.98], dadoCol, { unlit: true }, fogRgb);
        pushQuad(roomPolys, [gx + 4, 0, 9.97], [gx, 0, 9.97], [gx, 0.18, 9.97], [gx + 4, 0.18, 9.97], baseboard, { unlit: true }, fogRgb);
      }

      // Architectural oak slats on center bay of far wall AND flanking the rear entrance door!
      for (let sx = -3.4; sx <= 3.4; sx += 0.40) {
        pushQuad(roomPolys, [sx, 0.18, -9.95], [sx + 0.16, 0.18, -9.95], [sx + 0.16, ROOM.height - 0.1, -9.95], [sx, ROOM.height - 0.1, -9.95], dark ? "#4b382a" : "#c79a6b", { unlit: true }, fogRgb);
      }
      for (let sx = -3.6; sx <= -2.0; sx += 0.36) {
        pushQuad(roomPolys, [sx + 0.15, 0.18, 9.95], [sx, 0.18, 9.95], [sx, ROOM.height - 0.1, 9.95], [sx + 0.15, ROOM.height - 0.1, 9.95], dark ? "#4b382a" : "#c79a6b", { unlit: true }, fogRgb);
      }
      for (let sx = 1.9; sx <= 3.5; sx += 0.36) {
        pushQuad(roomPolys, [sx + 0.15, 0.18, 9.95], [sx, 0.18, 9.95], [sx, ROOM.height - 0.1, 9.95], [sx + 0.15, ROOM.height - 0.1, 9.95], dark ? "#4b382a" : "#c79a6b", { unlit: true }, fogRgb);
      }

      for (let gz = -10; gz < 10; gz += 4) {
        pushQuad(roomPolys, [-8, 0, gz + 4], [-8, 0, gz], [-8, ROOM.height, gz], [-8, ROOM.height, gz + 4], wallSide, { unlit: true }, fogRgb);
        pushQuad(roomPolys, [8, 0, gz], [8, 0, gz + 4], [8, ROOM.height, gz + 4], [8, ROOM.height, gz], wallSide, { unlit: true }, fogRgb);
        pushQuad(roomPolys, [-7.97, 0, gz + 4], [-7.97, 0, gz], [-7.97, 0.18, gz], [-7.97, 0.18, gz + 4], baseboard, { unlit: true }, fogRgb);
        pushQuad(roomPolys, [7.97, 0, gz], [7.97, 0, gz + 4], [7.97, 0.18, gz + 4], [7.97, 0.18, gz], baseboard, { unlit: true }, fogRgb);
      }

      drawPolyList(roomPolys);

      // 3. Panoramic Skyline Windows on Left & Right Walls
      [-6, -2, 2].forEach((gz) => {
        drawPanoramicWindow(-7.95, gz + 3.65, gz + 0.35, 1.05, 3.42, SKYLINE_LEFT, dark);
        drawPanoramicWindow(7.95, gz + 0.35, gz + 3.65, 1.05, 3.42, SKYLINE_RIGHT, dark);
      });

      // 4. Designed Far Back Wall (z = -10): Whiteboard (Left), Live KPI Display (Center),
      //    Executive Glass-and-Walnut Door + "MARKETING DEPARTMENT" Sign (Right), & Live Clock!
      drawWallWhiteboard(dark);
      drawLiveWallClock(-5.45, 3.66, -9.90, dark);
      drawDepartmentDoorAndSign({
        zWall: -9.92,
        xMin: 4.30,
        xMax: 6.45,
        yTop: 2.68,
        signPad: 0.65,
        signTitle: "MARKETING DEPARTMENT",
        signSub: "GROWTH & ATTRIBUTION · SUITE 402",
        flipX: false,
      }, dark, timeSec);

      // 5. Designed Rear Entrance Wall Behind Player (z = +10): Main Double Door + "MARKETING DEPARTMENT" Sign + Posters
      drawDepartmentDoorAndSign({
        zWall: 9.92,
        xMin: -1.65,
        xMax: 1.65,
        yTop: 2.68,
        signPad: 0.55,
        signTitle: "MARKETING DEPARTMENT",
        signSub: "MAIN ENTRANCE · FLOOR 4",
        flipX: true,
      }, dark, timeSec);
      drawFramedPoster(-4.2, -6.2, 1.35, 2.85, 9.91, "ROAS LAB", "#3b82f6", dark);
      drawFramedPoster(6.2, 4.2, 2.15, 3.45, 9.91, "Q4 GOALS", "#10b981", dark);

      // 6. Central Live KPI War-Room Display on Far Wall (z = -9.86)
      const kTL = projectWorldPt(-3.15, 3.42, -9.86);
      const kTR = projectWorldPt(3.15, 3.42, -9.86);
      const kBR = projectWorldPt(3.15, 1.30, -9.86);
      const kBL = projectWorldPt(-3.15, 1.30, -9.86);
      if (kTL && kTR && kBR && kBL && kTR.x > kTL.x) {
        ctx.save();
        ctx.beginPath(); ctx.moveTo(kTL.x, kTL.y); ctx.lineTo(kTR.x, kTR.y); ctx.lineTo(kBR.x, kBR.y); ctx.lineTo(kBL.x, kBL.y); ctx.closePath();
        ctx.fillStyle = "#0b1220";
        ctx.fill();
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        const cx = (kTL.x + kTR.x + kBR.x + kBL.x) * 0.25;
        const cy = (kTL.y + kTR.y + kBR.y + kBL.y) * 0.25;
        const kw = Math.hypot(kTR.x - kTL.x, kTR.y - kTL.y);
        const kh = (Math.abs(kBL.y - kTL.y) + Math.abs(kBR.y - kTR.y)) * 0.5;
        if (kw > 90 && kh > 44) {
          ctx.clip();
          const maxW = Math.max(40, kw - 16);
          ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
          ctx.fillRect(kTL.x, kTL.y, kw, kh * 0.24);

          ctx.textAlign = "center";
          ctx.fillStyle = "#94a3b8";
          ctx.font = `700 ${Math.max(8, Math.min(11, kh * 0.125))}px ui-monospace, monospace`;
          ctx.fillText("MARKETING DEPT · ATTRIBUTION WAR ROOM", cx, cy - kh * 0.30, maxW);

          ctx.fillStyle = solvedCount === 6 ? "#4ade80" : "#38bdf8";
          ctx.font = `700 ${Math.max(12, Math.min(20, kh * 0.23))}px ui-monospace, monospace`;
          ctx.fillText(`CASES SOLVED: ${solvedCount} / 6`, cx, cy - kh * 0.02, maxW);

          ctx.fillStyle = "#22c55e";
          ctx.font = `700 ${Math.max(11, Math.min(15, kh * 0.17))}px ui-monospace, monospace`;
          ctx.fillText(`BUDGET PROTECTED: $${savedTotal.toLocaleString("en-US")}`, cx, cy + kh * 0.22, maxW);

          const dotSpan = Math.min(kw * 0.55, 160);
          COLLEAGUE_PROFILES.forEach((p, i) => {
            const c = dataset.cases[p.caseIdx];
            const sol = Boolean(progress.solved?.[c.id]);
            ctx.fillStyle = sol ? "#22c55e" : "#f59e0b";
            ctx.beginPath();
            ctx.arc(cx - dotSpan / 2 + (i / 5) * dotSpan, cy + kh * 0.38, Math.max(2.5, Math.min(4.5, kh * 0.045)), 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();
      }

      // 7. All 3D Furniture, Credenza, Water Cooler, Colleagues & Beams
      const objPolys = [];
      buildOfficeDecor(objPolys, fogRgb, dark);
      COLLEAGUE_PROFILES.forEach((p) => {
        const c = dataset.cases[p.caseIdx];
        const solved = Boolean(progress.solved?.[c.id]);
        const isHi = (nearestColleague && nearestColleague.caseIdx === p.caseIdx) || hoveredCaseIdx === p.caseIdx;
        buildDeskAndColleague(objPolys, p, solved, isHi, timeSec, fogRgb, dark);
      });
      drawPolyList(objPolys);

      // 8. Atmospheric Details: Floor Ripple, Coffee Steam, Desk Lamp Glows, Pendant Halos & Dust Motes
      if (floorRipple) {
        const age = timeSec - floorRipple.bornAt;
        if (age > 1.2) floorRipple = null;
        else {
          const pt = projectWorldPt(floorRipple.x, 0.03, floorRipple.z);
          if (pt) {
            const radius = 8 + age * 28;
            ctx.save();
            ctx.strokeStyle = `rgba(59, 130, 246, ${Math.max(0, 1 - age / 1.2)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(pt.x, pt.y, radius, radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Coffee steam + Warm Desk Lamp Halos
      ctx.save();
      COLLEAGUE_PROFILES.forEach((p) => {
        const dir = p.facing > 0 ? 1 : -1;
        const mug = projectWorldPt(p.x + dir * 0.36, 0.94, p.z + 0.72);
        if (mug && mug.z <= 9.5) {
          for (let k = 0; k < 2; k++) {
            const ph = (timeSec * 0.7 + p.caseIdx * 0.4 + k * 0.5) % 1;
            ctx.fillStyle = `rgba(255, 255, 255, ${(1 - ph) * 0.36})`;
            ctx.beginPath(); ctx.arc(mug.x + Math.sin(timeSec * 3 + k * 2 + p.caseIdx) * 3, mug.y - ph * 18, 2.2 + ph * 2.4, 0, Math.PI * 2); ctx.fill();
          }
        }
        const lamp = projectWorldPt(p.x + dir * 0.64, 1.14, p.z - 0.78);
        if (lamp && lamp.z < 12) {
          const rad = Math.max(12, Math.min(44, 180 / lamp.z));
          const g = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, rad);
          g.addColorStop(0, dark ? "rgba(251, 191, 36, 0.32)" : "rgba(254, 240, 138, 0.24)");
          g.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(lamp.x, lamp.y, rad, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Overhead Pendant Warm Light Halos
      [-5.4, -0.8, 3.4].forEach((lz) => {
        const lp = projectWorldPt(0, 3.74, lz);
        if (!lp || lp.z > 18) return;
        const rad = Math.max(18, Math.min(76, 300 / lp.z));
        const g = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y, rad);
        g.addColorStop(0, dark ? "rgba(254, 240, 138, 0.22)" : "rgba(255, 255, 255, 0.32)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(lp.x, lp.y, rad, 0, Math.PI * 2); ctx.fill();
      });

      // Subtle floating sunlit dust motes
      DUST_MOTES.forEach((m) => {
        const pt = projectWorldPt(m.x + Math.sin(timeSec * 0.4 + m.phase) * 0.25, m.y + Math.cos(timeSec * 0.5 + m.phase) * 0.14, m.z);
        if (pt && pt.z < 12) {
          ctx.fillStyle = dark ? "rgba(186, 230, 253, 0.22)" : "rgba(255, 251, 235, 0.45)";
          ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(1, 2.2 - pt.z * 0.1), 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();

      // 9. Floating Colleague Speech Bubbles / Badges + Floorplan + Proximity HUD
      renderFloatingBubbles(progress, timeSec, dark);
      renderMiniMap(progress, dark);
      updateProximityHud(progress);
    }

    function renderFloatingBubbles(progress, timeSec, dark) {
      projectedHits = [];
      let closest = null;
      let closestDist = Infinity;

      const items = [];
      for (const p of COLLEAGUE_PROFILES) {
        const dist = Math.hypot(p.x - player.x, p.z - player.z);
        if (dist < closestDist) { closestDist = dist; closest = { p, dist }; }
        const headPt = projectWorldPt(p.x, 1.98, p.z);
        const bodyPt = projectWorldPt(p.x, 1.05, p.z);
        if (!headPt || headPt.x < -80 || headPt.x > width + 80 || headPt.y < -60 || headPt.y > height + 60) continue;
        items.push({ p, dist, headPt, bodyPt });
      }
      nearestColleague = cameraMode === "first_person" && closest && closest.dist <= 3.9 ? closest.p : null;

      const boxes = items.map(({ p, dist, headPt, bodyPt }) => {
        const c = dataset.cases[p.caseIdx];
        const solved = Boolean(progress.solved?.[c.id]);
        const isNear = nearestColleague && nearestColleague.caseIdx === p.caseIdx;
        const isHovered = hoveredCaseIdx === p.caseIdx;
        const showFull = isNear || isHovered || (cameraMode === "first_person" && dist <= 5.6);

        const bobY = !solved ? Math.sin(timeSec * 3.4 + p.caseIdx) * 3 : 0;
        const anchorX = headPt.x;
        const anchorY = headPt.y - 12 + bobY;

        if (!showFull) {
          ctx.font = "600 12px system-ui, -apple-system, sans-serif";
          const txt = `${solved ? "✓" : "!"} #${c.number} ${p.name.split(" ")[0]} · $${Math.round(c.budget_at_stake / 1000)}k`;
          const w = Math.max(114, Math.ceil(ctx.measureText(txt).width) + 20);
          const h = 24;
          // In Overview or far row, place compact pills neatly beside each desk below the back-wall door sign & whiteboard!
          const deskPt = projectWorldPt(p.x, cameraMode === "overview" ? 1.55 : 1.76, p.z) || headPt;
          const horizBias = p.x < 0 ? w * 1.02 : -w * 0.02;
          return {
            p, c, solved, isNear, isHovered, showFull: false, dist, bodyPt, anchorX: deskPt.x, anchorY: deskPt.y,
            txt, w, h,
            x: Math.max(8, Math.min(width - w - 8, deskPt.x - horizBias)),
            y: Math.max(8, Math.min(height - h - 72, deskPt.y - h * 0.5 + bobY)),
          };
        }

        const badgeTxt = `${solved ? "✓ SOLVED" : "● HELP!"} #${c.number}`;
        const nameTxt = ` ${p.name}`;
        const rawMsg = solved ? p.solvedBubble : p.helpBubble;
        const maxChars = isNear ? 44 : 34;
        const snippet = rawMsg.length > maxChars ? rawMsg.slice(0, maxChars - 1) + "…" : rawMsg;
        const ctaTxt = solved ? "Press [E] or Click to Review Monitor" : `Press [E] or Click to Help ($${Math.round(c.budget_at_stake / 1000)}k)`;

        ctx.font = "700 12px ui-monospace, monospace";
        const badgeW = ctx.measureText(badgeTxt).width;
        ctx.font = "600 12px system-ui, -apple-system, sans-serif";
        const headerW = badgeW + ctx.measureText(nameTxt).width + 6;
        ctx.font = "400 12px system-ui, -apple-system, sans-serif";
        const snipW = ctx.measureText(snippet).width;
        ctx.font = "700 12px system-ui, -apple-system, sans-serif";
        const ctaW = isNear ? ctx.measureText(ctaTxt).width : 0;

        const w = Math.ceil(Math.max(204, headerW, snipW, ctaW) + 24);
        const h = isNear ? 68 : 50;
        return {
          p, c, solved, isNear, isHovered, showFull: true, dist, bodyPt, anchorX, anchorY,
          badgeTxt, badgeW, nameTxt, snippet, ctaTxt, w, h,
          x: Math.max(10, Math.min(width - w - 10, anchorX - w / 2)),
          y: Math.max(10, Math.min(height - h - 76, anchorY - h - 8)),
        };
      });

      const pad = 6;
      for (let pass = 0; pass < 8; pass++) {
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i], b = boxes[j];
            const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + pad;
            const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad;
            if (ox > 0 && oy > 0) {
              if (a.y <= b.y) {
                a.y = Math.max(8, a.y - oy * 0.15);
                b.y = Math.min(height - b.h - 70, b.y + oy * 0.85);
              } else {
                b.y = Math.max(8, b.y - oy * 0.15);
                a.y = Math.min(height - a.h - 70, a.y + oy * 0.85);
              }
            }
          }
        }
      }

      boxes.sort((a, b) => (a.isNear || a.isHovered ? 1 : 0) - (b.isNear || b.isHovered ? 1 : 0) || b.dist - a.dist);

      for (const b of boxes) {
        projectedHits.push({
          caseIdx: b.p.caseIdx, profile: b.p,
          cx: b.bodyPt ? b.bodyPt.x : b.anchorX, cy: b.bodyPt ? b.bodyPt.y : b.anchorY + 36,
          r: Math.max(36, Math.min(80, 250 / Math.max(1.5, b.dist))),
          rx: b.x, ry: b.y, rw: b.w, rh: b.h,
        });

        ctx.save();
        if (!b.showFull) {
          ctx.fillStyle = b.solved ? "rgba(21, 128, 61, 0.95)" : "rgba(15, 23, 42, 0.92)";
          ctx.strokeStyle = b.solved ? "#4ade80" : "#f59e0b";
          ctx.lineWidth = 1.5;
          roundRect(ctx, b.x, b.y, b.w, b.h, 13);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = "600 12px system-ui, -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(b.txt, b.x + b.w / 2, b.y + 17);
        } else {
          if (b.anchorY - (b.y + b.h) > 14) {
            ctx.strokeStyle = b.isNear ? "#3b82f6" : b.solved ? "#22c55e" : "#f59e0b";
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(Math.max(b.x + 14, Math.min(b.x + b.w - 14, b.anchorX)), b.y + b.h); ctx.lineTo(b.anchorX, b.anchorY + 4); ctx.stroke();
          }

          ctx.fillStyle = dark ? "rgba(15, 23, 42, 0.97)" : "rgba(255, 255, 255, 0.98)";
          ctx.strokeStyle = b.isNear || b.isHovered ? "#2563eb" : b.solved ? "#16a34a" : "#d97706";
          ctx.lineWidth = b.isNear || b.isHovered ? 2.2 : 1.6;
          roundRect(ctx, b.x, b.y, b.w, b.h, 10);
          ctx.fill();
          ctx.stroke();

          const tailX = Math.max(b.x + 16, Math.min(b.x + b.w - 16, b.anchorX));
          ctx.beginPath(); ctx.moveTo(tailX - 7, b.y + b.h); ctx.lineTo(tailX + 7, b.y + b.h); ctx.lineTo(tailX, b.y + b.h + 7); ctx.closePath(); ctx.fill();

          ctx.textAlign = "left";
          ctx.fillStyle = b.solved ? (dark ? "#4ade80" : "#15803d") : (dark ? "#fbbf24" : "#b45309");
          ctx.font = "700 12px ui-monospace, monospace";
          ctx.fillText(b.badgeTxt, b.x + 12, b.y + 18);

          ctx.fillStyle = dark ? "#f8fafc" : "#0f172a";
          ctx.font = "600 12px system-ui, -apple-system, sans-serif";
          ctx.fillText(b.nameTxt, b.x + 12 + b.badgeW + 4, b.y + 18);

          ctx.fillStyle = dark ? "#cbd5e1" : "#334155";
          ctx.font = "400 12px system-ui, -apple-system, sans-serif";
          ctx.fillText(b.snippet, b.x + 12, b.y + 37);

          if (b.isNear) {
            ctx.fillStyle = dark ? "#60a5fa" : "#1d4ed8";
            ctx.font = "700 12px system-ui, -apple-system, sans-serif";
            ctx.fillText(b.ctaTxt, b.x + 12, b.y + 56);
          }
        }
        ctx.restore();
      }
    }

    function renderMiniMap(progress, dark) {
      if (width < 460) return;
      const mw = 120, mh = 136;
      const mx = width - mw - 14, my = height - mh - 14;

      ctx.save();
      ctx.fillStyle = dark ? "rgba(15, 23, 42, 0.92)" : "rgba(255, 255, 255, 0.95)";
      ctx.strokeStyle = dark ? "#334155" : "#cbd5e1";
      ctx.lineWidth = 1.4;
      roundRect(ctx, mx, my, mw, mh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dark ? "#94a3b8" : "#475569";
      ctx.font = "700 12px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("FLOORPLAN", mx + mw / 2, my + 16);

      const mX = (wx) => mx + 12 + ((wx + 8.5) / 17) * (mw - 24);
      const mZ = (wz) => my + 24 + ((wz + 10) / 20) * (mh - 34);

      ctx.fillStyle = dark ? "rgba(71, 85, 105, 0.35)" : "rgba(148, 163, 184, 0.25)";
      ctx.fillRect(mX(-2), mZ(-9), mX(2) - mX(-2), mZ(9) - mZ(-9));
      // KPI screen & both doors indicated on floorplan!
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(mX(-3.2), mZ(-9.6), mX(3.2) - mX(-3.2), 3);
      ctx.fillStyle = "#8b5a2b";
      ctx.fillRect(mX(4.3), mZ(-9.8), mX(6.45) - mX(4.3), 3);
      ctx.fillRect(mX(-1.65), mZ(9.5), mX(1.65) - mX(-1.65), 3);

      COLLEAGUE_PROFILES.forEach((p) => {
        const c = dataset.cases[p.caseIdx];
        const solved = Boolean(progress.solved?.[c.id]);
        const px = mX(p.x), pz = mZ(p.z);
        ctx.fillStyle = solved ? "#16a34a" : "#d97706";
        ctx.beginPath(); ctx.arc(px, pz, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 9px ui-monospace, monospace";
        ctx.fillText(String(c.number), px, pz + 3);
      });

      const plX = mX(player.x), plZ = mZ(player.z);
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(plX, plZ); ctx.lineTo(plX + Math.sin(player.yaw) * 14, plZ - Math.cos(player.yaw) * 14); ctx.stroke();
      ctx.fillStyle = "#2563eb";
      ctx.beginPath(); ctx.arc(plX, plZ, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function updateProximityHud(progress) {
      if (!overlayEl) return;
      const p = nearestColleague;
      const key = p ? `${p.caseIdx}_${Boolean(progress.solved?.[dataset.cases[p.caseIdx].id])}` : "none";
      if (key === lastHudKey) return;
      lastHudKey = key;

      if (!p) { overlayEl.innerHTML = ""; return; }
      const c = dataset.cases[p.caseIdx];
      const solved = Boolean(progress.solved?.[c.id]);
      overlayEl.innerHTML = `
        <div class="pointer-events-auto rounded-xl border-2 border-[var(--primary)] bg-[var(--card)] px-4 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3 max-w-xl mx-auto">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-mono font-bold text-[var(--primary)]">DESK #${c.number} · ${p.name} (${p.role})</span>
              <span class="px-1.5 py-0.5 rounded text-xs font-medium ${solved ? "bg-[var(--success)]/15 text-[var(--success)]" : "bg-[var(--warning)]/15 text-[var(--warning)]"}">${solved ? "Solved ✓" : c.difficulty}</span>
              <span class="font-mono text-xs text-[var(--muted-foreground)]">$${Math.round(c.budget_at_stake / 1000)}k at stake</span>
            </div>
            <p class="text-xs text-[var(--foreground)] mt-0.5">"${solved ? p.solvedBubble : p.helpBubble}"</p>
          </div>
          <button id="open-colleague-case-btn" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 whitespace-nowrap cursor-pointer">
            ${solved ? "Review Monitor [E]" : `Open Case #${c.number} [E]`}
          </button>
        </div>
      `;
      const btn = document.getElementById("open-colleague-case-btn");
      if (btn) btn.addEventListener("click", () => onOpenCase(p.caseIdx));
    }

    function collides(nx, nz) {
      if (nx < ROOM.minX + 0.55 || nx > ROOM.maxX - 0.55 || nz < ROOM.minZ + 0.55 || nz > ROOM.maxZ - 0.55) return true;
      return colliders.some((b) => nx > b.minX && nx < b.maxX && nz > b.minZ && nz < b.maxZ);
    }

    function walkToColleague(caseIdx, autoOpen = false) {
      const p = COLLEAGUE_PROFILES[caseIdx];
      if (!p) return;
      if (cameraMode === "overview") setCameraMode("first_person");
      autoTarget = { x: p.walkTo.x, z: p.walkTo.z, lookAt: { x: p.x, z: p.z }, caseIdx, autoOpen };
    }

    function setCameraMode(mode) {
      cameraMode = mode === "overview" ? "overview" : "first_person";
      if (onCameraModeChange) onCameraModeChange(cameraMode);
    }

    function stepPhysics(dt) {
      const speed = 4.6, turn = 2.2;
      let moved = false;

      if (keys["KeyQ"]) { player.yaw -= turn * dt; autoTarget = null; }
      if (keys["KeyE"] && !nearestColleague) { player.yaw += turn * dt; autoTarget = null; }

      let mf = 0, mr = 0;
      if (keys["KeyW"] || keys["ArrowUp"]) mf += 1;
      if (keys["KeyS"] || keys["ArrowDown"]) mf -= 1;
      if (keys["KeyA"]) mr -= 1;
      if (keys["KeyD"]) mr += 1;
      if (keys["ArrowLeft"]) { player.yaw -= turn * dt; autoTarget = null; }
      if (keys["ArrowRight"]) { player.yaw += turn * dt; autoTarget = null; }

      if (mf !== 0 || mr !== 0) {
        if (cameraMode === "overview") setCameraMode("first_person");
        autoTarget = null;
        const l = Math.hypot(mf, mr) || 1;
        mf /= l; mr /= l;
        const vx = (Math.sin(player.yaw) * mf + Math.cos(player.yaw) * mr) * speed * dt;
        const vz = (-Math.cos(player.yaw) * mf + Math.sin(player.yaw) * mr) * speed * dt;
        if (!collides(player.x + vx, player.z)) { player.x += vx; moved = true; }
        if (!collides(player.x, player.z + vz)) { player.z += vz; moved = true; }
      } else if (autoTarget) {
        let tx = autoTarget.x, tz = autoTarget.z;
        if (Math.abs(player.z - tz) > 1.4 && Math.abs(player.x) > 2.2) { tx = 0; tz = player.z; }
        const dx = tx - player.x, dz = tz - player.z, dist = Math.hypot(dx, dz);

        if (dist > 0.14) {
          const st = Math.min(dist, speed * 1.18 * dt);
          const nx = player.x + (dx / dist) * st, nz = player.z + (dz / dist) * st;
          if (!collides(nx, nz)) { player.x = nx; player.z = nz; }
          else { player.x += (0 - player.x) * Math.min(1, 4.5 * dt); player.z += Math.sign(dz) * st * 0.85; }
          const dyaw = autoTarget.lookAt && dist < 2.2
            ? Math.atan2(autoTarget.lookAt.x - player.x, -(autoTarget.lookAt.z - player.z))
            : Math.atan2(dx, -dz);
          let diff = dyaw - player.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.yaw += diff * Math.min(1, 9.0 * dt);
          moved = true;
        } else if (autoTarget.lookAt) {
          const dyaw = Math.atan2(autoTarget.lookAt.x - player.x, -(autoTarget.lookAt.z - player.z));
          let diff = dyaw - player.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.yaw += diff * Math.min(1, 14 * dt);
          player.pitch += (-0.08 - player.pitch) * Math.min(1, 8 * dt);
          if (Math.abs(diff) < 0.05) {
            player.yaw = dyaw;
            const tc = autoTarget.caseIdx, ao = autoTarget.autoOpen;
            autoTarget = null;
            if (ao && tc !== null) onOpenCase(tc);
          }
        } else {
          autoTarget = null;
        }
      }

      if (moved) player.bobPhase += dt * 10;

      const targetCam = cameraMode === "overview"
        ? { x: 0, y: 3.55, z: 9.0, yaw: 0, pitch: -0.25 }
        : {
            x: player.x,
            y: EYE_HEIGHT + (moved ? Math.sin(player.bobPhase) * 0.038 : 0),
            z: player.z,
            yaw: player.yaw,
            pitch: player.pitch,
          };

      const lerp = Math.min(1, 10 * dt);
      cam.x += (targetCam.x - cam.x) * lerp;
      cam.y += (targetCam.y - cam.y) * lerp;
      cam.z += (targetCam.z - cam.z) * lerp;
      let yDiff = targetCam.yaw - cam.yaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      cam.yaw += yDiff * lerp;
      cam.pitch += (targetCam.pitch - cam.pitch) * lerp;
    }

    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!paused) {
        stepPhysics(dt);
        renderScene(now / 1000);
      }
      rafId = requestAnimationFrame(tick);
    }

    function hitTestColleague(cx, cy) {
      for (let i = projectedHits.length - 1; i >= 0; i--) {
        const h = projectedHits[i];
        const inBubble = cx >= h.rx && cx <= h.rx + h.rw && cy >= h.ry && cy <= h.ry + h.rh;
        const inBody = Math.hypot(cx - h.cx, cy - h.cy) <= h.r;
        if (inBubble || inBody) return h;
      }
      return null;
    }

    function onKeyDown(e) {
      if (paused || (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName))) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      keys[e.code] = true;
      if ((e.code === "KeyE" || e.code === "Enter") && nearestColleague) {
        e.preventDefault();
        onOpenCase(nearestColleague.caseIdx);
      }
    }

    function onKeyUp(e) { keys[e.code] = false; }

    function onPointerDown(e) {
      if (paused) return;
      dragging = true;
      dragMoved = false;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }

    function onPointerMove(e) {
      if (paused) return;
      if (dragging) {
        const dx = e.clientX - lastMouseX, dy = e.clientY - lastMouseY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (cameraMode === "overview") setCameraMode("first_person");
        player.yaw += dx * 0.0055;
        player.pitch = Math.max(-0.42, Math.min(0.30, player.pitch + dy * 0.004));
        autoTarget = null;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const hit = hitTestColleague(e.clientX - rect.left, e.clientY - rect.top);
      hoveredCaseIdx = hit ? hit.caseIdx : null;
      canvas.style.cursor = hit ? "pointer" : "grab";
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      if (!dragMoved && !paused) {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
        const hit = hitTestColleague(cx, cy);
        if (hit) {
          const dist = Math.hypot(hit.profile.x - player.x, hit.profile.z - player.z);
          if (dist <= 3.9 && cameraMode === "first_person") onOpenCase(hit.caseIdx);
          else walkToColleague(hit.caseIdx, true);
          return;
        }
        const floorPt = screenToFloor(cx, cy);
        if (floorPt && !collides(floorPt.x, floorPt.z)) {
          if (cameraMode === "overview") setCameraMode("first_person");
          autoTarget = { x: floorPt.x, z: floorPt.z, lookAt: null, caseIdx: null, autoOpen: false };
          floorRipple = { x: floorPt.x, z: floorPt.z, bornAt: performance.now() / 1000 };
        }
      }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    resize();
    rafId = requestAnimationFrame(tick);

    return {
      profiles: COLLEAGUE_PROFILES,
      setPaused(v) {
        paused = Boolean(v);
        if (!paused) {
          Object.keys(keys).forEach((k) => { keys[k] = false; });
          lastHudKey = "";
          resize();
        }
      },
      walkToColleague,
      setCameraMode,
      getCameraMode: () => cameraMode,
      lookBackWall() {
        autoTarget = null;
        setCameraMode("first_person");
        player.x = 0; player.z = 2.4; player.yaw = Math.PI; player.pitch = -0.02;
      },
      resetView() {
        autoTarget = null;
        setCameraMode("first_person");
        player.x = 0; player.z = 7.4; player.yaw = 0; player.pitch = -0.04;
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        canvas.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      },
    };
  }

  globalScope.Office3D = { createOffice3D, COLLEAGUE_PROFILES };
})(window);
