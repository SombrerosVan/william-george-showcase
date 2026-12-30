import { onHeroProgress } from './hero-webgl.js';

// 1. Sticky Header Glass State
const header = document.getElementById('siteHeader');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// 2. 4-Chapter Hero Story Choreography & Vertical Progress Rail
const act1 = document.getElementById('heroAct1');
const act2 = document.getElementById('heroAct2');
const act3 = document.getElementById('heroAct3');
const act4 = document.getElementById('heroAct4');
const railFill = document.getElementById('railFill');
const railSteps = document.querySelectorAll('.rail-step');

function setActState(el, opacity, yOffset, interactive = false) {
  if (!el) return;
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translateY(${yOffset.toFixed(1)}px)`;
  el.classList.toggle('interactive', interactive && opacity > 0.4);
}

function windowOpacity(p, start, peakIn, peakOut, end) {
  if (p <= start || p >= end) return 0;
  if (p < peakIn) return (p - start) / (peakIn - start);
  if (p > peakOut) return (end - p) / (end - peakOut);
  return 1;
}

onHeroProgress((p) => {
  // Strictly non-overlapping 4-chapter progression across the 10s video
  const a1 = p < 0.14 ? 1 : Math.max(0, 1 - (p - 0.14) / 0.08);
  setActState(act1, a1, -p * 30, false);

  const a2 = windowOpacity(p, 0.24, 0.30, 0.44, 0.50);
  setActState(act2, a2, (0.37 - p) * 28, false);

  const a3 = windowOpacity(p, 0.53, 0.59, 0.71, 0.77);
  setActState(act3, a3, (0.65 - p) * 28, false);

  const a4 = p < 0.80 ? 0 : Math.min(1, (p - 0.80) / 0.10);
  setActState(act4, a4, (1 - a4) * 24, true);

  if (railFill) {
    railFill.style.height = `${(p * 100).toFixed(1)}%`;
  }
  const activeIdx = p < 0.24 ? 0 : p < 0.52 ? 1 : p < 0.78 ? 2 : 3;
  railSteps.forEach((step, i) => {
    step.classList.toggle('active', i === activeIdx);
  });
});

// 3. Discography Filter Pills
const filterPills = document.querySelectorAll('.filter-pill');
const filterableCards = document.querySelectorAll('.featured-card, .album-card');

filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const target = pill.dataset.filter;
    filterPills.forEach((p) => {
      const isMatch = p === pill;
      p.classList.toggle('active', isMatch);
      p.setAttribute('aria-selected', String(isMatch));
    });
    filterableCards.forEach((card) => {
      const match = target === 'all' || card.dataset.category === target;
      card.classList.toggle('hidden', !match);
    });
  });
});

// 4. Live Audio Player (William George's Real Hosted Recordings)
const TRACKS = [
  {
    title: "Tchaikovsky — Lensky's Aria",
    sub: '1996 Metropolitan Opera Auditions',
    src: 'audio/lenskys-aria.mp3',
  },
  {
    title: 'Mozart — Il Mio Tesoro',
    sub: '1996 Metropolitan Opera Auditions',
    src: 'audio/il-mio-tesoro.mp3',
  },
  {
    title: 'William George — Ave Maria (Tango)',
    sub: 'Original Chamber Composition',
    src: 'audio/ave-maria-tango.mp3',
  },
];

const audioEl = document.getElementById('audioEl');
const dockPlayBtn = document.getElementById('dockPlayBtn');
const dockPlayIcon = document.getElementById('dockPlayIcon');
const dockTitle = document.getElementById('dockTitle');
const dockSub = document.getElementById('dockSub');
const dockCurrent = document.getElementById('dockCurrent');
const dockDuration = document.getElementById('dockDuration');
const dockSeek = document.getElementById('dockSeek');
const headerAudioBtn = document.getElementById('headerAudioBtn');
const headerAudioLabel = document.getElementById('headerAudioLabel');
const heroPlayBtn = document.getElementById('heroPlayBtn');
const trackChips = document.querySelectorAll('.track-chip');
const inlineTrackTriggers = document.querySelectorAll('.play-track-trigger');

let currentTrack = 0;
let isAudioPlaying = false;

function formatTime(sec) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function loadTrack(idx, autoPlay = false) {
  currentTrack = idx;
  const track = TRACKS[idx];
  audioEl.src = track.src;
  dockTitle.textContent = track.title;
  dockSub.textContent = track.sub;
  trackChips.forEach((c) => c.classList.toggle('active', Number(c.dataset.track) === idx));
  if (autoPlay) {
    audioEl.play().catch(() => {});
  }
}

function syncPlayState() {
  isAudioPlaying = !audioEl.paused;
  dockPlayIcon.textContent = isAudioPlaying ? '❚❚' : '▶';
  headerAudioBtn.classList.toggle('playing', isAudioPlaying);
  headerAudioLabel.textContent = isAudioPlaying ? 'Pause Audio' : 'Listen: Met Opera';
}

function togglePlay() {
  if (!audioEl.src) loadTrack(0, false);
  if (audioEl.paused) {
    audioEl.play().catch(() => {});
  } else {
    audioEl.pause();
  }
}

dockPlayBtn.addEventListener('click', togglePlay);
headerAudioBtn.addEventListener('click', togglePlay);
if (heroPlayBtn) {
  heroPlayBtn.addEventListener('click', () => {
    if (audioEl.paused) {
      loadTrack(0, true);
    } else {
      audioEl.pause();
    }
  });
}

trackChips.forEach((chip) => {
  chip.addEventListener('click', () => loadTrack(Number(chip.dataset.track), true));
});

inlineTrackTriggers.forEach((btn) => {
  btn.addEventListener('click', () => loadTrack(Number(btn.dataset.track), true));
});

audioEl.addEventListener('play', syncPlayState);
audioEl.addEventListener('pause', syncPlayState);
audioEl.addEventListener('loadedmetadata', () => {
  dockDuration.textContent = formatTime(audioEl.duration);
});
audioEl.addEventListener('timeupdate', () => {
  dockCurrent.textContent = formatTime(audioEl.currentTime);
  if (audioEl.duration) {
    dockSeek.value = String((audioEl.currentTime / audioEl.duration) * 100);
  }
});
audioEl.addEventListener('ended', () => {
  loadTrack((currentTrack + 1) % TRACKS.length, true);
});
dockSeek.addEventListener('input', () => {
  if (audioEl.duration) {
    audioEl.currentTime = (Number(dockSeek.value) / 100) * audioEl.duration;
  }
});

loadTrack(0, false);

// 5. Clean 3D Tilt Tracking on Cards & Portraits (No Cursor Halo/Glare)
document.querySelectorAll('.tilt-3d').forEach((card) => {
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const rx = (0.5 - py) * 8;
    const ry = (px - 0.5) * 8;
    card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(6px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

// 6. 3D Depth Scroll Parallax on Stacked Portraits
const parallaxEls = document.querySelectorAll('[data-parallax]');
window.addEventListener('scroll', () => {
  const vh = window.innerHeight;
  parallaxEls.forEach((el) => {
    const speed = parseFloat(el.dataset.parallax || '0');
    const r = el.getBoundingClientRect();
    const offset = (r.top + r.height * 0.5 - vh * 0.5) * speed;
    if (!el.matches(':hover')) {
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }
  });
}, { passive: true });

// 7. Scroll Reveal Observer (with fast-scroll fallback)
const revealEls = Array.from(document.querySelectorAll('.reveal'));
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.02 }
);
revealEls.forEach((el) => revealObserver.observe(el));

window.addEventListener('scroll', () => {
  const vh = window.innerHeight;
  for (const el of revealEls) {
    if (!el.classList.contains('visible') && el.getBoundingClientRect().top < vh * 0.98) {
      el.classList.add('visible');
      revealObserver.unobserve(el);
    }
  }
}, { passive: true });

// 9. Interactive Contact Form
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('senderName').value.trim();
  const email = document.getElementById('senderEmail').value.trim();
  const interest = document.getElementById('inquiryType').value;
  const message = document.getElementById('senderMessage').value.trim();

  const subject = encodeURIComponent(`[Website Inquiry] ${interest} — ${name}`);
  const body = encodeURIComponent(`From: ${name} (${email})\nInterest: ${interest}\n\n${message}`);
  window.location.href = `mailto:willgeorgemusic13@gmail.com?subject=${subject}&body=${body}`;
  formStatus.textContent = 'Opening your email client addressed to willgeorgemusic13@gmail.com — thank you!';
});
