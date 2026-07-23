const canvas = document.getElementById("orbCanvas");
const ctx = canvas.getContext("2d");
const chapters = [...document.querySelectorAll(".chapter")];
const copies = [...document.querySelectorAll(".copy")];
const navLinks = [...document.querySelectorAll("[data-nav]")];
const progressDot = document.querySelector(".progress-dot");
const hotspotButtons = [...document.querySelectorAll(".mosaic-hotspot")];
const hotspotResponse = document.querySelector(".copy--hotspot-response");
const hotspotEyebrow = document.querySelector("[data-hotspot-eyebrow]");
const hotspotTitle = document.querySelector("[data-hotspot-title]");
const hotspotText = document.querySelector("[data-hotspot-text]");
const mosaicPhotoLayers = [...document.querySelectorAll(".mosaic-photo-bg")];
const proposalEchoCopy = document.querySelector("#proposta-reforco .copy");
const defaultMosaicPhoto =
  'linear-gradient(180deg, rgba(0, 0, 0, 0.34), rgba(0, 0, 0, 0.48)), url("assets/Bioma_Cidade_Center_Norte%20-.jpg")';
const methodMosaicPhoto =
  'linear-gradient(180deg, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0.42)), url("assets/portal.png")';
const reusableMosaicPhoto =
  'linear-gradient(180deg, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.44)), url("assets/vivabenx.png")';
const governanceMosaicPhoto =
  'linear-gradient(180deg, rgba(0, 0, 0, 0.34), rgba(0, 0, 0, 0.48)), url("assets/Bioma_Cidade_Center_Norte%20-.jpg")';
const priorityMosaicPhoto =
  'linear-gradient(180deg, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0.42)), url("assets/mail_kz.png")';
let activeMosaicPhotoIndex = 0;

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const systemDotHoldMs = 300;
const systemDotTransitionMs = 3000;
const designViewport = { width: 1920, height: 1080 };
const isMobileDevice =
  navigator.userAgentData?.mobile ||
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
const mobileViewportQuery = window.matchMedia("(max-width: 820px)");

function updateMobileBlocker() {
  document.documentElement.classList.toggle("is-mobile-device", Boolean(isMobileDevice || mobileViewportQuery.matches));
}

updateMobileBlocker();

if (typeof mobileViewportQuery.addEventListener === "function") {
  mobileViewportQuery.addEventListener("change", updateMobileBlocker);
} else if (typeof mobileViewportQuery.addListener === "function") {
  mobileViewportQuery.addListener(updateMobileBlocker);
}

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

function updateAppScale() {
  appScale = Math.min(1, window.innerWidth / designViewport.width, window.innerHeight / designViewport.height);
  document.documentElement.style.setProperty("--app-scale", appScale.toFixed(4));
}

function resetScrollToStart({ immediate = false } = {}) {
  jumpToScroll(0);
  setActiveNav(chapters[0]?.dataset.navGroup || "inovacao");
  copies.forEach((copy, index) => {
    copy.classList.toggle("is-visible", index === 0);
  });
  setState(chapters[0]?.dataset.state || "void");
  activeProgress = 0;
  if (progressDot) {
    progressDot.style.transform = "translate(-50%, 0)";
  }
  if (immediate) {
    Object.assign(visual, target);
  }
}

function createSystemDustRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSystemDotCloud() {
  const canvasEl = document.querySelector(".system-dot-canvas");
  const clip = document.querySelector("#system-car-particle-clip");
  if (!canvasEl || !clip || typeof Path2D === "undefined") return;

  const rect = canvasEl.getBoundingClientRect();
  const cssWidth = Math.max(1, Math.round(rect.width || window.innerWidth || 1));
  const cssHeight = Math.max(1, Math.round(rect.height || window.innerHeight || 1));
  const renderDpr = Math.min(window.devicePixelRatio || 1, 1.35);
  const nextWidth = Math.max(420, Math.round(cssWidth * renderDpr));
  const nextHeight = Math.max(420, Math.round(cssHeight * renderDpr));
  const nextSize = `${nextWidth}x${nextHeight}`;
  if (canvasEl.dataset.ready === "true" && canvasEl.dataset.size === nextSize) return;

  canvasEl.width = nextWidth;
  canvasEl.height = nextHeight;

  const ctx = canvasEl.getContext("2d", { alpha: true });
  if (!ctx) return;

  const rng = createSystemDustRng(112358);
  const viewSize = 4500;
  const mapSize = 560;
  const scale = mapSize / viewSize;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = mapSize;
  maskCanvas.height = mapSize;
  const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  if (!maskCtx) return;

  const makePath = (shape) => {
    const tag = shape.tagName.toLowerCase();
    if (tag === "path") return new Path2D(shape.getAttribute("d"));

    if (tag === "polygon") {
      const points = (shape.getAttribute("points") || "")
        .trim()
        .split(/\s+/)
        .map((point) => point.split(",").map(Number))
        .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
      const path = new Path2D();
      points.forEach(([x, y], index) => {
        if (index === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      });
      path.closePath();
      return path;
    }

    return null;
  };

  const paths = [...clip.children].map(makePath).filter(Boolean);
  if (!paths.length) return;

  const clipPath = new Path2D();
  paths.forEach((path) => clipPath.addPath(path));

  maskCtx.save();
  maskCtx.scale(scale, scale);
  maskCtx.fillStyle = "#fff";
  paths.forEach((path) => maskCtx.fill(path, "evenodd"));
  maskCtx.restore();

  const alpha = maskCtx.getImageData(0, 0, mapSize, mapSize).data;
  const pixelCount = mapSize * mapSize;
  const dist = new Float32Array(pixelCount);
  const allPixels = [];
  const inf = 1e6;

  for (let y = 0; y < mapSize; y += 1) {
    for (let x = 0; x < mapSize; x += 1) {
      const index = y * mapSize + x;
      const isInside = alpha[index * 4 + 3] > 24;
      dist[index] = isInside ? inf : 0;
      if (isInside) allPixels.push(index);
    }
  }

  if (!allPixels.length) return;

  const sqrt2 = Math.SQRT2;
  for (let y = 0; y < mapSize; y += 1) {
    for (let x = 0; x < mapSize; x += 1) {
      const i = y * mapSize + x;
      let best = dist[i];
      if (x > 0) best = Math.min(best, dist[i - 1] + 1);
      if (y > 0) best = Math.min(best, dist[i - mapSize] + 1);
      if (x > 0 && y > 0) best = Math.min(best, dist[i - mapSize - 1] + sqrt2);
      if (x < mapSize - 1 && y > 0) best = Math.min(best, dist[i - mapSize + 1] + sqrt2);
      dist[i] = best;
    }
  }

  for (let y = mapSize - 1; y >= 0; y -= 1) {
    for (let x = mapSize - 1; x >= 0; x -= 1) {
      const i = y * mapSize + x;
      let best = dist[i];
      if (x < mapSize - 1) best = Math.min(best, dist[i + 1] + 1);
      if (y < mapSize - 1) best = Math.min(best, dist[i + mapSize] + 1);
      if (x < mapSize - 1 && y < mapSize - 1) best = Math.min(best, dist[i + mapSize + 1] + sqrt2);
      if (x > 0 && y < mapSize - 1) best = Math.min(best, dist[i + mapSize - 1] + sqrt2);
      dist[i] = best;
    }
  }

  let maxDistance = 1;
  const edgePixels = [];
  const midPixels = [];
  const centerPixels = [];
  for (const index of allPixels) {
    const d = dist[index];
    maxDistance = Math.max(maxDistance, d);
    if (d <= 7) edgePixels.push(index);
    else if (d <= 24) midPixels.push(index);
    else centerPixels.push(index);
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const samplePixel = (pool) => {
    const source = pool.length ? pool : allPixels;
    return source[Math.floor(rng() * source.length)];
  };
  const pointFromPixel = (index, jitter) => {
    const px = index % mapSize;
    const py = Math.floor(index / mapSize);
    return {
      x: (px + 0.5 + (rng() - 0.5) * jitter) / scale,
      y: (py + 0.5 + (rng() - 0.5) * jitter) / scale,
      d: dist[index],
    };
  };
  const sampleWeighted = (pool, bias) => {
    const source = pool.length ? pool : allPixels;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const index = samplePixel(source);
      const edgeFactor = 1 - clamp(dist[index] / maxDistance, 0, 1);
      if (rng() < 0.2 + edgeFactor * bias) return index;
    }
    return samplePixel(source);
  };

  const dots = [];
  const pushDots = (count, pool, variant, options) => {
    for (let i = 0; i < count; i += 1) {
      const index = typeof pool === "function" ? pool() : samplePixel(pool);
      const point = pointFromPixel(index, options.jitter);
      const edgeFactor = 1 - clamp(point.d / maxDistance, 0, 1);
      dots.push({
        x: point.x,
        y: point.y,
        startX: rng() * viewSize,
        startY: rng() * viewSize,
        r: (options.rMin + rng() * (options.rMax - options.rMin)) * (1 + edgeFactor * options.edgeScale),
        a: clamp(options.aMin + rng() * (options.aMax - options.aMin) + edgeFactor * options.edgeAlpha, 0.04, 1),
        phase: rng() * Math.PI * 2,
        drift: 0.34 + rng() * 0.64,
        floatRadius: 24 + rng() * 92,
        delay: rng() * 0.34,
        variant,
      });
    }
  };

  pushDots(1040, allPixels, "back", { jitter: 1.55, rMin: 0.65, rMax: 2.1, aMin: 0.1, aMax: 0.24, edgeScale: 0.08, edgeAlpha: 0.04 });
  pushDots(980, centerPixels, "core", { jitter: 1.25, rMin: 0.75, rMax: 2.35, aMin: 0.13, aMax: 0.32, edgeScale: 0.08, edgeAlpha: 0.03 });
  pushDots(940, () => sampleWeighted(midPixels, 0.38), "mid", { jitter: 1.35, rMin: 0.85, rMax: 2.8, aMin: 0.16, aMax: 0.38, edgeScale: 0.18, edgeAlpha: 0.06 });
  pushDots(1840, edgePixels, "edge", { jitter: 2.4, rMin: 1, rMax: 4.1, aMin: 0.24, aMax: 0.58, edgeScale: 0.32, edgeAlpha: 0.14 });
  pushDots(260, edgePixels, "near", { jitter: 1.4, rMin: 1.8, rMax: 6.2, aMin: 0.4, aMax: 0.76, edgeScale: 0.42, edgeAlpha: 0.18 });
  pushDots(1180, allPixels, "uniform", { jitter: 1.1, rMin: 0.6, rMax: 2, aMin: 0.12, aMax: 0.32, edgeScale: 0, edgeAlpha: 0 });

  systemDotCloud = {
    canvasEl,
    ctx,
    dots,
    viewSize,
    anchorCanvas: null,
    anchorKey: "",
    isDrawn: false,
    lastDrawAt: 0,
    lastProgress: -1,
    visibleSince: 0,
  };
  canvasEl.dataset.ready = "true";
  canvasEl.dataset.size = String(nextSize);
  canvasEl.dataset.count = String(dots.length);
  canvasEl.dataset.edgeCount = String(dots.filter((dot) => dot.variant === "edge" || dot.variant === "near").length);
  canvasEl.dataset.uniformCount = String(dots.filter((dot) => dot.variant === "uniform").length);
  drawSystemDotCloud();
}

function getSystemDotProgress(section, cloud = systemDotCloud) {
  if (!section) return 1;
  if (prefersReducedMotion) return 1;

  const rect = section.getBoundingClientRect();
  if (rect.bottom <= 0) return 1;
  if (rect.top >= window.innerHeight) return 0;

  const now = performance.now();
  if (cloud && !cloud.visibleSince) {
    cloud.visibleSince = now;
  }

  const elapsed = now - (cloud?.visibleSince || now);
  return clamp((elapsed - systemDotHoldMs) / systemDotTransitionMs);
}

function getSystemDotLayout(section, canvasEl, viewSize) {
  const rect = canvasEl.getBoundingClientRect();
  const cssWidth = Math.max(1, rect.width || window.innerWidth || 1);
  const cssHeight = Math.max(1, rect.height || window.innerHeight || 1);
  const targetRect = section?.querySelector(".system-particles")?.getBoundingClientRect();
  const finalCssWidth = targetRect?.width || Math.min(92 * 16, window.innerWidth * 0.92);
  const finalCssHeight = targetRect?.height || finalCssWidth;
  const finalCssLeft = targetRect ? targetRect.left + targetRect.width * 0.5 - rect.left : cssWidth * 0.5;
  const finalCssTop = targetRect ? targetRect.top + targetRect.height * 0.5 - rect.top : cssHeight * 0.41;
  const finalScaleX = (finalCssWidth / viewSize) * (canvasEl.width / cssWidth);
  const finalScaleY = (finalCssHeight / viewSize) * (canvasEl.height / cssHeight);
  const finalRadiusScale = Math.min(finalScaleX, finalScaleY);

  return {
    cssWidth,
    cssHeight,
    finalScaleX,
    finalScaleY,
    finalRadiusScale,
    finalOffsetX: finalCssLeft * (canvasEl.width / cssWidth) - (viewSize * finalScaleX) * 0.5,
    finalOffsetY: finalCssTop * (canvasEl.height / cssHeight) - (viewSize * finalScaleY) * 0.5,
  };
}

function drawSystemDotAnchorLayer(cloud, layout) {
  const { canvasEl, dots } = cloud;
  const key = [
    canvasEl.width,
    canvasEl.height,
    Math.round(layout.finalOffsetX),
    Math.round(layout.finalOffsetY),
    layout.finalScaleX.toFixed(4),
    layout.finalScaleY.toFixed(4),
  ].join(":");

  if (cloud.anchorCanvas && cloud.anchorKey === key) return cloud.anchorCanvas;

  const anchorCanvas = document.createElement("canvas");
  anchorCanvas.width = canvasEl.width;
  anchorCanvas.height = canvasEl.height;
  const anchorCtx = anchorCanvas.getContext("2d", { alpha: true });
  if (!anchorCtx) return null;

  anchorCtx.fillStyle = "rgb(244, 241, 236)";
  for (const dot of dots) {
    const x = layout.finalOffsetX + dot.x * layout.finalScaleX;
    const y = layout.finalOffsetY + dot.y * layout.finalScaleY;

    anchorCtx.globalAlpha = dot.a;
    anchorCtx.beginPath();
    anchorCtx.arc(x, y, dot.r * layout.finalRadiusScale * 0.94, 0, Math.PI * 2);
    anchorCtx.fill();
  }

  cloud.anchorCanvas = anchorCanvas;
  cloud.anchorKey = key;
  return anchorCanvas;
}

function clearSystemDotCloud() {
  if (!systemDotCloud) return;
  if (systemDotCloud.isDrawn) {
    systemDotCloud.ctx.clearRect(0, 0, systemDotCloud.canvasEl.width, systemDotCloud.canvasEl.height);
  }
  systemDotCloud.isDrawn = false;
  systemDotCloud.lastProgress = -1;
  systemDotCloud.visibleSince = 0;
}

function drawSystemDotCloud() {
  if (!systemDotCloud) return;

  const { canvasEl, ctx, dots, viewSize } = systemDotCloud;
  const section = canvasEl.closest(".chapter");
  const sectionRect = section?.getBoundingClientRect();
  if (!sectionRect || sectionRect.bottom < -window.innerHeight * 0.2 || sectionRect.top > window.innerHeight * 1.2) {
    clearSystemDotCloud();
    return;
  }

  const progress = getSystemDotProgress(section, systemDotCloud);
  const now = performance.now();
  const settled = progress > 0.995;
  const frameInterval = prefersReducedMotion || settled ? 120 : 33;
  if (systemDotCloud.isDrawn && now - systemDotCloud.lastDrawAt < frameInterval) return;
  if (settled && systemDotCloud.lastProgress > 0.995) return;

  const layout = getSystemDotLayout(section, canvasEl, viewSize);
  const anchorCanvas = drawSystemDotAnchorLayer(systemDotCloud, layout);

  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.save();
  ctx.fillStyle = "rgb(244, 241, 236)";

  const anchorReveal = smoothstep(clamp((progress - 0.5) / 0.28));
  const anchorFadeOut = 1 - smoothstep(clamp((progress - 0.86) / 0.14));
  const anchorStrength = 0.22 * anchorReveal * anchorFadeOut;
  if (anchorCanvas) {
    ctx.globalAlpha = anchorStrength;
    ctx.drawImage(anchorCanvas, 0, 0);
  }

  for (const dot of dots) {
    const localProgress = softstep(progress);
    const float = 1 - localProgress;
    const driftX = Math.cos(time * dot.drift + dot.phase) * dot.floatRadius * float;
    const driftY = Math.sin(time * (dot.drift * 0.82) + dot.phase * 1.37) * dot.floatRadius * 0.68 * float;
    const startX = (dot.startX / viewSize) * canvasEl.width + driftX * (canvasEl.width / layout.cssWidth);
    const startY = (dot.startY / viewSize) * canvasEl.height + driftY * (canvasEl.height / layout.cssHeight);
    const finalX = layout.finalOffsetX + dot.x * layout.finalScaleX;
    const finalY = layout.finalOffsetY + dot.y * layout.finalScaleY;
    const x = lerp(startX, finalX, localProgress);
    const y = lerp(startY, finalY, localProgress);
    const pulse = 0.86 + Math.sin(time * 1.2 + dot.phase) * 0.14 * float;
    const startAlpha = dot.a * 0.38;

    ctx.globalAlpha = lerp(startAlpha, dot.a, localProgress);
    ctx.beginPath();
    ctx.arc(x, y, dot.r * layout.finalRadiusScale * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  systemDotCloud.isDrawn = true;
  systemDotCloud.lastDrawAt = now;
  systemDotCloud.lastProgress = progress;
}

const hotspotContent = {
  capturar: {
    eyebrow: "Capturar",
    title: "Onde a inovação já acontece?",
    text: "Identificar sinais, aprendizados e soluções que hoje aparecem de forma isolada dentro da agência.",
    showPhoto: true,
    photo: defaultMosaicPhoto,
    photoOpacity: 0.62,
  },
  organizar: {
    eyebrow: "Organizar",
    title: "Como isso vira método?",
    text: "Transformar iniciativas dispersas em repertório comum, documentação e critérios claros de evolução.",
    showPhoto: true,
    photo: methodMosaicPhoto,
    photoOpacity: 0.68,
  },
  escalar: {
    eyebrow: "Escalar",
    title: "O que pode ser reutilizado?",
    text: "Criar ferramentas, automações e processos que aumentem velocidade sem depender de uma única pessoa.",
    showPhoto: true,
    photo: reusableMosaicPhoto,
    photoOpacity: 0.68,
  },
  governar: {
    eyebrow: "Governar",
    title: "Como manter controle?",
    text: "Definir responsabilidade, segurança, privacidade e ritmo para que inovação vire capacidade sustentável.",
    showPhoto: true,
    photo: methodMosaicPhoto,
    photoOpacity: 0.68,
  },
  priorizar: {
    eyebrow: "Priorizar",
    title: "O que merece energia agora?",
    text: "Separar oportunidades de alto impacto das distrações, criando foco para evoluir o que realmente muda a operação.",
    showPhoto: true,
    photo: priorityMosaicPhoto,
    photoOpacity: 0.68,
  },
};

const stateMap = {
  void: { x: 0.5, y: 0.5, size: 0, points: 0, spread: 0, mode: "single", glow: 0, opacity: 1 },
  origin: { x: 0.5, y: 0.47, size: 58, points: 0, spread: 0, mode: "single", glow: 0.42, opacity: 0.82 },
  question: { x: 0.5, y: 0.5, size: 112, points: 0, spread: 0.54, mode: "mosaic", glow: 0.9, opacity: 1 },
  diagnosis: { x: 0.42, y: 0.5, size: 104, points: 16, spread: 0.82, mode: "orbit", glow: 0.86, opacity: 1 },
  cost: { x: 0.58, y: 0.52, size: 94, points: 42, spread: 1.72, mode: "scatter", glow: 0.72, opacity: 1 },
  marketPressure: { x: 0.42, y: 0.52, size: 98, points: 42, spread: 1.72, mode: "marketPressure", glow: 0.88, opacity: 1 },
  entropy: { x: 0.5, y: 0.48, size: 86, points: 42, spread: 1.72, mode: "entropy", glow: 0.66, opacity: 1 },
  thesis: { x: 0.38, y: 0.5, size: 114, points: 68, spread: 0.9, mode: "attract", glow: 1.05, opacity: 1 },
  threshold: { x: 0.64, y: 0.48, size: 108, points: 0, spread: 1.0, mode: "threshold", glow: 0.96, opacity: 1 },
  proposal: { x: 0.5, y: 0.54, size: 82, points: 0, spread: 0, mode: "silhouette", glow: 1, opacity: 1 },
  fronts: { x: 0.62, y: 0.5, size: 78, points: 0, spread: 0, mode: "fronts", glow: 1.04, opacity: 1 },
  proposalEcho: { x: 0.5, y: 0.54, size: 82, points: 0, spread: 0, mode: "silhouette", glow: 1, opacity: 1 },
  activationIntro: { x: 0.6, y: 0.5, size: 84, points: 0, spread: 0, mode: "activationLines", glow: 0.96, opacity: 1 },
  orgClarity: { x: 0.52, y: 0.5, size: 78, points: 0, spread: 0, mode: "dualSystems", glow: 0.94, opacity: 1 },
  operatingSystem: { x: 0.6, y: 0.5, size: 82, points: 0, spread: 0, mode: "operatingSystem", glow: 1, opacity: 1 },
  cultureActivation: { x: 0.6, y: 0.5, size: 78, points: 0, spread: 0, mode: "cultureNetwork", glow: 0.98, opacity: 1 },
  processAutomation: { x: 0.31, y: 0.5, size: 78, points: 0, spread: 0, mode: "processTrails", glow: 0.94, opacity: 1 },
  creativeProductivity: { x: 0.6, y: 0.5, size: 82, points: 0, spread: 0, mode: "creativeVariants", glow: 0.98, opacity: 1 },
  newProducts: { x: 0.31, y: 0.5, size: 84, points: 0, spread: 0, mode: "newProducts", glow: 1, opacity: 1 },
  waves: { x: 0.6, y: 0.5, size: 80, points: 0, spread: 0, mode: "waves", glow: 1, opacity: 1 },
  executionRoadmap: { x: 0.58, y: 0.52, size: 74, points: 0, spread: 0, mode: "executionRoadmap", glow: 0.96, opacity: 1 },
  deliveryMetrics: { x: 0.6, y: 0.5, size: 74, points: 0, spread: 0, mode: "deliveryMetrics", glow: 1, opacity: 1 },
  first30Days: { x: 0.32, y: 0.5, size: 76, points: 0, spread: 0, mode: "first30Days", glow: 0.98, opacity: 1 },
  activationSynthesis: { x: 0.5, y: 0.5, size: 90, points: 0, spread: 0, mode: "activationSynthesis", glow: 1.08, opacity: 1 },
  gus: { x: 0.32, y: 0.5, size: 0, points: 0, spread: 0, mode: "single", glow: 0.74, opacity: 0 },
  return: { x: 0.44, y: 0.5, size: 82, points: 14, spread: 0.7, mode: "timeline", glow: 0.94, opacity: 1 },
  plan: { x: 0.56, y: 0.5, size: 80, points: 18, spread: 0.72, mode: "timeline", glow: 0.92, opacity: 1 },
  metrics: { x: 0.42, y: 0.5, size: 82, points: 26, spread: 0.84, mode: "network", glow: 0.96, opacity: 1 },
  governance: { x: 0.58, y: 0.5, size: 82, points: 30, spread: 0.82, mode: "network", glow: 0.9, opacity: 1 },
  ask: { x: 0.5, y: 0.48, size: 104, points: 34, spread: 0.68, mode: "stabilize", glow: 1.04, opacity: 1 },
  system: { x: 0.5, y: 0.48, size: 92, points: 44, spread: 0.92, mode: "system", glow: 1.1, opacity: 1 },
};

let width = 0;
let height = 0;
let dpr = 1;
let activeState = "void";
let previousState = "void";
let activeProgress = 0;
let appScale = 1;
let time = 0;
let isProgrammaticNavigation = false;
let stateStartedAt = performance.now();
let hotspotRevealTimers = [];
let systemDotRenderTimer = 0;
const pointer = { x: 0, y: 0, active: false, influence: 0 };

const visual = { ...stateMap.void };
const target = { ...stateMap.void };
let systemDotCloud = null;

const particles = Array.from({ length: 84 }, (_, i) => {
  const seed = Math.sin(i * 999.91) * 10000;
  const fract = seed - Math.floor(seed);
  return {
    angle: i * 2.399963 + fract * 0.65,
    radius: 0.25 + ((i * 47) % 100) / 100,
    phase: fract * Math.PI * 2,
    size: 2.2 + ((i * 17) % 19) / 10,
    drift: 0.75 + ((i * 31) % 100) / 180,
  };
});

const mosaicBlobs = Array.from({ length: 16 }, (_, i) => {
  const seed = Math.sin((i + 1) * 713.37) * 10000;
  const fract = seed - Math.floor(seed);
  const tier = i % 5;
  return {
    x: (fract * 0.92 + 0.04) % 1,
    y: ((fract * 1.73 + 0.17) % 0.86) + 0.07,
    radius: tier === 0 ? 0.045 : tier <= 2 ? 0.105 : 0.19,
    phase: fract * Math.PI * 2,
    speed: 0.36 + (i % 4) * 0.08,
    strength: tier === 0 ? 0.9 : tier <= 2 ? 0.78 : 0.68,
  };
});

const mosaicSinglePulses = Array.from({ length: 90 }, (_, i) => {
  const seed = Math.sin((i + 1) * 1193.51) * 10000;
  const fract = seed - Math.floor(seed);
  return {
    x: (fract * 0.94 + 0.03) % 1,
    y: ((fract * 2.11 + 0.09) % 0.88) + 0.06,
    phase: fract * Math.PI * 2,
    speed: 0.62 + (i % 9) * 0.08,
    strength: 0.92 + (i % 4) * 0.08,
  };
});

function resize() {
  updateAppScale();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (activeState && stateMap[activeState]) {
    Object.assign(target, getResponsiveState(activeState));
  }
  positionMosaicHotspots();
  const dotCanvas = document.querySelector(".system-dot-canvas");
  if (dotCanvas?.dataset.ready === "true") {
    window.clearTimeout(systemDotRenderTimer);
    systemDotRenderTimer = window.setTimeout(() => {
      dotCanvas.dataset.ready = "false";
      buildSystemDotCloud();
    }, 160);
  }
}

function getMosaicMetrics() {
  const orbSize = Math.max(12, Math.min(width, height) * 0.025);
  const gapX = orbSize * 3.65;
  const gapY = orbSize * 3.15;
  const columns = Math.ceil(width / gapX) + 4;
  const rows = Math.ceil(height / gapY) + 4;
  const startX = width * 0.5 - (columns - 1) * gapX * 0.5;
  const startY = height * 0.5 - (rows - 1) * gapY * 0.5;

  return { orbSize, gapX, gapY, columns, rows, startX, startY };
}

function getMosaicCells() {
  const { gapX, gapY, columns, rows, startX, startY } = getMosaicMetrics();
  const cells = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = startX + column * gapX + (row % 2) * gapX * 0.5;
      const y = startY + row * gapY;
      if (x > -gapX && x < width + gapX && y > -gapY && y < height + gapY) {
        cells.push({ x, y, row, column });
      }
    }
  }

  return cells;
}

function positionMosaicHotspots() {
  if (!hotspotButtons.length || !width || !height) return;

  const { orbSize, gapX } = getMosaicMetrics();
  const targets = [
    { x: 0.18, y: 0.22 },
    { x: 0.73, y: 0.28 },
    { x: 0.55, y: 0.48 },
    { x: 0.42, y: 0.82 },
    { x: 0.79, y: 0.69 },
  ];
  const cells = getMosaicCells();
  const used = [];

  hotspotButtons.forEach((button, index) => {
    const targetPoint = targets[index] || targets[0];
    const targetX = width * targetPoint.x;
    const targetY = height * targetPoint.y;
    const cell = cells
      .filter((candidate) => used.every((taken) => Math.hypot(candidate.x - taken.x, candidate.y - taken.y) > gapX * 1.75))
      .sort((a, b) => Math.hypot(a.x - targetX, a.y - targetY) - Math.hypot(b.x - targetX, b.y - targetY))[0] || cells[0];

    if (!cell) return;

    used.push(cell);
    button.style.left = `${cell.x}px`;
    button.style.top = `${cell.y}px`;
    button.style.width = `${orbSize * 2}px`;
    button.style.height = `${orbSize * 2}px`;
  });
}

function hideMosaicHotspots() {
  hotspotRevealTimers.forEach((timer) => window.clearTimeout(timer));
  hotspotRevealTimers = [];
  hotspotButtons.forEach((button) => {
    button.classList.remove("is-ready", "is-active");
  });
  hotspotResponse?.classList.remove("has-content");
  mosaicPhotoLayers.forEach((layer) => layer.classList.remove("is-visible", "is-exiting"));
}

function swapMosaicPhoto(photo, photoOpacity = 0.62) {
  if (!mosaicPhotoLayers.length || !photo) return;

  const currentLayer = mosaicPhotoLayers[activeMosaicPhotoIndex] || null;
  const nextIndex = activeMosaicPhotoIndex === 0 ? 1 : 0;
  const nextLayer = mosaicPhotoLayers[nextIndex] || currentLayer;

  if (currentLayer && currentLayer.style.backgroundImage === photo && currentLayer.classList.contains("is-visible")) {
    currentLayer.classList.remove("is-exiting");
    return;
  }

  nextLayer.style.backgroundImage = photo;
  nextLayer.style.setProperty("--mosaic-visible-opacity", String(photoOpacity));
  nextLayer.classList.remove("is-exiting");
  nextLayer.classList.add("is-visible");

  if (currentLayer && currentLayer !== nextLayer) {
    currentLayer.classList.remove("is-visible");
    currentLayer.classList.add("is-exiting");
  }

  activeMosaicPhotoIndex = nextIndex;
}

function showHotspotContent(button) {
  const content = hotspotContent[button?.dataset.hotspot];
  if (!content || !hotspotResponse) return;

  hotspotButtons.forEach((item) => item.classList.toggle("is-active", item === button));
  hotspotEyebrow.textContent = content.eyebrow;
  hotspotTitle.textContent = content.title;
  hotspotText.textContent = content.text;
  hotspotResponse.classList.add("has-content");
  if (content.showPhoto && content.photo) {
    swapMosaicPhoto(content.photo, content.photoOpacity);
  } else {
    mosaicPhotoLayers.forEach((layer) => layer.classList.remove("is-visible", "is-exiting"));
  }
}

function updateHotspotVisibility(stateName) {
  hideMosaicHotspots();
  if (stateName !== "question") return;

  positionMosaicHotspots();
  showHotspotContent(hotspotButtons[0]);
  hotspotButtons.forEach((button, index) => {
    const timer = window.setTimeout(() => {
      button.classList.add("is-ready");
    }, 1750 + index * 280);
    hotspotRevealTimers.push(timer);
  });
}

function handlePointerMove(event) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
  pointer.influence = 1;
}

function handlePointerLeave() {
  pointer.active = false;
}

function setupMosaicHotspots() {
  hotspotButtons.forEach((button) => {
    button.addEventListener("click", () => {
      showHotspotContent(button);
    });
  });
}

function getResponsiveState(name) {
  const base = stateMap[name] || stateMap.origin;
  const scaleState = (state) => ({ ...state, size: state.size * appScale });
  if (width <= 520) {
    if (name === "cost") return scaleState({ ...base, x: 0.74, y: 0.38, size: 72 });
    if (name === "marketPressure") return scaleState({ ...base, x: 0.58, y: 0.3, size: 78 });
  }

  if (width <= 820) {
    if (name === "cost") return scaleState({ ...base, x: 0.68, y: 0.38, size: 80 });
    if (name === "marketPressure") return scaleState({ ...base, x: 0.52, y: 0.32, size: 84 });
  }

  return scaleState(base);
}

function setState(name) {
  const next = getResponsiveState(name);

  chapters.forEach((chapter) => {
    chapter.classList.toggle("is-current-state", chapter.dataset.state === name);
  });
  if (activeState === name) return;

  previousState = activeState;
  activeState = name;
  stateStartedAt = performance.now();
  Object.assign(target, next);
  if (previousState === "threshold" && activeState === "void") {
    visual.opacity = 0;
    visual.size = 0;
    target.opacity = 0;
  }
  if (previousState === "threshold" && activeState === "gus") {
    Object.assign(visual, next);
  }
  updateHotspotVisibility(name);
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(value) {
  return value * value * (3 - 2 * value);
}

function lerp(a, b, n) {
  return a + (b - a) * n;
}

function softstep(value) {
  return smoothstep(smoothstep(clamp(value)));
}

function getCostMarketSphereProgress() {
  const duration = prefersReducedMotion ? 0.01 : 1.2;
  const raw = clamp((performance.now() - stateStartedAt) / (duration * 1000));
  return 1 - Math.pow(1 - raw, 2.15);
}

function getCostMarketSpherePoint(progress) {
  const from = getResponsiveState("cost");
  const to = getResponsiveState("marketPressure");
  const t = clamp(progress);

  return {
    x: lerp(width * from.x, width * to.x, t),
    y: lerp(height * from.y, height * to.y, t),
    size: lerp(from.size, to.size, smoothstep(t)),
  };
}

function getThesisTransitionProgress() {
  return softstep((performance.now() - stateStartedAt) / 3800);
}

function getThesisTransitionCenter(progress) {
  const startX = width * stateMap.entropy.x;
  const startY = height * stateMap.entropy.y;
  const endX = width * stateMap.thesis.x;
  const endY = height * stateMap.thesis.y;
  const midX = (startX + endX) * 0.5;
  const radiusX = Math.abs(startX - endX) * 0.5;
  const angle = progress * Math.PI;

  return {
    x: midX + Math.cos(angle) * radiusX,
    y: lerp(startY, endY, progress) + Math.sin(angle) * height * 0.11,
  };
}

function mixState(from, to, progress) {
  const p = smoothstep(clamp(progress));
  target.x = lerp(from.x, to.x, p);
  target.y = lerp(from.y, to.y, p);
  target.size = lerp(from.size, to.size, p);
  target.points = lerp(from.points, to.points, p);
  target.spread = lerp(from.spread, to.spread, p);
  target.glow = lerp(from.glow, to.glow, p);
  target.opacity = lerp(from.opacity ?? 1, to.opacity ?? 1, p);
  target.mode = progress < 0.985 ? from.mode : to.mode;
}

function jumpToScroll(y) {
  document.documentElement.scrollTop = y;
  document.body.scrollTop = y;
  if (typeof window.scrollTo === "function") {
    window.scrollTo(0, y);
  }
}

function getNearestChapterIndex(anchorRatio = 0.42) {
  const viewportAnchor = window.scrollY + window.innerHeight * anchorRatio;
  let closestIndex = 0;
  let closestDistance = Infinity;

  chapters.forEach((chapter, index) => {
    const distance = Math.abs(chapter.offsetTop - viewportAnchor);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  return closestIndex;
}

function updateProgressFromScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pageProgress = max > 0 ? window.scrollY / max : 0;
  if (progressDot) {
    progressDot.style.transform = `translate(-50%, ${pageProgress * 9.5}rem)`;
  }
}

function drawAtmosphere() {
  const cx = width * visual.x;
  const cy = height * visual.y;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.64);
  halo.addColorStop(0, `rgba(255, 250, 240, ${0.075 * visual.glow})`);
  halo.addColorStop(0.24, "rgba(145, 137, 124, 0.042)");
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.26 * visual.glow;
  ctx.translate(width * 0.5, height * 0.78);
  ctx.scale(1, 0.16);
  const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.32);
  floor.addColorStop(0, "rgba(255,255,255,0.16)");
  floor.addColorStop(0.42, "rgba(255,255,255,0.045)");
  floor.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(0, 0, width * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(x, y, size, alpha = 1, squash = 1) {
  if (alpha <= 0.01) return;

  const shadowY = y + size * 0.82;
  ctx.save();
  ctx.globalAlpha = alpha * 0.42;
  ctx.translate(x, shadowY);
  ctx.scale(1.22, 0.23);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.05);
  shadow.addColorStop(0, "rgba(0,0,0,0.72)");
  shadow.addColorStop(0.42, "rgba(0,0,0,0.32)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(1, squash);

  const glow = ctx.createRadialGradient(0, 0, size * 0.35, 0, 0, size * 1.75);
  glow.addColorStop(0, "rgba(255,255,255,0.085)");
  glow.addColorStop(0.45, "rgba(255,255,255,0.028)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.9, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(-size * 0.28, -size * 0.42, size * 0.08, 0, 0, size * 1.12);
  body.addColorStop(0, "#ebe7df");
  body.addColorStop(0.3, "#ded8cf");
  body.addColorStop(0.64, "#bdb5aa");
  body.addColorStop(0.86, "#766f68");
  body.addColorStop(1, "#302d2a");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();

  const rim = ctx.createLinearGradient(-size, -size, size, size);
  rim.addColorStop(0, "rgba(255,255,255,0.52)");
  rim.addColorStop(0.38, "rgba(255,255,255,0.08)");
  rim.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, size * 0.018);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.22;
  ctx.fillStyle = "rgba(255,255,255,0.46)";
  ctx.beginPath();
  ctx.ellipse(-size * 0.28, -size * 0.38, size * 0.16, size * 0.085, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha * 0.09;
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(size * 0.08, size * 0.28, size * 0.48, size * 0.1, -0.04, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSilhouetteOrb(x, y, size, alpha = 1, squash = 1) {
  if (alpha <= 0.01) return;

  const shadowY = y + size * 0.82;
  ctx.save();
  ctx.globalAlpha = alpha * 0.36;
  ctx.translate(x, shadowY);
  ctx.scale(1.18, 0.22);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.05);
  shadow.addColorStop(0, "rgba(0,0,0,0.72)");
  shadow.addColorStop(0.45, "rgba(0,0,0,0.28)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(1, squash);

  const body = ctx.createRadialGradient(-size * 0.22, -size * 0.28, size * 0.04, 0, 0, size * 1.08);
  body.addColorStop(0, "rgba(118,114,106,0.64)");
  body.addColorStop(0.34, "rgba(71,70,66,0.82)");
  body.addColorStop(0.68, "rgba(24,24,23,0.96)");
  body.addColorStop(0.9, "rgba(8,8,8,0.98)");
  body.addColorStop(1, "rgba(171,164,153,0.2)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(244,241,236,0.2)";
  ctx.lineWidth = Math.max(1, size * 0.012);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.99, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.16;
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(-size * 0.27, -size * 0.34, size * 0.13, size * 0.065, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGlowDot(x, y, r, alpha) {
  if (alpha <= 0.01 || r <= 0) return;
  const grd = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
  grd.addColorStop(0, `rgba(255, 255, 248, ${alpha})`);
  grd.addColorStop(0.28, `rgba(255, 255, 228, ${alpha * 0.6})`);
  grd.addColorStop(0.62, `rgba(255, 248, 190, ${alpha * 0.18})`);
  grd.addColorStop(1, "rgba(255, 232, 130, 0)");
  ctx.beginPath();
  ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 252, ${alpha})`;
  ctx.fill();
}

function particleTarget(particle, index, count) {
  const cx = width * visual.x;
  const cy = height * visual.y;
  const mode = visual.mode;
  const orbit = Math.min(width, height) * (0.12 + visual.spread * 0.15);
  const wobble = Math.sin(time * particle.drift + particle.phase) * 10;
  const angle = particle.angle + time * 0.08;

  if (mode === "scatter" || mode === "marketPressure" || mode === "entropy") {
    const fieldCx = width * 0.5;
    const fieldCy = height * 0.5;
    const radius = Math.min(width, height) * (0.24 + particle.radius * 1.72 * 0.38);
    return {
      x: fieldCx + Math.cos(angle) * radius + wobble,
      y: fieldCy + Math.sin(angle * 0.9) * radius * 0.72,
      a: mode === "marketPressure" ? 0.34 : mode === "entropy" ? 0.38 : 0.52,
    };
  }

  if (mode === "attract") {
    const ring = index % 3;
    const ringRadius = orbit * (0.82 + ring * 0.38);
    const orbitSpeed = 0.18 + ring * 0.055;
    const orbitAngle = particle.angle + time * orbitSpeed + ring * 0.7;
    const tilt = 0.42 + ring * 0.14;

    return {
      x: cx + Math.cos(orbitAngle) * ringRadius,
      y: cy + Math.sin(orbitAngle) * ringRadius * tilt,
      a: 0.48 + ring * 0.08,
    };
  }

  if (mode === "threshold") {
    const left = index % 2 === 0;
    return {
      x: width * (left ? 0.31 : 0.69) + Math.cos(angle) * orbit * 0.28,
      y: height * (0.48 + Math.sin(index) * 0.08) + Math.sin(angle) * orbit * 0.16,
      a: 0.52,
    };
  }

  if (mode === "routes") {
    const route = index % 2 === 0 ? 0.38 : 0.62;
    return {
      x: width * route + Math.cos(angle) * orbit * 0.24,
      y: height * 0.5 + Math.sin(angle) * orbit * 0.2,
      a: 0.55,
    };
  }

  if (mode === "timeline") {
    const t = count <= 1 ? 0 : index / (count - 1);
    return {
      x: width * (0.22 + t * 0.56),
      y: height * (0.58 + Math.sin(t * Math.PI * 2) * 0.025),
      a: 0.58,
    };
  }

  if (mode === "network" || mode === "stabilize" || mode === "system") {
    const radius = Math.min(width, height) * (0.16 + particle.radius * visual.spread * 0.22);
    return {
      x: cx + Math.cos(particle.angle) * radius,
      y: cy + Math.sin(particle.angle * 1.15) * radius * 0.78,
      a: mode === "system" ? 0.74 : 0.6,
    };
  }

  return {
    x: cx + Math.cos(angle) * orbit * (0.45 + particle.radius * 0.7),
    y: cy + Math.sin(angle) * orbit * 0.58,
    a: mode === "single" ? 0.22 : 0.5,
  };
}

function drawOrbitCascade() {
  const cx = width * visual.x;
  const cy = height * visual.y;
  const baseRadius = Math.min(width, height) * 0.11;
  const transitionX = cx + baseRadius * 1.15;
  const transitionY = cy - baseRadius * 0.08;
  const startX = cx - baseRadius * 1.05;
  const startY = cy + baseRadius * 0.12;
  const baseSize = Math.max(4, visual.size * 0.17);
  const chainLength = 6;
  const shrinkRatio = 0.75; // 25% menor a cada bolinha da sequência
  const segment = 1.05;
  const cycle = segment * chainLength;
  const t = (performance.now() - stateStartedAt) / 1000;
  const progress = ((t % cycle) + cycle) % cycle;

  ctx.save();
  for (let i = 0; i < chainLength; i += 1) {
    const local = progress - i * segment;
    if (local < 0 || local > segment) continue;

    const moveT = clamp(local / (segment * 0.72));
    const fadeT = clamp((local - segment * 0.72) / (segment * 0.28));
    const easedMove = smoothstep(moveT);
    const x = lerp(startX, transitionX, easedMove);
    const y = lerp(startY, transitionY, smoothstep(clamp(moveT * 0.86)));
    const alpha = local <= segment * 0.72 ? 0.92 : 0.92 * (1 - smoothstep(fadeT));
    const size = baseSize * Math.pow(shrinkRatio, i);

    drawOrb(x, y, size, alpha, 0.98);
  }
  ctx.restore();
}

function drawParticles() {
  const count = Math.round(visual.points);
  if (count <= 0) return;

  const costTransition = activeState === "cost" && previousState === "diagnosis";
  const costTransitionProgress = costTransition
    ? smoothstep(clamp((performance.now() - stateStartedAt) / 1800))
    : 1;
  const thesisTransition = activeState === "thesis" && previousState === "entropy";
  const thesisTransitionProgress = thesisTransition
    ? getThesisTransitionProgress()
    : 1;
  const proposalTransition = activeState === "proposal" && previousState === "thesis";
  const proposalTransitionProgress = proposalTransition
    ? softstep((performance.now() - stateStartedAt) / 2600)
    : 1;

  const targets = particles.slice(0, count).map((p, index) => {
    const nextTarget = particleTarget(p, index, count);
    if (proposalTransition) {
      const ring = index % 3;
      const fromCx = width * stateMap.thesis.x;
      const fromCy = height * stateMap.thesis.y;
      const fromOrbit = Math.min(width, height) * (0.12 + stateMap.thesis.spread * 0.15);
      const fromRadius = fromOrbit * (0.82 + ring * 0.38);
      const fromSpeed = 0.18 + ring * 0.055;
      const fromAngle = p.angle + time * fromSpeed + ring * 0.7;
      const fromTilt = 0.42 + ring * 0.14;
      const silhouetteRadius = lerp(stateMap.thesis.size, Math.min(width, height) * 0.68, proposalTransitionProgress);
      const toCx = lerp(width * stateMap.thesis.x, width * stateMap.proposal.x, proposalTransitionProgress);
      const toCy =
        lerp(height * stateMap.thesis.y, height + Math.min(width, height) * 0.68 * 0.02, proposalTransitionProgress) +
        Math.sin(proposalTransitionProgress * Math.PI) * height * 0.08;
      const toAngle = fromAngle + proposalTransitionProgress * Math.PI * 0.62;
      const toRadius = lerp(fromRadius, silhouetteRadius * (0.88 + ring * 0.035), proposalTransitionProgress);
      const toTilt = lerp(fromTilt, 0.18, proposalTransitionProgress);
      const fromTarget = {
        x: fromCx + Math.cos(fromAngle) * fromRadius,
        y: fromCy + Math.sin(fromAngle) * fromRadius * fromTilt,
        a: 0.48 + ring * 0.08,
      };
      const toTarget = {
        x: toCx + Math.cos(toAngle) * toRadius,
        y: toCy + Math.sin(toAngle) * toRadius * toTilt,
        a: 0,
      };

      return {
        x: lerp(fromTarget.x, toTarget.x, proposalTransitionProgress),
        y: lerp(fromTarget.y, toTarget.y, proposalTransitionProgress),
        a: lerp(fromTarget.a, toTarget.a, smoothstep(clamp((proposalTransitionProgress - 0.45) / 0.55))),
      };
    }

    if (thesisTransition) {
      const fromCx = width * stateMap.entropy.x;
      const fromCy = height * stateMap.entropy.y;
      const fromAngle = p.angle + time * 0.08;
      const fromRadius = Math.min(width, height) * (0.24 + p.radius * stateMap.entropy.spread * 0.38);
      const fromWobble = Math.sin(time * p.drift + p.phase) * 10;
      const fromTarget = {
        x: fromCx + Math.cos(fromAngle) * fromRadius + fromWobble,
        y: fromCy + Math.sin(fromAngle * 0.9) * fromRadius * 0.72,
        a: index >= stateMap.entropy.points ? 0 : 0.38,
      };
      const align = softstep((thesisTransitionProgress - 0.16) / 0.84);
      const ring = index % 3;
      const transitionCenter = getThesisTransitionCenter(thesisTransitionProgress);
      const toCx = transitionCenter.x;
      const toCy = transitionCenter.y;
      const toOrbit = Math.min(width, height) * (0.12 + stateMap.thesis.spread * 0.15);
      const toRadius = toOrbit * (0.82 + ring * 0.38);
      const toSpeed = 0.18 + ring * 0.055;
      const entryOffset = (1 - align) * Math.PI * (0.82 + ring * 0.18);
      const entryRadius = toRadius * (1 + (1 - align) * 0.34);
      const toAngle = p.angle + time * toSpeed + ring * 0.7 - entryOffset;
      const toTilt = 0.42 + ring * 0.14;
      const toTarget = {
        x: toCx + Math.cos(toAngle) * entryRadius,
        y: toCy + Math.sin(toAngle) * entryRadius * toTilt,
        a: 0.48 + ring * 0.08,
      };

      return {
        x: lerp(fromTarget.x, toTarget.x, align),
        y: lerp(fromTarget.y, toTarget.y, align),
        a: lerp(fromTarget.a, toTarget.a, align),
      };
    }

    if (!costTransition) return nextTarget;

    const fromCx = width * stateMap.diagnosis.x;
    const fromCy = height * stateMap.diagnosis.y;
    const fromOrbit = Math.min(width, height) * (0.12 + stateMap.diagnosis.spread * 0.15);
    const fromAngle = p.angle + time * 0.08;
    const fromRadius = fromOrbit * (0.45 + p.radius * 0.7);
    const fromTarget = {
      x: fromCx + Math.cos(fromAngle) * fromRadius,
      y: fromCy + Math.sin(fromAngle) * fromRadius * 0.58,
      a: 0.5,
    };

    return {
      x: lerp(fromTarget.x, nextTarget.x, costTransitionProgress),
      y: lerp(fromTarget.y, nextTarget.y, costTransitionProgress),
      a: lerp(fromTarget.a, nextTarget.a, costTransitionProgress),
    };
  });

  if (["network", "stabilize", "system"].includes(visual.mode)) {
    ctx.save();
    ctx.globalAlpha = visual.mode === "system" ? 0.34 : 0.2;
    ctx.strokeStyle = "rgba(244,241,236,0.46)";
    ctx.lineWidth = 1;
    targets.forEach((a, i) => {
      for (let j = i + 1; j < targets.length; j += 1) {
        const b = targets[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < Math.min(width, height) * 0.18) {
          ctx.globalAlpha = (1 - dist / (Math.min(width, height) * 0.18)) * 0.24;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    });
    ctx.restore();
  }

  ctx.save();
  targets.forEach((point, index) => {
    const pulse = 0.68 + Math.sin(time * 1.6 + particles[index].phase) * 0.32;
    const size = particles[index].size * pulse;
    ctx.globalAlpha = point.a * (0.72 + pulse * 0.28);
    ctx.fillStyle = "#f8f4ee";
    ctx.shadowColor = "rgba(255,255,255,0.82)";
    ctx.shadowBlur = size * 4.5;
    ctx.beginPath();
    ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawConnectiveElements() {
  const mode = visual.mode;
  ctx.save();

  if (mode === "threshold") {
    ctx.restore();
    return;
  }

  if (mode === "routes") {
    ctx.strokeStyle = "rgba(244,241,236,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width * 0.5, height * 0.52);
    ctx.bezierCurveTo(width * 0.45, height * 0.43, width * 0.4, height * 0.45, width * 0.36, height * 0.51);
    ctx.moveTo(width * 0.5, height * 0.52);
    ctx.bezierCurveTo(width * 0.55, height * 0.43, width * 0.6, height * 0.45, width * 0.64, height * 0.51);
    ctx.stroke();
  }

  if (mode === "timeline") {
    const y = height * 0.58;
    ctx.strokeStyle = "rgba(244,241,236,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width * 0.21, y);
    ctx.lineTo(width * 0.79, y);
    ctx.stroke();

    const runnerX = width * (0.22 + activeProgress * 0.56);
    drawOrb(runnerX, y, visual.size * 0.42, 0.86, 0.96);
  }

  ctx.restore();
}

function drawMosaicOrbField() {
  if (visual.mode !== "mosaic") return false;

  const elapsed = (performance.now() - stateStartedAt) / 1000;
  const reveal = smoothstep(clamp(elapsed / 1.75));
  const centerX = width * visual.x;
  const centerY = height * visual.y;
  const { orbSize, gapX, gapY, columns, rows, startX, startY } = getMosaicMetrics();

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = startX + column * gapX + (row % 2) * gapX * 0.5;
      const y = startY + row * gapY;
      const dx = x - centerX;
      const dy = y - centerY;
      const distance = Math.hypot(dx, dy);
      const distanceProgress = clamp(distance / (Math.max(width, height) * 0.58));
      const stagger = clamp((reveal - distanceProgress * 0.55) / 0.45);
      const settled = smoothstep(clamp((elapsed - 1.25) / 0.7));
      let blobSignal = 0;
      let singleSignal = 0;

      mosaicBlobs.forEach((blob) => {
        const blobLife = (Math.sin(time * blob.speed + blob.phase) + 1) * 0.5;
        const blobPulse = Math.pow(smoothstep(blobLife), 1.55) * (1 - smoothstep(clamp((blobLife - 0.62) / 0.2)));
        const blobX = width * (blob.x + Math.sin(time * blob.speed * 0.37 + blob.phase) * 0.035);
        const blobY = height * (blob.y + Math.cos(time * blob.speed * 0.31 + blob.phase) * 0.035);
        const blobRadius = Math.min(width, height) * blob.radius;
        const blobDistance = Math.hypot(x - blobX, y - blobY);
        const influence = 1 - smoothstep(clamp(blobDistance / blobRadius));
        blobSignal = Math.max(blobSignal, influence * blobPulse * blob.strength);
      });

      mosaicSinglePulses.forEach((pulse) => {
        const pulseLife = (Math.sin(time * pulse.speed + pulse.phase) + 1) * 0.5;
        const pulsePop = Math.pow(smoothstep(pulseLife), 1.35) * (1 - smoothstep(clamp((pulseLife - 0.985) / 0.015)));
        const pulseX = width * pulse.x;
        const pulseY = height * pulse.y;
        const pulseRadius = Math.min(width, height) * 0.026;
        const pulseDistance = Math.hypot(x - pulseX, y - pulseY);
        const influence = 1 - smoothstep(clamp(pulseDistance / pulseRadius));
        singleSignal = Math.max(singleSignal, influence * pulsePop * pulse.strength);
        blobSignal = Math.max(blobSignal, singleSignal * 0.42);

      });

      if (pointer.influence > 0.01) {
        const cursorRadius = Math.min(width, height) * 0.16;
        const cursorDistance = Math.hypot(x - pointer.x, y - pointer.y);
        const cursorInfluence = (1 - smoothstep(clamp(cursorDistance / cursorRadius))) * pointer.influence;
        blobSignal = Math.max(blobSignal, cursorInfluence * 0.55);
      }

      const livingOpacity = lerp(1, 0.53 + clamp(blobSignal) * 0.65, settled);
      const alpha = Math.max(
        Math.min(0.9, smoothstep(stagger) * 0.76 * livingOpacity),
        smoothstep(stagger) * Math.min(1, singleSignal)
      );

      if (alpha <= 0.02) continue;

      const pull = 1 - smoothstep(stagger);
      const drawX = lerp(x, centerX, pull);
      const drawY = lerp(y, centerY, pull);
      const opacityScale = lerp(1, 0.82 + blobSignal * 0.28 + singleSignal * 0.16, settled);
      const scale = (0.58 + smoothstep(stagger) * 0.42) * opacityScale;

      drawOrb(drawX, drawY, orbSize * scale, alpha, 0.98);
    }
  }

  if (reveal < 0.96) {
    drawOrb(centerX, centerY, lerp(visual.size, orbSize, reveal), 1 - reveal * 0.88, 0.98);
  }

  return true;
}

function getLampPoint(index, count, centerX, centerY, scale) {
  const outlineCount = 56;
  const topCount = 1;
  const filamentCount = 28;
  const neckCount = 9;
  // socketCount = 30 (7+7+6+5+5)  — total = 56+1+28+9+30 = 124

  if (index < outlineCount) {
    const t = index / (outlineCount - 1);
    // Symmetric 290° arc centred on top: connections at 55° (right) and 125° (left)
    // Gap of 70° sits at the bottom (90° = straight down) — perfectly symmetric
    const startAngle = 55 * Math.PI / 180;
    const arcRad = 290 * Math.PI / 180;
    const angle = startAngle - t * arcRad;
    const organic = Math.sin(t * Math.PI * 5.5) * 0.01 + Math.sin(t * Math.PI * 11) * 0.006;
    const r = scale * (0.9 + organic);
    // Gentle variation: slightly larger at the top
    const sizeT = Math.sin(t * Math.PI);
    const sizeMult = 0.62 + sizeT * 0.52;
    return {
      x: centerX + Math.cos(angle) * r,
      y: centerY + Math.sin(angle) * r,
      sizeMult: Math.max(0.48, Math.min(1.18, sizeMult)),
    };
  }

  if (index < outlineCount + topCount) {
    return { x: centerX, y: centerY - scale * 0.96, sizeMult: 0.38 };
  }

  if (index < outlineCount + topCount + filamentCount) {
    const fi = index - outlineCount - topCount;
    // Explicit rows — each row has evenly-spread xs (fractions of scale)
    // Shape: tight crown at top, fanning outward toward the base
    const rows = [
      { y: -0.26, xs: [0] },
      { y: -0.15, xs: [-0.06, 0.06] },
      { y: -0.04, xs: [-0.12, 0, 0.12] },
      { y:  0.09, xs: [-0.18, 0, 0.18] },
      { y:  0.22, xs: [-0.28, -0.09, 0.09, 0.28] },
      { y:  0.35, xs: [-0.38, -0.13, 0, 0.13, 0.38] },
      { y:  0.46, xs: [-0.44, -0.15, 0, 0.15, 0.44] },
      { y:  0.55, xs: [-0.48, -0.16, 0, 0.16, 0.48] },
    ];
    let rem = fi;
    for (let ri = 0; ri < rows.length; ri += 1) {
      const rowDef = rows[ri];
      if (rem < rowDef.xs.length) {
        return {
          x: centerX + rowDef.xs[rem] * scale,
          y: centerY + rowDef.y * scale,
          sizeMult: 0.34 + (ri / (rows.length - 1)) * 0.18,
        };
      }
      rem -= rowDef.xs.length;
    }
    return { x: centerX, y: centerY, sizeMult: 0.4 };
  }

  if (index < outlineCount + topCount + filamentCount + neckCount) {
    const ni = index - outlineCount - topCount - filamentCount;
    const row = Math.floor(ni / 3);
    const col = ni % 3;
    // Gradually narrow from connection width (~0.52) down to socket width (0.36)
    const hw = scale * (0.50 - row * 0.07);
    const xPos = col === 0 ? centerX - hw : col === 2 ? centerX + hw : centerX;
    return {
      x: xPos,
      y: centerY + scale * (0.80 + row * 0.10),
      sizeMult: 0.65,
    };
  }

  const si = index - outlineCount - topCount - filamentCount - neckCount;
  const socketRows = [
    { n: 7, hw: 0.36, y: 1.12 },
    { n: 7, hw: 0.35, y: 1.23 },
    { n: 6, hw: 0.30, y: 1.34 },
    { n: 5, hw: 0.26, y: 1.44 },
    { n: 5, hw: 0.25, y: 1.53 },
  ];
  let rem = si;
  for (const rowDef of socketRows) {
    if (rem < rowDef.n) {
      const hw = rowDef.hw * scale;
      const xPos = rowDef.n <= 1 ? centerX : centerX - hw + rem * (hw * 2 / (rowDef.n - 1));
      return { x: xPos, y: centerY + rowDef.y * scale, sizeMult: 0.68 };
    }
    rem -= rowDef.n;
  }
  return { x: centerX, y: centerY, sizeMult: 0.5 };
}

function getThresholdNetworkPoints({ explode = 0 } = {}) {
  const centerX = width * visual.x;
  const centerY = height * visual.y;
  const unit = Math.min(width, height);
  const columns = Math.max(15, Math.round(width / 92));
  const rows = Math.max(10, Math.round(height / 82));
  const meshWidth = width * 1.08;
  const meshHeight = height * 0.86;
  const nodeBase = Math.max(1.45, unit * 0.0031);
  const points = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const nx = (col - (columns - 1) / 2) / ((columns - 1) / 2);
      const ny = (row - (rows - 1) / 2) / ((rows - 1) / 2);
      const seed = Math.sin((row + 1) * 91.7 + (col + 1) * 37.3) * 10000;
      const jitter = seed - Math.floor(seed);
      const rowOffset = row % 2 === 0 ? 0 : meshWidth / columns * 0.26;
      const wave = Math.sin(time * 1.25 + col * 0.58 + row * 0.72);
      const crossWave = Math.cos(time * 0.78 + col * 0.42 - row * 0.64);
      const depth = 0.5 + Math.sin(time * 0.9 + nx * 2.2 + ny * 1.4) * 0.5;
      const baseX =
        centerX +
        nx * meshWidth * 0.5 +
        rowOffset +
        (jitter - 0.5) * unit * 0.022 +
        crossWave * unit * 0.012;
      const baseY =
        centerY +
        ny * meshHeight * 0.5 +
        wave * unit * 0.035 +
        Math.sin(nx * Math.PI + time * 0.5) * unit * 0.014;
      const distanceFromFocus = Math.hypot((baseX - centerX) / width, (baseY - centerY) / height);
      const fieldFade = clamp(1 - distanceFromFocus * 0.92, 0.22, 1);
      const baseAlpha = fieldFade * lerp(0.32, 0.8, depth) * (0.86 + Math.sin(time * 1.6 + row + col) * 0.08);
      const size = nodeBase * lerp(0.72, 1.38, depth);
      const dx = baseX - centerX;
      const dy = baseY - centerY;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const outwardX = dx / distance;
      const outwardY = dy / distance;
      const blast = explode * unit * lerp(0.034, 0.09, depth);
      const tangent = Math.sin(time * 1.05 + row * 0.7 + col * 0.5) * explode * unit * 0.014;

      points.push({
        x: baseX + outwardX * blast - outwardY * tangent,
        y: baseY + outwardY * blast + outwardX * tangent,
        row,
        col,
        alpha: baseAlpha * lerp(1, 0.58, explode),
        size: size * lerp(1, 1.18, explode),
        depth,
        outwardX,
        outwardY,
        angle: Math.atan2(outwardY, outwardX),
      });
    }
  }

  return { points, columns, rows, centerX, centerY, unit };
}

function getThresholdNodeGradient(x, y, radius, alpha) {
  const gradient = ctx.createRadialGradient(x - radius * 0.34, y - radius * 0.42, radius * 0.08, x, y, radius * 1.45);
  gradient.addColorStop(0, `rgba(255,255,255,${0.94 * alpha})`);
  gradient.addColorStop(0.38, `rgba(232,226,216,${0.72 * alpha})`);
  gradient.addColorStop(0.82, `rgba(147,139,128,${0.28 * alpha})`);
  gradient.addColorStop(1, "rgba(147,139,128,0)");
  return gradient;
}

function drawThresholdLamp() {
  if (visual.mode !== "threshold") return false;

  const release = 0;
  const { points, columns, rows, centerX, centerY, unit } = getThresholdNetworkPoints({ explode: release });
  const lineRelease = 1 - release;
  const auraStrength = 1 - release * 0.86;

  ctx.save();

  const aura = ctx.createRadialGradient(centerX, centerY, unit * 0.05, centerX, centerY, unit * 0.34);
  aura.addColorStop(0, `rgba(244,241,236,${0.055 * auraStrength})`);
  aura.addColorStop(0.52, `rgba(244,241,236,${0.024 * auraStrength})`);
  aura.addColorStop(1, "rgba(244,241,236,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(centerX, centerY, unit * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 0.48;
  points.forEach((point, index) => {
    for (let nextIndex = index + 1; nextIndex < points.length; nextIndex += 1) {
      const next = points[nextIndex];
      const rowDistance = Math.abs(point.row - next.row);
      const colDistance = Math.abs(point.col - next.col);
      const isNeighbor = rowDistance + colDistance === 1 || (rowDistance === 1 && colDistance === 1 && (point.row + point.col) % 2 === 0);
      if (!isNeighbor) continue;

      const distance = Math.hypot(point.x - next.x, point.y - next.y);
      const maxDistance = Math.max(width / columns, height / rows) * 1.8;
      if (distance > maxDistance) continue;

      const lineAlpha = lineRelease * (1 - distance / maxDistance) * 0.48 * ((point.alpha + next.alpha) / 2);
      ctx.strokeStyle = `rgba(244,241,236,${lineAlpha})`;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    }
  });

  points.forEach((point) => {
    const radius = point.size;
    const alpha = point.alpha;

    ctx.fillStyle = getThresholdNodeGradient(point.x, point.y, radius, alpha);
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(244,241,236,${0.62 * alpha})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
  return true;
}

const activationVisualModes = new Set([
  "activationLines",
  "dualSystems",
  "operatingSystem",
  "cultureNetwork",
  "processTrails",
  "creativeVariants",
  "newProducts",
  "waves",
  "executionRoadmap",
  "deliveryMetrics",
  "first30Days",
  "activationSynthesis",
  "marketPressure",
]);

function drawActivationLine(x1, y1, x2, y2, alpha = 0.18, lineWidth = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "rgba(244,241,236,0.48)";
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawActivationRing(x, y, radius, alpha = 0.18, squash = 0.58, rotation = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "rgba(244,241,236,0.36)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * squash, rotation, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawActivationNode(x, y, size, alpha = 1, squash = 0.98) {
  drawOrb(x, y, size, alpha, squash);
}

function drawActivationOrbit(centerX, centerY, radius, count, options = {}) {
  const {
    alpha = 0.82,
    offset = 0,
    nodeSize = visual.size * 0.22,
    squash = 0.62,
    drift = 0.18,
    activeIndex = -1,
  } = options;

  drawActivationRing(centerX, centerY, radius, alpha * 0.22, squash, offset * 0.2);

  for (let index = 0; index < count; index += 1) {
    const angle = offset + (Math.PI * 2 * index) / count + Math.sin(time * 0.34 + index) * 0.015 * drift;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius * squash;
    const active = activeIndex === index ? 1 : 0;
    const pulse = 0.5 + Math.sin(time * 1.2 + index * 0.9) * 0.5;
    const localAlpha = alpha * lerp(0.64, 1, active || pulse * 0.22);
    const localSize = nodeSize * lerp(0.9, 1.18, active || pulse * 0.16);

    drawActivationNode(x, y, localSize, localAlpha, 0.98);
  }
}

function drawActivationModuleVisual() {
  const mode = visual.mode;
  if (!activationVisualModes.has(mode)) return false;

  const elapsed = (performance.now() - stateStartedAt) / 1000;
  const reveal = smoothstep(clamp(elapsed / 1.35));
  const centerX = width * visual.x;
  const centerY = height * visual.y;
  const unit = Math.min(width, height);
  const base = visual.size;
  const phase = elapsed * 0.45;

  if (mode === "marketPressure") {
    const pressure = smoothstep(clamp(Math.max(activeProgress, elapsed * 0.08)));
    const fromCost = previousState === "cost";
    const sphereState = getResponsiveState("marketPressure");
    const travel = fromCost ? getCostMarketSphereProgress() : 1;
    const spherePoint = fromCost
      ? getCostMarketSpherePoint(travel)
      : { x: width * sphereState.x, y: height * sphereState.y, size: sphereState.size };
    const sphereAlpha = fromCost ? 0.94 : reveal * 0.94;

    drawActivationNode(spherePoint.x, spherePoint.y, spherePoint.size, sphereAlpha, 0.98);

    const cubeCount = 12;
    for (let index = 0; index < cubeCount; index += 1) {
      const particle = particles[index];
      const direction = index % 4 === 1 ? 1 : -1;
      const lane = (index + 0.5) / cubeCount;
      const speed = 0.17;
      const travel = ((time * speed + particle.phase * 0.17 + index * 0.11) % 1 + 1) % 1;
      const easedTravel = direction < 0 ? travel : 1 - travel;
      const x = lerp(width * 1.14, width * -0.14, easedTravel);
      const y = height * (0.14 + lane * 0.72);
      const cubeSize = unit * lerp(0.012, 0.026, particle.radius) * lerp(0.82, 1.12, pressure);
      const trailLength = unit * lerp(0.08, 0.22, pressure) * (0.7 + particle.radius * 0.7);
      const alpha = reveal * lerp(0.18, 0.66, pressure) * (0.72 + Math.sin(index * 1.3) * 0.14);
      const trailDirection = direction < 0 ? 1 : -1;

      ctx.save();
      ctx.translate(x, y);

      const trail = ctx.createLinearGradient(trailDirection * cubeSize * 0.8, 0, trailDirection * trailLength, 0);
      trail.addColorStop(0, `rgba(244,241,236,${alpha * 0.28})`);
      trail.addColorStop(0.42, `rgba(244,241,236,${alpha * 0.12})`);
      trail.addColorStop(1, "rgba(244,241,236,0)");
      ctx.fillStyle = trail;
      ctx.filter = `blur(${Math.max(1.5, cubeSize * 0.16)}px)`;
      ctx.fillRect(
        Math.min(trailDirection * cubeSize * 0.3, trailDirection * trailLength),
        -cubeSize * 0.46,
        Math.abs(trailLength),
        cubeSize * 0.92
      );

      ctx.filter = "none";
      ctx.shadowColor = "rgba(255,255,255,0.34)";
      ctx.shadowBlur = cubeSize * 2.2;

      const face = ctx.createLinearGradient(-cubeSize * 0.5, -cubeSize * 0.5, cubeSize * 0.55, cubeSize * 0.55);
      face.addColorStop(0, `rgba(255,255,255,${alpha * 0.9})`);
      face.addColorStop(0.48, `rgba(213,208,199,${alpha * 0.72})`);
      face.addColorStop(1, `rgba(95,91,84,${alpha * 0.42})`);
      ctx.fillStyle = face;
      ctx.fillRect(-cubeSize * 0.5, -cubeSize * 0.5, cubeSize, cubeSize);

      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.36})`;
      ctx.beginPath();
      ctx.moveTo(-cubeSize * 0.5, -cubeSize * 0.5);
      ctx.lineTo(-cubeSize * 0.16, -cubeSize * 0.78);
      ctx.lineTo(cubeSize * 0.84, -cubeSize * 0.78);
      ctx.lineTo(cubeSize * 0.5, -cubeSize * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.18})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(-cubeSize * 0.5, -cubeSize * 0.5, cubeSize, cubeSize);
      ctx.restore();
    }

    return true;
  }

  if (mode === "activationLines") {
    drawActivationNode(centerX, centerY, base * lerp(0.88, 1, reveal), visual.opacity * reveal, 0.98);

    const rails = [-0.64, -0.28, 0.1, 0.46, 0.78];
    rails.forEach((offset, index) => {
      const lineReveal = smoothstep(clamp((elapsed - index * 0.18) / 1.1));
      const x1 = centerX - unit * (0.08 + index * 0.04);
      const x2 = centerX + unit * (0.26 + index * 0.018);
      const y = centerY + offset * unit * 0.18;
      drawActivationLine(x1, y, lerp(x1, x2, lineReveal), y, 0.08 + lineReveal * 0.16);
      drawActivationNode(x2, y, base * 0.1, lineReveal * 0.62, 1);
    });

    return true;
  }

  if (mode === "dualSystems") {
    const split = smoothstep(clamp(elapsed / 1.7));
    const leftX = centerX - unit * 0.16 * split;
    const rightX = centerX + unit * 0.16 * split;
    const leftAlpha = reveal * lerp(0.2, 0.86, split);
    const rightAlpha = reveal * lerp(0.2, 0.96, split);

    drawActivationLine(leftX, centerY, rightX, centerY, 0.1 * split);
    drawActivationNode(leftX, centerY, base * 0.56, leftAlpha, 0.98);
    drawActivationNode(rightX, centerY, base * 0.62, rightAlpha, 0.98);
    drawActivationOrbit(leftX, centerY, unit * 0.08, 5, { alpha: leftAlpha, offset: -phase, nodeSize: base * 0.1, squash: 0.72 });
    drawActivationOrbit(rightX, centerY, unit * 0.11, 7, { alpha: rightAlpha, offset: phase * 0.8, nodeSize: base * 0.11, squash: 0.58 });

    return true;
  }

  if (mode === "operatingSystem") {
    drawActivationNode(centerX, centerY, base, reveal, 0.98);
    drawActivationOrbit(centerX, centerY, unit * 0.18, 4, {
      alpha: reveal,
      offset: -Math.PI / 4 + Math.sin(time * 0.32) * 0.025,
      nodeSize: base * 0.34,
      squash: 0.58,
      activeIndex: Math.floor((elapsed * 0.55) % 4),
    });

    return true;
  }

  if (mode === "cultureNetwork") {
    drawActivationNode(centerX, centerY, base * 0.72, reveal * 0.92, 0.98);

    const count = 18;
    const nodes = [];
    for (let index = 0; index < count; index += 1) {
      const particle = particles[index];
      const angle = particle.angle + Math.sin(time * 0.26 + index) * 0.09;
      const radius = unit * (0.13 + (index % 4) * 0.028);
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius * 0.7;
      nodes.push([x, y]);
    }

    nodes.forEach(([x, y], index) => {
      if (index % 3 === 0) drawActivationLine(centerX, centerY, x, y, reveal * 0.07);
      if (index > 0 && index % 2 === 0) {
        const [px, py] = nodes[index - 1];
        drawActivationLine(px, py, x, y, reveal * 0.08);
      }
    });

    nodes.forEach(([x, y], index) => {
      const pulse = 0.5 + Math.sin(time * 1.15 + index * 0.7) * 0.5;
      drawActivationNode(x, y, base * lerp(0.09, 0.14, pulse), reveal * lerp(0.42, 0.82, pulse), 1);
    });

    return true;
  }

  if (mode === "processTrails") {
    drawActivationNode(centerX - unit * 0.1, centerY, base * 0.64, reveal * 0.9, 0.98);

    for (let row = 0; row < 5; row += 1) {
      const y = centerY - unit * 0.15 + row * unit * 0.075;
      const x1 = centerX - unit * 0.18;
      const x2 = centerX + unit * 0.16;
      const rowReveal = smoothstep(clamp((elapsed - row * 0.12) / 1.1));
      drawActivationLine(x1, y, lerp(x1, x2, rowReveal), y, rowReveal * 0.14);

      const runner = ((elapsed * 0.18 + row * 0.13) % 1 + 1) % 1;
      const x = lerp(x1, x2, runner);
      drawActivationNode(x, y, base * 0.12, rowReveal * 0.78, 1);
    }

    return true;
  }

  if (mode === "creativeVariants") {
    const variants = [
      [0, 0, 0.7, 1],
      [-0.18, -0.12, 0.38, 0.76],
      [0.2, -0.1, 0.26, 0.64],
      [-0.22, 0.14, 0.26, 0.58],
      [0.17, 0.16, 0.42, 0.72],
      [0.3, 0.03, 0.2, 0.46],
    ];

    variants.forEach(([dx, dy, scale, alpha], index) => {
      const t = smoothstep(clamp((elapsed - index * 0.16) / 1.1));
      const x = centerX + unit * dx * t;
      const y = centerY + unit * dy * t;
      const wobble = Math.sin(time * 0.8 + index) * unit * 0.003;
      drawActivationNode(x + wobble, y, base * scale, reveal * alpha * t, 0.98);
    });

    return true;
  }

  if (mode === "newProducts") {
    drawActivationNode(centerX, centerY, base * 0.72, reveal * 0.9, 0.98);
    drawActivationOrbit(centerX, centerY, unit * 0.13, 6, { alpha: reveal * 0.72, offset: phase, nodeSize: base * 0.11, squash: 0.68 });

    const launch = smoothstep(clamp((elapsed - 0.45) / 1.7));
    const productX = lerp(centerX + unit * 0.04, centerX + unit * 0.22, launch);
    const productY = centerY - Math.sin(launch * Math.PI) * unit * 0.08;
    drawActivationLine(centerX, centerY, productX, productY, reveal * 0.18);
    drawActivationNode(productX, productY, base * lerp(0.24, 0.42, launch), reveal * 0.96, 0.98);

    return true;
  }

  if (mode === "waves") {
    drawActivationNode(centerX, centerY, base * 0.72, reveal, 0.98);

    [0.13, 0.23, 0.34].forEach((radius, index) => {
      const ringReveal = smoothstep(clamp((elapsed - index * 0.45) / 1.25));
      const pulse = 0.5 + Math.sin(time * 0.65 + index) * 0.5;
      drawActivationRing(centerX, centerY, unit * radius, reveal * ringReveal * lerp(0.16, 0.34, pulse), 0.62, index * 0.18);

      for (let node = 0; node < 8 + index * 2; node += 1) {
        const angle = phase * (0.5 + index * 0.12) + (Math.PI * 2 * node) / (8 + index * 2);
        const x = centerX + Math.cos(angle) * unit * radius;
        const y = centerY + Math.sin(angle) * unit * radius * 0.62;
        drawActivationNode(x, y, base * 0.08, reveal * ringReveal * 0.46, 1);
      }
    });

    return true;
  }

  if (mode === "executionRoadmap") {
    const startX = centerX - unit * 0.26;
    const endX = centerX + unit * 0.26;
    const y = centerY;
    const progress = prefersReducedMotion ? 0.72 : ((elapsed * 0.12) % 1);

    drawActivationLine(startX, y, endX, y, reveal * 0.2);

    for (let index = 0; index < 4; index += 1) {
      const x = lerp(startX, endX, index / 3);
      const active = progress >= index / 3 ? 1 : 0;
      drawActivationNode(x, y, base * lerp(0.16, 0.25, active), reveal * lerp(0.44, 0.92, active), 1);
    }

    const guideX = lerp(startX, endX, smoothstep(progress));
    drawActivationNode(guideX, y, base * 0.34, reveal, 0.98);

    return true;
  }

  if (mode === "deliveryMetrics") {
    const ringRadius = unit * 0.155;
    const ringNodes = [];

    for (let index = 0; index < 6; index += 1) {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 6;
      const active = smoothstep(clamp((elapsed - index * 0.13) / 0.92));
      const breathe = Math.sin(time * 0.5 + index * 0.7) * unit * 0.003;
      ringNodes.push({
        x: centerX + Math.cos(angle) * (ringRadius + breathe),
        y: centerY + Math.sin(angle) * (ringRadius + breathe) * 0.88,
        active,
      });
    }

    ringNodes.forEach((node, index) => {
      const next = ringNodes[(index + 1) % ringNodes.length];
      const edgeActive = Math.min(node.active, next.active);
      drawActivationLine(node.x, node.y, next.x, next.y, reveal * edgeActive * 0.1, 0.8);
    });

    ringNodes.forEach((node) => {
      drawActivationLine(centerX, centerY, node.x, node.y, reveal * node.active * 0.075, 0.8);
    });

    drawActivationNode(centerX, centerY, base * 0.68, reveal * 0.9, 0.98);

    ringNodes.forEach((node, index) => {
      const sizePulse = 0.5 + Math.sin(time * 0.75 + index) * 0.5;
      drawActivationNode(node.x, node.y, base * lerp(0.2, 0.27, sizePulse) * node.active, reveal * lerp(0.42, 0.95, node.active), 1);
    });

    return true;
  }

  if (mode === "first30Days") {
    const spacing = unit * 0.12;
    const startX = centerX - spacing * 1.5;
    drawActivationLine(startX, centerY, startX + spacing * 3, centerY, reveal * 0.14);

    for (let index = 0; index < 4; index += 1) {
      const active = smoothstep(clamp((elapsed - index * 0.38) / 0.95));
      const x = startX + spacing * index;
      const y = centerY + Math.sin(index * 1.7) * unit * 0.035;
      drawActivationNode(x, y, base * lerp(0.16, 0.32, active), reveal * lerp(0.34, 0.96, active), 1);
    }

    return true;
  }

  if (mode === "activationSynthesis") {
    drawActivationNode(centerX, centerY, base * 0.76, reveal, 0.98);
    drawActivationOrbit(centerX, centerY, unit * 0.14, 4, { alpha: reveal * 0.92, offset: -Math.PI / 4 + phase * 0.2, nodeSize: base * 0.25, squash: 0.62 });
    drawActivationOrbit(centerX, centerY, unit * 0.25, 10, { alpha: reveal * 0.55, offset: phase * 0.32, nodeSize: base * 0.09, squash: 0.58 });
    drawActivationOrbit(centerX, centerY, unit * 0.36, 14, { alpha: reveal * 0.35, offset: -phase * 0.22, nodeSize: base * 0.07, squash: 0.54 });

    const lineY = centerY + unit * 0.24;
    drawActivationLine(centerX - unit * 0.26, lineY, centerX + unit * 0.26, lineY, reveal * 0.12);
    for (let index = 0; index < 6; index += 1) {
      const x = lerp(centerX - unit * 0.26, centerX + unit * 0.26, index / 5);
      drawActivationNode(x, lineY, base * 0.075, reveal * 0.58, 1);
    }

    return true;
  }

  return true;
}

function drawMultiOrb() {
  const mode = visual.mode;
  if (mode !== "four" && mode !== "fronts") return false;

  const centerX = width * visual.x;
  const centerY = height * visual.y;
  const spacing = Math.min(width, height) * 0.14;
  const frontsTransition = activeState === "fronts" && previousState === "proposal";
  const frontsRaw = frontsTransition ? clamp((performance.now() - stateStartedAt) / 3400) : 1;
  const frontsProgress = frontsTransition ? softstep(frontsRaw / 0.76) : 1;
  const frontsSettle = frontsTransition ? softstep((frontsRaw - 0.72) / 0.28) : 1;
  const positions = [
    [centerX - spacing, centerY - spacing * 0.5],
    [centerX + spacing, centerY - spacing * 0.5],
    [centerX - spacing, centerY + spacing * 0.62],
    [centerX + spacing, centerY + spacing * 0.62],
  ];

  const cycle = (time * 0.36) % 4;
  const current = Math.floor(cycle);
  const next = (current + 1) % 4;
  const transition = smoothstep(clamp((cycle - current - 0.58) / 0.34));

  positions.forEach(([x, y], index) => {
    const clearMix = mode === "four" ? 1 : index === current ? 1 - transition : index === next ? transition : 0;
    const size = visual.size * lerp(0.54, 0.68, clearMix);
    const entryAlpha = frontsTransition
      ? index === 3
        ? frontsSettle
        : softstep((frontsRaw - 0.24) / 0.5)
      : 1;

    if (mode === "fronts") {
      drawSilhouetteOrb(x, y, size, (1 - clearMix * 0.82) * entryAlpha, 0.96);
    }

    if (clearMix > 0.01) {
      drawOrb(x, y, size, 0.95 * clearMix * entryAlpha, 0.96);
    }
  });

  if (frontsTransition) {
    const finalRadius = Math.min(width, height) * 0.68;
    const startX = width * stateMap.proposal.x;
    const startY = height + finalRadius * 0.02;
    const targetX = positions[3][0];
    const targetY = positions[3][1];
    const morphX = lerp(startX, targetX, frontsProgress);
    const morphY = lerp(startY, targetY, frontsProgress) + Math.sin(frontsProgress * Math.PI) * height * 0.055;
    const morphSize = lerp(finalRadius, visual.size * 0.68, frontsProgress);
    const silhouetteAlpha = 1 - smoothstep(clamp((frontsProgress - 0.72) / 0.28));
    const clearAlpha = smoothstep(clamp((frontsProgress - 0.42) / 0.58));
    const morphFade = 1 - frontsSettle;

    drawSilhouetteOrb(morphX, morphY, morphSize, silhouetteAlpha * morphFade, 0.96);
    drawOrb(morphX, morphY, morphSize, 0.95 * clearAlpha * morphFade, 0.96);
  }

  ctx.save();
  ctx.globalAlpha = 0.22 * (frontsTransition ? frontsProgress : 1);
  ctx.strokeStyle = "rgba(244,241,236,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(positions[0][0], positions[0][1]);
  ctx.lineTo(positions[1][0], positions[1][1]);
  ctx.lineTo(positions[3][0], positions[3][1]);
  ctx.lineTo(positions[2][0], positions[2][1]);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  return true;
}

function drawSilhouetteHalfCircle() {
  if (visual.mode !== "silhouette") return false;

  const proposalTransition = activeState === "proposal" && previousState === "thesis";
  const echoTransition = activeState === "proposalEcho" && previousState === "fronts";
  const silhouetteTransition = proposalTransition || echoTransition;
  const transitionDuration = echoTransition ? 4200 : 2600;
  const transition = silhouetteTransition ? softstep((performance.now() - stateStartedAt) / transitionDuration) : 1;
  const reveal = silhouetteTransition ? transition : smoothstep(clamp((performance.now() - stateStartedAt) / 1500));
  const finalRadius = Math.min(width, height) * 0.68;
  const frontsSpacing = Math.min(width, height) * 0.14;
  const frontStartX = width * stateMap.fronts.x + frontsSpacing;
  const frontStartY = height * stateMap.fronts.y + frontsSpacing * 0.62;
  const startRadius = proposalTransition ? stateMap.thesis.size : stateMap.fronts.size * 0.68;
  const radius = silhouetteTransition ? lerp(startRadius, finalRadius, transition) : finalRadius * lerp(0.62, 1, reveal);
  const startX = proposalTransition ? width * stateMap.thesis.x : frontStartX;
  const startY = proposalTransition ? height * stateMap.thesis.y : frontStartY;
  const finalState = activeState === "proposalEcho" ? stateMap.proposalEcho : stateMap.proposal;
  const finalX = width * finalState.x;
  const finalY = height + finalRadius * 0.02;
  const centerX = silhouetteTransition ? lerp(startX, finalX, transition) : width * visual.x;
  const centerY = silhouetteTransition
    ? lerp(startY, finalY, transition) + Math.sin(transition * Math.PI) * height * 0.08
    : height + radius * lerp(0.24, 0.02, reveal);
  const silhouetteBlend = silhouetteTransition ? softstep((transition - 0.12) / 0.88) : 1;
  const alpha = visual.opacity * (silhouetteTransition ? silhouetteBlend : reveal);

  ctx.save();
  ctx.globalAlpha = alpha;

  if (echoTransition) {
    const gridAlpha = 1 - softstep((transition - 0.08) / 0.46);
    const gridCenterX = width * stateMap.fronts.x;
    const gridCenterY = height * stateMap.fronts.y;
    const gridPositions = [
      [gridCenterX - frontsSpacing, gridCenterY - frontsSpacing * 0.5],
      [gridCenterX + frontsSpacing, gridCenterY - frontsSpacing * 0.5],
      [gridCenterX - frontsSpacing, gridCenterY + frontsSpacing * 0.62],
    ];

    gridPositions.forEach(([x, y]) => {
      drawSilhouetteOrb(x, y, stateMap.fronts.size * 0.54, gridAlpha, 0.96);
    });
  }

  if (silhouetteTransition && silhouetteBlend < 0.98) {
    drawOrb(centerX, centerY, radius, visual.opacity * (1 - silhouetteBlend), 0.98);
  }

  ctx.globalAlpha = alpha * 0.42;
  const shadow = ctx.createRadialGradient(centerX, centerY - radius * 0.1, radius * 0.2, centerX, centerY, radius * 1.1);
  shadow.addColorStop(0, "rgba(0,0,0,0)");
  shadow.addColorStop(0.58, "rgba(0,0,0,0.22)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha;

  const edgeGlow = ctx.createRadialGradient(centerX, centerY, radius * 0.72, centerX, centerY, radius * 1.08);
  edgeGlow.addColorStop(0, "rgba(0,0,0,0)");
  edgeGlow.addColorStop(0.78, "rgba(0,0,0,0)");
  edgeGlow.addColorStop(0.94, "rgba(244,241,236,0.12)");
  edgeGlow.addColorStop(1, "rgba(244,241,236,0)");
  ctx.fillStyle = edgeGlow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.08, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(centerX, centerY - radius * 0.22, radius * 0.08, centerX, centerY, radius);
  body.addColorStop(0, "rgba(1,1,1,0.98)");
  body.addColorStop(0.62, "rgba(3,3,3,0.98)");
  body.addColorStop(0.88, "rgba(12,12,11,0.96)");
  body.addColorStop(0.965, "rgba(176,169,157,0.34)");
  body.addColorStop(1, "rgba(244,241,236,0.08)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(244,241,236,0.38)";
  ctx.lineWidth = Math.max(1, radius * 0.006);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.72;
  ctx.strokeStyle = "rgba(255,255,255,0.58)";
  ctx.lineWidth = Math.max(1, radius * 0.0022);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.985, Math.PI * 1.03, Math.PI * 1.97);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.28;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.97, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  ctx.restore();
  return true;
}

function drawHorizontalCollisionOrb(squash) {
  const elapsed = Math.max(0, performance.now() - stateStartedAt + 360);
  const cycle = 3000;
  const phase = ((elapsed / cycle) % 1 + 1) % 1;
  const centerX = width * visual.x;
  const centerY = height * visual.y;
  const size = visual.size;
  const rightX = width + size * 1.2;
  const leftX = -size * 1.45;
  const contactX = centerX + size * 2;
  const contactEnd = 0.34;
  const transferEnd = 0.78;
  const decelerate = (value) => 1 - Math.pow(1 - clamp(value), 3);

  if (elapsed <= 0) {
    drawOrb(centerX, centerY, size, visual.opacity, squash);
    return;
  }

  if (phase < contactEnd) {
    const approach = clamp(phase / contactEnd);
    const incomingX = lerp(rightX, contactX, approach);

    drawOrb(centerX, centerY, size, visual.opacity, squash);
    drawOrb(incomingX, centerY, size, visual.opacity * smoothstep(clamp(phase / 0.06)), 1.02);
    return;
  }

  if (phase < transferEnd) {
    const transfer = clamp((phase - contactEnd) / (transferEnd - contactEnd));
    const incomingProgress = decelerate(transfer);
    const outgoingProgress = 1 - Math.pow(1 - transfer, 1.45);
    const incomingX = lerp(contactX, centerX, incomingProgress);
    const outgoingX = lerp(centerX, leftX, outgoingProgress);
    const outgoingAlpha = visual.opacity * (1 - smoothstep(clamp((transfer - 0.62) / 0.38)));
    const impactSquash = Math.sin(transfer * Math.PI) * 0.12;

    drawOrb(outgoingX, centerY, size, outgoingAlpha, lerp(0.9, 1.05, transfer));
    drawOrb(incomingX, centerY, size, visual.opacity, squash - impactSquash);
    return;
  }

  drawOrb(centerX, centerY, size, visual.opacity, squash);
}

function render() {
  time += prefersReducedMotion ? 0.006 : 0.016;
  pointer.influence = lerp(pointer.influence, pointer.active && activeState === "question" ? 1 : 0, 0.08);

  if (proposalEchoCopy) {
    const showProposalEchoCopy =
      activeState === "proposalEcho" &&
      (!previousState || previousState !== "fronts" || performance.now() - stateStartedAt > 3400);
    proposalEchoCopy.classList.toggle("is-visible", showProposalEchoCopy);
  }

  visual.x = lerp(visual.x, target.x, 0.085);
  visual.y = lerp(visual.y, target.y, 0.085);
  visual.size = lerp(visual.size, target.size, 0.045);
  visual.points = lerp(visual.points, target.points, 0.085);
  visual.spread = lerp(visual.spread, target.spread, 0.08);
  visual.glow = lerp(visual.glow, target.glow, 0.075);
  visual.opacity = lerp(visual.opacity ?? 1, target.opacity ?? 1, 0.08);
  visual.mode = target.mode;

  ctx.clearRect(0, 0, width, height);
  drawAtmosphere();
  drawConnectiveElements();
  drawParticles();
  drawSystemDotCloud();

  const isMosaic = drawMosaicOrbField();
  const isThresholdLamp = drawThresholdLamp();
  const isActivation = drawActivationModuleVisual();
  const isMulti = drawMultiOrb();
  const isSilhouette = drawSilhouetteHalfCircle();
  const hideThresholdExitOrb = previousState === "threshold" && activeState === "void";
  const shouldDrawMain = !hideThresholdExitOrb && !isMulti && !isMosaic && !isSilhouette && !isThresholdLamp && !isActivation;
  if (shouldDrawMain && visual.opacity > 0.01) {
    const squash = activeState === "threshold" ? 0.92 : 0.98 + Math.sin(time * 0.7) * 0.015;

    if (visual.mode === "orbit") {
      const layerScales = [1, 0.62, 0.38, 0.22];
      const centerX = width * visual.x;
      const centerY = height * visual.y;
      const drawLayeredOrb = ({ x, y, scale, duration, delay, alpha = 1 }) => {
        const elapsed = performance.now() - stateStartedAt + delay;
        const loop = ((elapsed / duration) % 1 + 1) % 1;
        const layerProgress = loop * layerScales.length;
        const activeLayer = Math.min(layerScales.length - 1, Math.floor(layerProgress));
        const layerPhase = layerProgress - activeLayer;
        const fade = smoothstep(clamp((layerPhase - 0.68) / 0.32));
        const loopFadeIn = smoothstep(clamp(loop / 0.22));

        layerScales.forEach((layerScale, index) => {
          if (index < activeLayer || index > activeLayer + 1) return;

          const layerAlpha = index === activeLayer ? 1 - fade : fade;
          drawOrb(x, y, visual.size * scale * layerScale, visual.opacity * alpha * loopFadeIn * layerAlpha, squash);
        });
      };

      [
        { x: centerX - visual.size * 1.22, y: centerY - visual.size * 0.78, scale: 0.36, duration: 6900, delay: 1200, alpha: 0.76 },
        { x: centerX + visual.size * 1.34, y: centerY - visual.size * 0.48, scale: 0.3, duration: 8100, delay: 2800, alpha: 0.66 },
        { x: centerX + visual.size * 0.46, y: centerY + visual.size * 1.24, scale: 0.42, duration: 7600, delay: 4300, alpha: 0.7 },
        { x: centerX, y: centerY, scale: 0.5, duration: 7200, delay: 0, alpha: 1 },
      ].forEach(drawLayeredOrb);
    } else if (visual.mode === "entropy") {
      drawHorizontalCollisionOrb(squash);
    } else {
      const thesisTransition = activeState === "thesis" && previousState === "entropy";
      if (thesisTransition) {
        const thesisTransitionProgress = getThesisTransitionProgress();
        const transitionCenter = getThesisTransitionCenter(thesisTransitionProgress);
        const transitionSize = lerp(stateMap.entropy.size, stateMap.thesis.size, thesisTransitionProgress);

        drawOrb(transitionCenter.x, transitionCenter.y, transitionSize, visual.opacity, squash);
      } else {
        const costTransition = activeState === "cost" && previousState === "diagnosis";
        const costTransitionProgress = costTransition
          ? smoothstep(clamp((performance.now() - stateStartedAt) / 1800))
          : 1;
        const transitionSize = costTransition
          ? visual.size * lerp(0.5, 1, costTransitionProgress)
          : visual.size;
        const transitionAlpha = visual.opacity * (costTransition ? lerp(0.45, 1, costTransitionProgress) : 1);

        drawOrb(width * visual.x, height * visual.y, transitionSize, transitionAlpha, squash);
      }
    }
  }

  requestAnimationFrame(render);
}

function setActiveNav(group) {
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.nav === group);
  });
}

function setupScroll() {
  if (!window.gsap || !window.ScrollTrigger) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const chapter = entry.target;
          const copy = chapter.querySelector(".copy");
          if (entry.isIntersecting) {
            if (!isProgrammaticNavigation) {
              setState(chapter.dataset.state);
            }
            setActiveNav(chapter.dataset.navGroup);
            if (chapter.dataset.state !== "proposalEcho") {
              copy?.classList.add("is-visible");
            }
          } else {
            copy?.classList.remove("is-visible");
          }
        });
      },
      { threshold: 0.18, rootMargin: "-18% 0px -18% 0px" }
    );

    chapters.forEach((chapter) => observer.observe(chapter));

    window.addEventListener(
      "scroll",
      () => {
        updateProgressFromScroll();
      },
      { passive: true }
    );

    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  chapters.forEach((chapter) => {
    const copy = chapter.querySelector(".copy");
    const stateName = chapter.dataset.state;

    ScrollTrigger.create({
      trigger: chapter,
      start: "top 62%",
      end: "bottom 38%",
      onEnter: () => {
        if (!isProgrammaticNavigation) {
          setState(stateName);
        }
        setActiveNav(chapter.dataset.navGroup);
        if (stateName === "proposalEcho") {
          copy?.classList.remove("is-visible");
        }
      },
      onEnterBack: () => {
        if (!isProgrammaticNavigation) {
          setState(stateName);
        }
        setActiveNav(chapter.dataset.navGroup);
        if (stateName === "proposalEcho") {
          copy?.classList.remove("is-visible");
        }
      },
      onUpdate: (self) => {
        if (activeState === stateName) activeProgress = self.progress;
      },
    });

    if (stateName !== "proposalEcho") {
      ScrollTrigger.create({
        trigger: chapter,
        start: "top 72%",
        end: "bottom 28%",
        toggleClass: { targets: copy, className: "is-visible" },
      });
    }
  });

  ScrollTrigger.create({
    trigger: document.body,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
      if (progressDot) {
        progressDot.style.transform = `translate(-50%, ${self.progress * 9.5}rem)`;
      }
    },
  });
}

function setupAnchoredNavigation() {
  let isSnapping = false;
  let touchStartY = 0;

  function snapTo(direction) {
    if (isSnapping || Math.abs(direction) < 1) return;

    const currentIndex = getNearestChapterIndex();
    const nextIndex = clamp(currentIndex + Math.sign(direction), 0, chapters.length - 1);
    if (nextIndex === currentIndex) return;

    const endY = chapters[nextIndex].offsetTop;

    isSnapping = true;
    isProgrammaticNavigation = true;
    setState(chapters[nextIndex].dataset.state);
    setActiveNav(chapters[nextIndex].dataset.navGroup);
    jumpToScroll(endY);

    window.setTimeout(() => {
      isSnapping = false;
      isProgrammaticNavigation = false;
    }, 140);
  }

  window.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) < 8) return;
      event.preventDefault();
      snapTo(event.deltaY);
    },
    { passive: false }
  );

  window.addEventListener(
    "touchstart",
    (event) => {
      touchStartY = event.touches[0]?.clientY || 0;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchend",
    (event) => {
      const touchEndY = event.changedTouches[0]?.clientY || 0;
      const delta = touchStartY - touchEndY;
      if (Math.abs(delta) > 32) snapTo(delta);
    },
    { passive: true }
  );

  window.addEventListener("keydown", (event) => {
    const nextKeys = ["ArrowDown", "PageDown", " "];
    const previousKeys = ["ArrowUp", "PageUp"];

    if (nextKeys.includes(event.key)) {
      event.preventDefault();
      snapTo(1);
    }

    if (previousKeys.includes(event.key)) {
      event.preventDefault();
      snapTo(-1);
    }
  });

}

window.addEventListener("resize", resize);
window.addEventListener("pointermove", handlePointerMove, { passive: true });
window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
window.addEventListener("beforeunload", () => {
  jumpToScroll(0);
});
window.addEventListener("pageshow", () => {
  resetScrollToStart({ immediate: true });
  window.setTimeout(() => resetScrollToStart({ immediate: true }), 80);
});
window.addEventListener("load", () => {
  requestAnimationFrame(() => {
    if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
    }
    resetScrollToStart({ immediate: true });
  });
});
buildSystemDotCloud();
resize();
setupScroll();
setupAnchoredNavigation();
setupMosaicHotspots();
resetScrollToStart({ immediate: true });
requestAnimationFrame(() => resetScrollToStart({ immediate: true }));
window.setTimeout(() => resetScrollToStart({ immediate: true }), 120);
render();
