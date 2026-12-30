// Ultra-Crisp High-Res Opening Frame + Smooth 60fps Scroll-Scrubbed WebP Frame Engine
// 1. Shows the razor-sharp high-res `images/hero-end-opera.jpg` at scroll=0 so the landing view is crystal clear.
// 2. Waits until page images finish loading before streaming the 180 WebP frames in throttled batches,
//    preventing any network congestion on portraits/album covers below the fold.
// 3. Preserves subtle 3D stage perspective tilt & floating golden dust motes.

const canvas = document.getElementById('heroWebGL');
const ctx = canvas.getContext('2d', { alpha: false });
const particleCanvas = document.getElementById('heroParticles');
const pCtx = particleCanvas.getContext('2d');
const hero3dPlane = document.getElementById('hero3dPlane');
const stageSection = document.getElementById('top');

let scrollTarget = 0;
let scrollSmooth = 0;
let mouseX = 0;
let mouseY = 0;
let mouseSmoothX = 0;
let mouseSmoothY = 0;

let totalFrames = 0;
let frames = [];
let loadedMask = [];

// Razor-sharp high-res opening still (displayed at scroll ~0%)
const crispHeroStill = new Image();
crispHeroStill.decoding = 'sync';
crispHeroStill.src = 'images/hero-end-opera.jpg';

function pad4(n) {
  return String(n).padStart(4, '0');
}

function loadFramePromise(index) {
  return new Promise((resolve) => {
    if (frames[index]) {
      resolve();
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedMask[index] = true;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = `frames/frame_${pad4(index + 1)}.webp`;
    frames[index] = img;
  });
}

async function initFrameSequence() {
  try {
    const res = await fetch('frames/manifest.json');
    if (!res.ok) throw new Error('No frame manifest');
    const data = await res.json();
    totalFrames = data.count || 0;
    if (totalFrames <= 0) return;

    frames = new Array(totalFrames);
    loadedMask = new Array(totalFrames).fill(false);

    // Build priority order: stride of 6 first, then fill in the rest
    const queue = [];
    for (let i = 0; i < totalFrames; i += 6) queue.push(i);
    for (let i = 0; i < totalFrames; i++) {
      if (i % 6 !== 0) queue.push(i);
    }

    // Throttled worker pool (max 3 concurrent) so portraits & album covers never starve!
    let ptr = 0;
    async function worker() {
      while (ptr < queue.length) {
        const idx = queue[ptr++];
        await loadFramePromise(idx);
      }
    }
    await Promise.all([worker(), worker(), worker()]);
  } catch (err) {
    console.warn('Frame sequence unavailable:', err);
  }
}

// Wait for primary page images to finish loading first, then stream WebP frames cleanly
if (document.readyState === 'complete') {
  setTimeout(initFrameSequence, 120);
} else {
  window.addEventListener('load', () => setTimeout(initFrameSequence, 120), { once: true });
}

function findLocalLoaded(targetIdx) {
  if (loadedMask[targetIdx]) return targetIdx;
  const maxRadius = 20;
  for (let offset = 1; offset <= maxRadius; offset++) {
    if (targetIdx - offset >= 0 && loadedMask[targetIdx - offset]) return targetIdx - offset;
    if (targetIdx + offset < totalFrames && loadedMask[targetIdx + offset]) return targetIdx + offset;
  }
  return -1;
}

function drawCoverImage(img, alpha = 1) {
  if (!ctx || !img || !img.naturalWidth) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const cw = canvas.width;
  const ch = canvas.height;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  const scale = Math.max(cw / iw, ch / ih) * 1.016;
  const dw = iw * scale;
  const dh = ih * scale;

  const panX = -mouseSmoothX * (dw - cw) * 0.35;
  const panY = -mouseSmoothY * (dh - ch) * 0.35;
  const dx = (cw - dw) * 0.5 + panX;
  const dy = (ch - dh) * 0.5 + panY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

// Floating 3D Golden Stage Dust Particles
const particles = Array.from({ length: 34 }, () => ({
  x: Math.random(),
  y: Math.random(),
  z: 0.3 + Math.random() * 0.9,
  r: 0.7 + Math.random() * 1.8,
  vx: (Math.random() - 0.5) * 0.00014,
  vy: -0.00011 - Math.random() * 0.0002,
  alpha: 0.1 + Math.random() * 0.32,
}));

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  particleCanvas.width = Math.floor(w * dpr);
  particleCanvas.height = Math.floor(h * dpr);
}
window.addEventListener('resize', resize);
resize();

function updateScrollTarget() {
  const rect = stageSection.getBoundingClientRect();
  const maxScroll = Math.max(stageSection.offsetHeight - window.innerHeight, 1);
  const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);
  scrollTarget = scrolled / maxScroll;
}

window.addEventListener('scroll', updateScrollTarget, { passive: true });
window.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
}, { passive: true });

updateScrollTarget();

const progressListeners = new Set();
export function onHeroProgress(fn) {
  progressListeners.add(fn);
}

function render(now) {
  const t = now * 0.001;
  scrollSmooth += (scrollTarget - scrollSmooth) * 0.15;
  mouseSmoothX += (mouseX - mouseSmoothX) * 0.055;
  mouseSmoothY += (mouseY - mouseSmoothY) * 0.055;

  if (hero3dPlane) {
    const rotY = mouseSmoothX * 1.6;
    const rotX = -mouseSmoothY * 1.2;
    const scale3d = 1.018 + Math.sin(scrollSmooth * Math.PI) * 0.014;
    hero3dPlane.style.transform = `perspective(1600px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale3d.toFixed(4)})`;
  }

  for (const fn of progressListeners) {
    fn(scrollSmooth);
  }

  // At scroll 0%..2.5%, render the razor-sharp high-res opening still; blend seamlessly into video frames
  const stillReady = crispHeroStill.complete && crispHeroStill.naturalWidth > 0;
  let videoFrame = null;
  if (totalFrames > 0) {
    const targetIdx = Math.min(totalFrames - 1, Math.max(0, Math.round(scrollSmooth * (totalFrames - 1))));
    const drawIdx = findLocalLoaded(targetIdx);
    if (drawIdx >= 0) videoFrame = frames[drawIdx];
  }

  if (scrollSmooth < 0.015 && stillReady) {
    drawCoverImage(crispHeroStill, 1);
  } else if (scrollSmooth < 0.05 && stillReady && videoFrame) {
    drawCoverImage(videoFrame, 1);
    const fadeOut = 1 - (scrollSmooth - 0.015) / 0.035;
    drawCoverImage(crispHeroStill, Math.max(0, Math.min(1, fadeOut)));
  } else if (videoFrame) {
    drawCoverImage(videoFrame, 1);
  } else if (stillReady) {
    drawCoverImage(crispHeroStill, 1);
  }

  // Ambient 3D golden stage dust motes
  if (pCtx) {
    const w = particleCanvas.width;
    const h = particleCanvas.height;
    pCtx.clearRect(0, 0, w, h);
    const boost = 0.65 + Math.sin(scrollSmooth * Math.PI) * 0.5;

    for (const pt of particles) {
      pt.x += pt.vx;
      pt.y += pt.vy - (scrollTarget - scrollSmooth) * 0.025 * pt.z;
      if (pt.y < -0.02) pt.y = 1.02;
      if (pt.y > 1.02) pt.y = -0.02;
      if (pt.x < -0.02) pt.x = 1.02;
      if (pt.x > 1.02) pt.x = -0.02;

      const px = (pt.x + mouseSmoothX * 0.016 * pt.z) * w;
      const py = (pt.y + mouseSmoothY * 0.016 * pt.z) * h;
      const radius = pt.r * (window.devicePixelRatio || 1) * pt.z;
      const a = pt.alpha * boost * (0.65 + 0.35 * Math.sin(t * 1.2 + pt.x * 10.0));

      const grad = pCtx.createRadialGradient(px, py, 0, px, py, radius * 2.5);
      grad.addColorStop(0, `rgba(245, 214, 148, ${a})`);
      grad.addColorStop(1, 'rgba(245, 214, 148, 0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(px, py, radius * 2.5, 0, Math.PI * 2);
      pCtx.fill();
    }
  }

  requestAnimationFrame(render);
}

requestAnimationFrame(render);
