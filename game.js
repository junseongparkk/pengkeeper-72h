(function () {'use strict';const COURSE_URL = 'https://www.kmooc.kr/view/course/detail/19994';const DIFF_KEY = 'gatekeeper_difficulty_v3';const DIFFS = {easy:   { id: 'easy',   name: '쉬움',   desc: '예고 넉넉 · 패링 창 0.38초 · PERFECT ±0.11초 · 하트 6 (+1구역 +1) · 피해 0.5칸', parryWindow: 0.38, perfectWin: 0.11, lateGrace: 0.19, parryCd: 0.55, chainCd: 0.22, maxHp: 6, hitLoss: 0.5, invuln: 0.85, teleMul: 1.35, gapMul: 1.7, staggerMul: 1.3, recoverMul: 1.35, speedMul: 0.85, dangerMul: 0.85 },normal: { id: 'normal', name: '보통',   desc: '초견 클리어 가능 · 패링 창 0.30초 · PERFECT ±0.08초 · 하트 5 (+1구역 +1) · 피해 1칸', parryWindow: 0.30, perfectWin: 0.08, lateGrace: 0.15, parryCd: 0.75, chainCd: 0.28, maxHp: 5, hitLoss: 1, invuln: 0.55, teleMul: 1.0, gapMul: 1.0, staggerMul: 1.0, recoverMul: 1.0, speedMul: 1.0, dangerMul: 1.0 },hard:   { id: 'hard',   name: '어려움', desc: '타이트한 패링 창 0.21초 · PERFECT ±0.05초 · 하트 4 (+1구역 +1) · 피해 1.5칸', parryWindow: 0.21, perfectWin: 0.05, lateGrace: 0.09, parryCd: 0.9, chainCd: 0.32, maxHp: 4, hitLoss: 1.5, invuln: 0.4, teleMul: 0.85, gapMul: 0.7, staggerMul: 0.8, recoverMul: 0.8, speedMul: 1.12, dangerMul: 1.08 }};let currentDifficulty = 'normal';try { const dv = localStorage.getItem(DIFF_KEY); if (dv && DIFFS[dv]) currentDifficulty = dv; } catch (e) {}const diff = () => DIFFS[currentDifficulty] || DIFFS.normal;const pWin = () => diff().parryWindow;const pPerfect = () => diff().perfectWin;const pLate = () => diff().lateGrace;const tw = (d) => d * diff().teleMul;const TEMPO = 1.25;const tt = (s) => s * TEMPO;const Z1_BONUS_HP = 1;const maxHpForZone = (zone) => (diff().maxHp + (zone === 1 ? Z1_BONUS_HP : 0));const MAX_TIME = 240;const WORLD_TIME_PER_SEC = 18 * 60; 
const $ = (id) => document.getElementById(id);const clamp = (v, a, b) => Math.max(a, Math.min(b, v));const lerp = (a, b, t) => a + (b - a) * t;const rand = (a, b) => a + Math.random() * (b - a);const nowSec = () => performance.now() / 1000;const KEY_PRESET_KEY = 'gatekeeper_key_preset';const KEY_PRESETS = {hollow: {id: 'hollow', name: '기본형 (V·X)',move: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],guard: ['KeyV'], attack: ['KeyX'],guardLabel: 'V', attackLabel: 'X', moveLabel: '방향키 ↑↓←→'
},standard: {id: 'standard', name: '표준형 (K·J)',move: ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],guard: ['KeyK', 'KeyL', 'KeyF'], attack: ['KeyJ', 'KeyZ'],guardLabel: 'K / L / F', attackLabel: 'J / Z', moveLabel: 'WASD + 방향키'
}};let currentKeyPreset = 'hollow';try { const v = localStorage.getItem(KEY_PRESET_KEY); if (v && KEY_PRESETS[v]) currentKeyPreset = v; } catch (e) {}const keyPreset = () => KEY_PRESETS[currentKeyPreset] || KEY_PRESETS.hollow;function fmtKeys(text) {const k = keyPreset();return String(text || '')
.replace(/\{guard\}/g, k.guardLabel).replace(/\{attack\}/g, k.attackLabel)
.replace(/\{move\}/g, k.moveLabel);}let soundOn = true;try { const sv = localStorage.getItem('gatekeeper_sound'); if (sv === '0') soundOn = false; } catch (e) {}let touchUIOn = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);try { const tv = localStorage.getItem('gatekeeper_touchui'); if (tv !== null) touchUIOn = tv === '1'; } catch (e) {}const S = {mode: 'title', phase: 'title', zone: 0, time: 0, realTime: 0,running: false, timerRunning: false, elapsed: 0,hp: 5, maxHp: 5, hits: 0, parrySuccess: 0, combo: 0, bestCombo: 0, perfectCount: 0, goodCount: 0, missCount: 0, lastJudge: null, lastJudgeAt: -99,blocks: 0, breakHitsTotal: 0, paused: false, chainInfo: null, z2Checkpoint: null,auditCorrect: 0, auditIndex: 0, retries: 0,hitstop: 0, slowmo: 0, shake: 0, screenFlash: 0, fovKick: 0, channelFxAt: 0,player: { x: 0, z: 5.5, yaw: Math.PI, vx: 0, vz: 0, kx: 0, kz: 0 },guardStart: -99, guardReadyAt: 0, guardAnim: 0, parryUsed: true,attackUntil: 0, attackCd: 0, pendingHit: null, swingDir: 1, swingCount: 0, brief: null, puzzle: null, puzzleSolved: 0, invulnUntil: 0,modal: null, modalToken: 0,safeHintCd: 0, safeHintUntil: 0, safeBubbleText: '',keysDown: {}, touchMove: { x: 0, y: 0 }, touchMoveActive: false,colliders: [], gateCollider: null, gateOpen: false, bounds: null,telegraphs: [], schedules: [], fx: [], threats: [], guardian: null, boss: null,zone1: null, zone2: null, zone3: null,stepsActive: 0, lastGrade: null, best: null, isNewBest: false,titleTime: 0, titleExit: null, titleCamOverride: null, ready: false, tut: null, walkPhase: 0, moving: false, camOverride: null, walkIn: null, walkCamBlend: 0
};try { const b = JSON.parse(localStorage.getItem('gatekeeper_best_v1') || 'null'); if (b && typeof b.score === 'number') S.best = b; } catch (e) {}let AC = null;function audioCtx() {if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }return AC;}function tone(freq, dur, type, gain, slideTo, delay) {if (!soundOn) return;const ac = audioCtx(); if (!ac) return;const t0 = ac.currentTime + (delay || 0);const osc = ac.createOscillator(), g = ac.createGain();osc.type = type || 'sine';osc.frequency.setValueAtTime(Math.max(30, freq), t0);if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);g.gain.setValueAtTime(0.0001, t0);g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.12), t0 + 0.012);g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);osc.connect(g); g.connect(ac.destination);osc.start(t0); osc.stop(t0 + dur + 0.03);}function noiseHit(dur, gain, filterFreq) {if (!soundOn) return;const ac = audioCtx(); if (!ac) return;const n = Math.max(1, Math.floor(ac.sampleRate * dur));const buf = ac.createBuffer(1, n, ac.sampleRate);const data = buf.getChannelData(0);for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);const src = ac.createBufferSource(); src.buffer = buf;const bq = ac.createBiquadFilter(); bq.type = 'bandpass'; bq.frequency.value = filterFreq || 900; bq.Q.value = 0.8;const g = ac.createGain(); g.gain.value = gain || 0.15;src.connect(bq); bq.connect(g); g.connect(ac.destination); src.start();}let waddleFlip = 0;function sfx(name) {if (!soundOn) return;switch (name) {case 'guard': tone(720, 0.09, 'triangle', 0.1, 520); noiseHit(0.05, 0.04, 1600); break;case 'parry': tone(1180, 0.09, 'triangle', 0.13, 1680); tone(1720, 0.16, 'sine', 0.09, 1320, 0.025); noiseHit(0.08, 0.1, 2400); break;case 'deny': tone(190, 0.12, 'square', 0.055, 130); break;case 'swing': noiseHit(0.1, 0.09, 520); tone(360, 0.12, 'triangle', 0.06, 170); break;case 'hit': noiseHit(0.13, 0.16, 520); tone(140, 0.24, 'sawtooth', 0.12, 70); break;case 'hurt': tone(210, 0.26, 'sawtooth', 0.13, 76); noiseHit(0.15, 0.12, 420); break;case 'tele': tone(470, 0.08, 'sine', 0.055, 560); break;case 'stun': tone(560, 0.2, 'triangle', 0.11, 880); tone(880, 0.22, 'sine', 0.07, 1180, 0.06); break;case 'unlock': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, f * 1.04, i * 0.1)); noiseHit(0.3, 0.08, 1200); break;case 'bossdie': [392, 330, 262, 523, 784].forEach((f, i) => tone(f, 0.38, 'sawtooth', 0.09, f * 0.96, i * 0.11)); noiseHit(0.4, 0.14, 280); break;case 'fairy': tone(880, 0.09, 'sine', 0.07, 1175); tone(1320, 0.14, 'sine', 0.05, 1560, 0.07); break;case 'dash': noiseHit(0.14, 0.1, 1500); tone(540, 0.14, 'triangle', 0.05, 240); break;case 'roar': tone(120, 0.7, 'sawtooth', 0.14, 58); tone(86, 0.8, 'square', 0.07, 46, 0.06); noiseHit(0.5, 0.12, 220); break;case 'red': tone(520, 0.18, 'triangle', 0.09, 340); break;case 'blue': tone(740, 0.09, 'square', 0.055); tone(660, 0.12, 'square', 0.05, 590, 0.085); break;case 'green': tone(330, 0.2, 'sine', 0.1, 460); break;case 'gold': tone(980, 0.12, 'sine', 0.09, 1240); tone(1340, 0.24, 'triangle', 0.07, 1560, 0.07); break;case 'step': tone(620, 0.07, 'triangle', 0.05, 700); break;case 'block': tone(196, 0.09, 'square', 0.075, 138); tone(1320, 0.22, 'triangle', 0.1, 880); tone(2140, 0.3, 'sine', 0.05, 1680, 0.012); noiseHit(0.08, 0.12, 2800); break;case 'break': tone(880, 0.1, 'square', 0.085, 420); noiseHit(0.15, 0.16, 1400); tone(300, 0.22, 'sawtooth', 0.085, 150, 0.01); break;case 'whoosh': noiseHit(0.16, 0.035, 950); tone(460, 0.14, 'sine', 0.03, 280); break;case 'tick1': tone(880, 0.035, 'sine', 0.03, 880); break;case 'tick2': tone(1108.7, 0.035, 'sine', 0.035, 1108.7); break;case 'tick3': tone(1318.5, 0.04, 'sine', 0.04, 1318.5); break;case 'beat': tone(1568, 0.05, 'triangle', 0.045, 1568); noiseHit(0.03, 0.026, 4200); break;case 'perfect': tone(1568, 0.2, 'sine', 0.1, 1568); tone(2093, 0.28, 'sine', 0.065, 2093, 0.012); tone(1046.5, 0.14, 'triangle', 0.05, 1046.5); noiseHit(0.045, 0.065, 3800); break;case 'good': tone(987.8, 0.1, 'triangle', 0.1, 1180); noiseHit(0.055, 0.05, 2200); break;case 'miss': tone(168, 0.2, 'sawtooth', 0.08, 92); noiseHit(0.12, 0.07, 300); break;case 'chirp': tone(820, 0.055, 'triangle', 0.085, 1120); tone(1120, 0.085, 'triangle', 0.075, 1480, 0.062); break;case 'waddle': { waddleFlip = waddleFlip ? 0 : 1; if (waddleFlip) tone(310, 0.048, 'triangle', 0.055, 205); else tone(262, 0.052, 'triangle', 0.05, 176); noiseHit(0.028, 0.02, 1150); } break;case 'doorSlide': { if (!soundOn) return; const ac = audioCtx(); if (!ac) return; const t0 = ac.currentTime; const n = Math.max(1, Math.floor(ac.sampleRate * 0.78)); const buf = ac.createBuffer(1, n, ac.sampleRate); const dd = buf.getChannelData(0); for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 0.6); const src = ac.createBufferSource(); src.buffer = buf; const bq = ac.createBiquadFilter(); bq.type = 'bandpass'; bq.Q.value = 1.2; bq.frequency.setValueAtTime(230, t0); bq.frequency.exponentialRampToValueAtTime(430, t0 + 0.30); bq.frequency.exponentialRampToValueAtTime(170, t0 + 0.74); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.065, t0 + 0.10); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.76); src.connect(bq); bq.connect(g); g.connect(ac.destination); src.start(t0); src.stop(t0 + 0.8); tone(165, 0.70, 'sine', 0.03, 215); tone(330, 0.58, 'triangle', 0.016, 280); } break;default: tone(520, 0.08, 'sine', 0.05);}}const bgm = { zone1: null, dungeon: null, active: 'none', volumes: { zone1: 0, dungeon: 0 }, unlocked: false, blocked: false, gestureArmed: false, badgeShown: false };
let bgmBadgeTimer = 0;
function initBgm() {
  if (!bgm.zone1) {
    bgm.zone1 = $('bgmZone1') || new Audio('bgm-zone1.mp3');
    bgm.dungeon = $('bgmDungeon') || new Audio('bgm-dungeon.mp3');
    [bgm.zone1, bgm.dungeon].forEach((a) => { a.loop = true; a.preload = 'auto'; a.volume = 0; });
    bgm.zone1.addEventListener('playing', () => { if (bgm.active === 'zone1') { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); } });
    bgm.dungeon.addEventListener('playing', () => { if (bgm.active === 'dungeon') { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); } });
  }
}
function refreshBgmBadge() {
  const el = $('bgmBadge'); if (!el) return;
  const onTitle = S.mode === 'title' && !document.body.classList.contains('started');
  if (!onTitle || !soundOn) { el.classList.add('hidden'); return; }
  if (bgm.blocked && !bgm.unlocked) {
    bgm.badgeShown = true;
    el.classList.remove('hidden', 'on'); el.classList.add('blocked');
    el.textContent = '🔇 터치하면 BGM 켜짐';
  } else if (bgm.unlocked) {
    if (bgm.badgeShown) {
      el.classList.remove('hidden', 'blocked'); el.classList.add('on');
      el.textContent = '🔊 BGM ON';
      clearTimeout(bgmBadgeTimer);
      bgmBadgeTimer = setTimeout(() => { if (S.mode === 'title') el.classList.add('hidden'); }, 2600);
    } else el.classList.add('hidden');
  } else el.classList.add('hidden');
}
function markBgmBlocked() {
  if (bgm.unlocked) return;
  bgm.blocked = true;
  refreshBgmBadge();
  armBgmUnlock();
}
function armBgmUnlock() {
  if (bgm.gestureArmed) return;
  bgm.gestureArmed = true;
  const onGesture = () => {
    document.removeEventListener('pointerdown', onGesture, true);
    document.removeEventListener('keydown', onGesture, true);
    document.removeEventListener('touchstart', onGesture, true);
    bgm.gestureArmed = false;
    if (!soundOn) { bgm.blocked = false; refreshBgmBadge(); return; }
    if (S.mode === 'title') {
      initBgm();
      bgm.blocked = false;
      bgm.active = 'zone1';
      if (bgm.zone1.paused) { try { const p = bgm.zone1.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
      if (!bgm.zone1.paused) { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); }
      else { bgm.blocked = true; refreshBgmBadge(); armBgmUnlock(); }
    }
  };
  document.addEventListener('pointerdown', onGesture, true);
  document.addEventListener('keydown', onGesture, true);
  document.addEventListener('touchstart', onGesture, { capture: true, passive: true });
}
function tryStartTitleBgm() {
  initBgm();
  if (!soundOn) { refreshBgmBadge(); return; }
  bgm.active = 'zone1';
  if (!bgm.zone1.paused) { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); return; }
  bgm.zone1.volume = Math.max(bgm.zone1.volume, 0.001);
  let p = null;
  try { p = bgm.zone1.play(); } catch (e) { markBgmBlocked(); return; }
  if (p && p.then) {
    p.then(() => { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); })
     .catch(() => { markBgmBlocked(); });
  } else { bgm.unlocked = true; refreshBgmBadge(); }
  armBgmUnlock();
}
function switchBgm(name) {
  initBgm(); bgm.active = name || 'none';
  if (!soundOn) return;
  const a = name === 'zone1' ? bgm.zone1 : name === 'dungeon' ? bgm.dungeon : null;
  if (a && a.paused) {
    let p = null;
    try { p = a.play(); } catch (e) { return; }
    if (p && p.then) p.then(() => { bgm.unlocked = true; bgm.blocked = false; refreshBgmBadge(); }).catch(() => { markBgmBlocked(); });
  }
}
function updateBgm(dt) {
  if (!bgm.zone1) return;
  const targets = { zone1: bgm.active === 'zone1' ? (soundOn ? 0.42 : 0) : 0, dungeon: bgm.active === 'dungeon' ? (soundOn ? 0.36 : 0) : 0 };
  ['zone1', 'dungeon'].forEach((k) => {
    bgm.volumes[k] = lerp(bgm.volumes[k], targets[k], 1 - Math.exp(-1.6 * dt));
    try { bgm[k].volume = clamp(bgm.volumes[k], 0, 1); } catch (e) {}
    if (bgm.volumes[k] < 0.004 && targets[k] === 0 && !bgm[k].paused) { try { bgm[k].pause(); } catch (e) {} }
  });
  if (soundOn && bgm.active !== 'none' && bgm.unlocked) {
    const a = bgm.active === 'zone1' ? bgm.zone1 : bgm.dungeon;
    if (a && a.paused) { let p = null; try { p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  }
}
const canvas = $('game');let LOW_GPU = false;try {const probeCanvas = document.createElement('canvas');const probe = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl') || probeCanvas.getContext('experimental-webgl');if (probe) {const dbg = probe.getExtension('WEBGL_debug_renderer_info');const gpuName = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';LOW_GPU = /swiftshader|llvmpipe|software/i.test(gpuName);const lose = probe.getExtension('WEBGL_lose_context');if (lose) lose.loseContext();}} catch (e) {}const FORCE_HQ = /[?&]hq=1\b/.test(location.search);if (FORCE_HQ) LOW_GPU = false;const RENDER_SCALE = LOW_GPU ? 0.75 : 1;let renderer;let glLost = false;try {renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW_GPU, alpha: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false });} catch (err1) {try {const glCtx = canvas.getContext('webgl', { antialias: false, failIfMajorPerformanceCaveat: false }) || canvas.getContext('experimental-webgl', { antialias: false, failIfMajorPerformanceCaveat: false });if (!glCtx) throw err1;renderer = new THREE.WebGLRenderer({ canvas, context: glCtx, antialias: false });} catch (err2) {const detail = (err2 && err2.message) ? err2.message : 'WebGL unavailable';document.getElementById('titleScreen').innerHTML = '<div class="titlePanel"><h1 class="titleLogo"><span class="ko">펭키퍼: 72시간</span></h1><p class="titleSub">이 브라우저에서는 WebGL을 사용할 수 없습니다.<br><small style="opacity:.75">' + String(detail).slice(0, 120) + '</small></p></div>';throw err2;}}renderer.setPixelRatio(LOW_GPU ? 1 : Math.min(window.devicePixelRatio || 1, 2));renderer.setSize(Math.round(window.innerWidth * RENDER_SCALE), Math.round(window.innerHeight * RENDER_SCALE), false);renderer.shadowMap.enabled = !LOW_GPU;renderer.shadowMap.type = THREE.PCFSoftShadowMap;renderer.outputEncoding = THREE.sRGBEncoding;renderer.toneMapping = LOW_GPU ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;renderer.toneMappingExposure = 1.08;const scene = new THREE.Scene();scene.background = new THREE.Color(0x050914);scene.fog = new THREE.FogExp2(0x061020, 0.011);const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 320);camera.position.set(0, 11, 12);const hemiLight = new THREE.HemisphereLight(0x8fc8ff, 0x0a1020, 0.72);scene.add(hemiLight);const dirLight = new THREE.DirectionalLight(0xd5eaff, 0.95);dirLight.position.set(9, 22, 11);dirLight.castShadow = true;dirLight.shadow.mapSize.set(1024, 1024);dirLight.shadow.camera.left = -16; dirLight.shadow.camera.right = 16;dirLight.shadow.camera.top = 16; dirLight.shadow.camera.bottom = -16;dirLight.shadow.camera.near = 1; dirLight.shadow.camera.far = 60;dirLight.shadow.bias = -0.0008;scene.add(dirLight);const camTarget = new THREE.Vector3(0, 1, 0);const camPos = new THREE.Vector3(0, 10.5, 10);const ATMO = {0: { bg: 0x050914, fog: 0x061020, fd: 0.0110, hs: 0x8fc8ff, hg: 0x0a1020, hi: 0.72, dc: 0xd5eaff, di: 0.95, ex: 1.08, wash: 'rgba(101,231,255,.5)' },1: { bg: 0x061226, fog: 0x0c2046, fd: 0.0086, hs: 0x86ccff, hg: 0x081a30, hi: 0.92, dc: 0xd8ecff, di: 1.06, ex: 1.05, wash: 'rgba(70,170,255,.55)' },2: { bg: 0x0d0824, fog: 0x1f1446, fd: 0.0102, hs: 0x86eee2, hg: 0x1e1038, hi: 0.86, dc: 0xd4efff, di: 0.90, ex: 1.10, wash: 'rgba(176,110,255,.58)' },3: { bg: 0x1a0b06, fog: 0x34160a, fd: 0.0116, hs: 0xffb377, hg: 0x200d06, hi: 0.88, dc: 0xffd0a0, di: 1.12, ex: 1.16, wash: 'rgba(255,150,60,.58)' }};Object.keys(ATMO).forEach((k) => { const a = ATMO[k]; a.cBg = new THREE.Color(a.bg); a.cFog = new THREE.Color(a.fog); a.cHs = new THREE.Color(a.hs); a.cHg = new THREE.Color(a.hg); a.cDc = new THREE.Color(a.dc); });const atmo = { zone: 0, bg: new THREE.Color(0x050914), fog: new THREE.Color(0x061020), hs: new THREE.Color(0x8fc8ff), hg: new THREE.Color(0x0a1020), dc: new THREE.Color(0xd5eaff), fd: 0.011, hi: 0.72, di: 0.95, ex: 1.08 };let atmoTarget = ATMO[0];function applyZoneAtmosphere(zone, instant) {atmo.zone = zone; atmoTarget = ATMO[zone] || ATMO[0];if (instant) {atmo.bg.copy(atmoTarget.cBg); atmo.fog.copy(atmoTarget.cFog); atmo.hs.copy(atmoTarget.cHs); atmo.hg.copy(atmoTarget.cHg); atmo.dc.copy(atmoTarget.cDc);atmo.fd = atmoTarget.fd; atmo.hi = atmoTarget.hi; atmo.di = atmoTarget.di; atmo.ex = atmoTarget.ex;scene.background.copy(atmo.bg); scene.fog.color.copy(atmo.fog); scene.fog.density = atmo.fd;hemiLight.color.copy(atmo.hs); hemiLight.groundColor.copy(atmo.hg); hemiLight.intensity = atmo.hi;dirLight.color.copy(atmo.dc); dirLight.intensity = atmo.di; renderer.toneMappingExposure = atmo.ex;}if (zone > 0) {const wash = $('zoneWash');if (wash) { wash.style.setProperty('--zw', atmoTarget.wash); wash.classList.remove('play'); void wash.offsetWidth; wash.classList.add('play'); }}}function updateAtmosphere(dt) {const k = 1 - Math.exp(-2.4 * dt);atmo.bg.lerp(atmoTarget.cBg, k); atmo.fog.lerp(atmoTarget.cFog, k); atmo.hs.lerp(atmoTarget.cHs, k); atmo.hg.lerp(atmoTarget.cHg, k); atmo.dc.lerp(atmoTarget.cDc, k);atmo.fd = lerp(atmo.fd, atmoTarget.fd, k); atmo.hi = lerp(atmo.hi, atmoTarget.hi, k); atmo.di = lerp(atmo.di, atmoTarget.di, k); atmo.ex = lerp(atmo.ex, atmoTarget.ex, k);scene.background.copy(atmo.bg); scene.fog.color.copy(atmo.fog); scene.fog.density = atmo.fd;hemiLight.color.copy(atmo.hs); hemiLight.groundColor.copy(atmo.hg); hemiLight.intensity = atmo.hi;dirLight.color.copy(atmo.dc); dirLight.intensity = atmo.di; renderer.toneMappingExposure = atmo.ex;}function canvasTex(w, h, draw) {const c = document.createElement('canvas'); c.width = w; c.height = h;const ctx = c.getContext('2d'); draw(ctx, w, h);const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;return t;}function makeFloorTexture(base, line, accent) {return canvasTex(512, 512, (ctx, w, h) => {const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, base); g.addColorStop(1, '#050a14');ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);ctx.strokeStyle = line; ctx.lineWidth = 2;for (let i = 0; i <= 8; i++) {const p = i * 64;ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();}ctx.fillStyle = accent; ctx.globalAlpha = 0.06;for (let i = 0; i < 110; i++) ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 20 + 2, 2);ctx.globalAlpha = 1;});}const floorTex1 = makeFloorTexture('#10203a', 'rgba(95,175,255,.13)', '#7fdcff'); floorTex1.wrapS = floorTex1.wrapT = THREE.RepeatWrapping; floorTex1.repeat.set(11, 8);const floorTex2 = makeFloorTexture('#13243a', 'rgba(115,195,255,.12)', '#8ef0e0'); floorTex2.wrapS = floorTex2.wrapT = THREE.RepeatWrapping; floorTex2.repeat.set(9, 5);const floorTex3 = makeFloorTexture('#151c2a', 'rgba(255,180,110,.11)', '#ffc37a'); floorTex3.wrapS = floorTex3.wrapT = THREE.RepeatWrapping; floorTex3.repeat.set(10, 10);function stdMat(color, opts) {if (LOW_GPU) {const o = opts || {};return new THREE.MeshLambertMaterial({ color, emissive: o.emissive !== undefined ? o.emissive : 0x000000, emissiveIntensity: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1, flatShading: true });}return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.28, flatShading: true }, opts || {}));}function glowMat(color, opacity) {return new THREE.MeshBasicMaterial({ color, transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity, depthWrite: opacity === undefined, side: THREE.DoubleSide, toneMapped: false });}function addBox(parent, w, h, d, x, y, z, mat, opts) {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;if (opts && opts.ry) m.rotation.y = opts.ry;if (opts && opts.rz) m.rotation.z = opts.rz;parent.add(m); return m;}function addCyl(parent, rTop, rBot, h, x, y, z, mat, seg) {const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg || 16), mat);m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;}function addPlane(parent, w, h, x, y, z, mat, rx, ry) {const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry;parent.add(m); return m;}function addGlowSprite(parent, color, size, x, y, z, opacity) {const tex = canvasTex(128, 128, (ctx) => {const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.28, color); g.addColorStop(1, 'rgba(0,0,0,0)');ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);});const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: opacity === undefined ? 0.85 : opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));sp.scale.set(size, size, 1); sp.position.set(x, y, z); parent.add(sp); return sp;}function makeTextSprite(text, opts) {opts = opts || {};const w = opts.w || 512, h = opts.h || 128, fs = opts.fontSize || 48;const tex = canvasTex(w, h, (ctx) => {ctx.clearRect(0, 0, w, h);if (opts.bg !== false) {ctx.fillStyle = opts.bg || 'rgba(5,15,32,.82)';const r = 28; ctx.beginPath(); ctx.roundRect(6, 10, w - 12, h - 20, r); ctx.fill();ctx.strokeStyle = opts.border || 'rgba(101,231,255,.7)'; ctx.lineWidth = 4; ctx.stroke();}ctx.font = `900 ${fs}px "Pretendard","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif`;ctx.textAlign = 'center'; ctx.textBaseline = 'middle';ctx.shadowColor = opts.glow || 'rgba(101,231,255,.55)'; ctx.shadowBlur = 12;ctx.fillStyle = opts.color || '#eaf8ff'; ctx.fillText(text, w / 2, h / 2 + 2);});const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: opts.depthTest !== false, toneMapped: false }));const sc = opts.scale || [4, 1]; sp.scale.set(sc[0], sc[1], 1); return sp;}function makeThreatIcon(key) {const col = key === 'red' ? '#ff4a5d' : key === 'blue' ? '#4f90ff' : '#42dc8f';return canvasTex(256, 256, (ctx) => {ctx.clearRect(0, 0, 256, 256);const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 118); g.addColorStop(0, col + 'bb'); g.addColorStop(1, 'rgba(0,0,0,0)');ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();ctx.strokeStyle = '#ffffff'; ctx.fillStyle = 'rgba(8,18,36,.86)'; ctx.lineWidth = 8;if (key === 'red') {ctx.beginPath(); ctx.roundRect(62, 52, 86, 138, 10); ctx.fill(); ctx.stroke();ctx.strokeStyle = col; ctx.lineWidth = 8;for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(80, 86 + i * 24); ctx.lineTo(128, 86 + i * 24); ctx.stroke(); }ctx.strokeStyle = '#fff'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(162, 144); ctx.lineTo(220, 144); ctx.stroke();ctx.beginPath(); ctx.moveTo(196, 120); ctx.lineTo(222, 144); ctx.lineTo(196, 168); ctx.stroke();} else if (key === 'blue') {ctx.beginPath(); ctx.roundRect(60, 48, 98, 142, 10); ctx.fill(); ctx.stroke();ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(112, 56); ctx.lineTo(92, 96); ctx.lineTo(126, 124); ctx.lineTo(104, 160); ctx.lineTo(132, 188); ctx.stroke();ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(170, 78); ctx.lineTo(218, 78); ctx.lineTo(218, 184); ctx.lineTo(170, 184); ctx.stroke();ctx.fillStyle = col; ctx.fillRect(196, 60, 16, 34);} else {ctx.beginPath(); ctx.roundRect(46, 86, 126, 84, 10); ctx.fill(); ctx.stroke();ctx.fillStyle = col; ctx.beginPath(); ctx.arc(86, 128, 16, 0, Math.PI * 2); ctx.fill();ctx.beginPath(); ctx.arc(86, 168, 30, Math.PI, 0); ctx.fill();ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) ctx.fillRect(128, 108 + i * 16, 48 - i * 8, 7);ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(204, 130, 28, 0, Math.PI * 2); ctx.stroke();ctx.beginPath(); ctx.moveTo(192, 144); ctx.lineTo(216, 158); ctx.stroke(); ctx.beginPath(); ctx.moveTo(220, 142); ctx.lineTo(194, 160); ctx.stroke();}});}const threatIcons = { red: makeThreatIcon('red'), blue: makeThreatIcon('blue'), green: makeThreatIcon('green') };function makeShieldFaceTexture() {return canvasTex(256, 256, (ctx) => {ctx.clearRect(0, 0, 256, 256);const g = ctx.createRadialGradient(128, 120, 8, 128, 128, 116); g.addColorStop(0, 'rgba(130,245,255,.8)'); g.addColorStop(0.5, 'rgba(57,170,255,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);ctx.save(); ctx.translate(128, 128); ctx.shadowColor = '#6feaff'; ctx.shadowBlur = 18;ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(70, -56); ctx.lineTo(64, 24); ctx.quadraticCurveTo(48, 68, 0, 92); ctx.quadraticCurveTo(-48, 68, -64, 24); ctx.lineTo(-70, -56); ctx.closePath();ctx.fillStyle = 'rgba(8,36,58,.92)'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#8ff1ff'; ctx.stroke();ctx.shadowBlur = 0; ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(-25, -12, 10, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(25, -12, 10, 0, Math.PI * 2); ctx.fill();ctx.strokeStyle = '#d9fbff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 8, 24, 0.18, Math.PI - 0.18); ctx.stroke();ctx.fillStyle = '#ffe49a'; ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(14, -48); ctx.lineTo(0, -30); ctx.lineTo(-14, -48); ctx.closePath(); ctx.fill();ctx.restore();});}const safeTexture = makeShieldFaceTexture();function clearGroup(g) {if (!g) return;while (g.children.length) {const c = g.children.pop();if (c.geometry) c.geometry.dispose();if (c.material && c.material.map && c.material.map.dispose && c.userData && c.userData.noDisposeMap !== true) {  }}}function makeFloorParticles(parent, count, x0, x1, z0, z1, colorA, colorB) {const geo = new THREE.BufferGeometry();const arr = new Float32Array(count * 3);for (let i = 0; i < count; i++) { arr[i * 3] = rand(x0, x1); arr[i * 3 + 1] = rand(0.4, 5.5); arr[i * 3 + 2] = rand(z0, z1); }geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));const mat = new THREE.PointsMaterial({ color: colorA, size: 0.075, transparent: true, opacity: 0.68, depthWrite: false, blending: THREE.AdditiveBlending });const pts = new THREE.Points(geo, mat); pts.userData.colorB = colorB; parent.add(pts); return pts;}const TITLE_PENGUIN = { x: 0.0, z: 92.35, yaw: 0.18 };
const titleRoot = new THREE.Group(); scene.add(titleRoot);
(function buildTitleScene() {
  // ===== v7 타이틀 3D 씬 — 중앙대 블루 포인트의 깔끔한 현대식 연구동 유리 자동문 앞에서 기다리는 펭귄 (간판·로고·문구 0건) =====
  const A = (titleRoot.userData.anim = { doorL: null, doorR: null, sensorMat: null, lobbyMat: null, lobbyLight: null, spillLight: null, poolMat: null, pengShadow: null });
  const smMat = (color, o) => {
    const opt = Object.assign({ roughness: 0.6, metalness: 0.1, flatShading: false }, o || {});
    if (LOW_GPU) {
      const l = { color, emissive: opt.emissive !== undefined ? opt.emissive : 0x000000, emissiveIntensity: opt.emissiveIntensity !== undefined ? opt.emissiveIntensity : 1 };
      if (opt.map) l.map = opt.map;
      if (opt.transparent) { l.transparent = true; l.opacity = opt.opacity !== undefined ? opt.opacity : 1; }
      return new THREE.MeshLambertMaterial(l);
    }
    return new THREE.MeshStandardMaterial(Object.assign({ color }, opt));
  };
  // 1) 배경 하늘 (짙은 남색 → 중앙대 블루 톤)
  const skyTex = canvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#040a16'); g.addColorStop(0.5, '#091a36'); g.addColorStop(0.8, '#0f3264'); g.addColorStop(1, '#194a8a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  skyTex.encoding = THREE.sRGBEncoding;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 70), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false, fog: false }));
  sky.position.set(0, 22, 70); titleRoot.add(sky);
  const starTex = canvasTex(128, 128, (ctx) => { const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.3, 'rgba(160,210,255,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); });
  for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, opacity: 0.22 + (i % 4) * 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); const sc = 0.35 + (i % 3) * 0.25; sp.scale.set(sc, sc, 1); sp.position.set(((i * 37) % 55) - 27, 6.6 + ((i * 13) % 8), 73); titleRoot.add(sp); }
  // 2) 광장 바닥 (차분한 네이비 타일 + 중앙대 블루 라인)
  const pavTex = makeFloorTexture('#071327', 'rgba(96,156,255,.09)', '#3d7de0'); pavTex.wrapS = pavTex.wrapT = THREE.RepeatWrapping; pavTex.repeat.set(9, 5);
  const plaza = addPlane(titleRoot, 56, 30, 0, 0, 93.5, new THREE.MeshStandardMaterial({ map: pavTex, roughness: 0.6, metalness: 0.25 }), -Math.PI / 2); plaza.receiveShadow = true;
  const blueLine = glowMat(0x1e6fd9, 0.42);
  addPlane(titleRoot, 0.075, 13.0, -1.35, 0.015, 96.6, blueLine, -Math.PI / 2);
  addPlane(titleRoot, 0.075, 13.0, 1.35, 0.015, 96.6, blueLine, -Math.PI / 2);
  addPlane(titleRoot, 3.0, 0.09, 0, 0.016, 90.52, glowMat(0xdcecff, 0.5), -Math.PI / 2);
  // 따뜻한 로비 불빛이 번지는 바닥 광원
  const poolTex = canvasTex(256, 256, (ctx) => { const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126); g.addColorStop(0, 'rgba(255,190,104,.5)'); g.addColorStop(0.45, 'rgba(255,164,80,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); });
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  addPlane(titleRoot, 9.0, 5.8, 0, 0.02, 92.5, poolMat, -Math.PI / 2); A.poolMat = poolMat;
  // 3) 연구동 파사드 (간판·로고 없음) — 깊은 네이비 패널 + 스틸 + 중앙대 블루 포인트
  const wallMat = smMat(0x071527, { roughness: 0.62, metalness: 0.3 });
  const wallMat2 = smMat(0x0a1d38, { roughness: 0.58, metalness: 0.35 });
  const steelMat = smMat(0x1c3254, { roughness: 0.34, metalness: 0.68 });
  const darkSteel = smMat(0x09192f, { roughness: 0.4, metalness: 0.6 });
  const whiteMat = smMat(0xdfeaf8, { roughness: 0.42, metalness: 0.25 });
  const cauBlue = glowMat(0x1e6fd9, 0.92), cauDeep = glowMat(0x004c97, 0.95), whiteGlow = glowMat(0xf2f8ff, 0.9);
  addBox(titleRoot, 12.9, 9.2, 1.3, -8.6, 4.6, 89.35, wallMat);
  addBox(titleRoot, 12.9, 9.2, 1.3, 8.6, 4.6, 89.35, wallMat);
  addBox(titleRoot, 4.7, 5.35, 1.2, 0, 6.53, 89.4, wallMat2); // 문 위 상부 벽
  // 상부 커튼월 창 (깊은 블루 유리 · 2개만 은은한 불빛)
  for (let i = 0; i < 7; i++) {
    const wx = -10.2 + i * 3.4;
    const lit = i === 1 || i === 5;
    addPlane(titleRoot, 2.15, 1.95, wx, 6.25, 90.03, glowMat(lit ? 0xffcf8f : 0x1b3c6c, lit ? 0.5 : 0.55));
    addBox(titleRoot, 2.25, 0.07, 0.1, wx, 7.28, 90.02, steelMat);
    addBox(titleRoot, 2.25, 0.07, 0.1, wx, 5.22, 90.02, steelMat);
    addBox(titleRoot, 0.07, 1.95, 0.1, wx, 6.25, 90.02, steelMat);
  }
  // 파사드 수평 라인 + 중앙대 블루 포인트
  addBox(titleRoot, 29.2, 0.16, 0.16, 0, 4.0, 90.02, steelMat);
  addBox(titleRoot, 29.2, 0.07, 0.1, 0, 3.86, 90.06, glowMat(0x1e6fd9, 0.9));
  addBox(titleRoot, 29.2, 0.07, 0.1, 0, 8.4, 90.04, glowMat(0x3f86e8, 0.55));
  // 4) 측면 로비 유리창 (따뜻한 불빛 + 블루 반사)
  const lobbyWinTex = canvasTex(256, 256, (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffc576'); g.addColorStop(0.5, '#d9863b'); g.addColorStop(1, '#7e3c14'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = 'rgba(46,24,8,.58)'; ctx.fillRect(0, 200, 256, 56); ctx.fillStyle = 'rgba(46,24,8,.48)'; ctx.fillRect(20, 148, 78, 52); ctx.fillRect(158, 134, 70, 66); ctx.fillStyle = 'rgba(255,244,220,.26)'; ctx.fillRect(36, 16, 184, 8); });
  const winMat = new THREE.MeshBasicMaterial({ map: lobbyWinTex, transparent: true, opacity: 0.86, toneMapped: false });
  [[-5.15, 1.95], [5.15, 1.95]].forEach(([wx, wy]) => {
    addPlane(titleRoot, 3.75, 2.7, wx, wy, 90.02, winMat);
    addPlane(titleRoot, 3.75, 2.7, wx, wy, 90.045, glowMat(0x4f8fe8, 0.16));
    addBox(titleRoot, 3.95, 0.13, 0.16, wx, wy + 1.4, 90.06, steelMat);
    addBox(titleRoot, 3.95, 0.13, 0.16, wx, wy - 1.4, 90.06, steelMat);
    addBox(titleRoot, 0.13, 2.82, 0.16, wx - 1.94, wy, 90.06, steelMat);
    addBox(titleRoot, 0.13, 2.82, 0.16, wx + 1.94, wy, 90.06, steelMat);
    addBox(titleRoot, 0.09, 2.7, 0.14, wx, wy, 90.06, steelMat);
    addBox(titleRoot, 3.75, 0.09, 0.14, wx, wy + 0.05, 90.06, steelMat);
  });
  // 5) 유리 자동문 포털 — 스틸 프레임 + 중앙대 블루 수직 라인 + 캐노피/센서등
  addBox(titleRoot, 0.4, 3.5, 0.6, -1.95, 1.75, 89.95, steelMat);
  addBox(titleRoot, 0.4, 3.5, 0.6, 1.95, 1.75, 89.95, steelMat);
  addBox(titleRoot, 4.3, 0.36, 0.6, 0, 3.32, 89.95, steelMat);
  addBox(titleRoot, 0.075, 3.02, 0.09, -1.72, 1.55, 90.24, cauBlue);
  addBox(titleRoot, 0.075, 3.02, 0.09, 1.72, 1.55, 90.24, cauBlue);
  addBox(titleRoot, 3.36, 0.085, 0.09, 0, 3.04, 90.24, glowMat(0xdcecff, 0.85));
  addBox(titleRoot, 5.2, 0.14, 1.5, 0, 3.72, 90.55, darkSteel);
  addBox(titleRoot, 5.28, 0.04, 1.58, 0, 3.805, 90.55, glowMat(0x1e6fd9, 0.85)); // 캐노피 상단 블루 엣지
  addBox(titleRoot, 4.6, 0.05, 0.14, 0, 3.635, 91.14, whiteGlow);
  addBox(titleRoot, 0.32, 0.1, 0.22, 0, 3.55, 90.86, darkSteel);
  const sensorMat = glowMat(0x8fe0ff, 1); addBox(titleRoot, 0.11, 0.05, 0.06, 0, 3.49, 90.86, sensorMat); A.sensorMat = sensorMat;
  // 6) 문 안쪽 로비 공간 (v8: 입장 원테이크용으로 안쪽 깊게 확장 — 따뜻한 입구 → 은은한 블루 연구동 톤)
  const lobbyBackTex = canvasTex(256, 256, (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffcf80'); g.addColorStop(0.42, '#de8f3e'); g.addColorStop(1, '#84411a'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = 'rgba(255,250,235,.55)'; ctx.fillRect(18, 20, 220, 9); ctx.fillStyle = 'rgba(52,26,9,.52)'; ctx.fillRect(152, 150, 76, 106); ctx.fillStyle = 'rgba(52,26,9,.42)'; ctx.fillRect(18, 172, 86, 84); ctx.fillStyle = 'rgba(255,240,210,.32)'; ctx.fillRect(114, 52, 24, 150); });
  const lobbyDeepTex = canvasTex(256, 256, (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#c98643'); g.addColorStop(0.45, '#4a5d86'); g.addColorStop(1, '#12213c'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = 'rgba(190,225,255,.4)'; ctx.fillRect(18, 22, 220, 8); ctx.fillStyle = 'rgba(12,26,48,.62)'; ctx.fillRect(96, 104, 64, 152); ctx.fillStyle = 'rgba(255,226,170,.45)'; ctx.fillRect(104, 112, 48, 96); ctx.fillStyle = 'rgba(120,180,255,.3)'; ctx.fillRect(0, 196, 256, 20); });
  const lobbyMat = new THREE.MeshBasicMaterial({ map: lobbyBackTex, toneMapped: false }); A.lobbyMat = lobbyMat;
  const lobbyDeepMat = new THREE.MeshBasicMaterial({ map: lobbyDeepTex, toneMapped: false }); A.lobbyDeepMat = lobbyDeepMat;
  addPlane(titleRoot, 4.7, 3.08, 0, 1.54, 84.2, lobbyDeepMat); // 안쪽 로비 끝 벽 (깊은 블루 톤)
  addPlane(titleRoot, 4.7, 5.85, 0, 0.03, 87.13, glowMat(0xa9672b, 0.82), -Math.PI / 2); // 로비 바닥
  addPlane(titleRoot, 4.7, 5.85, 0, 3.05, 87.13, glowMat(0xffdca2, 0.86), Math.PI / 2); // 로비 천장
  addBox(titleRoot, 3.0, 0.07, 0.13, 0, 2.86, 88.9, whiteGlow); // 입구 천장 조명
  addBox(titleRoot, 3.0, 0.07, 0.13, 0, 2.86, 86.4, whiteGlow); // 안쪽 천장 조명
  addBox(titleRoot, 0.22, 3.08, 5.85, -2.36, 1.54, 87.13, smMat(0x2e2014, { roughness: 0.72, metalness: 0.08 }));
  addBox(titleRoot, 0.22, 3.08, 5.85, 2.36, 1.54, 87.13, smMat(0x2e2014, { roughness: 0.72, metalness: 0.08 }));
  // 로비 안쪽 좌우 소품 — 낮은 카운터·화분 (중앙 통행로 확보)
  addBox(titleRoot, 1.1, 0.5, 0.48, -1.82, 0.25, 85.15, smMat(0x6e431f, { roughness: 0.6, metalness: 0.1, emissive: 0x2e1b0a, emissiveIntensity: 0.45 }));
  addBox(titleRoot, 1.24, 0.12, 0.58, -1.82, 0.56, 85.15, smMat(0x9a6230, { roughness: 0.55, metalness: 0.1, emissive: 0x3f250f, emissiveIntensity: 0.45 }));
  const plant = new THREE.Group(); plant.position.set(1.82, 0, 85.05); titleRoot.add(plant);
  addCyl(plant, 0.16, 0.13, 0.32, 0, 0.16, 0, smMat(0xdde5ef, { roughness: 0.5 }));
  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), smMat(0x235640, { roughness: 0.82, metalness: 0.04, emissive: 0x0d261c, emissiveIntensity: 0.4 })); bush.position.y = 0.68; bush.scale.set(0.86, 1.25, 0.86); plant.add(bush);
  const bush2 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), smMat(0x2f6e52, { roughness: 0.82, metalness: 0.04, emissive: 0x102e22, emissiveIntensity: 0.4 })); bush2.position.set(0.15, 0.95, 0.04); plant.add(bush2);
  // 중앙대 블루 유도 라인 — 광장 라인이 문을 지나 로비 안쪽까지 이어짐
  const innerLine = glowMat(0x1e6fd9, 0.34);
  addPlane(titleRoot, 0.075, 5.5, -1.35, 0.036, 87.2, innerLine, -Math.PI / 2);
  addPlane(titleRoot, 0.075, 5.5, 1.35, 0.036, 87.2, innerLine, -Math.PI / 2);
  const deepLight = new THREE.PointLight(0x7fb4ff, 0.55, 10); deepLight.position.set(0, 2.2, 85.6); titleRoot.add(deepLight); A.deepLight = deepLight;
  // 7) 자동문 유리 패널 2장 (센서가 반응해 살짝 열렸다 닫히는 리듬)
  const makeDoorPanel = (side) => {
    const grp = new THREE.Group(); grp.position.set(side * 0.79, 0, 90.07); titleRoot.add(grp);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.86), new THREE.MeshBasicMaterial({ color: 0x9ccfff, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    glass.position.y = 1.56; grp.add(glass);
    const sheen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false }));
    sheen.position.set(-side * 0.34, 1.56, 0.01); sheen.rotation.z = 0.16; grp.add(sheen);
    addBox(grp, 1.48, 0.085, 0.085, 0, 0.08, 0, steelMat); addBox(grp, 1.48, 0.085, 0.085, 0, 3.04, 0, steelMat);
    addBox(grp, 0.085, 2.95, 0.085, side * 0.75, 1.56, 0, steelMat);
    addBox(grp, 0.065, 2.86, 0.065, -side * 0.75, 1.56, 0, steelMat);
    addBox(grp, 0.055, 0.68, 0.085, -side * 0.54, 1.6, 0.09, whiteMat); // 손잡이
    addBox(grp, 0.04, 0.24, 0.1, -side * 0.54, 1.6, 0.1, glowMat(0x3f86e8, 0.9));
    return grp;
  };
  A.doorL = makeDoorPanel(-1); A.doorR = makeDoorPanel(1);
  // 8) 좌우 모던 플랜터 + 포털 옆 수직 라이트 (중앙대 블루 포인트)
  [-2.68, 2.68].forEach((lx) => {
    addBox(titleRoot, 0.26, 1.62, 0.08, lx, 2.05, 90.02, darkSteel);
    addBox(titleRoot, 0.09, 1.4, 0.09, lx, 2.05, 90.08, whiteGlow);
    addBox(titleRoot, 0.24, 0.055, 0.11, lx, 1.3, 90.07, glowMat(0x1e6fd9, 0.9));
    addBox(titleRoot, 0.24, 0.055, 0.11, lx, 2.8, 90.07, glowMat(0x1e6fd9, 0.9));
  });
  [-3.35, 3.35].forEach((px) => {
    addBox(titleRoot, 0.95, 0.48, 0.95, px, 0.24, 91.05, smMat(0x0c1e3a, { roughness: 0.5, metalness: 0.4 }));
    addBox(titleRoot, 1.0, 0.055, 1.0, px, 0.505, 91.05, glowMat(0x3f86e8, 0.72));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 16), smMat(0x1a4433, { roughness: 0.84, metalness: 0.04, emissive: 0x091c15, emissiveIntensity: 0.34 })); b.position.set(px, 0.84, 91.05); b.scale.set(1, 0.95, 1); titleRoot.add(b);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), smMat(0x225440, { roughness: 0.84, metalness: 0.04, emissive: 0x0b2019, emissiveIntensity: 0.34 })); b2.position.set(px + 0.15, 1.1, 91.1); titleRoot.add(b2);
  });
  // 9) 펭귄 발밑 부드러운 그림자 (저전력 모드에서도 안정적)
  const shadowTex = canvasTex(128, 128, (ctx) => { const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); });
  const pengShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  pengShadow.rotation.x = -Math.PI / 2; pengShadow.position.set(TITLE_PENGUIN.x, 0.035, TITLE_PENGUIN.z + 0.03); titleRoot.add(pengShadow); A.pengShadow = pengShadow;
  // 10) 은은한 바닥 먼지 파티클 + 조명 (실 GPU에서 따뜻한 로비 빛 / 차가운 블루 키라이트)
  titleRoot.userData.particles = makeFloorParticles(titleRoot, 46, -9, 9, 85, 98, 0x8fe9ff, 0xffd86b);
  const lobbyLight = new THREE.PointLight(0xffc98a, 1.5, 15); lobbyLight.position.set(0, 2.0, 88.8); titleRoot.add(lobbyLight); A.lobbyLight = lobbyLight;
  const spillLight = new THREE.PointLight(0xffc07a, 0.75, 9); spillLight.position.set(0, 1.4, 91.2); titleRoot.add(spillLight); A.spillLight = spillLight;
  const keyLight = new THREE.PointLight(0xaed4ff, 0.65, 12); keyLight.position.set(1.4, 2.8, 96.8); titleRoot.add(keyLight);
  const blueLight = new THREE.PointLight(0x2f7be8, 0.55, 9); blueLight.position.set(-2.4, 3.2, 91.2); titleRoot.add(blueLight);
})();const zoneRoots = { 1: new THREE.Group(), 2: new THREE.Group(), 3: new THREE.Group() };Object.keys(zoneRoots).forEach((k) => { zoneRoots[k].visible = false; scene.add(zoneRoots[k]); });const dynamicRoot = new THREE.Group(); scene.add(dynamicRoot);const fxRoot = new THREE.Group(); scene.add(fxRoot);const lanterns = { 1: [], 2: [], 3: [] };function buildLantern(parent, x, z, colorHex, label, index, yBase) {const g = new THREE.Group(); g.position.set(x, yBase || 0, z); parent.add(g);const base = addBox(g, 0.78, 0.22, 0.78, 0, 0.11, 0, stdMat(0x1a2c47, { metalness: 0.6, roughness: 0.4 }));const stem = addCyl(g, 0.17, 0.23, 0.85, 0, 0.6, 0, stdMat(0x263c5d, { metalness: 0.62, roughness: 0.38 }), 10);const orbMat = new THREE.MeshStandardMaterial({ color: 0x1c2b40, emissive: colorHex, emissiveIntensity: 0.05, roughness: 0.2, metalness: 0.25 });const orb = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), orbMat); orb.position.y = 1.26; orb.castShadow = true; g.add(orb);const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 8, 26), glowMat(colorHex, 0.5)); ring.position.y = 1.26; ring.rotation.x = Math.PI / 2; g.add(ring);const glow = addGlowSprite(g, '#' + colorHex.toString(16).padStart(6, '0'), 1.9, 0, 1.3, 0, 0);const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 6.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));beam.position.y = 4.0; g.add(beam);const pl = new THREE.PointLight(colorHex, 0, 10); pl.position.set(0, 1.5, 0); g.add(pl);const sp = makeTextSprite(label, { w: 512, h: 112, fontSize: 42, scale: [2.9, 0.63], bg: 'rgba(5,15,32,.7)', border: 'rgba(255,216,107,.55)', color: '#fff0bd', glow: 'rgba(255,200,80,.4)' });sp.position.set(0, 2.28, 0); g.add(sp);const entry = { g, orb, orbMat, ring, glow, beam, pl, label: sp, colorHex, on: false, idx: index };return entry;}function setLantern(zone, idx, on) {const l = lanterns[zone] && lanterns[zone][idx]; if (!l) return;l.on = !!on;l.orbMat.color.setHex(on ? l.colorHex : 0x1c2b40);l.orbMat.emissiveIntensity = on ? 2.1 : 0.05;l.glow.material.opacity = on ? 0.9 : 0;l.beam.material.opacity = on ? 0.16 : 0;l.ring.material.opacity = on ? 0.95 : 0.42;l.pl.intensity = on ? 2.2 : 0;if (on) l.label.material.opacity = 1;}function pulseLantern(zone, idx) {const l = lanterns[zone] && lanterns[zone][idx]; if (!l) return;l.glow.scale.set(4.2, 4.2, 1);l.ring.scale.set(1.45, 1.45, 1.45);}function buildGate(parent, x, z, width, height, colorHex, faceDir) {const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);const pillarMat = stdMat(0x1a2f4e, { metalness: 0.55, roughness: 0.36 });addBox(g, 0.8, height, 0.8, -width / 2, height / 2, 0, pillarMat);addBox(g, 0.8, height, 0.8, width / 2, height / 2, 0, pillarMat);addBox(g, width + 0.6, 0.55, 0.72, 0, height - 0.1, 0, pillarMat);addBox(g, width + 1.15, 0.16, 0.9, 0, height - 0.72, 0, glowMat(colorHex, 0.75));
// v8: 결계진(룬 원형 문양) 제거 → 현대식 보안 게이트 '차단 바(셔터)'로 교체 (열리면 사라짐)
const barrier = new THREE.Group(); g.add(barrier);
const bw = Math.max(1.2, width - 1.0), bh = height - 1.18, bars = 5;
const film = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
film.position.set(0, bh / 2 + 0.14, faceDir * 0.1); if (faceDir < 0) film.rotation.y = Math.PI; barrier.add(film);
for (let i = 0; i < bars; i++) {const by = 0.34 + (bh - 0.42) * (i / (bars - 1));addBox(barrier, bw, 0.075, 0.1, 0, by, faceDir * 0.12, glowMat(colorHex, 0.5));addBox(barrier, 0.17, 0.17, 0.12, -bw / 2, by, faceDir * 0.13, glowMat(0xf2f8ff, 0.78));addBox(barrier, 0.17, 0.17, 0.12, bw / 2, by, faceDir * 0.13, glowMat(0xf2f8ff, 0.78));}
const statusMat = glowMat(0xf2f8ff, 0.9); addBox(barrier, 0.9, 0.12, 0.14, 0, height - 0.32, faceDir * 0.38, statusMat);
const pl = new THREE.PointLight(colorHex, 1.1, 10); pl.position.set(0, height * 0.5, faceDir * 0.8); g.add(pl);return { g, barrier, statusMat, pl, colorHex };}
(function buildZone1() {const R = zoneRoots[1];const floor = addPlane(R, 22, 16, 0, 0, 0, new THREE.MeshStandardMaterial({ map: floorTex1, roughness: 0.78, metalness: 0.2 }), -Math.PI / 2);floor.receiveShadow = true;addPlane(R, 13, 13, 0, 0.012, 0, glowMat(0x255888, 0.09), -Math.PI / 2);const wallMat = stdMat(0x0f1d33, { roughness: 0.72, metalness: 0.32 });const trimCyan = glowMat(0x4ecdfc, 0.55), trimGold = glowMat(0xffd86b, 0.5);addBox(R, 9.6, 2.6, 0.65, -6.1, 1.3, -8.2, wallMat);addBox(R, 9.6, 2.6, 0.65, 6.1, 1.3, -8.2, wallMat);addBox(R, 0.65, 2.6, 6.1, -11.2, 1.3, -4.95, wallMat);addBox(R, 0.65, 2.6, 6.1, -11.2, 1.3, 4.95, wallMat);addBox(R, 0.65, 2.6, 6.1, 11.2, 1.3, -4.95, wallMat);addBox(R, 0.65, 2.6, 6.1, 11.2, 1.3, 4.95, wallMat);addBox(R, 8.2, 2.6, 0.65, -6.9, 1.3, 8.2, wallMat);addBox(R, 8.2, 2.6, 0.65, 6.9, 1.3, 8.2, wallMat);addBox(R, 9.0, 0.11, 0.14, -6.1, 1.15, -7.84, trimCyan);addBox(R, 9.0, 0.11, 0.14, 6.1, 1.15, -7.84, trimCyan);const entrances = [
{ key: 'red', x: 0, z: -7.7, ry: 0, label: '유출 출입구 · 북쪽', color: 0xff3b4e },{ key: 'blue', x: -10.7, z: 0, ry: Math.PI / 2, label: '위·변조 출입구 · 서쪽', color: 0x3b82ff },{ key: 'green', x: 10.7, z: 0, ry: -Math.PI / 2, label: '채용 출입구 · 동쪽', color: 0x35d07f }];entrances.forEach((e) => {const eg = new THREE.Group(); eg.position.set(e.x, 0, e.z); eg.rotation.y = e.ry; R.add(eg);const pMat = stdMat(0x1d3658, { metalness: 0.58, roughness: 0.34 });addBox(eg, 0.5, 3.3, 0.65, -1.9, 1.65, 0, pMat); addBox(eg, 0.5, 3.3, 0.65, 1.9, 1.65, 0, pMat);addBox(eg, 4.3, 0.42, 0.65, 0, 3.18, 0, pMat);addBox(eg, 3.2, 0.18, 0.14, 0, 3.0, 0.38, glowMat(e.color, 0.9));addBox(eg, 0.12, 2.5, 0.16, -1.92, 1.55, 0.38, glowMat(e.color, 0.7));addBox(eg, 0.12, 2.5, 0.16, 1.92, 1.55, 0.38, glowMat(e.color, 0.7));const pl = new THREE.PointLight(e.color, 1.35, 9); pl.position.set(0, 2.2, 0.8); eg.add(pl);const sp = makeTextSprite(e.label, { w: 512, h: 96, fontSize: 36, scale: [2.35, 0.45], border: '#' + e.color.toString(16).padStart(6, '0') });sp.position.set(0, 2.45, 0.15); eg.add(sp);});const pillarMat = stdMat(0x19324f, { metalness: 0.55, roughness: 0.36 });
[[-5.7, -3.3], [5.7, -3.3], [-5.7, 3.3], [5.7, 3.3]].forEach(([x, z]) => {addBox(R, 1.05, 0.45, 1.05, x, 0.225, z, stdMat(0x142a46, { metalness: 0.6, roughness: 0.34 }));addCyl(R, 0.34, 0.42, 2.9, x, 1.9, z, pillarMat, 14);addBox(R, 1.02, 0.22, 1.02, x, 3.4, z, stdMat(0x142a46, { metalness: 0.6, roughness: 0.34 }));addBox(R, 0.86, 0.1, 0.86, x, 1.4, z, glowMat(0x65e7ff, 0.45));});const desk = addBox(R, 3.4, 1.05, 1.15, -7.45, 0.525, -5.55, stdMat(0x1a304f, { metalness: 0.42, roughness: 0.45 }));addBox(R, 3.0, 0.15, 0.84, -7.45, 1.1, -5.55, stdMat(0x263f60, { metalness: 0.5, roughness: 0.35 }));addPlane(R, 2.9, 0.36, -7.45, 0.72, -4.95, glowMat(0x4fd4ff, 0.45));const deskSign = makeTextSprite('연구보안 지원실', { w: 512, h: 100, fontSize: 40, scale: [3.1, 0.62], border: 'rgba(101,231,255,.6)' });deskSign.position.set(-7.45, 2.15, -5.5); R.add(deskSign);// v8: 결계진(원형 문양·보호대상 엠블럼) 제거 → 깨끗한 로비 바닥 + 은은한 중앙대 블루 유도 라인(직선 인레이)
const lobbyLine = glowMat(0x2f7be8, 0.34), lobbyLineSoft = glowMat(0x2f7be8, 0.2);
addPlane(R, 0.085, 5.4, -1.35, 0.022, 4.86, lobbyLine, -Math.PI / 2); addPlane(R, 0.085, 5.4, 1.35, 0.022, 4.86, lobbyLine, -Math.PI / 2);
addPlane(R, 4.6, 0.06, 0, 0.022, 2.12, lobbyLineSoft, -Math.PI / 2); addPlane(R, 4.6, 0.06, 0, 0.022, -0.02, lobbyLineSoft, -Math.PI / 2);
addPlane(R, 0.06, 2.14, -2.3, 0.022, 1.05, lobbyLineSoft, -Math.PI / 2); addPlane(R, 0.06, 2.14, 2.3, 0.022, 1.05, lobbyLineSoft, -Math.PI / 2);const gate1 = buildGate(R, 0, 8.1, 5.6, 3.35, 0xffd86b, -1);zoneRoots[1].userData.gate = gate1;const lInfo1 = [
[-3.05, 5.15, 0xff3b4e, '기술적 시스템', 0],
[0, 5.15, 0x3b82ff, '물리적 통제', 1],
[3.05, 5.15, 0x35d07f, '관리적 규정', 2]
];lInfo1.forEach(([x, z, c, label, i]) => { const l = buildLantern(R, x, z, c, label, i); lanterns[1].push(l); setLantern(1, i, false); });const pl1 = new THREE.PointLight(0x4b95ff, 1.0, 26); pl1.position.set(0, 6.5, 0); R.add(pl1);const pl2 = new THREE.PointLight(0x55e6ff, 0.65, 20); pl2.position.set(-7, 4.5, -4); R.add(pl2);const pl3 = new THREE.PointLight(0xffc66b, 0.55, 18); pl3.position.set(0, 4.5, 6.2); R.add(pl3);R.userData.particles = makeFloorParticles(R, 100, -10, 10, -7, 7, 0x8fe9ff, 0xffd86b);})();
(function buildZone2() {const R = zoneRoots[2];const floor = addPlane(R, 18, 9, 0, 0, 2.5, new THREE.MeshStandardMaterial({ map: floorTex2, roughness: 0.76, metalness: 0.2 }), -Math.PI / 2);floor.receiveShadow = true;// v8: 결계진(보라 룬 원형) 제거 — 깔끔한 다크서클 법정 바닥만 유지
const court = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.72, metalness: 0.3 }));court.rotation.x = -Math.PI / 2; court.position.set(0, 0.002, -9.3); court.receiveShadow = true; R.add(court);addPlane(R, 13.2, 13.2, 0, 0.018, -9.3, glowMat(0x3a66b0, 0.05), -Math.PI / 2);const wallMat = stdMat(0x122238, { roughness: 0.72, metalness: 0.3 });const trim = glowMat(0x66e4ff, 0.5);addBox(R, 0.65, 2.8, 9.0, -9.2, 1.4, 2.5, wallMat);addBox(R, 0.65, 2.8, 9.0, 9.2, 1.4, 2.5, wallMat);addBox(R, 18.0, 2.8, 0.65, 0, 1.4, 7.2, wallMat);addBox(R, 7.0, 2.8, 0.65, -5.65, 1.4, -2.0, wallMat);addBox(R, 7.0, 2.8, 0.65, 5.65, 1.4, -2.0, wallMat);addBox(R, 0.14, 0.11, 8.6, -8.84, 1.15, 2.5, trim);addBox(R, 0.14, 0.11, 8.6, 8.84, 1.15, 2.5, trim);addBox(R, 17.2, 0.11, 0.14, 0, 1.15, 6.84, trim);addBox(R, 6.4, 0.11, 0.14, -5.7, 1.15, -2.3, trim);addBox(R, 6.4, 0.11, 0.14, 5.7, 1.15, -2.3, trim);for (let i = 0; i < 10; i++) {const a = (i / 10) * Math.PI * 2 + 0.3;const px = Math.cos(a) * 6.55, pz = -9.3 + Math.sin(a) * 6.55;if (pz > -3.8 && Math.abs(px) < 2.7) continue;addCyl(R, 0.18, 0.24, 2.2, px, 1.1, pz, stdMat(0x2b214c, { metalness: 0.55, roughness: 0.4 }), 10);addGlowSprite(R, '#c28cff', 0.7, px, 2.3, pz, 0.55);}const deskMat = stdMat(0x203853, { metalness: 0.42, roughness: 0.42 });const deskTop = stdMat(0x2e4a65, { metalness: 0.5, roughness: 0.34 });const desks = [
{ x: -5.4, z: 2.1, name: '인사팀', color: '#8fe8ff' },{ x: 5.4, z: 2.1, name: '법무팀', color: '#ffe39a' },{ x: 0, z: 0.15, name: '연구지원팀', color: '#a8ffd8' }];desks.forEach((d) => {addBox(R, 3.2, 0.88, 1.16, d.x, 0.44, d.z, deskMat);addBox(R, 3.38, 0.13, 1.3, d.x, 0.95, d.z, deskTop);addBox(R, 1.1, 0.66, 0.1, d.x - 0.55, 1.42, d.z - 0.15, stdMat(0x09131f, { metalness: 0.5, roughness: 0.25 }));addPlane(R, 0.94, 0.52, d.x - 0.55, 1.42, d.z - 0.08, glowMat(0x3ab9e8, 0.82));addBox(R, 0.1, 0.36, 0.1, d.x - 0.55, 1.1, d.z - 0.15, stdMat(0x2b415a));const sp = makeTextSprite(d.name, { w: 400, h: 100, fontSize: 42, scale: [2.2, 0.55], border: d.color, color: '#f2fcff' });sp.position.set(d.x, 1.86, d.z + 0.18); R.add(sp);addGlowSprite(R, d.color, 1.5, d.x, 1.2, d.z, 0.18);});
[[-7.9, 4.7], [-7.9, 0.4], [7.9, 4.7], [7.9, 0.4]].forEach(([x, z]) => {addBox(R, 1.15, 2.1, 0.72, x, 1.05, z, stdMat(0x1a2c47, { metalness: 0.55, roughness: 0.38 }));addBox(R, 0.9, 0.07, 0.76, x, 1.45, z, glowMat(0x64dcff, 0.35));addBox(R, 0.9, 0.07, 0.76, x, 0.9, z, glowMat(0x64dcff, 0.35));});const gate2 = buildGate(R, 0, -2.0, 4.2, 3.5, 0xffd86b, 1);zoneRoots[2].userData.gate = gate2;const lInfo2 = [[-4.35, -0.9, 0xff3b4e, '기술적 시스템', 0], [0, -0.9, 0x3b82ff, '물리적 통제', 1], [4.35, -0.9, 0x35d07f, '관리적 규정', 2]];lInfo2.forEach(([x, z, c, label, i]) => { const l = buildLantern(R, x, z, c, label, i); lanterns[2].push(l); setLantern(2, i, false); });const pl1 = new THREE.PointLight(0x6fd8ff, 1.25, 24); pl1.position.set(0, 5.5, 3.0); R.add(pl1);const pl2 = new THREE.PointLight(0xa070ff, 1.6, 25); pl2.position.set(0, 5.8, -9.3); R.add(pl2);const pl3 = new THREE.PointLight(0xffbe6a, 0.8, 16); pl3.position.set(0, 4.0, -1.5); R.add(pl3);R.userData.particles = makeFloorParticles(R, 100, -8.5, 8.5, -1.5, 6.5, 0x8fe9ff, 0xffd86b);})();
(function buildZone3() {const R = zoneRoots[3];const floor = addPlane(R, 20, 20, 0, 0, 0, new THREE.MeshStandardMaterial({ map: floorTex3, roughness: 0.72, metalness: 0.32 }), -Math.PI / 2);floor.receiveShadow = true;addPlane(R, 2.2, 19.6, -9.85, 0.012, 0, glowMat(0xffa94f, 0.1), -Math.PI / 2);addPlane(R, 2.2, 19.6, 9.85, 0.012, 0, glowMat(0xffa94f, 0.1), -Math.PI / 2);const wallMat = stdMat(0x131b2c, { roughness: 0.7, metalness: 0.38 });const trimWarm = glowMat(0xffb65e, 0.6), trimCyan = glowMat(0x66e4ff, 0.55);addBox(R, 20.2, 3.6, 0.7, 0, 1.8, -10.2, wallMat);addBox(R, 0.7, 3.6, 20.2, -10.2, 1.8, 0, wallMat);addBox(R, 0.7, 3.6, 20.2, 10.2, 1.8, 0, wallMat);addBox(R, 20.2, 3.6, 0.7, 0, 1.8, 10.2, wallMat);addBox(R, 19.2, 0.12, 0.14, 0, 1.5, -9.8, trimWarm);addBox(R, 19.2, 0.12, 0.14, 0, 1.5, 9.8, trimCyan);const trussMat = stdMat(0x24324a, { metalness: 0.7, roughness: 0.32 });addBox(R, 19.6, 0.22, 0.28, 0, 4.0, -10.0, trussMat);addBox(R, 19.6, 0.22, 0.28, 0, 4.0, 10.0, trussMat);addBox(R, 0.28, 0.22, 19.6, -10.0, 4.0, 0, trussMat);addBox(R, 0.28, 0.22, 19.6, 10.0, 4.0, 0, trussMat);const doorMat = stdMat(0x18253a, { metalness: 0.72, roughness: 0.32 });addBox(R, 0.9, 4.8, 1.0, -3.5, 2.4, -9.85, doorMat);addBox(R, 0.9, 4.8, 1.0, 3.5, 2.4, -9.85, doorMat);addBox(R, 8.1, 0.85, 1.0, 0, 4.55, -9.85, doorMat);addBox(R, 5.8, 4.0, 0.35, 0, 2.0, -10.02, stdMat(0x0a1424, { metalness: 0.78, roughness: 0.26 }));addBox(R, 0.22, 3.7, 0.15, 0, 2.0, -9.78, trimWarm);addBox(R, 5.3, 0.16, 0.2, 0, 0.2, -9.7, glowMat(0xff9448, 0.65));const hazardTex = canvasTex(512, 64, (ctx, w, h) => { ctx.fillStyle = '#1b1508'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#ffc05d'; for (let x = -64; x < w + 64; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 52, h); ctx.lineTo(x + 26, h); ctx.closePath(); ctx.fill(); } });hazardTex.wrapS = THREE.RepeatWrapping; hazardTex.repeat.set(4, 1);addPlane(R, 6.4, 0.34, 0, 0.03, -8.9, new THREE.MeshBasicMaterial({ map: hazardTex, transparent: true, opacity: 0.75, toneMapped: false }), -Math.PI / 2);const exSignTex = canvasTex(768, 192, (ctx, w, h) => {ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(22,10,4,.86)'; ctx.beginPath(); ctx.roundRect(6, 12, w - 12, h - 24, 20); ctx.fill();ctx.strokeStyle = 'rgba(255,178,85,.9)'; ctx.lineWidth = 5; ctx.stroke();ctx.fillStyle = '#fff0c9'; ctx.shadowColor = '#ff9f3c'; ctx.shadowBlur = 18; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';ctx.font = '900 74px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillText('외 부 반 출', w / 2, h / 2 - 8);ctx.font = '800 26px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillStyle = '#ffc980'; ctx.fillText('1등급 중요정보 · 산업통상자원부 장관 승인 구역', w / 2, h / 2 + 52);});addPlane(R, 7.3, 1.82, 0, 5.35, -9.72, new THREE.MeshBasicMaterial({ map: exSignTex, transparent: true, toneMapped: false }));addGlowSprite(R, '#ff9f3c', 5.2, 0, 4.4, -9.3, 0.3);const doorLight = new THREE.PointLight(0xff8e3c, 2.0, 18); doorLight.position.set(0, 4.1, -8.4); R.add(doorLight); R.userData.doorLight = doorLight;const gradeTex = canvasTex(640, 192, (ctx, w, h) => {ctx.clearRect(0, 0, w, h); ctx.translate(w / 2, h / 2);ctx.strokeStyle = 'rgba(255,180,90,.72)'; ctx.lineWidth = 5; ctx.strokeRect(-270, -60, 540, 120);ctx.fillStyle = '#ffe6b6'; ctx.font = '900 44px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';ctx.fillText('1등급 중요정보 — 출입 금지', 0, -10);ctx.fillStyle = 'rgba(255,205,140,.72)'; ctx.font = '800 20px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillText('LEVEL 1 · CRITICAL RESEARCH INFORMATION', 0, 32);});addPlane(R, 6.2, 1.86, 0, 0.028, -6.5, new THREE.MeshBasicMaterial({ map: gradeTex, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false }), -Math.PI / 2);addBox(R, 1.8, 1.25, 3.1, -8.0, 0.625, 1.2, stdMat(0x172a45, { metalness: 0.55, roughness: 0.4 }));addBox(R, 0.25, 2.0, 2.5, -8.7, 2.0, 1.2, stdMat(0x111d31, { metalness: 0.55, roughness: 0.35 }));const consoleTex = canvasTex(384, 320, (ctx, w, h) => {ctx.fillStyle = '#061726'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#65e7ff'; ctx.strokeRect(7, 7, w - 14, h - 14);ctx.fillStyle = '#a9f4ff'; ctx.font = '900 34px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('연구정보시스템', w / 2, 56);ctx.fillStyle = 'rgba(101,231,255,.18)'; for (let i = 0; i < 7; i++) ctx.fillRect(32, 88 + i * 27, 220 + (i % 3) * 40, 10);ctx.fillStyle = '#ffe08a'; ctx.font = '800 20px monospace'; ctx.fillText('ACCESS LOG · 03:00:17', w / 2, h - 26);});addPlane(R, 2.1, 1.75, -8.56, 2.05, 1.2, new THREE.MeshBasicMaterial({ map: consoleTex, toneMapped: false }), 0, Math.PI / 2);addGlowSprite(R, '#65e7ff', 2.4, -8.2, 2.0, 1.2, 0.28);const sysSign = makeTextSprite('연구정보시스템 콘솔', { w: 512, h: 96, fontSize: 36, scale: [3.2, 0.6], border: 'rgba(101,231,255,.6)' });sysSign.position.set(-7.6, 3.55, 1.2); sysSign.material.rotation = Math.PI / 2; R.add(sysSign);addBox(R, 1.7, 1.25, 2.8, 8.0, 0.625, 1.2, stdMat(0x1a2b43, { metalness: 0.55, roughness: 0.42 }));addBox(R, 1.25, 1.9, 2.3, 8.5, 1.85, 1.2, stdMat(0x111d31, { metalness: 0.55, roughness: 0.35 }));const windowTex = canvasTex(384, 300, (ctx, w, h) => {ctx.fillStyle = '#071626'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#ffbd66'; ctx.lineWidth = 5; ctx.strokeRect(8, 8, w - 16, h - 16);ctx.fillStyle = '#ffe3b2'; ctx.font = '900 38px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('반 출 창 구', w / 2, 66);ctx.fillStyle = 'rgba(255,188,100,.2)'; for (let i = 0; i < 3; i++) ctx.fillRect(40, 104 + i * 46, w - 80, 26);ctx.fillStyle = '#ffce85'; ctx.font = '800 22px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillText('사전 연구책임자 승인', w / 2, h - 28);});addPlane(R, 2.0, 1.55, 7.78, 1.96, 1.2, new THREE.MeshBasicMaterial({ map: windowTex, toneMapped: false }), 0, -Math.PI / 2);addGlowSprite(R, '#ffbd66', 2.2, 7.7, 2.0, 1.2, 0.25);const winSign = makeTextSprite('반출 창구', { w: 400, h: 96, fontSize: 40, scale: [2.5, 0.6], border: 'rgba(255,189,102,.65)' });winSign.position.set(7.4, 3.4, 1.2); winSign.material.rotation = -Math.PI / 2; R.add(winSign);addBox(R, 2.0, 0.92, 1.1, 0, 0.46, 1.1, stdMat(0x1a2c46, { metalness: 0.55, roughness: 0.4 }));addBox(R, 1.72, 0.12, 0.9, 0, 0.98, 1.1, stdMat(0x2a425f, { metalness: 0.5, roughness: 0.32 }));addBox(R, 1.75, 1.15, 0.12, 0, 1.65, 0.74, stdMat(0x0a1526, { metalness: 0.5, roughness: 0.28 }));const noteTex = canvasTex(512, 320, (ctx, w, h) => {ctx.fillStyle = '#07172a'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#65e7ff'; ctx.lineWidth = 5; ctx.strokeRect(8, 8, w - 16, h - 16);ctx.fillStyle = '#b4f6ff'; ctx.textAlign = 'center'; ctx.font = '900 42px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillText('연 구 노 트', w / 2, 64);ctx.fillStyle = 'rgba(101,231,255,.18)'; for (let i = 0; i < 4; i++) ctx.fillRect(52, 106 + i * 38, 410 - (i % 2) * 60, 14);ctx.fillStyle = '#ffe08a'; ctx.font = '800 24px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.fillText('WATERMARK · 책임추적성 · 서명·날짜', w / 2, h - 34);});addPlane(R, 1.62, 1.02, 0, 1.65, 0.67, new THREE.MeshBasicMaterial({ map: noteTex, toneMapped: false }));addGlowSprite(R, '#65e7ff', 2.4, 0, 1.7, 0.6, 0.28);const noteSign = makeTextSprite('연구노트 단말', { w: 420, h: 96, fontSize: 38, scale: [2.6, 0.6], border: 'rgba(101,231,255,.6)' });noteSign.position.set(0, 2.55, 0.7); R.add(noteSign);const crateMat = stdMat(0x1c2b3d, { metalness: 0.55, roughness: 0.44 });
[[-7.7, 7.0], [7.7, 7.0], [-7.7, -7.0], [7.7, -7.0]].forEach(([x, z]) => {addBox(R, 1.8, 1.6, 1.8, x, 0.8, z, crateMat);addBox(R, 1.9, 0.12, 0.2, x, 1.1, z + 0.88, glowMat(0xffb65e, 0.65));addBox(R, 0.2, 0.12, 1.9, x + 0.88, 1.1, z, glowMat(0xffb65e, 0.65));});const pl1 = new THREE.PointLight(0x5ea8ff, 1.0, 26); pl1.position.set(0, 6.5, 2); R.add(pl1);const pl2 = new THREE.PointLight(0x4de1ff, 0.75, 18); pl2.position.set(0, 4.2, 0.7); R.add(pl2);R.userData.particles = makeFloorParticles(R, 120, -9, 9, -9, 9, 0x9fe8ff, 0xffc16a);})();function makeSlashTrailGeometry(segN, innerR, maxW, halfArc, bulge) {
  const N = segN || 24; const pos = new Float32Array((N + 1) * 2 * 3); const idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N; const a = -halfArc + t * 2 * halfArc;
    const taper = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.7);
    const rIn = innerR + (bulge || 0) * taper; const rOut = rIn + maxW * taper + 0.002;
    const sx = Math.sin(a), cz = Math.cos(a);
    pos[i * 6] = sx * rIn; pos[i * 6 + 1] = 0; pos[i * 6 + 2] = cz * rIn;
    pos[i * 6 + 3] = sx * rOut; pos[i * 6 + 4] = 0; pos[i * 6 + 5] = cz * rOut;
    if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.userData.segN = N;
  return geo;
}
function makeSlashTrailMesh(colorHex, innerR, maxW, halfArc, bulge) {
  const geo = makeSlashTrailGeometry(24, innerR, maxW, halfArc, bulge);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.visible = false; return m;
}
function spawnSlashImpact(tx, tz, yaw, dir, colorHex, scale) {
  const sc = scale || 1; const c = colorHex || 0x9df4ff; const dr = dir || 1;
  const g = new THREE.Group(); g.position.set(tx, 1.3, tz); g.rotation.y = yaw || 0; g.scale.set(dr, 1, 1); fxRoot.add(g);
  const geo = makeSlashTrailGeometry(14, 0.35, 0.76, 1.15, 0.1);
  const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const arc = new THREE.Mesh(geo, mat); arc.position.y = 0.1; arc.rotation.x = -0.2; arc.scale.setScalar(sc); g.add(arc);
  const sparks = [];
  for (let i = 0; i < 7; i++) {
    const v = new THREE.Vector3((i % 2 ? 1 : -1) * rand(1.6, 4.4) + dr * 1.4, rand(-0.4, 1.3), rand(1.0, 3.6));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, rand(0.4, 0.85) * sc), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(rand(-0.2, 0.2) * sc, rand(0.45, 1.0) + rand(-0.2, 0.25) * sc, rand(-0.15, 0.15) * sc);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.clone().normalize());
    m.userData.v = v; g.add(m); sparks.push(m);
  }
  S.fx.push({ mesh: g, age: 0, dur: 0.3, update: (grp, t, dt) => {
    arc.material.opacity = 0.95 * Math.pow(1 - t, 1.4); arc.scale.setScalar(sc * (0.85 + t * 0.45)); arc.rotation.y = (t - 0.5) * 0.55 * dr;
    sparks.forEach((m) => { m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(Math.exp(-5 * dt)); m.material.opacity = 1 - t; m.scale.setScalar(1 - t * 0.5); });
  }});
}
const playerGroup = new THREE.Group(); scene.add(playerGroup); playerGroup.visible = false;const playerParts = {};
(function buildPlayerModel() {
  const g = playerGroup;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.032, 8, 30), glowMat(0x65e7ff, 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring); playerParts.ring = ring;
  // ===== v7 치비 보안요원 펭귄 — 매끈한 오뚝이/물방울 실루엣 · 아기 비율 얼굴 · 중앙대 블루 미니 캡 =====
  const peng = new THREE.Group(); g.add(peng); playerParts.peng = peng;
  const pMat = (color, o) => {
    const opt = Object.assign({ roughness: 0.58, metalness: 0.06, flatShading: false }, o || {});
    if (LOW_GPU) {
      const l = { emissive: opt.emissive !== undefined ? opt.emissive : 0x000000, emissiveIntensity: opt.emissiveIntensity !== undefined ? opt.emissiveIntensity : 1, color };
      if (opt.map) l.map = opt.map;
      if (opt.emissiveMap) l.emissiveMap = opt.emissiveMap;
      if (opt.transparent) { l.transparent = true; l.opacity = opt.opacity !== undefined ? opt.opacity : 1; }
      if (opt.depthWrite === false) l.depthWrite = false;
      return new THREE.MeshLambertMaterial(l);
    }
    return new THREE.MeshStandardMaterial(Object.assign({ color }, opt));
  };
  // ---- 1) 몸통: 머리·배가 부드럽게 이어지는 단일 물방울(라테) 실루엣 (목 이음새·튀는 등 없음) ----
  const bodyProfile = new THREE.SplineCurve([
    new THREE.Vector2(0.000, 0.000), new THREE.Vector2(0.150, 0.006), new THREE.Vector2(0.300, 0.048), new THREE.Vector2(0.420, 0.135),
    new THREE.Vector2(0.505, 0.270), new THREE.Vector2(0.548, 0.430), new THREE.Vector2(0.566, 0.610), new THREE.Vector2(0.566, 0.770),
    new THREE.Vector2(0.550, 0.910), new THREE.Vector2(0.524, 1.040), new THREE.Vector2(0.494, 1.160), new THREE.Vector2(0.458, 1.275),
    new THREE.Vector2(0.408, 1.385), new THREE.Vector2(0.342, 1.475), new THREE.Vector2(0.252, 1.548), new THREE.Vector2(0.138, 1.598), new THREE.Vector2(0.000, 1.620)
  ]).getPoints(56);
  const bodyTex = canvasTex(1024, 1024, (ctx, w, h) => {
    // u=0.5(가로 가운데) = 정면(+z), 위 = 머리 꼭대기. 짙은 네이비/차콜 블루 몸 + 크림화이트 배·하트 얼굴 패치.
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#243a61'); bg.addColorStop(0.45, '#1c2f52'); bg.addColorStop(1, '#152545');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // 부드러운 등쪽 음영 (뒤통수 살짝 어둡게)
    const backSh = ctx.createLinearGradient(0, 0, w, 0);
    backSh.addColorStop(0, 'rgba(8,14,26,.22)'); backSh.addColorStop(0.25, 'rgba(8,14,26,0)'); backSh.addColorStop(0.75, 'rgba(8,14,26,0)'); backSh.addColorStop(1, 'rgba(8,14,26,.22)');
    ctx.fillStyle = backSh; ctx.fillRect(0, 0, w, h);
    // 크림화이트 배 + 하트형 얼굴 패치
    const cream = ctx.createLinearGradient(0, 140, 0, 980);
    cream.addColorStop(0, '#fffaf0'); cream.addColorStop(0.55, '#fff5e6'); cream.addColorStop(1, '#ffeeda');
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(512, 665, 110, 300, 0, 0, Math.PI * 2); ctx.fill();      // 배
    ctx.beginPath(); ctx.ellipse(512, 515, 106, 235, 0, 0, Math.PI * 2); ctx.fill();      // 목 연결
    ctx.beginPath(); ctx.ellipse(512, 352, 124, 198, 0, 0, Math.PI * 2); ctx.fill();      // 얼굴
    ctx.beginPath(); ctx.arc(452, 246, 86, 0, Math.PI * 2); ctx.fill();                   // 이마 왼쪽 하트 볼록
    ctx.beginPath(); ctx.arc(572, 246, 86, 0, Math.PI * 2); ctx.fill();                   // 이마 오른쪽 하트 볼록
    // 아주 옅은 크림 음영 (배 아래쪽)
    const sh = ctx.createRadialGradient(512, 790, 20, 512, 790, 210);
    sh.addColorStop(0, 'rgba(255,214,170,.22)'); sh.addColorStop(1, 'rgba(255,214,170,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(512, 785, 94, 185, 0, 0, Math.PI * 2); ctx.fill();
  });
  bodyTex.encoding = THREE.sRGBEncoding; bodyTex.anisotropy = 8;
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 48, Math.PI, Math.PI * 2), pMat(0xffffff, { map: bodyTex, roughness: 0.66, metalness: 0.02, emissive: 0xffffff, emissiveIntensity: 0.16, emissiveMap: bodyTex }));
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true; peng.add(bodyMesh); playerParts.torso = bodyMesh;
  // 작은 꼬리
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), pMat(0x22344f, { roughness: 0.7, emissive: 0x081020, emissiveIntensity: 0.25 }));
  tail.position.set(0, 0.16, -0.50); tail.scale.set(0.95, 0.68, 1.15); tail.rotation.x = -0.45; peng.add(tail);
  // ---- 2) 발: 몸 아래에 살짝 보이는 작고 둥근 오렌지 젤리 발 2개 ----
  playerParts.feet = [];
  const footMat = pMat(0xf58420, { roughness: 0.5, metalness: 0.02, emissive: 0x421c00, emissiveIntensity: 0.34 });
  [-1, 1].forEach((s) => {
    const footG = new THREE.Group(); footG.position.set(s * 0.178, 0.05, 0.215); peng.add(footG);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 16), footMat);
    foot.scale.set(1.18, 0.46, 1.36); foot.rotation.y = s * 0.16; foot.castShadow = true; footG.add(foot);
    [-1, 1].forEach((t) => {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.043, 14, 10), footMat);
      toe.position.set(t * 0.052 - s * 0.006, -0.008, 0.115); toe.scale.set(1.0, 0.55, 1.05); footG.add(toe);
    });
    playerParts.feet.push(footG);
  });
  // ---- 3) 얼굴 그룹 (눈·볼터치·부리·모자) — 고개 갸우뚱/깜빡임용 피벗 ----
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.06, 0.02); peng.add(headPivot); playerParts.headPivot = headPivot; playerParts.eyes = []; playerParts.glints = [];
  const eyeMat = pMat(0x0a1220, { roughness: 0.08, metalness: 0.0, emissive: 0x05080f, emissiveIntensity: 0.35 });
  const whiteGlint = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  [-1, 1].forEach((s) => {
    const ex = s * 0.148, ey = 1.062 - 1.06, ez = 0.482 - 0.02; // headPivot 기준 상대 좌표
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 18), eyeMat);
    eye.position.set(ex, ey, ez); eye.scale.set(1.0, 1.30, 0.42); eye.rotation.y = s * 0.26; headPivot.add(eye); playerParts.eyes.push(eye);
    const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), whiteGlint);
    g1.position.set(ex - 0.024, ey + 0.036, ez + 0.035); g1.scale.set(1, 1.15, 0.45); headPivot.add(g1); playerParts.glints.push(g1);
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), whiteGlint);
    g2.position.set(ex + 0.026, ey - 0.030, ez + 0.036); g2.scale.set(1, 1, 0.45); headPivot.add(g2); playerParts.glints.push(g2);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff98b2, transparent: true, opacity: 0.84, depthWrite: false, toneMapped: false }));
    cheek.position.set(s * 0.225, 0.982 - 1.06, 0.497 - 0.02); cheek.scale.set(1.34, 0.82, 0.16); cheek.rotation.y = s * 0.44; headPivot.add(cheek);
  });
  // 작고 동글납작한 살구빛 오렌지 콩부리 (뾰족한 원뿔 금지)
  const beak = new THREE.Mesh(new THREE.SphereGeometry(0.068, 22, 16), pMat(0xf58a24, { roughness: 0.44, metalness: 0.02, emissive: 0x4a1e00, emissiveIntensity: 0.34 }));
  beak.position.set(0, 0.992 - 1.06, 0.512 - 0.02); beak.scale.set(1.28, 0.84, 0.78); beak.castShadow = true; headPivot.add(beak);
  const beakLow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), pMat(0xdd7418, { roughness: 0.52, metalness: 0.02, emissive: 0x361400, emissiveIntensity: 0.3 }));
  beakLow.position.set(0, 0.956 - 1.06, 0.497 - 0.02); beakLow.scale.set(1.14, 0.52, 0.68); headPivot.add(beakLow);
  // ---- 4) 작은 둥근 네이비/중앙대 블루 미니 캡 (짧은 챙 + 금색 방패 배지 1개) ----
  const cap = new THREE.Group(); cap.position.set(0.025, 1.34 - 1.06, 0.02); cap.rotation.set(-0.08, 0.04, -0.13); headPivot.add(cap); playerParts.cap = cap;
  const capMat = pMat(0x1a57ad, { roughness: 0.48, metalness: 0.12, emissive: 0x06214a, emissiveIntensity: 0.35 });
  const capMat2 = pMat(0x0f3d80, { roughness: 0.5, metalness: 0.12, emissive: 0x04183a, emissiveIntensity: 0.3 });
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.40, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.44), capMat);
  capDome.scale.set(1.0, 0.86, 1.0); capDome.castShadow = true; cap.add(capDome);
  const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.398, 0.022, 12, 44), capMat2);
  capBand.rotation.x = Math.PI / 2; capBand.position.y = 0.060; cap.add(capBand);
  const capPiping = new THREE.Mesh(new THREE.TorusGeometry(0.402, 0.007, 8, 44), glowMat(0xcfe6ff, 0.75));
  capPiping.rotation.x = Math.PI / 2; capPiping.position.y = 0.082; cap.add(capPiping);
  const brim = new THREE.Mesh(new THREE.SphereGeometry(0.215, 26, 14), pMat(0x0a2e66, { roughness: 0.5, metalness: 0.12, emissive: 0x03142e, emissiveIntensity: 0.3 }));
  brim.position.set(0, 0.022, 0.36); brim.scale.set(1.24, 0.14, 0.9); brim.rotation.x = 0.08; brim.castShadow = true; cap.add(brim);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.022, 6), glowMat(0xffd86b, 0.96));
  badge.rotation.x = Math.PI / 2; badge.rotation.z = Math.PI / 6; badge.position.set(0, 0.16, 0.368); cap.add(badge);
  const badgeDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), glowMat(0x9fd0ff, 0.95));
  badgeDot.position.set(0, 0.16, 0.384); badgeDot.scale.z = 0.6; cap.add(badgeDot);
  // ---- 5) 작고 동글동글한 날개(지느러미) — 옆구리에 자연스럽게 붙은 모양 ----
  const wingMat = pMat(0x2e4a72, { roughness: 0.6, metalness: 0.05, emissive: 0x0b1830, emissiveIntensity: 0.35 });
  const lWing = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), wingMat);
  lWing.position.set(-0.615, 0.72, 0.04); lWing.scale.set(0.37, 1.02, 0.70); lWing.rotation.z = -0.34; lWing.rotation.x = 0.06; lWing.castShadow = true; peng.add(lWing); playerParts.lWing = lWing; lWing.userData.baseZ = -0.34;
  const rWing = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), wingMat);
  rWing.position.set(0.615, 0.72, 0.04); rWing.scale.set(0.37, 1.02, 0.70); rWing.rotation.z = 0.34; rWing.rotation.x = 0.06; rWing.castShadow = true; peng.add(rWing); playerParts.rWing = rWing; rWing.userData.baseZ = 0.34;
  // 가슴 보안 ID 카드 (작고 귀엽게)
  const chestGlow = addBox(peng, 0.075, 0.09, 0.02, 0.175, 0.615, 0.545, pMat(0xf4faff, { roughness: 0.5 }));
  addBox(peng, 0.075, 0.025, 0.024, 0.175, 0.648, 0.548, glowMat(0x65e7ff, 0.9));
  addBox(peng, 0.032, 0.032, 0.028, 0.175, 0.694, 0.548, glowMat(0xffd86b, 0.95)); playerParts.chestGlow = chestGlow;
  // ---- 6) 무기 피벗 + 시안 에너지 검 (게임 플레이용 · 타이틀에서는 숨김) ----
  const weaponPivot = new THREE.Group(); weaponPivot.position.set(0.545, 0.70, 0.08); g.add(weaponPivot);
  const sword = new THREE.Group(); weaponPivot.add(sword);
  addBox(sword, 0.062, 0.062, 0.34, 0, 0, 0.02, stdMat(0x18283f, { metalness: 0.6, roughness: 0.5 }));
  addBox(sword, 0.095, 0.095, 0.09, 0, 0, -0.185, glowMat(0xffd86b, 0.95));
  addBox(sword, 0.34, 0.062, 0.08, 0, 0, 0.19, glowMat(0xffe08a, 0.95));
  addBox(sword, 0.09, 0.095, 0.1, 0, 0, 0.19, glowMat(0x65e7ff, 1));
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x65e7ff, emissiveIntensity: 0.9, metalness: 0.85, roughness: 0.22, flatShading: true });
  addBox(sword, 0.12, 0.034, 0.98, 0, 0, 0.72, bladeMat);
  addBox(sword, 0.045, 0.045, 0.9, 0, 0, 0.7, glowMat(0xffffff, 0.9));
  const bladeTipGeo = new THREE.ConeGeometry(0.078, 0.25, 4); bladeTipGeo.rotateX(Math.PI / 2); const bladeTip = new THREE.Mesh(bladeTipGeo, bladeMat); bladeTip.scale.set(1, 0.42, 1); bladeTip.position.set(0, 0, 1.33); sword.add(bladeTip);
  playerParts.bladeGlow = addGlowSprite(sword, '#8fefff', 0.95, 0, 0, 0.76, 0.3);
  weaponPivot.rotation.set(-0.28, 0.62, 0.12); playerParts.weaponPivot = weaponPivot; playerParts.sword = sword;
  const trailGroup = new THREE.Group(); trailGroup.position.set(0, 0.74, 0.05); trailGroup.visible = false; g.add(trailGroup);
  const slashOuter = makeSlashTrailMesh(0x8fefff, 0.8, 1.05, 1.15, 0.085); trailGroup.add(slashOuter);
  const slashCore = makeSlashTrailMesh(0xffffff, 0.76, 0.28, 1.08, 0.07); slashCore.position.y = 0.02; trailGroup.add(slashCore);
  const slashGold = makeSlashTrailMesh(0xffe08a, 0.83, 0.66, 1.0, 0.075); slashGold.position.y = -0.01; trailGroup.add(slashGold);
  playerParts.trailGroup = trailGroup; playerParts.slashOuter = slashOuter; playerParts.slashCore = slashCore; playerParts.slashGold = slashGold;
  const shield = new THREE.Mesh(new THREE.CircleGeometry(0.8, 6), new THREE.MeshBasicMaterial({ color: 0x77ebff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); shield.position.set(0, 0.78, 0.6); g.add(shield); playerParts.shield = shield;
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); shieldRim.position.copy(shield.position); g.add(shieldRim); playerParts.shieldRim = shieldRim;
  const pl = new THREE.PointLight(0xbfe0ff, 0.85, 7); pl.position.set(0, 1.05, 0.42); g.add(pl); playerParts.light = pl;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
})();const safeGroup = new THREE.Group(); scene.add(safeGroup); safeGroup.visible = false;
(function buildSafe() {const halo = addGlowSprite(safeGroup, '#6feaff', 2.2, 0, 0, 0, 0.5); safeGroup.userData.halo = halo;const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: safeTexture, transparent: true, depthWrite: false, toneMapped: false }));sp.scale.set(1.15, 1.15, 1); safeGroup.add(sp); safeGroup.userData.sprite = sp;const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 6, 26), glowMat(0xffd86b, 0.55)); ring.rotation.x = Math.PI / 2; safeGroup.add(ring); safeGroup.userData.ring = ring;const pl = new THREE.PointLight(0x65e7ff, 0.9, 5); safeGroup.add(pl);})();function buildThreatModel(key) {const col = key === 'red' ? 0xff3b4e : key === 'blue' ? 0x3b82ff : 0x35d07f;const css = '#' + col.toString(16).padStart(6, '0');const glowM = (c) => new THREE.MeshStandardMaterial({ color: 0x0a1426, emissive: c, emissiveIntensity: 1.0, metalness: 0.45, roughness: 0.3, flatShading: true });const solid = new THREE.MeshStandardMaterial({ color: 0x0c1a30, emissive: col, emissiveIntensity: 0.42, metalness: 0.5, roughness: 0.34, flatShading: true });const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, toneMapped: false });const edge = (m) => { m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat)); return m; };const g = new THREE.Group();const core = new THREE.Group(); core.position.y = 1.35; g.add(core);const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.055, 6, 30), glowMat(col, 0.9)); baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.06; g.add(baseRing);const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 4.8, 14, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.085, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));beacon.position.y = 2.35; g.add(beacon);let spinB = null, spinCore = false;if (key === 'red') {const head = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.62, 4), solid); head.rotation.x = Math.PI / 2; head.position.z = 0.26; core.add(edge(head));const tail = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowM(col)); tail.position.z = -0.86; core.add(edge(tail));
[-1, 1].forEach((s) => { const fin = addBox(core, 0.1, 0.56, 0.6, s * 0.4, 0.08, -0.48, glowM(col)); fin.rotation.y = s * 0.5; edge(fin); });const sq = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 6, 4), glowMat(0xffffff, 0.85)); sq.position.z = -0.16; sq.rotation.z = Math.PI / 4; core.add(sq); spinB = sq;} else if (key === 'blue') {const shardMat = glowM(col);
[[0, 0.22, 0, 0.66, 0.5, 0.6, 0.12], [0, -0.46, 0.05, 0.62, 0.34, 0.56, -0.1], [-0.44, 0.04, 0.06, 0.26, 0.64, 0.54, 0.26], [0.44, 0.08, -0.04, 0.24, 0.6, 0.56, -0.24]].forEach(([x, y, z, w, h, d, ry], i) => { const m = addBox(core, w, h, d, x, y, z, i % 2 ? solid : shardMat); m.rotation.y = ry; m.rotation.z = ry * 0.45; edge(m); });const crack = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 4, 4), glowMat(0xdfe9ff, 0.85)); crack.rotation.z = Math.PI / 4; core.add(crack); spinB = crack; spinCore = true;} else {const body = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.02, 6), solid); body.position.y = -0.26; core.add(edge(body));const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), glowM(col)); head.position.y = 0.5; core.add(edge(head));const card = addBox(core, 0.68, 0.42, 0.08, 0.58, 0.1, 0.28, solid); card.rotation.y = -0.4; card.rotation.z = -0.12; edge(card);const line = addBox(core, 0.26, 0.05, 0.09, 0.54, 0.14, 0.34, glowMat(0xffffff, 0.9)); line.rotation.y = -0.4;const halo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 6, 3), glowMat(col, 0.85)); halo.position.y = 0.12; halo.rotation.z = Math.PI / 2; core.add(halo); spinB = halo;}const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.035, 8, 28), glowMat(col, 0.7)); ring.position.y = 1.35; g.add(ring);const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.02, 6, 22), glowMat(0xffffff, 0.28)); ring2.position.y = 1.35; ring2.rotation.y = 1.2; g.add(ring2);const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: threatIcons[key], transparent: true, depthWrite: false, toneMapped: false }));icon.scale.set(1.42, 1.42, 1); icon.position.y = 3.25; g.add(icon);const glow = addGlowSprite(g, css, 2.3, 0, 1.3, 0, 0.3);const pl = new THREE.PointLight(col, 1.5, 7); pl.position.y = 1.5; g.add(pl);g.userData = { core, ring, ring2, icon, glow, pl, key, baseY: 1.35, spinB, spinCore, baseRing, beacon };if (LOW_GPU) pl.visible = false;return g;}function buildGuardianModel(colorHex, iconGlyph) {const g = new THREE.Group();const dark = stdMat(0x131f36, { metalness: 0.45, roughness: 0.48 });const accent = new THREE.MeshStandardMaterial({ color: 0x13243c, emissive: colorHex, emissiveIntensity: 0.95, metalness: 0.4, roughness: 0.35 });addCyl(g, 0.3, 0.52, 1.25, 0, 1.02, 0, dark, 10);addCyl(g, 0.2, 0.3, 0.75, 0, 0.4, 0, stdMat(0x0b1322), 10);const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10), dark); head.position.y = 1.9; g.add(head);addBox(g, 0.42, 0.11, 0.16, 0, 1.92, 0.23, accent);addBox(g, 0.7, 0.18, 0.34, 0, 1.45, 0, accent);addBox(g, 0.12, 0.8, 0.12, -0.52, 1.05, 0.1, dark); addBox(g, 0.12, 0.8, 0.12, 0.52, 1.05, 0.1, dark);const sp = makeTextSprite(iconGlyph, { w: 256, h: 256, fontSize: 134, scale: [1.45, 1.45], bg: 'rgba(7,16,34,.72)', border: '#' + colorHex.toString(16).padStart(6, '0'), color: '#f4fcff' });sp.position.y = 2.95; g.add(sp);const glow = addGlowSprite(g, '#' + colorHex.toString(16).padStart(6, '0'), 2.4, 0, 1.2, 0, 0.45);const pl = new THREE.PointLight(colorHex, 1.2, 6); pl.position.y = 1.5; g.add(pl);const guard = new THREE.Mesh(new THREE.IcosahedronGeometry(1.32, 1), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.16, wireframe: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));guard.position.y = 1.35; g.add(guard);g.userData = { sp, glow, pl, accent, guard, guardFlash: 0, blockKick: 0 };if (LOW_GPU) pl.visible = false;return g;}function buildMiniBossModel() {const g = new THREE.Group();const clothMat = stdMat(0x1a1236, { metalness: 0.25, roughness: 0.62 });const purple = new THREE.MeshStandardMaterial({ color: 0x27164f, emissive: 0x9b5cff, emissiveIntensity: 1.25, metalness: 0.35, roughness: 0.35 });addCyl(g, 0.28, 1.05, 2.2, 0, 1.1, 0, clothMat, 9);addCyl(g, 0.34, 0.58, 1.0, 0, 2.2, 0, clothMat, 9);const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), stdMat(0x0d0e20, { roughness: 0.5 })); head.position.y = 2.95; g.add(head);addBox(g, 0.58, 0.14, 0.2, 0, 2.98, 0.28, purple);const hornMat = stdMat(0x5a3b91, { metalness: 0.45, roughness: 0.36 });const h1 = addBox(g, 0.14, 0.65, 0.14, -0.27, 3.42, 0, hornMat); h1.rotation.z = 0.35;const h2 = addBox(g, 0.14, 0.65, 0.14, 0.27, 3.42, 0, hornMat); h2.rotation.z = -0.35;const book = addBox(g, 0.95, 0.14, 0.7, -1.05, 2.1, 0.3, stdMat(0x3a2a10, { metalness: 0.45, roughness: 0.45 })); book.rotation.y = 0.4; book.rotation.z = 0.15;addBox(g, 0.75, 0.06, 0.5, -1.05, 2.19, 0.3, glowMat(0xffd86b, 0.75)).rotation.y = 0.4;const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.045, 8, 38), glowMat(0xb388ff, 0.7)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; g.add(ring);addGlowSprite(g, '#b388ff', 5.2, 0, 1.4, 0, 0.34);const pl = new THREE.PointLight(0xa56cff, 2.4, 13); pl.position.set(0, 2.3, 0.3); g.add(pl);const guard = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1), new THREE.MeshBasicMaterial({ color: 0xc39bff, transparent: true, opacity: 0.13, wireframe: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));guard.position.y = 2.05; g.add(guard);g.userData = { ring, book, pl, purple, guard, guardFlash: 0, blockKick: 0 };if (LOW_GPU) pl.visible = false;return g;}function buildFinalBossModel() {const g = new THREE.Group();const coatMat = stdMat(0x151929, { metalness: 0.48, roughness: 0.46 });const gold = new THREE.MeshStandardMaterial({ color: 0x3c2b0c, emissive: 0xffb33e, emissiveIntensity: 1.15, metalness: 0.5, roughness: 0.32 });const redGlow = new THREE.MeshStandardMaterial({ color: 0x3a0d16, emissive: 0xff354d, emissiveIntensity: 1.5, metalness: 0.35, roughness: 0.28 });addCyl(g, 0.34, 1.15, 2.35, 0, 1.2, 0, coatMat, 10);addCyl(g, 0.42, 0.65, 1.08, 0, 2.45, 0, coatMat, 10);const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), stdMat(0x0c0f1b, { roughness: 0.42 })); head.position.y = 3.25; g.add(head);addCyl(g, 0.52, 0.52, 0.08, 0, 3.58, 0, stdMat(0x0a0c16, { metalness: 0.3, roughness: 0.6 }), 16);addCyl(g, 0.3, 0.36, 0.38, 0, 3.78, 0, stdMat(0x0a0c16, { metalness: 0.3, roughness: 0.6 }), 14);addBox(g, 0.54, 0.12, 0.2, 0, 3.27, 0.3, redGlow);addBox(g, 0.18, 0.9, 0.1, -0.3, 2.35, 0.48, gold).rotation.z = 0.15;addBox(g, 0.18, 0.9, 0.1, 0.3, 2.35, 0.48, gold).rotation.z = -0.15;addBox(g, 0.9, 0.72, 0.3, 1.15, 1.15, 0.18, stdMat(0x231a0c, { metalness: 0.55, roughness: 0.4 }));addBox(g, 0.38, 0.12, 0.34, 1.15, 1.56, 0.18, gold);addGlowSprite(g, '#ff9f3c', 1.4, 1.15, 1.2, 0.3, 0.45);const docs = [];for (let i = 0; i < 6; i++) {const d = addBox(g, 0.5, 0.06, 0.68, Math.cos(i / 6 * Math.PI * 2) * 1.9, 1.7 + (i % 2) * 0.45, Math.sin(i / 6 * Math.PI * 2) * 1.9, glowMat(i % 2 ? 0xffc05d : 0xff5a6c, 0.88));d.rotation.y = -i / 6 * Math.PI * 2; docs.push(d);}const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.05, 8, 42), glowMat(0xff8c45, 0.65)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.45; g.add(ring);const aura = addGlowSprite(g, '#ff6b4a', 6.6, 0, 1.7, 0, 0.28);const pl = new THREE.PointLight(0xff8f45, 2.8, 15); pl.position.set(0, 2.6, 0.4); g.add(pl);const guard = new THREE.Mesh(new THREE.IcosahedronGeometry(2.05, 1), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.11, wireframe: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));guard.position.y = 2.15; g.add(guard);g.userData = { ring, docs, aura, pl, gold, redGlow, guard, guardFlash: 0, blockKick: 0 };if (LOW_GPU) pl.visible = false;return g;}const UI = {hearts: $('hearts'), parryCount: $('parryCount'), comboBadge: $('comboBadge'), comboCount: $('comboCount'),sealBadge: $('sealBadge'), sealText: $('sealText'), guardCd: $('guardCd'), guardCdFill: $('guardCdFill'),riposteHint: $('riposteHint'), riposteKey: $('riposteKey'), timer: $('timer'), timerFill: $('timerFill'),zonePill: $('zonePill'), bottomHint: $('bottomHint'), fairyHint: $('fairyHint'), fairyHintText: $('fairyHintText'),toastStack: $('toastStack'), banner: $('banner'), bannerInner: $('bannerInner'), popupLayer: $('popupLayer'),subtitleBar: $('subtitleBar'), introQuote: $('introQuote'), modalOverlay: $('modalOverlay'), modalSlot: $('modalSlot'),bossBar: $('bossBar'), bossName: $('bossName'), bossPhase: $('bossPhase'), bossSegs: $('bossSegs'),stepsStrip: $('stepsStrip'), titleScreen: $('titleScreen'), bestRecord: $('bestRecord'),vignette: $('vignette'), flash: $('flash'),chainBadge: $('chainBadge'), chainCount: $('chainCount'), chainNote: $('chainNote'),pauseOverlay: $('pauseOverlay'), pauseDiffNow: $('pauseDiffNow'), titleDiffDesc: $('titleDiffDesc'), pauseDiffDesc: $('pauseDiffDesc'),bossBrief: $('bossBrief'), briefKicker: $('briefKicker'), briefProgress: $('briefProgress'), briefDots: $('briefDots'), briefIcon: $('briefIcon'), briefTitle: $('briefTitle'), briefDesc: $('briefDesc'), judgePop: $('judgePop')
};let bannerTimeout = null, subtitleTimeout = null, fairyTimeout = null; let titleHideTimer = 0, entranceTimer = 0;function updateHearts(shake) {let h = '';for (let i = 0; i < S.maxHp; i++) { const rem = S.hp - i; const cls = rem >= 1 ? '' : rem >= 0.5 ? ' half' : ' off'; h += `<span class="heart${cls}">♥</span>`; }UI.hearts.innerHTML = h;if (shake) { UI.hearts.classList.remove('lose'); void UI.hearts.offsetWidth; UI.hearts.classList.add('lose'); }}function updateHudBadges() {UI.parryCount.textContent = String(S.parrySuccess);UI.comboBadge.classList.toggle('show', S.combo >= 2);UI.comboCount.textContent = 'x' + S.combo;const k = keyPreset();UI.riposteKey.textContent = k.attackLabel;}function updateSealBadge() {if (S.zone === 1 && S.zone1) {const n = [0, 1, 2].filter((i) => lanterns[1][i] && lanterns[1][i].on).length;UI.sealText.textContent = `봉인 — 등불 ${n}/3`;UI.sealBadge.classList.add('show');} else if (S.zone === 2 && S.zone2) {UI.sealText.textContent = S.zone2.mobsKilled >= 3 ? '봉인 해제 — 법정 개방' : `봉인 — 등불 ${S.zone2.mobsKilled}/3`;UI.sealBadge.classList.add('show');} else if (S.zone === 3) {UI.sealText.textContent = '최종 봉인 — 외부반출 관문';UI.sealBadge.classList.add('show');} else {UI.sealBadge.classList.remove('show');}}function updateSteps(n) {S.stepsActive = Math.max(S.stepsActive, n);UI.stepsStrip.querySelectorAll('.stepChip').forEach((el) => {el.classList.toggle('on', Number(el.dataset.step) < S.stepsActive);});}function fmtCountdown(elapsed) {const rem = Math.max(0, MAX_TIME - elapsed);const total = Math.floor(rem * WORLD_TIME_PER_SEC);const hh = Math.floor(total / 3600), mm = Math.floor((total % 3600) / 60), ss = total % 60;return `T-${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;}function fmtElapsed(sec) {const s = Math.max(0, Math.floor(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;}function updateHud() {UI.timer.textContent = fmtCountdown(S.elapsed);UI.timer.classList.toggle('low', S.elapsed > 195);UI.timerFill.style.width = `${clamp((1 - S.elapsed / MAX_TIME) * 100, 0, 100)}%`;UI.parryCount.textContent = String(S.parrySuccess);UI.comboBadge.classList.toggle('show', S.combo >= 2);UI.comboCount.textContent = 'x' + S.combo;UI.riposteKey.textContent = keyPreset().attackLabel;const cd = Math.max(0, S.guardReadyAt - S.time);if (cd > 0.001 && S.running) {UI.guardCd.classList.add('show'); UI.guardCd.classList.remove('ready');UI.guardCdFill.style.width = `${100 * (1 - cd / Math.max(0.001, S.guardCdTotal || 1))}%`;UI.guardCd.querySelector('span').textContent = '패링 준비 ' + cd.toFixed(1) + 's';} else {UI.guardCd.classList.remove('show');}const hint = contextHint();if (hint !== UI.bottomHint.dataset.last) { UI.bottomHint.innerHTML = hint; UI.bottomHint.dataset.last = hint; }UI.zonePill.textContent = S.zone === 1 ? '1구역 · 연구동 로비' : S.zone === 2 ? '2구역 · 인사·법무 구역' : S.zone === 3 ? '3구역 · 연구환경·외부반출 관문' : '펭키퍼 · 대기';const ci = S.chainInfo;if (ci && S.running && !S.modal && !S.paused) {UI.chainBadge.classList.add('show');UI.chainCount.textContent = ci.got + '/' + ci.total;UI.chainBadge.classList.toggle('done', ci.got >= ci.total);UI.chainNote.textContent = ci.got >= ci.total ? '달성 — 가드 브레이크!' : ci.got > 0 ? '한 번 더 패링!' : '2연속 패링으로 가드를 깨라';} else UI.chainBadge.classList.remove('show');const rip = findRiposteTarget(true);const showRip = !!rip && S.running && !S.modal && !S.paused;UI.riposteHint.classList.toggle('show', showRip);if (rip) {const tag = rip.kind === 'miniboss' ? ` (연격 ${rip.breakHits || 0}/${rip.breakCap || 3})` : '';const label = (rip.kind === 'miniboss' || rip.kind === 'finalboss') ? '⚔️ 공격! ' + keyPreset().attackLabel + ' — ' + rip.def.name + tag : '⚔️ 공격! ' + keyPreset().attackLabel + ' — 가드 브레이크!';UI.riposteHint.innerHTML = label;}const inP3 = S.boss && S.boss.kind === 'finalboss' && !!S.boss.channelActive;const chanOn = !!inP3 && S.running && !S.modal;if (chanOn !== document.body.classList.contains('channeling')) document.body.classList.toggle('channeling', chanOn);const bossOn = !!(S.boss && !S.boss.dead);if (bossOn !== document.body.classList.contains('bossActive')) document.body.classList.toggle('bossActive', bossOn);const stepsOn = UI.stepsStrip.classList.contains('show');if (stepsOn !== document.body.classList.contains('stepsOn')) document.body.classList.toggle('stepsOn', stepsOn); positionTutBadge(); }function contextHint() {const k = keyPreset();if (S.boss && S.boss.kind === 'finalboss' && S.boss.channelActive) { return `<span class="hk">${fmtKeys('{guard}')}</span> 패링 — 골드 링에 수축 링이 딱 겹치는 순간! <b>서명·날짜·워터마크</b> 복구!`; }if (S.zone === 1 && S.zone1 && S.zone1.activeThreat && !S.zone1.threatIntroShown) { return `<span class="hk">${fmtKeys('{guard}')}</span> 패링 — 링이 딱 겹치는 순간!`; }if (S.zone === 1 && S.zone1 && S.zone1.activeThreat) {const def = THREATS[S.zone1.activeThreat.color];return `${def.icon} <b>${def.name}</b> 출현 — <span class="hk">${fmtKeys('{guard}')}</span> 패링 타이밍!`;}if (S.zone === 2 && S.zone2 && S.zone2.activeMob) {return `수호 몹 <b>${S.zone2.activeMob.def.name}</b> — <span class="hk">${fmtKeys('{guard}')}</span> 패링 → <span class="hk">${fmtKeys('{attack}')}</span> 공격!`;}if (S.boss && S.boss.kind === 'miniboss') return `미니보스 — <span class="hk">${fmtKeys('{guard}')}</span> 패링 → <span class="hk">${fmtKeys('{attack}')}</span> 공격!`;if (S.zone === 3) return `<span class="hk">${fmtKeys('{guard}')}</span> 패링 · <span class="hk">${fmtKeys('{attack}')}</span> 공격 — 딱 두 개만!`;return `이동 <span class="hk">${fmtKeys('{move}')}</span> · 패링 <span class="hk">${fmtKeys('{guard}')}</span> · 공격 <span class="hk">${fmtKeys('{attack}')}</span>`;}
function showToast(text, tone, dur) {const el = document.createElement('div'); el.className = 'toast' + (tone ? ' ' + tone : ''); el.innerHTML = text;UI.toastStack.appendChild(el);while (UI.toastStack.children.length > 3) UI.toastStack.removeChild(UI.toastStack.firstChild);setTimeout(() => { el.classList.add('out'); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 360); }, (dur || 2800) * TEMPO);}function showBanner(title, sub, dur, gold) {clearTimeout(bannerTimeout);UI.bannerInner.innerHTML = `<div class="bannerTitle${gold ? ' gold' : ''}">${title}</div>` + (sub ? `<div class="bannerSub">${sub}</div>` : '');UI.banner.classList.add('show');bannerTimeout = setTimeout(() => UI.banner.classList.remove('show'), (dur || 2500) * TEMPO);}let tutHideTimer = 0;
function escHtmlText(v) { return String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function showTutHint(kind, t, dur) {
  const el = $('tutBadge'); if (!el) return;
  if (!S.tut) S.tut = { step: '', done: false };
  const k = keyPreset(); const gl = escHtmlText(k.guardLabel), al = escHtmlText(k.attackLabel);
  let html = '';
  if (kind === 'parry') { S.tut.step = 'parry'; html = '링이 겹칠 때 <span class="tk">' + gl + '</span> 패링!'; }
  else if (kind === 'attack') { S.tut.step = 'attack'; html = '좋았어! 지금 <span class="tk">' + al + '</span> 공격!'; }
  else if (kind === 'guardBlock') { S.tut.step = 'guardBlock'; html = '방어 중! 먼저 <span class="tk">' + gl + '</span>로 패링해 봐'; }
  else if (kind === 'done') { S.tut.step = 'done'; html = '완벽! 이렇게 막고 베면 돼'; }
  el.innerHTML = html;
  el.classList.toggle('done', kind === 'done');
  el.classList.add('show');
  if (t) { S.tut.x = t.x; S.tut.z = t.z; }
  const tg = $('tGuard'), ta = $('tAttack');
  if (tg) tg.classList.toggle('tutGlow', kind === 'parry' && !!touchUIOn);
  if (ta) ta.classList.toggle('tutGlow', kind === 'attack' && !!touchUIOn);
  clearTimeout(tutHideTimer);
  const hold = dur || (kind === 'parry' ? 3800 : kind === 'guardBlock' ? 2600 : 3400);
  const shownStep = S.tut.step;
  tutHideTimer = setTimeout(() => { if (S.tut && S.tut.step === shownStep) { const e = $('tutBadge'); if (e) e.classList.remove('show'); if (tg) tg.classList.remove('tutGlow'); if (ta) ta.classList.remove('tutGlow'); } }, hold);
  positionTutBadge();
}
function hideTutHint() {
  clearTimeout(tutHideTimer);
  const el = $('tutBadge'); if (el) el.classList.remove('show');
  const tg = $('tGuard'), ta = $('tAttack'); if (tg) tg.classList.remove('tutGlow'); if (ta) ta.classList.remove('tutGlow');
}
function positionTutBadge() {
  const el = $('tutBadge'); if (!el || !el.classList.contains('show')) return;
  if (!S.tut || S.tut.x === undefined || S.tut.z === undefined) return;
  const v = new THREE.Vector3(S.tut.x, 2.7, S.tut.z).project(camera);
  if (!isFinite(v.x) || !isFinite(v.y) || v.z > 1 || v.z < -1) return;
  el.style.left = clamp((v.x * 0.5 + 0.5) * 100, 14, 86) + '%';
  el.style.top = clamp((-v.y * 0.5 + 0.5) * 100, 12, 72) + '%';
}
function showPopup(text, color, x, y) {const el = document.createElement('div'); el.className = 'popup'; el.style.color = color || '#fff4cf';if (x !== undefined) el.style.left = x + '%'; if (y !== undefined) el.style.top = y + '%';el.textContent = text; UI.popupLayer.appendChild(el);setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1200);}function showJudgePop(grade, delta) {S.lastJudge = grade; S.lastJudgeAt = S.time; const el = UI.judgePop; if (!el) return; el.className = 'judgePop ' + grade; el.textContent = grade === 'perfect' ? 'PERFECT!' : grade === 'good' ? 'GOOD' : 'MISS'; el.dataset.delta = (delta === undefined ? 0 : delta).toFixed(3); void el.offsetWidth; el.classList.add('show');}function clearToasts() { if (UI.toastStack) UI.toastStack.innerHTML = ''; }function hideBanner() { clearTimeout(bannerTimeout); if (UI.banner) UI.banner.classList.remove('show'); }function showSubtitle(text, dur) {clearTimeout(subtitleTimeout); UI.subtitleBar.innerHTML = text; UI.subtitleBar.classList.add('show');subtitleTimeout = setTimeout(() => UI.subtitleBar.classList.remove('show'), (dur || 2600) * TEMPO);}function hideSubtitle() { clearTimeout(subtitleTimeout); UI.subtitleBar.classList.remove('show'); }function showFairyHint(text, force, dur) {if (!S.running && !force) return;clearTimeout(fairyTimeout);UI.fairyHintText.textContent = fmtKeys(text);UI.fairyHint.classList.add('show');S.safeHintUntil = nowSec() + 4.2;S.safeHintCd = 7.5;if (soundOn) sfx('fairy');const sp = safeGroup.userData.sprite; if (sp) sp.scale.set(1.38, 1.38, 1);fairyTimeout = setTimeout(() => { UI.fairyHint.classList.remove('show'); }, (dur || 4300) * TEMPO);}function hideFairyHint() { clearTimeout(fairyTimeout); UI.fairyHint.classList.remove('show'); }function showIntroQuote() {UI.introQuote.classList.add('show');setTimeout(() => UI.introQuote.classList.remove('show'), 1800);}const BOSS_BRIEFS = {
  miniboss: { kicker: 'BOSS BRIEFING · 미니보스', steps: [
    { icon: '👤', tone: 'boss', title: '미니보스 · 내부자 그림자', body: '2구역 법정에 숨어든 내부자 — 법과 제도를 우회하려 합니다.' },
    { icon: '⚠️', tone: 'warn', title: '경고', body: '“제21조 보안대책? 난 제31조 제4호를 노린다.”' },
    { icon: '📜', tone: 'info', title: '패턴 힌트', body: '① 제31조 제4호 — 직선 레인\n② 권한 오용 — 2연속 링\n③ 규정 우회 — 직선 → 부채꼴' },
    { icon: '🎮', tone: 'key', title: '이렇게 싸워요', body: '수축 링이 원에 딱 겹치면 {guard} 패링!\n{attack} 공격으로 연타!' }
  ] },
  finalboss: { kicker: 'BOSS BRIEFING · 최종 보스', steps: [
    { icon: '🏴', tone: 'boss', title: '최종 보스 · 유출 브로커', body: '외부반출 문을 지키는 마지막 방어전 — 산업기술보호법 제11조.' },
    { icon: '⚠️', tone: 'warn', title: '경고', body: '“승인 도장 없이 나가겠다!”\n페이즈 2에서 링이 더 빨라집니다.' },
    { icon: '📜', tone: 'info', title: '패턴 힌트', body: '① 승인 없는 반출 — 직선 레인\n② 연구정보시스템 침입 — 3연속 링\n③ 연구노트 기록 조작 — 골드 링\n➕ 색깔 발판 퀴즈 — 정답 발판 위로!' },
    { icon: '🎮', tone: 'key', title: '이렇게 싸워요', body: '수축 링이 원에 딱 겹치면 {guard} 패링!\n정중앙 PERFECT · 조금 이르거나 늦으면 GOOD\n가드 브레이크 → {attack} 공격!' }
  ] }
};
let briefSchedule = null;
function showBossBrief(kind, onDone) {
  const cfg = BOSS_BRIEFS[kind]; if (!cfg) { if (onDone) onDone(); return; }
  hideBossBrief();
  S.brief = { kind, step: 0, total: cfg.steps.length, active: true, onDone };
  UI.bossBrief.classList.remove('hidden', 'out');
  renderBossBriefStep();
  scheduleBossBriefAuto();
}
function renderBossBriefStep() {
  const br = S.brief; if (!br) return; const cfg = BOSS_BRIEFS[br.kind]; const st = cfg.steps[br.step];
  UI.briefKicker.textContent = cfg.kicker;
  UI.briefProgress.textContent = (br.step + 1) + ' / ' + br.total;
  UI.briefDots.innerHTML = cfg.steps.map((_, n) => `<span class="briefDot${n === br.step ? ' on' : n < br.step ? ' done' : ''}"></span>`).join('');
  UI.briefIcon.textContent = st.icon;
  UI.briefTitle.textContent = st.title;
  UI.briefDesc.innerHTML = fmtKeys(st.body).replace(/\n/g, '<br>');
  const card = $('briefCard'); if (card) { card.dataset.tone = st.tone || 'info'; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }
  if (soundOn) sfx('step');
}
function scheduleBossBriefAuto() {
  if (briefSchedule) { briefSchedule.cancelled = true; }
  briefSchedule = schedule(2.4, () => advanceBossBrief());
}
function advanceBossBrief() {
  const br = S.brief; if (!br || !br.active) return;
  if (br.step + 1 < br.total) { br.step++; renderBossBriefStep(); scheduleBossBriefAuto(); if (soundOn) sfx('tele'); }
  else finishBossBrief();
}
function finishBossBrief() {
  const br = S.brief; if (!br || !br.active) return;
  br.active = false; if (briefSchedule) { briefSchedule.cancelled = true; briefSchedule = null; }
  S.brief = null;
  UI.bossBrief.classList.add('out');
  setTimeout(() => { if (!S.brief) { UI.bossBrief.classList.add('hidden'); UI.bossBrief.classList.remove('out'); } }, 280);
  const cb = br.onDone; if (cb) cb();
}
function hideBossBrief() {
  if (briefSchedule) { briefSchedule.cancelled = true; briefSchedule = null; }
  S.brief = null;
  if (UI.bossBrief) { UI.bossBrief.classList.add('hidden'); UI.bossBrief.classList.remove('out'); }
}
const PUZZLES = [
  { id: 'threats', type: 'choice', kicker: 'LEARNING PUZZLE 1 · 3대 위험요소', title: '보안 문 열기 — 3대 위험요소', intro: '1주차 3대 위험요소를 맞히면 보안 문이 열립니다!', src: '1주차 · 연구보안 개념과 중요성',
    rounds: [
      { q: '도면과 소스코드가 몰래 바뀌었다 — 어떤 위험요소일까?', answer: 1, expl: '위·변조(파손) — 도면·소스코드가 몰래 바뀌는 위협! 3대 위험요소 = 채용(scout) · 위·변조(파손) · 유출', hint: '도면이 “바뀐” 것에 주목! 파손·변조를 뜻하는 카드!' },
      { q: '외국 기업이 연구원에게 거액을 제안하며 접촉했다 — 어떤 위험요소일까?', answer: 0, expl: '채용(scout) — 사람을 빼가려는 제안도 3대 위험요소 중 하나!', hint: '사람을 빼가는 제안 — scout!' },
      { q: '연구개발 산출물과 연구내용이 연구소 밖으로 새어 나갔다 — 어떤 위험요소일까?', answer: 2, expl: '유출 — 연구개발 산출물·연구내용이 밖으로 나가는 위협!', hint: '밖으로 “새어 나갔다” = 유출!' }
    ],
    choices: [
      { icon: '🟢', label: '채용(scout)', sub: '사람을 빼가는 제안' },
      { icon: '🔵', label: '위·변조(파손)', sub: '도면·소스코드가 변조' },
      { icon: '🔴', label: '유출', sub: '연구내용이 밖으로' }
    ] },
  { id: 'traits', type: 'ox', kicker: 'LEARNING PUZZLE 2 · 연구보안 3특성', title: '상황 OX — 연구보안 3특성', intro: '3가지 상황을 O / X로 빠르게 판별해 보세요!', src: '1주차 · 준거성 · 예방성 · 과정성',
    rounds: [
      { q: '연구보안은 연구개발이 끝난 뒤에만 하면 된다.', answer: 1, expl: 'X — 과정성: 연구개발 전 과정에 걸쳐 연속적으로 관리!', hint: '전 과정(기획→수행→결과) 동안 계속해야 해요 — 과정성!' },
      { q: '연구보안은 과학기술기본법과 국가연구개발혁신법에 근거해 시행해야 한다.', answer: 0, expl: 'O — 준거성: 법과 규정에 근거해 시행!', hint: '법에 근거해 시행 — 준거성!' },
      { q: '사고가 난 뒤에 대응하기보다, 미리 막는 것이 우선이다.', answer: 0, expl: 'O — 예방성: 예방 → 탐지 → 복구!', hint: '미리 막는 것이 우선 — 예방성!' }
    ] },
  { id: 'counter', type: 'choice', kicker: 'LEARNING PUZZLE 3 · 3대 대책', title: '카드 매칭 — 3대 대책', intro: '상황에 맞는 대책 카드를 골라 문을 여세요!', src: '1주차 · 물리적 통제 · 기술적 시스템 · 관리적 규정',
    rounds: [
      { q: '출입문 잠금장치와 보안요원으로 연구실을 지킨다 — 어느 대책?', answer: 0, expl: '물리적 통제 — 잠금장치·출입통제로 직접 막는 대책!', hint: '잠금장치·출입통제 = 물리적 통제!' },
      { q: '암호화와 접근권한 설정으로 연구자료를 보호한다 — 어느 대책?', answer: 1, expl: '기술적 시스템 — 암호화·접근권한·기록으로 지키는 대책!', hint: '암호화·접근권한 = 기술적 시스템!' },
      { q: '보안서약서와 정기 교육으로 연구원을 관리한다 — 어느 대책?', answer: 2, expl: '관리적 규정 — 보안서약서·교육·규정으로 관리하는 대책!', hint: '보안서약서·교육 = 관리적 규정!' }
    ],
    choices: [
      { icon: '🚪', label: '물리적 통제', sub: '잠금장치·출입통제' },
      { icon: '💻', label: '기술적 시스템', sub: '암호화·접근권한' },
      { icon: '📚', label: '관리적 규정', sub: '보안서약서·교육' }
    ] }
];
const OX_CHOICES = [ { icon: '⭕', label: 'O', sub: '맞다' }, { icon: '❌', label: 'X', sub: '아니다' } ];
function openPuzzle(idx, onDone) {
  if (!PUZZLES[idx]) { if (onDone) onDone(); return; }
  clearSchedules(); clearTelegraphs(); hideFairyHint(); hideSubtitle(); hideBossBar();
  S.puzzle = { idx, round: 0, firstTry: true, onDone };
  renderPuzzleRound();
}
function renderPuzzleRound() {
  const pz = S.puzzle; if (!pz) return;
  const p = PUZZLES[pz.idx]; const r = p.rounds[pz.round]; const isOx = p.type === 'ox';
  const choices = isOx ? OX_CHOICES : p.choices;
  const dots = p.rounds.map((_, n) => `<span class="auditDot${n < pz.round ? ' done' : n === pz.round ? ' on' : ''}"></span>`).join('');
  const btns = choices.map((c, n) => `<button class="choiceBtn puzzleChoice${isOx ? ' oxBtn' : ' doorBtn'}" data-i="${n}"><span class="pIcon">${c.icon}</span><span class="pBody"><span class="pLabel">${c.label}</span><span class="pSub">${c.sub}</span></span><span class="keyHint">${n + 1}</span></button>`).join('');
  const html = `
    <div class="modalCard puzzleCard">
      <div class="puzzleHead">
        <div><div class="modalKicker">${p.kicker}</div><h2>${p.title}</h2></div>
        <div class="auditDots">${dots}</div>
      </div>
      <p class="puzzleIntro">${p.intro}</p>
      <div class="qBox">
        <div class="qLabel">ROUND ${pz.round + 1} / ${p.rounds.length} · ${p.src}</div>
        <div class="qText">${r.q}</div>
      </div>
      <div class="puzzleChoices ${isOx ? 'ox' : 'door'}" id="puzzleChoices">${btns}</div>
      <div class="auditFeedback" id="puzzleFeedback" aria-live="polite">
        <div class="afHead"><div class="afTitle" id="pfTitle"></div><div class="afAnswer" id="pfAnswer"></div></div>
        <div class="afLead" id="pfLead"></div>
      </div>
      <div class="auditFoot">
        <div class="auditKeys">${isOx ? 'O = 1 · X = 2 — 키보드 1·2로도 고를 수 있어요' : '키보드 1~3으로도 고를 수 있어요'}</div>
        <button id="btnNextPuzzle" class="btn primary hidden">${pz.round < p.rounds.length - 1 ? '다음 라운드 →' : '완료 — 계속 →'}</button>
      </div>
    </div>`;
  showModal(html, 'puzzle', { q: pz.round, answered: false, idx: pz.idx });
  UI.modalSlot.querySelectorAll('.puzzleChoice').forEach((btn) => { btn.addEventListener('click', () => onPuzzleAnswer(Number(btn.dataset.i))); });
  const next = $('btnNextPuzzle'); if (next) next.addEventListener('click', onPuzzleNext);
}
function onPuzzleAnswer(choiceIdx) {
  if (!S.modal || S.modal.type !== 'puzzle' || S.modal.answered || !S.puzzle) return;
  const pz = S.puzzle; const p = PUZZLES[pz.idx]; const r = p.rounds[pz.round]; const isOx = p.type === 'ox';
  if (choiceIdx === r.answer) {
    S.modal.answered = true;
    const buttons = Array.from(UI.modalSlot.querySelectorAll('.puzzleChoice'));
    buttons.forEach((b, n) => { b.disabled = true; if (n === r.answer) b.classList.add('correct'); else b.classList.add('dim'); });
    const before = S.hp; S.hp = Math.min(S.maxHp, Math.round((S.hp + 0.5) * 100) / 100); const gained = Math.round((S.hp - before) * 100) / 100; updateHearts(false);
    const fb = $('puzzleFeedback'); fb.classList.add('show', 'ok');
    $('pfTitle').className = 'afTitle ok'; $('pfTitle').textContent = '✅ 정답! — 문이 열렸어요';
    $('pfAnswer').textContent = isOx ? (r.answer === 0 ? '정답 O' : '정답 X') : ('정답 ' + ['①', '②', '③'][r.answer] + ' · ' + p.choices[r.answer].label);
    $('pfLead').innerHTML = r.expl + (gained > 0 ? ` <span class="pReward">❤ 체력 +${gained}칸 회복!</span>` : ' <span class="pReward">❤ 체력은 이미 가득 — 지식 보너스!</span>');
    if (soundOn) sfx('gold');
    const next = $('btnNextPuzzle'); if (next) next.classList.remove('hidden');
  } else {
    const btn = UI.modalSlot.querySelector(`.puzzleChoice[data-i="${choiceIdx}"]`);
    if (btn && !btn.disabled) { btn.classList.add('wrong'); btn.disabled = true; }
    pz.firstTry = false;
    const fb = $('puzzleFeedback'); fb.classList.add('show');
    $('pfTitle').className = 'afTitle no'; $('pfTitle').textContent = '❌ 아쉬워요 — 다시 골라보세요!';
    $('pfAnswer').textContent = ''; $('pfLead').innerHTML = '힌트: ' + (r.hint || '카드의 설명을 다시 읽어 보세요!');
    if (soundOn) sfx('deny');
  }
}
function onPuzzleNext() {
  if (!S.modal || S.modal.type !== 'puzzle' || !S.modal.answered || !S.puzzle) return;
  const pz = S.puzzle; const p = PUZZLES[pz.idx];
  if (pz.round + 1 < p.rounds.length) { pz.round++; renderPuzzleRound(); }
  else {
    const cb = pz.onDone; const idx = pz.idx;
    closeModal(); S.puzzle = null; S.puzzleSolved = (S.puzzleSolved || 0) + 1;
    showToast(`🧩 학습 퍼즐 ${idx + 1}/3 완료 — ${p.title}`, 'lantern', 2600);
    if (soundOn) sfx('unlock');
    if (cb) cb();
  }
}
function showModal(html, type, state) {S.modalToken++;clearHeldKeys();S.modal = Object.assign({ type, token: S.modalToken }, state || {});UI.modalSlot.innerHTML = html;UI.modalOverlay.classList.remove('hidden');UI.toastStack.innerHTML = '';}function closeModal() {S.modal = null; UI.modalOverlay.classList.add('hidden'); UI.modalSlot.innerHTML = '';}function updateBestOnTitle() {if (S.best && typeof S.best.score === 'number') {UI.bestRecord.textContent = `최고 기록: ${S.best.grade} · ${Math.round(S.best.score)}점`;UI.bestRecord.classList.remove('hidden');} else UI.bestRecord.classList.add('hidden');}function addFx(mesh, dur, update) {FXROOT_ADD(mesh);S.fx.push({ mesh, age: 0, dur, update });}function FXROOT_ADD(mesh) { fxRoot.add(mesh); }function updateFx(dt) {for (let i = S.fx.length - 1; i >= 0; i--) {const f = S.fx[i]; f.age += dt;const t = clamp(f.age / f.dur, 0, 1);if (f.update) f.update(f.mesh, t, dt);if (f.age >= f.dur) {if (f.mesh.parent) f.mesh.parent.remove(f.mesh);if (f.mesh.geometry) f.mesh.geometry.dispose();if (f.mesh.material) { if (Array.isArray(f.mesh.material)) f.mesh.material.forEach((m) => m.dispose()); else f.mesh.material.dispose(); }S.fx.splice(i, 1);}}}function spawnFxRing(x, z, color, startR, endR, dur, y) {const geo = new THREE.TorusGeometry(1, 0.055, 8, 44);const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.position.set(x, y === undefined ? 0.09 : y, z); m.scale.setScalar(startR);addFx(m, dur, (mesh, t) => { mesh.scale.setScalar(lerp(startR, endR, t)); mat.opacity = Math.pow(1 - t, 1.2); });}function spawnBurst(x, y, z, color, count) {const n = count || 14;const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });const geo = new THREE.OctahedronGeometry(0.09, 0);const grp = new THREE.Group(); grp.position.set(x, y, z); fxRoot.add(grp);const parts = [];for (let i = 0; i < n; i++) {const m = new THREE.Mesh(geo, mat.clone()); m.position.set(rand(-0.25, 0.25), rand(-0.15, 0.25), rand(-0.25, 0.25));const a = rand(0, Math.PI * 2), sp = rand(2.5, 6.5); m.userData.v = new THREE.Vector3(Math.cos(a) * sp, rand(1.5, 5.5), Math.sin(a) * sp);grp.add(m); parts.push(m);}S.fx.push({ mesh: grp, age: 0, dur: 0.62, update: (g, t, dt) => {parts.forEach((m) => { m.userData.v.y -= 11 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 6; m.rotation.y += dt * 4; m.material.opacity = 1 - t; m.scale.setScalar(1 - t * 0.45); });} });}function spawnBeam(x1, z1, x2, z2, color) {const p1 = new THREE.Vector3(x1, 1.4, z1), p2 = new THREE.Vector3(x2, 1.4, z2);const len = p1.distanceTo(p2); if (len < 0.01) return;const geo = new THREE.BoxGeometry(0.11, 0.11, len);const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });const m = new THREE.Mesh(geo, mat); m.position.copy(p1).lerp(p2, 0.5); m.lookAt(p2);addFx(m, 0.52, (mesh, t) => { mat.opacity = (1 - t) * 0.95; mesh.scale.x = mesh.scale.y = 1 + t * 1.6; });}function spawnGhost(x, z, yaw, color) {const geo = new THREE.CylinderGeometry(0.38, 0.55, 1.5, 10);const mat = new THREE.MeshBasicMaterial({ color: color || 0x65e7ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });const m = new THREE.Mesh(geo, mat); m.position.set(x, 0.9, z); m.rotation.y = yaw;addFx(m, 0.32, (mesh, t) => { mat.opacity = 0.35 * (1 - t); mesh.scale.setScalar(1 + t * 0.25); });}function spawnShock(x, z, color, radius) {spawnFxRing(x, z, color, 0.4, radius || 5, 0.55, 0.1);spawnFxRing(x, z, 0xffffff, 0.2, (radius || 5) * 0.7, 0.35, 0.11);}let _starTex = null;function starTexture() {if (_starTex) return _starTex;_starTex = canvasTex(128, 128, (ctx) => {ctx.clearRect(0, 0, 128, 128); const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.32, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); ctx.translate(64, 64); ctx.fillStyle = '#ffffff';for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(8, 0); ctx.lineTo(0, 64); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill(); }}); return _starTex;}function spawnStarBurst(x, y, z, color, size, dur) {const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));sp.position.set(x, y, z); const s0 = size || 3.4; sp.scale.setScalar(s0 * 0.4); sp.material.rotation = rand(0, 1.2); FXROOT_ADD(sp);S.fx.push({ mesh: sp, age: 0, dur: dur || 0.24, update: (m, t) => { const s = s0 * (0.45 + t * 0.95); m.scale.set(s, s, 1); m.material.opacity = Math.pow(1 - t, 1.1); m.material.rotation += 0.03; } });}function impactFlash(colorHex, strength) {const c = colorHex === undefined ? 0xffe08a : colorHex; const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;const a = strength === undefined ? 0.55 : strength;UI.flash.style.setProperty('--flashCol', `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${Math.min(255, b + 20)},${a})`);UI.flash.classList.remove('show'); void UI.flash.offsetWidth; UI.flash.classList.add('show');}let _warnTex = null;function warnTexture() {if (_warnTex) return _warnTex;_warnTex = canvasTex(128, 128, (ctx) => {ctx.clearRect(0, 0, 128, 128); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(64, 64, 50, 0, Math.PI * 2); ctx.stroke();ctx.fillStyle = '#ffffff'; ctx.font = '900 72px "Pretendard","Noto Sans CJK KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(64, 36, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(55, 50, 18, 30); ctx.beginPath(); ctx.arc(64, 94, 9, 0, Math.PI * 2); ctx.fill();}); return _warnTex;}function addWarnSprite(g, color, x, y, z) {const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTexture(), color, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));sp.scale.set(1.05, 1.05, 1); sp.position.set(x || 0, y === undefined ? 1.25 : y, z || 0); g.add(sp); return sp;}function schedule(delay, fn) {const it = { at: S.time + delay, fn, cancelled: false }; S.schedules.push(it); return it;}function updateSchedules() {for (let i = S.schedules.length - 1; i >= 0; i--) {const it = S.schedules[i];if (it.cancelled) { S.schedules.splice(i, 1); continue; }if (S.time >= it.at) { S.schedules.splice(i, 1); try { it.fn(); } catch (err) { console.error(err); } }}}function clearSchedules() { S.schedules.forEach((s) => { s.cancelled = true; }); S.schedules.length = 0; }function spawnTelegraph(opts) {const color = opts.color === undefined ? 0xff3b4e : opts.color;const dur = Math.max(0.05, opts.dur || 1.0);const isBoss = /^(mini|final)-/.test(opts.tag || '');const g = new THREE.Group(); g.position.set(opts.x, 0.055, opts.z); g.rotation.y = opts.yaw || 0; fxRoot.add(g);const baseMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });const lineMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });const late = pLate(); const beatSpan = Math.max(0.12, dur - late);const t = { type: opts.type || 'ring', x: opts.x, z: opts.z, yaw: opts.yaw || 0, radius: opts.radius || 2.8, width: opts.width || 1.6, length: opts.length || 6, startAt: S.time, endAt: S.time + dur, beatAt: S.time + dur - late, dur, beatSpan, group: g, baseMat, lineMat, shrink: null, inner: null, flash: false, gold: !!opts.gold, color, onEnd: opts.onEnd || null, tag: opts.tag || '', boss: isBoss, windowGlow: null, warnSprite: null, parryGrade: null, parryDelta: 0, resolved: false, beatPulsed: false, tickStage: 0, timingGroup: null, timingInner: null, timingTarget: null, timingRadius: 0, accelerate: null };const glMat = new THREE.MeshBasicMaterial({ color: 0xfff2be, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });if (t.type === 'lane') {const plane = addPlane(g, t.width, t.length, 0, 0.01, t.length / 2, baseMat, -Math.PI / 2);addBox(g, t.width + 0.12, 0.05, 0.13, 0, 0.02, 0.05, lineMat);addBox(g, 0.13, 0.05, t.length, -t.width / 2, 0.02, t.length / 2, lineMat);addBox(g, 0.13, 0.05, t.length, t.width / 2, 0.02, t.length / 2, lineMat);addBox(g, t.width + 0.12, 0.05, 0.13, 0, 0.02, t.length, lineMat);const sq = new THREE.Mesh(new THREE.PlaneGeometry(t.width, t.length), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));sq.rotation.x = -Math.PI / 2; sq.position.set(0, 0.012, t.length / 2); g.add(sq); t.fill = sq;for (let i = 0; i < 3; i++) {const zc = t.length * (0.22 + i * 0.26);
[-1, 1].forEach((s) => { const b = addBox(g, 0.42, 0.04, 0.1, s * 0.14, 0.022, zc, lineMat); b.rotation.y = s * -0.62; });}const gl = new THREE.Mesh(new THREE.PlaneGeometry(t.width + 0.4, t.length), glMat); gl.rotation.x = -Math.PI / 2; gl.position.set(0, 0.03, t.length / 2); g.add(gl); t.windowGlow = gl;t.warnSprite = addWarnSprite(g, color, 0, 1.35, Math.min(t.length * 0.45, 3.2));t.timingRadius = 1.55; const tgp = new THREE.Group(); tgp.position.set(S.player.x, 0.07, S.player.z); fxRoot.add(tgp);const tgt = new THREE.Mesh(new THREE.TorusGeometry(t.timingRadius, 0.07, 8, 56), new THREE.MeshBasicMaterial({ color: 0xfff2be, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); tgt.rotation.x = Math.PI / 2; tgp.add(tgt);const appr = new THREE.Mesh(new THREE.TorusGeometry(1, 0.036, 8, 56), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); appr.rotation.x = Math.PI / 2; appr.position.y = 0.02; appr.scale.setScalar(t.timingRadius * 2.3); tgp.add(appr);t.timingGroup = tgp; t.timingTarget = tgt; t.timingInner = appr;} else if (t.type === 'cone') {const r = opts.radius || 4.5;const shapeGeo = new THREE.CircleGeometry(r, 36, -Math.PI / 2 - Math.PI / 3, Math.PI * 2 / 3);const sector = new THREE.Mesh(shapeGeo, baseMat); sector.rotation.x = -Math.PI / 2; sector.position.y = 0.012; g.add(sector);const rm = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 34, Math.PI * 2 / 3), lineMat); rm.rotation.x = Math.PI / 2; rm.rotation.z = -Math.PI / 3; rm.position.y = 0.03; g.add(rm);const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, r, 6), lineMat); r1.rotation.x = Math.PI / 2; r1.position.set(Math.sin(-Math.PI / 3) * r / 2, 0.03, Math.cos(Math.PI / 3) * r / 2); g.add(r1);const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, r, 6), lineMat); r2.rotation.x = Math.PI / 2; r2.position.set(Math.sin(Math.PI / 3) * r / 2, 0.03, Math.cos(Math.PI / 3) * r / 2); g.add(r2);const shrink = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 6, 40, Math.PI * 2 / 3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); shrink.rotation.x = Math.PI / 2; shrink.rotation.z = -Math.PI / 3; shrink.position.y = 0.045; shrink.scale.setScalar(2.3); g.add(shrink); t.inner = shrink;const gl = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 6, 34, Math.PI * 2 / 3), glMat); gl.rotation.x = Math.PI / 2; gl.rotation.z = -Math.PI / 3; gl.position.y = 0.05; g.add(gl); t.windowGlow = gl;t.warnSprite = addWarnSprite(g, color, 0, 1.35, 0);} else {const r = t.radius;const outer = new THREE.Mesh(new THREE.TorusGeometry(r, isBoss ? 0.095 : 0.08, 8, 52), lineMat); outer.rotation.x = Math.PI / 2; outer.position.y = 0.02; g.add(outer);if (opts.doubleRing) { const o2 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.05, 6, 44), lineMat.clone()); o2.rotation.x = Math.PI / 2; o2.position.y = 0.021; o2.material.opacity = 0.6; g.add(o2); }for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; addBox(g, 0.07, 0.04, 0.34, Math.sin(a) * (r + 0.28), 0.02, Math.cos(a) * (r + 0.28), lineMat).rotation.y = a; }const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 44), baseMat); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.01; g.add(disc);const inner = new THREE.Mesh(new THREE.TorusGeometry(1, 0.042, 8, 56), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); inner.rotation.x = Math.PI / 2; inner.position.y = 0.035; inner.scale.setScalar(r * 2.3); g.add(inner); t.inner = inner;if (opts.gold) { const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 44), new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.015; g.add(fill); t.fill = fill; }const gl = new THREE.Mesh(new THREE.TorusGeometry(r, 0.17, 8, 52), glMat); gl.rotation.x = Math.PI / 2; gl.position.y = 0.04; g.add(gl); t.windowGlow = gl;t.warnSprite = addWarnSprite(g, color, 0, 1.35, 0);}t.goldenFlash = false;S.telegraphs.push(t);if (!opts.silent) sfx('whoosh');return t;}function removeTelegraph(t) {if (!t || t._removed) return; t._removed = true;if (t.group && t.group.parent) t.group.parent.remove(t.group);if (t.timingGroup && t.timingGroup.parent) t.timingGroup.parent.remove(t.timingGroup);const idx = S.telegraphs.indexOf(t); if (idx >= 0) S.telegraphs.splice(idx, 1);}function clearTelegraphs() {S.telegraphs.forEach((t) => { if (t.group && t.group.parent) t.group.parent.remove(t.group); if (t.timingGroup && t.timingGroup.parent) t.timingGroup.parent.remove(t.timingGroup); });S.telegraphs.length = 0;}function updateTelegraphs() {
  const beatWin = pWin() + 0.02;
  for (let i = S.telegraphs.length - 1; i >= 0; i--) {
    const t = S.telegraphs[i];
    const remaining = t.endAt - S.time;
    if (remaining <= -0.03) { removeTelegraph(t); continue; }
    const beatIn = t.beatAt - S.time;                       // >0 접근 중 · 0 = 링이 타겟 원에 딱 겹침 · <0 = 늦은 유예
    const p = clamp((S.time - t.startAt) / Math.max(0.05, t.beatSpan), 0, 1.12);
    const pp = Math.min(1, p);
    const windowOn = beatIn <= beatWin && beatIn >= -pLate();
    const inWindow = windowOn && !t.gold;
    // 예고 시작 → 링 겹침 전까지 가벼운 리듬 틱 3번
    const stages = [0.34, 0.62, 0.84];
    while (t.tickStage < stages.length && p >= stages[t.tickStage]) {
      t.tickStage++;
      if (!t.parryGrade && !t.resolved && soundOn) sfx('tick' + t.tickStage);
    }
    // 링이 정확히 겹치는 순간 1프레임 펄스 + 비트 틱
    if (!t.beatPulsed && S.time >= t.beatAt) {
      t.beatPulsed = true;
      if (soundOn && !t.parryGrade && !t.resolved) sfx('beat');
    }
    const sinceBeat = S.time - t.beatAt;
    const flash = sinceBeat >= -0.012 ? Math.max(0, 1 - sinceBeat / 0.16) : 0;
    if (windowOn && !t.goldenFlash) {
      t.goldenFlash = true;
      if (!t.gold) { t.baseMat.color.setHex(0xffe08a); t.lineMat.color.setHex(0xfff2be); if (t.fill) t.fill.material.color.setHex(0xffe08a); }
    }
    t.baseMat.opacity = (t.gold ? 0.22 : 0.2) + pp * 0.16 + (inWindow ? 0.12 : 0) + flash * 0.08;
    t.lineMat.opacity = 0.78 + pp * 0.18 + flash * 0.2;
    // 수축 링: 타겟 고정 원 '바깥(2.3x)'에서 시작해 pp=1(비트)에 정확히 타겟 반지름과 겹침
    if (t.type === 'lane') {
      if (t.timingGroup) t.timingGroup.position.set(S.player.x, 0.07, S.player.z);
      if (t.timingInner) t.timingInner.scale.setScalar(lerp(t.timingRadius * 2.3, t.timingRadius, pp));
      if (t.timingTarget) { t.timingTarget.scale.setScalar(1 + flash * 0.09); t.timingTarget.material.opacity = 0.82 + flash * 0.18; }
    } else if (t.type === 'cone') {
      if (t.inner) t.inner.scale.setScalar(lerp(2.3, 1, pp));
    } else {
      if (t.inner) t.inner.scale.setScalar(lerp(t.radius * 2.3, t.radius, pp));
      if (t.fill) t.fill.material.opacity = 0.14 + pp * 0.16 + flash * 0.12;
    }
    if (t.windowGlow) t.windowGlow.material.opacity = windowOn ? (t.type === 'lane' ? 0.16 + Math.sin(S.realTime * 40) * 0.04 : 0.3 + Math.sin(S.realTime * 40) * 0.12) : 0;
    if (t.warnSprite) t.warnSprite.material.opacity = windowOn ? 1 : 0.42 + pp * 0.4;
    t.group.scale.setScalar(1 + flash * 0.045);
  }
}function findZoneColliders(zone) {if (zone === 1) return [
{ x: -5.7, z: -3.3, hw: 0.62, hd: 0.62 }, { x: 5.7, z: -3.3, hw: 0.62, hd: 0.62 },{ x: -5.7, z: 3.3, hw: 0.62, hd: 0.62 }, { x: 5.7, z: 3.3, hw: 0.62, hd: 0.62 },{ x: -7.45, z: -5.55, hw: 1.85, hd: 0.72 }];if (zone === 2) return [
{ x: -5.4, z: 2.1, hw: 1.76, hd: 0.72 }, { x: 5.4, z: 2.1, hw: 1.76, hd: 0.72 }, { x: 0, z: 0.15, hw: 1.76, hd: 0.72 },{ x: -7.9, z: 4.7, hw: 0.68, hd: 0.54 }, { x: -7.9, z: 0.4, hw: 0.68, hd: 0.54 },{ x: 7.9, z: 4.7, hw: 0.68, hd: 0.54 }, { x: 7.9, z: 0.4, hw: 0.68, hd: 0.54 },{ x: 0, z: -2.0, hw: 2.2, hd: 0.48, gate: true }];if (zone === 3) return [
{ x: -7.7, z: 7.0, hw: 1.0, hd: 1.0 }, { x: 7.7, z: 7.0, hw: 1.0, hd: 1.0 },{ x: -7.7, z: -7.0, hw: 1.0, hd: 1.0 }, { x: 7.7, z: -7.0, hw: 1.0, hd: 1.0 },{ x: -8.0, z: 1.2, hw: 1.05, hd: 1.62 }, { x: 8.0, z: 1.2, hw: 1.0, hd: 1.5 }];return [];}function setZoneBounds(zone) {S.zone = zone; S.colliders = findZoneColliders(zone); S.gateCollider = null; S.gateOpen = false;}function insideBounds(x, z, zone) {if (zone === 1) return Math.abs(x) <= 10.25 && Math.abs(z) <= 7.25;if (zone === 2) {if (z >= -1.62) return Math.abs(x) <= 8.5 && z <= 6.55;const d = Math.hypot(x, z + 9.3);return d <= 6.2 || (Math.abs(x) <= 2.0 && z >= -6.2 && z <= -1.5);}if (zone === 3) return Math.abs(x) <= 9.3 && Math.abs(z) <= 9.3;return true;}function collides(x, z) {if (!insideBounds(x, z, S.zone)) return true;const R = 0.5;for (let i = 0; i < S.colliders.length; i++) {const c = S.colliders[i];if (c.gate && S.gateOpen) continue;if (Math.abs(x - c.x) < c.hw + R && Math.abs(z - c.z) < c.hd + R) return true;}return false;}function movePlayer(dt) {if (S.titleExit) return; if (S.walkIn && S.walkIn.active) { updateAutoWalk(dt); return; }const p = S.player;let ix = 0, iz = 0;const k = keyPreset();if (S.keysDown[k.move[0]] || S.keysDown[k.move[4]] || S.keysDown['ArrowUp']) iz -= 1;if (S.keysDown[k.move[1]] || S.keysDown[k.move[5]] || S.keysDown['ArrowDown']) iz += 1;if (S.keysDown[k.move[2]] || S.keysDown[k.move[6]] || S.keysDown['ArrowLeft']) ix -= 1;if (S.keysDown[k.move[3]] || S.keysDown[k.move[7]] || S.keysDown['ArrowRight']) ix += 1;if (S.touchMoveActive) { ix += S.touchMove.x; iz += S.touchMove.y; }const mag = Math.hypot(ix, iz);if (mag > 1) { ix /= mag; iz /= mag; }S.moving = mag > 0.06;let speed = 5.0;let dx = 0, dz = 0;if (mag > 0.06) { dx = ix * speed * dt; dz = iz * speed * dt; p.yaw = Math.atan2(ix, iz); }if (Math.abs(p.kx) > 0.01 || Math.abs(p.kz) > 0.01) {dx += p.kx * dt; dz += p.kz * dt; p.kx *= Math.exp(-7 * dt); p.kz *= Math.exp(-7 * dt);}if (dx !== 0) { const nx = p.x + dx; if (!collides(nx, p.z)) p.x = nx; }if (dz !== 0) { const nz = p.z + dz; if (!collides(p.x, nz)) p.z = nz; }if (Math.abs(p.kx) > 0.2 || Math.abs(p.kz) > 0.2) {if (Math.random() < 0.5) spawnGhost(p.x, p.z, p.yaw, 0xff6b7a);}playerGroup.position.set(p.x, 0, p.z);playerGroup.rotation.y = p.yaw;}function parryCdNow() { return S.time <= S.chainUntil ? diff().chainCd : diff().parryCd; }function isParryActive(now) {return !S.parryUsed && now >= S.guardStart && now - S.guardStart <= pWin() + 0.001;}function tryGuard() {
  if (!S.running || S.modal || S.paused) return;
  if (S.time < S.guardReadyAt) { sfx('deny'); UI.guardCd.classList.remove('deny'); void UI.guardCd.offsetWidth; UI.guardCd.classList.add('deny'); return; }
  S.guardStart = S.time; S.parryUsed = false; S.guardAnim = 0.32;
  const cd = parryCdNow(); S.guardCdTotal = cd; S.guardReadyAt = S.time + cd;
  if (!tryRhythmParry()) sfx('guard');
}
function findParryTelegraph(now) {
  let best = null, bestAbs = 1e9;
  for (let i = 0; i < S.telegraphs.length; i++) {
    const t = S.telegraphs[i];
    if (!t || t.resolved || t.parryGrade || t._removed) continue;
    const delta = now - t.beatAt;                 // 음수 = 이름(빠름), 양수 = 늦음
    if (delta < -pWin() || delta > pLate() + 0.02) continue;
    const a = Math.abs(delta);
    if (a < bestAbs) { bestAbs = a; best = t; }
  }
  return best;
}
function tryRhythmParry() {
  if (S.parryUsed) return false;
  const t = findParryTelegraph(S.time);
  if (!t) return false;
  const delta = S.time - t.beatAt;
  const grade = Math.abs(delta) <= pPerfect() ? 'perfect' : 'good';
  t.parryGrade = grade; t.parryDelta = delta;
  onParryJudged(grade, t, delta);
  if (t.accelerate) { try { t.accelerate(); } catch (e) {} }
  return true;
}
function onParryJudged(grade, t, delta) {
  // v6: 수축 링 판정(리듬)은 여기서 — 집계·판정 텍스트만. 실제 '딱!' 손맛(히트스톱·사운드·스파크·충격파·플래시)은 v4 원본 doParrySuccess가 링이 겹치는 순간에 담당합니다.
  if (grade === 'perfect') S.perfectCount++; else S.goodCount++;
  S.parryUsed = true;
  S.lastParryGrade = grade;
  showJudgePop(grade, delta);
}
function telegraphGrade(t) {
  if (!t) return null;
  t.resolved = true;
  const g = t.parryGrade || null;
  t.parryGrade = null;
  return g;
}
function registerMiss() {
  S.missCount++; S.combo = 0;
  showJudgePop('miss');
  if (soundOn) sfx('miss');
  updateHudBadges();
}function canBreakHit(t) {if (!t || t.dead || t.state !== 'stagger' || t.staggerUntil <= S.time) return false;if (t.kind === 'finalboss') return !t.hitThisStagger;return (t.breakHits || 0) < (t.breakCap || 3);}function findBreakTarget() {let best = null, bd = 1e9;
[S.zone === 1 && S.zone1 ? S.zone1.activeThreat : null, S.zone === 2 && S.zone2 ? S.zone2.activeMob : null, S.boss].forEach((t) => {if (!canBreakHit(t)) return; const d = Math.hypot(t.x - S.player.x, t.z - S.player.z);if (d < bd) { bd = d; best = t; }});return best;}function findGuardTarget(range) {let best = null, bd = range || 3.3;
[S.zone === 1 && S.zone1 ? S.zone1.activeThreat : null, S.zone === 2 && S.zone2 ? S.zone2.activeMob : null, S.boss].forEach((t) => {if (!t || t.dead || t.state === 'stagger' || t.state === 'intro' || t.state === 'warp' || t.state === 'channel' || t.state === 'dead') return;const d = Math.hypot(t.x - S.player.x, t.z - S.player.z); if (d < bd) { bd = d; best = t; }});return best;}function tryAttack() {if (!S.running || S.modal || S.paused) return;if (S.time < S.attackCd) return;S.attackUntil = S.time + 0.38; S.attackCd = S.time + 0.30; S.attackHit = false;S.pendingHit = null;S.swingCount = (S.swingCount || 0) + 1; S.swingDir = S.swingCount % 2 === 1 ? 1 : -1;sfx('swing');const target = findBreakTarget();if (target) {const p = S.player; const dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz);if (d > 2.3) {const step = Math.min(d - 1.95, (target.kind === 'mob' || target.kind === 'threat') ? 3.2 : 9.5);const nx = p.x + (dx / d) * step, nz = p.z + (dz / d) * step;if (!collides(nx, nz)) { p.x = nx; p.z = nz; p.yaw = Math.atan2(dx, dz); spawnGhost(p.x, p.z, p.yaw, 0x9df4ff); }else p.yaw = Math.atan2(dx, dz);} else p.yaw = Math.atan2(dx, dz);S.pendingHit = { target, at: S.time + 0.11, mode: 'break' };return;}const guard = findGuardTarget(3.3);if (guard) {const p = S.player; p.yaw = Math.atan2(guard.x - p.x, guard.z - p.z);S.pendingHit = { target: guard, at: S.time + 0.11, mode: 'block' };spawnSlashImpact(guard.x, guard.z, p.yaw, S.swingDir, 0xe8f6ff, 0.75);} else {const foe = findNearestFoe(3.0);if (foe) spawnPopupAtWorld(foe.x, foe.z, '패링으로 가드를 깬 뒤 공격!', '#ffd0a0');}}function getSafeHint() {if (S.zone === 1) {if (S.zone1 && S.zone1.killed >= 3) return '연구보안 3특성은 준거성·예방성·과정성 — 세 글자를 기억해.';if (S.zone1 && S.zone1.activeThreat) return '수축 링이 원에 딱 겹치는 순간 패링! — 예방 → 탐지 → 복구!';return '위험 = 위협 + 취약점. 위협을 막아도 취약점이 남으면 뚫려!';}if (S.zone === 2) {if (S.boss) return '접촉 외국인과 해외출장이 가장 중요한 항목이래!';return '실태점검 계획은 10일 전 통보, 보안사고는 즉시 보고!';}if (S.zone === 3) {if (S.boss && S.boss.channelActive) return '수축 링이 골드 링에 딱 겹치는 순간 패링! — 서명·날짜·워터마크!';if (S.boss) return '승인된 자료도 반출 이력을 남겨야 해!';return '사고 대응 5단계: 탐지 → 초기대응 → 대응조치 체계화 → 사고조사 → 사고보고서 작성';}return '기술 보호는 미래의 경쟁자를 막는 최강의 방어막.';}function spawnPopupAtWorld(x, z, text, color) {const dx = x - S.player.x, dz = z - S.player.z;const px = clamp(50 + dx * 6, 18, 82), py = clamp(55 + dz * 3.5, 38, 72);showPopup(text, color, px, py);}function doParrySuccess(label, colorHex, prefix, grade) {
  // v4 원본 패링 손맛 그대로 복원 — 히트스톱·슬로우·셰이크·줌 펀치·버스트·충격파·별·링·임팩트 플래시·금속 타격음
  S.parrySuccess++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
  const g = grade || 'good';
  S.lastParryGrade = g;
  S.hitstop = 0.085; S.slowmo = Math.max(S.slowmo, 0.1); S.shake = Math.max(S.shake, 0.46); S.fovKick = 1;
  S.parryFx = { hitstop: S.hitstop, slowmo: S.slowmo, shake: S.shake, fovKick: S.fovKick, grade: g };
  updateHudBadges();
  const c = colorHex || 0xffe08a;
  spawnBurst(S.player.x, 1.5, S.player.z, c, 14);
  spawnShock(S.player.x, S.player.z, c, 3.4);
  spawnStarBurst(S.player.x, 1.7, S.player.z, c, 3.6, 0.26);
  spawnFxRing(S.player.x, S.player.z, 0xffffff, 0.3, 2.3, 0.22, 0.14);
  if (label) showPopup((prefix ? prefix + ' ' : '') + label, '#' + c.toString(16).padStart(6, '0'), 50, 54);
  sfx('parry'); noiseHit(0.09, 0.1, 3200);
  if (g === 'perfect' && soundOn) sfx('perfect'); // PERFECT 한정 더 맑은 차임 + 리듬 보너스
  impactFlash(c, 0.5);
  UI.comboBadge.classList.remove('pop'); void UI.comboBadge.offsetWidth; if (S.combo >= 2) UI.comboBadge.classList.add('pop');
}function hitPlayer(fromX, fromZ, label, opts) {const o = opts || {};if (!o.ignoreInvuln && S.time < S.invulnUntil) return false;if (S.modal || !S.running || S.paused) return false;const loss = o.amount !== undefined ? o.amount : diff().hitLoss;S.hp = Math.max(0, Math.round((S.hp - loss) * 100) / 100); S.hits++; S.combo = 0; S.invulnUntil = S.time + diff().invuln; S.hitstop = 0.1; S.shake = Math.max(S.shake, 0.55); S.fovKick = -0.7;const p = S.player; let dx = p.x - fromX, dz = p.z - fromZ; const d = Math.hypot(dx, dz) || 1;p.kx = (dx / d) * 8.5; p.kz = (dz / d) * 8.5;updateHearts(true); UI.vignette.classList.remove('hurt'); void UI.vignette.offsetWidth; UI.vignette.classList.add('hurt');showPopup(label || '피격!', '#ff7b8b', 50, 58); sfx('hit'); if (soundOn) sfx('hurt');if (S.hp <= 0) triggerFail();return true;}function triggerFail() {if (S.modal && S.modal.type === 'fail') return;clearSchedules(); clearTelegraphs(); hideRiposte(); hideBossQuizHUD();S.pendingHit = null;showModal(`
    <div class="modalCard failCard">
      <div class="failIcon">🚨</div>
      <div class="modalKicker">SECURITY INCIDENT</div>
      <h2>보안사고 발생</h2>
      <p class="modalSub">${S.zone === 2 && S.z2Checkpoint === 'boss' ? '2구역 법정(미니보스) 체크포인트에서 재시도합니다.' : S.zone + '구역 시작 지점에서 재시도합니다.'}<br>하트 ${S.maxHp}개로 다시 도전하며, 누적 피격과 타이머는 이어집니다.</p>
      <div class="modalActions"><button id="retryFailBtn" class="btn primary">재시도 <span aria-hidden="true">→</span></button></div>
    </div>`, 'fail');
const btn = $('retryFailBtn'); if (btn) btn.addEventListener('click', restartCurrentZone);}function restartCurrentZone() {if (!S.modal || S.modal.type !== 'fail') return;S.modal = null; UI.modalOverlay.classList.add('hidden'); UI.modalSlot.innerHTML = '';S.hp = S.maxHp; S.retries++; S.invulnUntil = 0; S.guardStart = -99; S.guardReadyAt = 0; S.parryUsed = true; S.attackUntil = 0; S.pendingHit = null; S.chainInfo = null;updateHearts(false);clearSchedules(); clearTelegraphs(); hideSubtitle(); hideFairyHint();if (S.zone === 1) startZone1(true); else if (S.zone === 2) startZone2(true); else startZone3(true);}function hideRiposte() {  }function findRiposteTarget(silent) {if (S.zone === 1 && S.zone1 && canBreakHit(S.zone1.activeThreat)) return S.zone1.activeThreat;if (canBreakHit(S.boss)) return S.boss;if (S.zone === 2 && S.zone2 && canBreakHit(S.zone2.activeMob)) return S.zone2.activeMob;return null;}function findNearestFoe(range) {let best = null, bd = range;const candidates = [];if (S.zone1 && S.zone1.activeThreat) candidates.push({ x: S.zone1.activeThreat.x, z: S.zone1.activeThreat.z });if (S.zone2 && S.zone2.activeMob) candidates.push({ x: S.zone2.activeMob.x, z: S.zone2.activeMob.z, kind: 'mob' });if (S.boss) candidates.push({ x: S.boss.x, z: S.boss.z, kind: 'boss' });candidates.forEach((c) => { const d = Math.hypot(c.x - S.player.x, c.z - S.player.z); if (d < bd) { bd = d; best = c; } });return best;}function updateAttackPose(dt) {
  const wp = playerParts.weaponPivot; if (!wp) return;
  const tg = playerParts.trailGroup;
  const swinging = S.time < S.attackUntil;
  const dur = 0.38;
  const k = swinging ? clamp(1 - (S.attackUntil - S.time) / dur, 0, 1) : 1;
  const dir = S.swingDir || 1;
  const restX = -0.28, restY = 0.62;
  let wy = restY + Math.sin(S.realTime * 2.2) * 0.03, wx = restX - Math.sin(S.realTime * 2.2) * 0.02, wpz = 0.1;
  let trailVis = false, trailOp = 0, drawStart = 0, drawCount = 0;
  if (swinging) {
    const startY = dir > 0 ? -1.95 : 2.05, endY = dir > 0 ? 1.18 : -1.15;
    if (k < 0.2) {
      const u = k / 0.2, e = u * u * (3 - 2 * u);
      wy = lerp(restY, startY, e); wx = lerp(restX, -0.1, e);
    } else if (k < 0.66) {
      const u = (k - 0.2) / 0.46, e = 1 - Math.pow(1 - u, 2.6);
      wy = lerp(startY, endY, e); wx = lerp(-0.1, -0.34, e);
      wpz = 0.1 + Math.sin(Math.PI * u) * 0.34;
    } else {
      const u = clamp((k - 0.72) / 0.28, 0, 1), e = u * u * (3 - 2 * u);
      wy = lerp(endY, restY, e); wx = lerp(-0.34, restX, e);
      wpz = 0.1 + (1 - u) * 0.06;
    }
    const s = clamp((k - 0.15) / 0.48, 0, 1);
    const N = 24; const head = Math.max(0, Math.floor(s * N)); const W = Math.max(6, Math.floor(N * 0.58));
    const tail = Math.max(0, head - W);
    drawStart = tail * 6; drawCount = Math.max(0, head - tail) * 6;
    const fadeIn = clamp((k - 0.15) / 0.08, 0, 1);
    const fadeOut = 1 - clamp((k - 0.8) / 0.2, 0, 1);
    trailOp = fadeIn * fadeOut;
    trailVis = drawCount > 0 && trailOp > 0.01;
  }
  wp.rotation.set(wx, wy, 0.12 * dir);
  wp.position.set(0.42, 0.7, wpz);
  if (tg) {
    if (trailVis) {
      tg.visible = true; tg.scale.set(dir, 1, 1); tg.rotation.set(-0.14, 0, 0.1 * dir);
      const list = [[playerParts.slashOuter, 0.9], [playerParts.slashCore, 1], [playerParts.slashGold, 0.5]];
      for (let i = 0; i < list.length; i++) { const m = list[i][0]; if (!m) continue; m.visible = true; m.material.opacity = list[i][1] * trailOp; m.geometry.setDrawRange(drawStart, drawCount); }
    } else tg.visible = false;
  }
  if (playerParts.bladeGlow) playerParts.bladeGlow.material.opacity = 0.28 + (trailVis ? 0.55 * trailOp : 0);
}
function updateCombatState(dt) {if (S.pendingHit && S.time >= S.pendingHit.at) {const ph = S.pendingHit; S.pendingHit = null; const t = ph.target;if (t && !t.dead) {if (ph.mode === 'break' && canBreakHit(t)) applyBreakHit(t);else if (ph.mode === 'block' || ph.mode === 'break') applyBlockHit(t);}}updateAttackPose(dt);const sinceGuard = S.time - S.guardStart;if (sinceGuard >= 0 && sinceGuard <= 0.34) {const t = sinceGuard / 0.34, a = 1 - t;const inWin = sinceGuard <= pWin();playerParts.shield.material.opacity = (inWin ? 0.34 : 0.14) * a + 0.04;playerParts.shieldRim.material.opacity = (inWin ? 1 : 0.5) * a;playerParts.shield.material.color.setHex(inWin ? 0xffe08a : 0x77ebff);playerParts.shieldRim.material.color.setHex(inWin ? 0xfff2be : 0xffe08a);const sc = 0.86 + Math.min(1, sinceGuard / 0.06) * 0.18; playerParts.shield.scale.setScalar(sc); playerParts.shieldRim.scale.setScalar(sc);} else {playerParts.shield.material.opacity = 0; playerParts.shieldRim.material.opacity = 0;}const pulse = 1 + Math.sin(S.realTime * 4.2) * 0.04;playerParts.ring.scale.set(pulse, pulse, 1);if (playerParts.peng) { const gd = S.time - S.guardStart; const gp = gd >= 0 && gd <= 0.3 ? Math.sin(Math.min(1, gd / 0.3) * Math.PI) : 0; const moving = !!S.moving && S.running && !S.paused; if (moving && !S.titleExit && !(S.walkIn && S.walkIn.active)) S.walkPhase = (S.walkPhase || 0) + dt * 11.5; const wd = moving ? Math.sin(S.walkPhase) : 0; const kk = 1 - Math.exp(-16 * dt); playerParts.peng.rotation.z = lerp(playerParts.peng.rotation.z, wd * 0.17 + Math.sin(S.realTime * 2.6) * 0.022, kk); playerParts.peng.rotation.y = lerp(playerParts.peng.rotation.y, wd * 0.09, 1 - Math.exp(-14 * dt)); playerParts.peng.position.y = Math.abs(wd) * 0.05 + Math.sin(S.realTime * 2.6) * 0.018 + gp * 0.09; playerParts.peng.rotation.x = gd >= 0 && gd <= 0.3 && gd < 0.07 ? -0.14 : playerParts.peng.rotation.x * 0.85; if (playerParts.lWing) playerParts.lWing.rotation.z = (playerParts.lWing.userData.baseZ || 0) + wd * 0.3; if (playerParts.rWing) playerParts.rWing.rotation.z = (playerParts.rWing.userData.baseZ || 0) - wd * 0.22; }}function updatePlayerVisual(dt) {playerGroup.position.set(S.player.x, 0, S.player.z); playerGroup.rotation.y = S.player.yaw;}const THREATS = {red: { key: 'red', name: '유출', icon: '🔴', colorHex: 0xff3b4e, css: '#ff6b7a', expl: '연구개발 산출물·연구내용이 밖으로', copy: '유출 패링!', lantern: 0, lanternCopy: '🏮 기술적 시스템 — 접근통제·암호화로 유출을 막는다' },blue: { key: 'blue', name: '위·변조(파손)', icon: '🔵', colorHex: 0x3b82ff, css: '#82b4ff', expl: '도면·소스코드가 변조된다', copy: '위·변조(파손) 패링!', lantern: 1, lanternCopy: '🏮 물리적 통제 — 보관장치·출입통제로 위·변조를 막는다' },green: { key: 'green', name: '채용(scout)', icon: '🟢', colorHex: 0x35d07f, css: '#7ff0b8', expl: '외국인 접촉·스카우트 제안', copy: '채용(scout) 패링!', lantern: 2, lanternCopy: '🏮 관리적 규정 — 비밀유지 의무·보안서약서·보안교육으로 채용을 막는다' }};const Z1_QUEUE = [
{ color: 'red', name: '도면 유출', entrance: 'north', windup: 1.30, speed: 2.6 },{ color: 'blue', name: '도면 위변조', entrance: 'west', windup: 1.30, speed: 2.2 },{ color: 'green', name: '스카우트 접촉', entrance: 'east', windup: 1.30, speed: 2.0 },{ color: 'red', name: '소스코드 유출', entrance: 'north', windup: 1.05, speed: 2.6 },{ color: 'blue', name: '출입증 복제', entrance: 'west', windup: 1.05, speed: 2.2 },{ color: 'green', name: '외국인 접촉 제안', entrance: 'east', windup: 0.90, speed: 2.0 }];const Z1_ENTRY = { north: { x: 0, z: -6.9, yaw: 0 }, west: { x: -8.4, z: 0, yaw: Math.PI / 2 }, east: { x: 8.4, z: 0, yaw: -Math.PI / 2 } };const Z2_MOBS = [
{ id: 0, name: '이동형 저장매체 반출', icon: 'USB', colorHex: 0xff9c52, speed: 2.6, intro: 'USB·노트북 반출입은 통제 대상!', kill: '이동형 저장매체 반출 차단 — 반출입 통제 완료', law: '법 카드 · 국가연구개발혁신법 제21조 — 기관은 중요 정보가 유출되지 않도록 보안대책을 수립·시행한다' },{ id: 1, name: '연구정보 접근권한 남용', icon: 'KEY', colorHex: 0x62b8ff, speed: 2.2, intro: '참여연구원별 접근 제한!', kill: '연구정보 접근권한 회수 — 참여연구원별 접근 제한', law: '법 카드 · 산업기술보호법 제9조 — 국가핵심기술은 산업기술보호위원회 심의를 거쳐 지정·고시(12개 분야)' },{ id: 2, name: '퇴직자 자료 유출', icon: 'ID', colorHex: 0xb388ff, speed: 2.4, intro: '퇴직자: 출입증·메일 계정·시스템 계정 권한 제한!', kill: '퇴직자 권한 제한 — 출입증·메일 계정·시스템 계정', law: '법 카드 · 영업비밀 3요건 — 경제적 유용성 · 비공지성 · 비밀 관리성' }];const Z2_SPAWN = [{ x: 0, z: -0.82 }, { x: -6.7, z: 0.7 }, { x: 6.7, z: 0.7 }];function clearDynamicGroup() {while (dynamicRoot.children.length) {const c = dynamicRoot.children.pop();c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose && !o.material.map) o.material.dispose(); });}clearTelegraphs(); S.threats.length = 0;}function setTitlePenguinMode(on) {
  const P = playerParts; if (!P.peng) return;
  if (P.sword) P.sword.visible = !on;
  if (P.ring) P.ring.visible = false; // v8: 발밑 글로우 링(결계진) 제거 — 항상 숨김
  if (P.trailGroup) P.trailGroup.visible = false;
  if (P.bladeGlow) P.bladeGlow.material.opacity = on ? 0 : 0.28;
  P.peng.position.set(0, 0, 0); P.peng.rotation.set(0, 0, 0); P.peng.scale.set(1, 1, 1);
  if (P.headPivot) { P.headPivot.rotation.set(0, 0, 0); P.headPivot.position.set(0, 1.06, 0.02); }
  if (P.eyes) P.eyes.forEach((e) => { e.scale.set(1, 1.30, 0.42); });
  if (P.glints) P.glints.forEach((gl) => { gl.visible = true; });
  if (P.feet) P.feet.forEach((f) => { f.position.y = 0.05; f.rotation.x = 0; });
  if (P.cap) P.cap.rotation.set(-0.08, 0.04, -0.13);
  if (P.shield) P.shield.material.opacity = 0;
  if (P.shieldRim) P.shieldRim.material.opacity = 0;
  if (on) {
    playerGroup.visible = true;
    playerGroup.position.set(TITLE_PENGUIN.x, 0, TITLE_PENGUIN.z);
    playerGroup.rotation.y = TITLE_PENGUIN.yaw;
    if (P.weaponPivot) { P.weaponPivot.rotation.set(-0.05, 0.1, 0.1); P.weaponPivot.position.set(0.545, 0.70, 0.08); }
    if (P.lWing) P.lWing.rotation.z = P.lWing.userData.baseZ || -0.34;
    if (P.rWing) P.rWing.rotation.z = P.rWing.userData.baseZ || 0.34;
    if (P.light) P.light.intensity = 0.55;
  } else {
    if (P.weaponPivot) P.weaponPivot.rotation.set(-0.28, 0.62, 0.12);
    if (P.lWing) P.lWing.rotation.z = P.lWing.userData.baseZ || -0.34;
    if (P.rWing) P.rWing.rotation.z = P.rWing.userData.baseZ || 0.34;
    if (P.light) P.light.intensity = 0.85;
  }
}
function setZoneVisibility(zone) {titleRoot.visible = zone === 0;
[1, 2, 3].forEach((n) => { zoneRoots[n].visible = zone === n; });dynamicRoot.visible = zone > 0;playerGroup.visible = true;safeGroup.visible = zone > 0;if (zone === 0) { fxRoot.visible = false; } else fxRoot.visible = true;setTitlePenguinMode(zone === 0);}function snapCamera() {const p = S.player; const aspect = window.innerWidth / Math.max(1, window.innerHeight); const m = aspect < 0.82 ? 1.3 : 1.0;camPos.set(p.x, 10.7 * m, p.z + 9.4 * m);camTarget.set(p.x, 1.05, p.z - 1.05);camera.position.copy(camPos); camLook.copy(camTarget); camera.lookAt(camLook);}function resetRunStats() {hideBossBrief(); S.tut = { step: '', done: false }; S.walkPhase = 0; S.moving = false; S.lastParryGrade = null; hideTutHint(); S.maxHp = maxHpForZone(1); S.elapsed = 0; S.hp = S.maxHp; S.hits = 0; S.parrySuccess = 0; S.combo = 0; S.bestCombo = 0; S.perfectCount = 0; S.goodCount = 0; S.missCount = 0; S.lastJudge = null; S.lastJudgeAt = -99; S.auditCorrect = 0; S.auditIndex = 0; S.retries = 0;S.blocks = 0; S.breakHitsTotal = 0; S.paused = false; S.chainInfo = null; S.z2Checkpoint = null;S.hitstop = 0; S.slowmo = 0; S.shake = 0; S.fovKick = 0; S.channelFxAt = 0; camera.fov = 46; camera.updateProjectionMatrix(); S.invulnUntil = 0; S.guardStart = -99; S.guardReadyAt = 0; S.guardAnim = 0; S.parryUsed = true; S.attackUntil = 0; S.attackCd = 0; S.pendingHit = null; S.swingDir = 1; S.swingCount = 0; S.puzzleSolved = 0;S.lastGrade = null; S.isNewBest = false; S.chainUntil = -99; S.keysDown = {}; S.touchMove = { x: 0, y: 0 }; S.touchMoveActive = false;UI.pauseOverlay && UI.pauseOverlay.classList.add('hidden');updateHearts(false); updateHudBadges();}const ENTRANCE = { doorZ: 90.07, swapCamZ: 90.18, z1GateZ: 8.1, doorSlideMax: 1.30, walkSpeed: 2.9, followD: 4.4, craneY: 5.75 };
function entranceFootstep(tx) {
  const stp = Math.floor((S.walkPhase || 0) / Math.PI);
  if (stp !== tx.lastStep) { tx.lastStep = stp; if (tx.steps < 5) { tx.steps++; if (soundOn) sfx('waddle'); } }
}
function poseEntrancePenguin(tx, dt) {
  const P = playerParts; if (!P.peng) return;
  const walking = tx.t > 0.45;
  const wd = walking ? Math.sin(S.walkPhase || 0) : 0;
  const kk = 1 - Math.exp(-14 * dt);
  P.peng.rotation.z = lerp(P.peng.rotation.z, wd * 0.17, kk);
  P.peng.rotation.y = lerp(P.peng.rotation.y, wd * 0.09, kk);
  P.peng.position.y = lerp(P.peng.position.y, walking ? Math.abs(wd) * 0.05 : Math.sin(tx.t * 2.4) * 0.01, kk);
  P.peng.rotation.x = lerp(P.peng.rotation.x, walking ? 0.07 : 0, kk);
  if (P.lWing) P.lWing.rotation.z = (P.lWing.userData.baseZ || -0.34) + wd * 0.3;
  if (P.rWing) P.rWing.rotation.z = (P.rWing.userData.baseZ || 0.34) - wd * 0.22;
  if (P.feet) P.feet.forEach((f, i) => { f.position.y = 0.05 + (walking ? Math.max(0, Math.sin((S.walkPhase || 0) + i * Math.PI)) * 0.035 : 0); });
  if (P.headPivot) { P.headPivot.rotation.x = lerp(P.headPivot.rotation.x, walking ? -0.04 : 0, kk); P.headPivot.rotation.y = lerp(P.headPivot.rotation.y, 0, kk); P.headPivot.rotation.z = lerp(P.headPivot.rotation.z, 0, kk); }
  if (P.eyes) P.eyes.forEach((e) => { e.scale.y = 1.30; });
  if (P.glints) P.glints.forEach((gl) => { gl.visible = true; });
}
function startGame() {
  if (S.mode !== 'title' || S.titleExit) return;
  initBgm(); audioCtx(); bgm.blocked = false; bgm.active = 'zone1'; switchBgm('zone1');
  const bb = $('bgmBadge'); if (bb) bb.classList.add('hidden');
  resetRunStats(); S.mode = 'game';
  // v8: 타이틀 → 유리 자동문 활짝 → 펭키퍼 뒤뚱뒤뚱 걸어 들어가고 카메라가 따라 실내로 → 끊김 없이 1구역 플레이 카메라 안착 (원테이크)
  const A0 = titleRoot.userData.anim || {};
  const slide0 = A0.doorL ? clamp(Math.abs(A0.doorL.position.x + 0.8), 0, 0.46) : 0.46;
  S.titleExit = { t: 0, swapped: false, from: camera.position.clone(), fromLook: camLook.clone(),
    pz: TITLE_PENGUIN.z, slide0, doorPassed: false, lastStep: 0, steps: 0,
    swapT: 0, postZ: 0, postDur: 1.55, craneDur: 1.95, camFrom: new THREE.Vector3(), lookFrom: new THREE.Vector3(),
    followCam: camera.position.clone(), followLook: camLook.clone() };
  UI.titleScreen.classList.add('out');
  clearTimeout(titleHideTimer); titleHideTimer = setTimeout(() => { UI.titleScreen.classList.add('hidden'); }, 640);
  const el = $('entranceLine'); if (el) { el.classList.add('show'); clearTimeout(entranceTimer); entranceTimer = setTimeout(() => el.classList.remove('show'), 2600); }
  sfx('chirp'); sfx('doorSlide');
}function setGateVisual(zone, open) {const gate = zoneRoots[zone] && zoneRoots[zone].userData.gate; if (!gate) return;if (gate.barrier) gate.barrier.visible = !open;if (gate.statusMat) gate.statusMat.color.setHex(open ? 0x7dffc8 : 0xf2f8ff);gate.pl.intensity = open ? 0.4 : 1.1;if (open) {spawnFxRing(gate.g.position.x, gate.g.position.z, 0xffe08a, 0.5, zone === 1 ? 5.5 : 4.2, 0.8, 0.1);spawnBurst(gate.g.position.x, 2.0, gate.g.position.z, 0xffe08a, 16);}}function startZone1(isRetry) {clearSchedules(); hideBossBrief(); clearDynamicGroup(); hideSubtitle(); hideFairyHint(); hideBossBar();S.modal = null; UI.modalOverlay.classList.add('hidden'); UI.modalSlot.innerHTML = '';setZoneBounds(1); setZoneVisibility(1); applyZoneAtmosphere(1);S.zone = 1; S.mode = 'game'; S.running = true; S.timerRunning = true; S.paused = false; S.maxHp = maxHpForZone(1); S.hp = isRetry ? S.maxHp : S.hp;S.z2Checkpoint = null; S.chainInfo = null;if (!isRetry) { S.hp = S.maxHp; updateHearts(false); }S.player.x = 0; S.player.z = 2.2; S.player.yaw = Math.PI; S.player.kx = 0; S.player.kz = 0; S.player.vx = 0; S.player.vz = 0;S.gateOpen = false; S.boss = null; S.stepsActive = 0; UI.stepsStrip.classList.remove('show');S.zone1 = { queue: Z1_QUEUE, index: 0, activeThreat: null, killed: 0, counts: { red: 0, blue: 0, green: 0 }, nextSpawnAt: 0, threatIntroShown: false, seen: {} };
[0, 1, 2].forEach((i) => setLantern(1, i, false));lanterns[1].forEach((l) => { l.g.visible = true; l.g.scale.setScalar(1); });setGateVisual(1, false);playerGroup.position.set(S.player.x, 0, S.player.z); playerGroup.rotation.y = S.player.yaw; snapCamera();switchBgm('zone1'); updateSealBadge(); updateHudBadges(); UI.bottomHint.dataset.last = '';if (isRetry) {S.phase = 'zone1_banner'; S.phaseT = tt(2.2);showBanner('1구역 · 연구동 로비', '1주차 연구보안 개념과 중요성 · 2주차 연구보안사고와 정책동향', 2600, false);} else {S.phase = 'zone1_intro'; S.phaseT = tt(1.45);showIntroQuote();S.safeHintCd = 9.5;}}function spawnThreat(def) {const th = THREATS[def.color]; const entry = Z1_ENTRY[def.entrance];const model = buildThreatModel(def.color); model.position.set(entry.x, 0, entry.z); dynamicRoot.add(model);const obj = {def, objKind: 'threat', kind: 'threat', color: def.color, x: entry.x, z: entry.z, model, state: 'approach',windupDur: def.windup, windupLeft: 0, attackAt: 0, recoverUntil: 0, telegraph: null, dead: false,fromX: 0, fromZ: 0, yaw: 0, telegraphInfo: null, hp: 1, maxHp: 1, breakCap: 1, breakHits: 0, staggerUntil: 0, hitThisStagger: false
};S.zone1.activeThreat = obj; S.threats.push(obj);sfx(def.color);showToast(`${th.icon} <b>${th.name}</b> — ${th.expl}`, '', 2400);if (!S.zone1.seen[def.color]) {S.zone1.seen[def.color] = true;showToast(`${th.icon} <b>${th.name}</b> ${def.name} 출현!`, '', 1900);}if (!S.zone1.threatIntroShown) {S.zone1.threatIntroShown = true;showFairyHint('수축 링이 원에 딱 겹치는 순간 패링! — 예방 → 탐지 → 복구!', true, 3900);}}function startThreatWindup(t) {const p = S.player; const dx = p.x - t.x, dz = p.z - t.z; const yaw = Math.atan2(dx, dz);const wind = tw(t.def.windup);t.yaw = yaw; t.fromX = t.x; t.fromZ = t.z; t.state = 'windup'; t.windupLeft = wind; t.attackAt = S.time + wind;if (t.color === 'red') {t.telegraphInfo = { type: 'lane', x: t.x, z: t.z, yaw, length: 6.0, width: 1.6 };} else if (t.color === 'blue') {t.telegraphInfo = { type: 'ring', x: t.x, z: t.z, radius: 2.8, doubleRing: true };} else {t.telegraphInfo = { type: 'cone', x: t.x, z: t.z, yaw, radius: 4.5 };}t.telegraph = spawnTelegraph(Object.assign({}, t.telegraphInfo, { dur: wind, color: THREATS[t.color].colorHex, tag: 'threat' }));if (t.telegraph) t.telegraph.accelerate = () => { t.attackAt = Math.min(t.attackAt, S.time); };sfx(t.color);if (S.zone === 1 && S.zone1 && S.zone1.killed === 0 && S.tut && !S.tut.done) showTutHint('parry', t);}function inThreatArea(t) {const p = S.player; const info = t.telegraphInfo; if (!info) return false;if (info.type === 'ring') return Math.hypot(p.x - info.x, p.z - info.z) <= info.radius + 0.25;if (info.type === 'lane') {const fx = Math.sin(info.yaw), fz = Math.cos(info.yaw); const dx = p.x - info.x, dz = p.z - info.z;const proj = dx * fx + dz * fz, perp = Math.abs(dx * fz - dz * fx);return proj >= -0.35 && proj <= info.length + 0.35 && perp <= info.width / 2 + 0.42;}if (info.type === 'cone') {const dx = p.x - info.x, dz = p.z - info.z, d = Math.hypot(dx, dz); if (d > info.radius + 0.3) return false;const ang = Math.atan2(dx, dz), diff = Math.abs(Math.atan2(Math.sin(ang - info.yaw), Math.cos(ang - info.yaw)));return diff <= Math.PI / 3 + 0.08;}return false;}function resolveThreat(t) {
  if (!t || t.dead || t.state !== 'windup') return;
  const grade = telegraphGrade(t.telegraph);
  S.parryUsed = true;
  if (grade) {
    const th = THREATS[t.color];
    doParrySuccess(th.copy, th.colorHex, th.icon, grade);
    const lane = lanterns[1][th.lantern];
    if (lane) spawnBeam(t.x, t.z, lane.g.position.x, lane.g.position.z, th.colorHex);
    // v6: 1구역 초반 몹은 패링만으로 죽지 않음 — 가드 브레이크/스태거 후 [공격] 1방 컷!
    spawnFxRing(t.x, t.z, 0xffd86b, 2.4, 1.0, 0.24, 0.1); spawnStarBurst(t.x, 1.7, t.z, 0xffffff, 2.8, 0.22); spawnStunStars(t.x, t.z);
    t.state = 'stagger'; t.staggerUntil = S.time + 2.8 * diff().staggerMul * (grade === 'perfect' ? 1.2 : 1);
    t.breakHits = 0; t.breakCap = 1; t.hp = 1; t.hitThisStagger = false; t.telegraph = null;
    sfx('break');
    showPopup('가드 브레이크! ' + keyPreset().attackLabel + ' 공격!', '#ffe08a', 50, 43);
    if (S.tut && !S.tut.done) showTutHint('attack', t);
  } else {
    registerMiss();
    const hit = inThreatArea(t) ? hitPlayer(t.fromX, t.fromZ, '패링 실패!') : false;
    if (!hit) showPopup('회피 성공!', '#b9f4ff', 50, 56);
    t.state = 'recover'; t.recoverUntil = S.time + (hit ? 1.45 : 0.65);
    if (S.tut && !S.tut.done) hideTutHint();
  }
}
function killThreat(t) {
  if (!t || t.dead) return;
  const th = THREATS[t.color];
  t.dead = true;
  const wasTut = S.tut && !S.tut.done;
  spawnBurst(t.x, 1.4, t.z, th.colorHex, 16); spawnFxRing(t.x, t.z, th.colorHex, 0.4, 3.0, 0.5, 0.1); spawnStarBurst(t.x, 1.6, t.z, 0xffe08a, 3.2, 0.24);
  S.zone1.counts[t.color]++; S.zone1.killed++;
  removeThreatModel(t);
  if (S.zone1.activeThreat === t) S.zone1.activeThreat = null;
  if (S.zone1.counts[t.color] >= 2) {setLantern(1, th.lantern, true); pulseLantern(1, th.lantern); showToast(th.lanternCopy, 'lantern', 2900); sfx('unlock'); updateSealBadge();} else {updateSealBadge();}
  if (wasTut) { S.tut.done = true; S.tut.step = 'done'; showTutHint('done', t, 2300); }
  if (S.zone1.killed >= 6) {S.phase = 'zone1_wait'; S.phaseT = tt(1.0);} else {S.zone1.nextSpawnAt = S.time + tt(1.2);}
  updateHudBadges();
}
function spawnStunStars(x, z) {
  const grp = new THREE.Group(); grp.position.set(x, 2.55, z); fxRoot.add(grp);
  const stars = [];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color: i === 1 ? 0x8fefff : 0xffe88a, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    sp.scale.setScalar(0.42); grp.add(sp); stars.push(sp);
  }
  S.fx.push({ mesh: grp, age: 0, dur: 2.4, update: (g, t, dt) => {
    const a = t * Math.PI * 2 * 2.4;
    stars.forEach((sp, i) => { const ang = a + i * Math.PI * 2 / 3; sp.position.set(Math.cos(ang) * 0.58, Math.sin(ang * 1.6) * 0.14, Math.sin(ang) * 0.58); sp.material.opacity = Math.min(1, t * 8) * (1 - Math.pow(t, 5)); });
  } });
}function removeThreatModel(t) {if (t.model && t.model.parent) t.model.parent.remove(t.model);if (t.telegraph) removeTelegraph(t.telegraph);}function updateZone1(dt) {if (S.zone !== 1 || !S.zone1 || !S.running || S.modal) return;const z1 = S.zone1;if (S.phase === 'zone1_play') {if (!z1.activeThreat && z1.index < z1.queue.length && S.time >= z1.nextSpawnAt) {spawnThreat(z1.queue[z1.index]); z1.index++;}const t = z1.activeThreat;if (t && !t.dead) {if (t.state === 'approach') {const p = S.player; const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || 1;t.yaw = Math.atan2(dx, dz);if (d > 2.55) { const sp = t.def.speed * 0.9; t.x += dx / d * sp * dt; t.z += dz / d * sp * dt; }if (d <= 2.75) startThreatWindup(t);} else if (t.state === 'windup') {if (S.time >= t.attackAt) resolveThreat(t);} else if (t.state === 'stagger') {if (S.time >= t.staggerUntil) {t.state = 'recover'; t.recoverUntil = S.time + 0.75 * diff().recoverMul; if (S.tut && !S.tut.done) hideTutHint();}} else if (t.state === 'recover') {if (S.time >= t.recoverUntil) {if (S.zone1.activeThreat === t && !t.dead) { t.state = 'approach'; }}}if (t.model) {t.model.position.set(t.x, 0, t.z); t.model.rotation.y = t.yaw;const u = t.model.userData; const wu = t.state === 'windup'; const stg = t.state === 'stagger';if (u.spinCore) u.core.rotation.y += dt * (stg ? 7.5 : wu ? 3.6 : 1.8);u.ring.rotation.z += dt * (stg ? 6.0 : wu ? 3.2 : 1.8); u.ring2.rotation.y += dt * (stg ? 4.6 : 2.2);if (u.spinB) u.spinB.rotation.z += dt * (stg ? 8.0 : 2.8);const bob = Math.sin(S.realTime * (stg ? 17 : 4.5)) * 0.12; u.core.position.y = u.baseY + bob; u.ring.position.y = u.baseY + bob; u.ring2.position.y = u.baseY + bob; u.icon.position.y = 3.25 + bob * 0.6;const s = wu ? 1.0 + Math.sin(S.realTime * 18) * 0.05 : stg ? 1.0 + Math.sin(S.realTime * 26) * 0.08 : 1.0; u.core.scale.setScalar(1.12 * s);u.baseRing.scale.setScalar(stg ? 1.2 + Math.sin(S.realTime * 22) * 0.09 : wu ? 1.08 + Math.sin(S.realTime * 22) * 0.05 : 1 + Math.sin(S.realTime * 5 + t.x) * 0.05);u.beacon.material.opacity = (stg ? 0.28 : wu ? 0.2 : 0.1) + Math.sin(S.realTime * 6 + t.z) * 0.03;u.glow.material.opacity = stg ? 0.58 + Math.sin(S.realTime * 20) * 0.12 : wu ? 0.4 + Math.sin(S.realTime * 16) * 0.06 : 0.28;}}}lanterns[1].forEach((l) => {if (l.on) { l.ring.rotation.z += dt * 0.8; const b = Math.sin(S.realTime * 3 + l.idx) * 0.06; l.orb.position.y = 1.26 + b; }l.glow.scale.x = lerp(l.glow.scale.x, l.on ? 2.2 + Math.sin(S.realTime * 3 + l.idx) * 0.25 : 1.9, 0.12);l.glow.scale.y = l.glow.scale.x;l.ring.scale.lerp(new THREE.Vector3(1, 1, 1), 0.18);});}function startZone2(isRetry) {S.walkIn = null; S.walkCamBlend = 0; clearSchedules(); hideBossBrief(); clearDynamicGroup(); hideSubtitle(); hideFairyHint(); hideBossBar();S.modal = null; UI.modalOverlay.classList.add('hidden'); UI.modalSlot.innerHTML = '';setZoneBounds(2); setZoneVisibility(2); applyZoneAtmosphere(2); S.zone = 2; S.mode = 'game'; S.running = true; S.timerRunning = true; S.paused = false; S.chainInfo = null; S.maxHp = maxHpForZone(2); if (S.hp > S.maxHp) S.hp = S.maxHp; updateHearts(false);if (isRetry) { S.hp = S.maxHp; updateHearts(false); }const resumeBoss = isRetry && S.z2Checkpoint === 'boss';if (!isRetry) S.z2Checkpoint = null;S.player.x = 0; S.player.z = resumeBoss ? -5.35 : 2.6; S.player.yaw = Math.PI; S.player.kx = 0; S.player.kz = 0;S.gateOpen = !!resumeBoss; S.boss = null; S.stepsActive = 0; UI.stepsStrip.classList.remove('show');setGateVisual(2, resumeBoss);
[0, 1, 2].forEach((i) => setLantern(2, i, !!resumeBoss));S.zone2 = { mobIndex: resumeBoss ? 3 : 0, mobsKilled: resumeBoss ? 3 : 0, activeMob: null, nextSpawnAt: 0, mobs: Z2_MOBS, phase: 'banner' };playerGroup.position.set(S.player.x, 0, S.player.z); playerGroup.rotation.y = S.player.yaw; snapCamera();switchBgm('zone1'); updateSealBadge(); updateHudBadges(); UI.bottomHint.dataset.last = '';if (resumeBoss) {S.phase = 'zone2_seal'; S.phaseT = tt(1.6);showBanner('2구역 · 법정 — 내부자 그림자', '가드 브레이크 체크포인트에서 재도전!', 1900, true);} else {S.phase = 'zone2_banner'; S.phaseT = tt(3.1);showBanner('2구역 · 인사·법무 구역', '3주차 연구보안 법·제도와 규정 · 4주차 연구보안관리 구성요소', 3300, false);schedule(tt(0.7), () => { if (S.zone === 2 && S.running) showToast('4주차 · 국외 수혜정보 — 동일 기관 연 5,000달러 이상 → IRIS 보고', 'law', 3300); });}}function spawnGuardian(idx) {const def = Z2_MOBS[idx]; const sp = Z2_SPAWN[idx];const model = buildGuardianModel(def.colorHex, def.icon); model.position.set(sp.x, 0, sp.z); dynamicRoot.add(model);const mob = { kind: 'mob', def, objKind: 'mob', x: sp.x, z: sp.z, model, hp: 3, maxHp: 3, state: 'approach', windupDur: tw(1.15), attackAt: 0, recoverUntil: 0, telegraph: null, telegraphInfo: null, staggerUntil: 0, breakHits: 0, breakCap: 3, hitThisStagger: false, yaw: 0, dead: false };S.zone2.activeMob = mob; S.threats.push(mob);showSubtitle(`「${def.name}」 — “${def.intro}”`, 2500); sfx('tele');if (idx === 0) showToast('🛡️ 수호 몹은 <b>가드</b> 중 — 기본 공격은 막힙니다. <b>패링</b>으로 가드를 깬 뒤 <b>공격 연타</b>!', '', 3200);updateHudBadges();}function startMobWindup(mob) {const p = S.player; const dx = p.x - mob.x, dz = p.z - mob.z; const yaw = Math.atan2(dx, dz); mob.yaw = yaw;const D = diff(); const dur = mob.windupDur = tw(1.15);mob.state = 'windup'; mob.attackAt = S.time + dur;mob.telegraphInfo = { type: 'lane', x: mob.x, z: mob.z, yaw, length: 4.9 * D.dangerMul, width: 1.5 * D.dangerMul };mob.telegraph = spawnTelegraph(Object.assign({}, mob.telegraphInfo, { dur, color: mob.def.colorHex, tag: 'mob' }));if (mob.telegraph) mob.telegraph.accelerate = () => { mob.attackAt = Math.min(mob.attackAt, S.time); };sfx('whoosh');}function inLaneInfo(info) {const p = S.player; if (!info || info.type !== 'lane') return false;const fx = Math.sin(info.yaw), fz = Math.cos(info.yaw); const dx = p.x - info.x, dz = p.z - info.z;const proj = dx * fx + dz * fz, perp = Math.abs(dx * fz - dz * fx);return proj >= -0.3 && proj <= info.length + 0.3 && perp <= info.width / 2 + 0.42;}function resolveMobAttack(mob) {if (!mob || mob.dead || mob.state !== 'windup') return;const grade = telegraphGrade(mob.telegraph);S.parryUsed = true;if (grade) {doParrySuccess('수호 몹 패링 — 가드 브레이크!', mob.def.colorHex, null, grade);mob.state = 'stagger'; mob.staggerUntil = S.time + 2.0 * diff().staggerMul * (grade === 'perfect' ? 1.2 : 1); mob.breakHits = 0; mob.breakCap = 3; mob.hitThisStagger = false;if (mob.model && mob.model.userData) mob.model.userData.guardFlash = 1;sfx('break'); spawnFxRing(mob.x, mob.z, 0xffd86b, 0.5, 3.4, 0.42, 0.1); spawnStarBurst(mob.x, 1.7, mob.z, mob.def.colorHex, 4.2, 0.3);showPopup('가드 브레이크! 공격 연타!', '#ffe08a', 50, 43);if (mob.telegraph) { removeTelegraph(mob.telegraph); mob.telegraph = null; }} else {registerMiss();const hit = inLaneInfo(mob.telegraphInfo) ? hitPlayer(mob.x, mob.z, '반격당했다!') : false;if (!hit) showPopup('회피 성공!', '#b9f4ff', 50, 56);if (mob.telegraph) { removeTelegraph(mob.telegraph); mob.telegraph = null; }mob.state = 'recover'; mob.recoverUntil = S.time + tt(hit ? 1.3 : 0.9) * diff().recoverMul;}}function killMob(mob) {if (mob.dead) return; mob.dead = true;const def = mob.def; if (mob.model && mob.model.parent) mob.model.parent.remove(mob.model);if (mob.telegraph) removeTelegraph(mob.telegraph);spawnBurst(mob.x, 1.5, mob.z, def.colorHex, 18); spawnFxRing(mob.x, mob.z, def.colorHex, 0.4, 3.8, 0.55, 0.1);const li = S.zone2.mobsKilled; const lane = lanterns[2][li];if (lane) { spawnBeam(mob.x, mob.z, lane.g.position.x, lane.g.position.z, def.colorHex); setLantern(2, li, true); pulseLantern(2, li); }S.zone2.mobsKilled++; S.zone2.activeMob = null;showToast(`✅ ${def.kill}`, '', 2700);schedule(tt(0.4), () => { if (S.zone === 2 && S.running) showToast(def.law, 'law', 3700); });const heal = currentDifficulty === 'easy' ? 2 : currentDifficulty === 'hard' ? 0.5 : 1;if (S.hp < S.maxHp) { S.hp = Math.min(S.maxHp, S.hp + heal); updateHearts(false); showToast(`🩹 구급 키트 — 체력 +${heal}칸 회복!`, '', 2100); }sfx('unlock'); updateSealBadge(); updateHudBadges();if (S.zone2.mobsKilled >= 3) {S.zone2.phase = 'seal'; S.phase = 'zone2_seal'; S.phaseT = tt(4.0); S.zone2.activeMob = null; S.z2Checkpoint = 'boss'; S.chainInfo = null;if (currentDifficulty !== 'hard') { S.hp = Math.min(S.maxHp, S.hp + 1); updateHearts(false); }showBanner('봉인 붕괴 — 내부자 그림자 등장', '법·제도가 방패가 된다 · 혁신법 제21조 → 제31조 제4호', 3400, true);sfx('unlock'); S.shake = 0.7; S.gateOpen = true; setGateVisual(2, true);
// v8: 텔포·스냅 카메라 제거 — 열린 게이트를 지나 법정 안으로 직접 뒤뚱뒤뚱 걸어 들어간다
startAutoWalk(0, -5.35, { speed: 3.7, steps: 8, onArrive: () => { if (S.zone === 2 && S.running) showFairyHint('체크포인트 저장! 연속 패링 1/2→2/2로 가드를 깨고 공격 연타!', true, 3900); } });} else {S.zone2.mobIndex++; S.zone2.nextSpawnAt = S.time + tt(1.6);}}function updateZone2(dt) {if (S.zone !== 2 || !S.zone2 || !S.running || S.modal) return;const z2 = S.zone2;if (S.phase === 'zone2_play') {if (!z2.activeMob && z2.mobIndex < Z2_MOBS.length && S.time >= z2.nextSpawnAt) spawnGuardian(z2.mobIndex);const mob = z2.activeMob;if (mob && !mob.dead) {const spd = mob.def.speed * diff().speedMul * 0.9;if (mob.state === 'approach') {const p = S.player; const dx = p.x - mob.x, dz = p.z - mob.z, d = Math.hypot(dx, dz) || 1; mob.yaw = Math.atan2(dx, dz);if (d > 2.7) { mob.x += dx / d * spd * dt; mob.z += dz / d * spd * dt; }if (d <= 2.9) startMobWindup(mob);} else if (mob.state === 'windup') {if (S.time >= mob.attackAt) resolveMobAttack(mob);} else if (mob.state === 'stagger') {if (S.time >= mob.staggerUntil) { mob.state = 'recover'; mob.recoverUntil = S.time + tt(0.9) * diff().recoverMul; }} else if (mob.state === 'recover') {if (S.time >= mob.recoverUntil) mob.state = 'approach';}if (mob.model) {mob.model.position.set(mob.x, 0, mob.z); mob.model.rotation.y = mob.yaw;const bob = Math.sin(S.realTime * 3.4 + mob.def.id) * 0.045; mob.model.position.y = bob;const mu = mob.model.userData; mu.blockKick = Math.max(0, (mu.blockKick || 0) - dt * 1.8);const shake = mob.state === 'stagger' ? Math.sin(S.realTime * 34) * 0.045 : Math.sin(S.realTime * 42) * mu.blockKick * 0.35; mob.model.rotation.z = shake;mu.glow.material.opacity = mob.state === 'stagger' ? 0.75 : 0.42;if (mu.guard) {const broken = mob.state === 'stagger';mu.guardFlash = Math.max(0, (mu.guardFlash || 0) - dt * 4.5);mu.guard.visible = !broken;if (!broken) { mu.guard.material.opacity = 0.13 + Math.sin(S.realTime * 4 + mob.def.id) * 0.035 + mu.guardFlash * 0.62; mu.guard.scale.setScalar(1 + mu.guardFlash * 0.12); mu.guard.rotation.y += dt * 0.8; }}}}}lanterns[2].forEach((l) => {if (l.on) { l.ring.rotation.z += dt * 0.8; l.orb.position.y = 1.26 + Math.sin(S.realTime * 3 + l.idx) * 0.06; }l.glow.scale.x = lerp(l.glow.scale.x, l.on ? 2.2 + Math.sin(S.realTime * 3 + l.idx) * 0.25 : 1.9, 0.12); l.glow.scale.y = l.glow.scale.x; l.ring.scale.lerp(new THREE.Vector3(1, 1, 1), 0.18);});}function updateBossBar() {const b = S.boss;if (!b || b.dead) { hideBossBar(); return; }UI.bossBar.classList.add('show');UI.bossName.textContent = b.kind === 'miniboss' ? '미니보스 · 내부자 그림자' : '최종 보스 · 유출 브로커';UI.bossPhase.textContent = b.kind === 'miniboss'
? 'HP ' + b.hp + ' / ' + b.maxHp + (b.state === 'stagger' ? ' · 가드 브레이크 ' + (b.breakHits || 0) + '/' + (b.breakCap || 3) : '') + (b.pip ? ' · 연격 ' + b.pip + '/3' : '')
: (b.phase === 2 ? '페이즈 2 · 서류를 다 태워버려!' : '페이즈 1 · 승인 없는 반출') + (b.state === 'quiz' ? ' · 퀴즈!' : '') + ' · HP ' + b.hp + '/' + b.maxHp;let html = '';for (let i = 0; i < b.maxHp; i++) html += `<div class="bossSeg${i < b.hp ? ' on' : ''}"></div>`;UI.bossSegs.innerHTML = html;}function hideBossBar() { UI.bossBar.classList.remove('show'); }function startMiniBossIntro() {if (S.zone !== 2 || !S.running) return;S.phase = 'miniboss_intro'; S.chainInfo = null; clearSchedules(); clearTelegraphs();const model = buildMiniBossModel(); model.position.set(0, 0, -9.3); model.scale.setScalar(0.25); dynamicRoot.add(model);const b = { kind: 'miniboss', objKind: 'boss', def: { name: '내부자 그림자' }, x: 0, z: -9.3, model, hp: 3, maxHp: 3, pip: 0, pattern: 0, state: 'intro', hitThisStagger: false, staggerUntil: 0, breakHits: 0, breakCap: 3, breakAdvance: true, chainGot: 0, chainTotal: 0, dead: false, yaw: 0, telegraphs: [] };S.boss = b; S.zone2.activeMob = null; updateBossBar();sfx('roar');showBossBrief('miniboss', () => { if (S.boss === b && !b.dead) { b.state = 'idle'; startMiniPattern(); } });}function clearBossTelegraphs(b) {if (!b) return;
(b.telegraphs || []).forEach((t) => removeTelegraph(t)); b.telegraphs = [];}function addBossTelegraph(b, t) { if (!b || !t) return t; b.telegraphs.push(t); return t; }function setBossStagger(b, dur, copy, color, opts) {if (!b || b.dead) return;clearBossTelegraphs(b);b.state = 'stagger'; b.staggerUntil = S.time + dur; b.hitThisStagger = false; b.channelActive = false;b.breakHits = 0; b.breakCap = (opts && opts.cap) || (b.kind === 'miniboss' ? 3 : 1); b.breakAdvance = opts && opts.advance !== undefined ? !!opts.advance : b.kind === 'miniboss';if (b.kind === 'miniboss') { S.chainInfo = null; updateBossBar(); }const cc = color || 0xffd86b;S.hitstop = Math.max(S.hitstop, 0.09); S.slowmo = Math.max(S.slowmo, 0.13); S.shake = Math.max(S.shake, 0.6); S.fovKick = Math.max(S.fovKick, 1.4);sfx('stun'); sfx('break'); spawnFxRing(b.x, b.z, cc, 0.5, 4.6, 0.55, 0.1); spawnFxRing(b.x, b.z, 0xffffff, 0.3, 3.0, 0.34, 0.12); spawnStarBurst(b.x, 2.1, b.z, cc, 5.2, 0.32); impactFlash(cc, 0.42);if (b.model && b.model.userData) b.model.userData.guardFlash = 1;const stunMat = new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });const stunCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 5.4, 22, 1, true), stunMat); stunCol.position.set(b.x, 2.7, b.z); FXROOT_ADD(stunCol);S.fx.push({ mesh: stunCol, age: 0, dur: dur + 0.08, update: (m, t, dt) => { stunMat.opacity = (t < 0.82 ? 0.2 : 0.2 * (1 - (t - 0.82) / 0.18)) + Math.sin(S.realTime * 18) * 0.04; m.rotation.y += dt * 1.8; m.scale.setScalar(1 - t * 0.35); } });}function finishMiniBreak(b) {if (!b || b.dead || b.state !== 'stagger') return;clearBossTelegraphs(b);b.state = 'recover';if (b.breakAdvance) b.pattern = (b.pattern + 1) % 3;updateBossBar();schedule(tt(0.95) * diff().recoverMul, () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startMiniPattern(); });}function startMiniPattern() {const b = S.boss; if (!b || b.kind !== 'miniboss' || b.dead) return;clearBossTelegraphs(b);b.state = 'telegraph'; b.hitThisStagger = false; b.breakHits = 0; b.breakCap = 3; b.breakAdvance = true;const D = diff(); const p = S.player; const dx = p.x - b.x, dz = p.z - b.z; const yaw = Math.atan2(dx, dz); b.yaw = yaw;if (b.pattern === 0) {showSubtitle('“제31조 제4호로 간다!”', 1800); S.chainInfo = null;const dur = tw(1.10), len = 7.2 * D.dangerMul, wid = 1.6 * D.dangerMul;const tg = spawnTelegraph({ type: 'lane', x: b.x, z: b.z, yaw, length: len, width: wid, dur, color: 0xff3b4e, tag: 'mini-p1' }); addBossTelegraph(b, tg); const sched = schedule(dur, () => {if (S.boss !== b || b.dead || b.state !== 'telegraph') return;const grade = telegraphGrade(tg); S.parryUsed = true;if (grade) {doParrySuccess('제31조 제4호 부정행위 — 패링!', 0xff5a6c, null, grade);showPopup('가드 브레이크! 공격 연타!', '#ffe08a', 50, 40);setBossStagger(b, tw(2.2) * D.staggerMul * (grade === 'perfect' ? 1.2 : 1), '제31조 제4호 부정행위 — 패링!', 0xffd86b);} else {registerMiss(); const hit = inLaneInfo({ type: 'lane', x: b.x, z: b.z, yaw, length: len, width: wid }) ? hitPlayer(b.x, b.z, '제31조 제4호에 당했다!') : false;if (!hit) showPopup('회피 성공!', '#b9f4ff', 50, 56);b.state = 'recover'; schedule(tt(1.4) * D.recoverMul, () => { if (S.boss === b && !b.dead) startMiniPattern(); });}}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };} else if (b.pattern === 1) {showSubtitle('“권한은 내 것이었다!”', 1800);b.chainTotal = 2; b.chainGot = 0; S.chainInfo = { got: 0, total: 2 };const d1 = tw(1.15), d2 = tw(1.00), gap = 0.5 * D.gapMul;S.chainUntil = S.time + d1 + gap + d2 + 0.9;startMiniRing(b, 0, d1, d2, gap);} else {showSubtitle('“규정 따위 우회해 주지!”', 1800);b.chainTotal = 2; b.chainGot = 0; S.chainInfo = { got: 0, total: 2 };const d1 = tw(1.10), d2 = tw(1.10), gap = 0.5 * D.gapMul; const len = 6.2 * D.dangerMul, wid = 1.45 * D.dangerMul;S.chainUntil = S.time + d1 + gap + d2 + 0.9;const tg = spawnTelegraph({ type: 'lane', x: b.x, z: b.z, yaw, length: len, width: wid, dur: d1, color: 0xff3b4e, tag: 'mini-p3a' }); addBossTelegraph(b, tg); const sched = schedule(d1, () => {if (S.boss !== b || b.dead || b.state !== 'telegraph') return;const grade = telegraphGrade(tg);if (grade) {S.parryUsed = true; b.chainGot++; if (S.chainInfo) S.chainInfo.got = b.chainGot;doParrySuccess('규정 우회 1차 패링! (연속 ' + b.chainGot + '/2)', 0xff5a6c, null, grade);} else {S.parryUsed = true; registerMiss(); if (inLaneInfo({ type: 'lane', x: b.x, z: b.z, yaw, length: len, width: wid })) hitPlayer(b.x, b.z, '규정 우회에 당했다!'); else showPopup('회피 성공!', '#b9f4ff', 50, 56);}if (S.boss !== b || b.dead) return;schedule(gap, () => { if (S.boss === b && !b.dead) startMiniCone(b, d2); });}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };}}function startMiniRing(b, idx, d1, d2, gap) {if (S.boss !== b || b.dead) return;const D = diff(); const dur = idx === 0 ? d1 : d2; const rad = 3.0 * D.dangerMul;const cx = S.player.x, cz = S.player.z;const tg = spawnTelegraph({ type: 'ring', x: cx, z: cz, radius: rad, dur, color: 0x9b6cff, doubleRing: true, tag: 'mini-p2' }); addBossTelegraph(b, tg); const sched = schedule(dur, () => {if (S.boss !== b || b.dead) return;const grade = telegraphGrade(tg); S.parryUsed = true;if (grade) {b.chainGot++; if (S.chainInfo) S.chainInfo.got = b.chainGot;doParrySuccess(idx === 0 ? '권한 오용 1차 패링! (연속 1/2)' : '권한 오용 2차 패링! (연속 2/2)', 0x9b6cff, null, grade);} else {registerMiss(); if (Math.hypot(S.player.x - cx, S.player.z - cz) <= rad + 0.35) hitPlayer(cx, cz, '권한 오용에 당했다!'); else showPopup('회피 성공!', '#b9f4ff', 50, 56);}if (S.boss !== b || b.dead) return;if (idx === 0) schedule(gap, () => { if (S.boss === b && !b.dead) startMiniRing(b, 1, d1, d2, gap); });else finishMiniChain(b, '권한 오용');}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };} function startMiniCone(b, dur) {if (S.boss !== b || b.dead) return;const D = diff(); const p = S.player; const dx = p.x - b.x, dz = p.z - b.z; const yaw = Math.atan2(dx, dz); b.yaw = yaw;const rad = 4.1 * D.dangerMul;const tg = spawnTelegraph({ type: 'cone', x: b.x, z: b.z, yaw, radius: rad, dur, color: 0x35d07f, tag: 'mini-p3b' }); addBossTelegraph(b, tg); const sched = schedule(dur, () => {if (S.boss !== b || b.dead) return;const grade = telegraphGrade(tg);if (grade) {S.parryUsed = true; b.chainGot++; if (S.chainInfo) S.chainInfo.got = b.chainGot;doParrySuccess('규정 우회 2차 패링! (연속 ' + b.chainGot + '/2)', 0x35d07f, null, grade);} else {S.parryUsed = true; registerMiss(); const d = Math.hypot(S.player.x - b.x, S.player.z - b.z); const ang = Math.atan2(S.player.x - b.x, S.player.z - b.z); const df = Math.abs(Math.atan2(Math.sin(ang - yaw), Math.cos(ang - yaw)));if (d <= rad + 0.25 && df <= Math.PI / 3 + 0.08) hitPlayer(b.x, b.z, '규정 우회에 당했다!'); else showPopup('회피 성공!', '#b9f4ff', 50, 56);}if (S.boss !== b || b.dead) return;finishMiniChain(b, '규정 우회');}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };} function finishMiniChain(b, label) {if (!b || b.dead) return;const D = diff(); const got = b.chainGot || 0, tot = b.chainTotal || 2;if (got >= tot) {showPopup('연속 패링 2/2 — 가드 브레이크! 공격 연타!', '#ffe08a', 50, 43);setBossStagger(b, tw(2.4) * D.staggerMul, '연속 패링 2/2 — 가드 브레이크!', 0xffd86b, { cap: 3, advance: true });} else if (got >= 1) {showPopup('연속 패링 1/2 — 부분 보상! 짧은 반격 창', '#ffd08a', 50, 43);setBossStagger(b, tw(1.3) * D.staggerMul, '가드 균열 — 1타 반격!', 0x9b6cff, { cap: 1, advance: false });} else {S.chainInfo = null; b.state = 'recover';schedule(tt(1.4) * D.recoverMul, () => { if (S.boss === b && !b.dead) startMiniPattern(); });}}function killMiniBoss(b) {if (!b || b.dead) return; b.dead = true; b.state = 'dead'; b.channelActive = false; S.chainInfo = null;clearSchedules(); clearBossTelegraphs(b);spawnBurst(b.x, 1.8, b.z, 0xb388ff, 26); spawnFxRing(b.x, b.z, 0xb388ff, 0.6, 7.5, 0.85, 0.12); spawnFxRing(b.x, b.z, 0xffd86b, 0.4, 5.5, 0.65, 0.13); spawnStarBurst(b.x, 2.2, b.z, 0xd9b6ff, 7.2, 0.4); spawnShock(b.x, b.z, 0xb388ff, 8.5); impactFlash(0xc9a0ff, 0.5);if (b.model && b.model.parent) b.model.parent.remove(b.model);S.hitstop = 0.24; S.slowmo = 0.4; S.shake = 0.8; S.fovKick = 2.0; sfx('bossdie');showSubtitle('내부자 그림자 소멸 — 법·제도가 방패다.', 3000);S.boss = null; hideBossBar();S.phase = 'zone2_win'; S.phaseT = tt(2.0);}function applyBlockHit(t) {if (!t || t.dead) return;S.blocks++;S.hitstop = Math.max(S.hitstop, 0.045); S.shake = Math.max(S.shake, 0.24); S.fovKick = Math.min(S.fovKick, -0.3);spawnBurst(t.x, 1.45, t.z, 0xffe6a8, 8); spawnStarBurst(t.x, 1.5, t.z, 0xffffff, 1.9, 0.18); spawnSlashImpact(t.x, t.z, Math.atan2(t.x - S.player.x, t.z - S.player.z), S.swingDir || 1, 0xfff3cf, 0.8);if (soundOn) sfx('block');const u = t.model && t.model.userData;if (u) { if (u.guardFlash !== undefined) u.guardFlash = 1; u.blockKick = 0.22; }if (t.kind === 'mob' || t.kind === 'threat') {const p = S.player; const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1;const nx = t.x + dx / d * 0.32, nz = t.z + dz / d * 0.32;if (insideBounds(nx, nz, t.kind === 'threat' ? 1 : 2)) { t.x = nx; t.z = nz; }}spawnPopupAtWorld(t.x, t.z, 'GUARD — 패링 후 공격!', '#ffd69a');if (S.zone === 1 && t.objKind === 'threat' && S.tut && !S.tut.done) showTutHint('guardBlock', t);}function applyBreakHit(t) {if (!t || t.dead) return;if (t.kind === 'finalboss') { t.hitThisStagger = true; applyRiposte(t); return; }if (!canBreakHit(t)) { applyBlockHit(t); return; }t.breakHits = (t.breakHits || 0) + 1; S.breakHitsTotal++; t.hitThisStagger = true;S.hitstop = Math.max(S.hitstop, 0.11); S.slowmo = Math.max(S.slowmo, 0.06); S.shake = Math.max(S.shake, 0.46); S.fovKick = Math.max(S.fovKick, 1.3);spawnBurst(t.x, 1.5, t.z, 0xffe08a, 12); spawnSlashImpact(t.x, t.z, Math.atan2(t.x - S.player.x, t.z - S.player.z), S.swingDir || 1, 0xffe08a, 1.15); spawnStarBurst(t.x, 1.7, t.z, 0xffe08a, 3.6, 0.24); impactFlash(0xffe08a, 0.32);sfx('stun'); sfx('hit');if (t.kind === 'threat') {t.hp--;if (t.hp <= 0) { killThreat(t); return; }if (t.breakHits >= t.breakCap) { t.state = 'recover'; t.recoverUntil = S.time + tt(0.75) * diff().recoverMul; }return;}if (t.kind === 'mob') {t.hp--;showPopup('가드 브레이크 연격 ' + t.breakHits + '/' + t.breakCap + '!', '#ffe08a', 50, 50);if (t.hp <= 0) { killMob(t); return; }if (t.breakHits >= t.breakCap) { showPopup('가드 복구!', '#b9f4ff', 50, 56); t.state = 'recover'; t.recoverUntil = S.time + tt(0.9) * diff().recoverMul; }return;}t.pip = (t.pip || 0) + 1;if (t.pip >= 3) { t.pip = 0; t.hp--; showPopup('세그먼트 붕괴! HP ' + t.hp + ' / ' + t.maxHp, '#ffe08a', 50, 47); S.shake = Math.max(S.shake, 0.62); }else showPopup('가드 브레이크 연격 ' + t.breakHits + '/' + t.breakCap + '!', '#ffe08a', 50, 50);updateBossBar();if (t.hp <= 0) { killMiniBoss(t); return; }if (t.breakHits >= t.breakCap) { showPopup('가드 복구!', '#b9f4ff', 50, 56); finishMiniBreak(t); }}function applyRiposte(t) {if (!t || t.dead || t.kind !== 'finalboss') return;t.hitThisStagger = true; t.hp--;S.hitstop = 0.18; S.slowmo = Math.max(S.slowmo, 0.15); S.shake = Math.max(S.shake, 0.62); S.fovKick = Math.max(S.fovKick, 1.8);spawnBurst(t.x, 2.2, t.z, 0xffe08a, 20); spawnSlashImpact(t.x, t.z, Math.atan2(t.x - S.player.x, t.z - S.player.z), S.swingDir || 1, 0xffe08a, 1.4); spawnStarBurst(t.x, 2.3, t.z, 0xffe08a, 5.6, 0.32); spawnShock(t.x, t.z, 0xffd86b, 6.0); impactFlash(0xffe08a, 0.48);showPopup('반격 성공! HP ' + t.hp + ' / ' + t.maxHp, '#ffe08a', 50, 49); sfx('stun'); sfx('hit'); updateBossBar();if (t.hp <= 0) { killFinalBoss(t); return; }if (t.phase !== 2 && t.hp <= Math.ceil(t.maxHp / 2)) triggerFinalPhase2(t);if (t.hp <= Math.max(2, Math.ceil(t.maxHp / 3)) && S.stepsActive < 4) updateSteps(4);
// v8: 체력 구간마다 연구보안 색깔 발판 퀴즈 발동 (최소 2회)
if (t.quizThresholds && (t.quizDone || 0) < t.quizThresholds.length && t.hp <= t.quizThresholds[t.quizDone || 0]) { t.state = 'recover'; t.patternIndex = (t.patternIndex + 1) % 6; startBossQuiz(t); return; }
t.state = 'recover';t.patternIndex = (t.patternIndex + 1) % 6;schedule(tt(1.05), () => { if (S.boss === t && !t.dead && t.state !== 'stagger') startFinalPattern(); });}const FINAL_STATIONS = { P1: { x: 0, z: -7.25 }, P2: { x: -6.35, z: 1.2 }, P3: { x: 0, z: -0.15 } };function resetSteps() {S.stepsActive = 0;UI.stepsStrip.querySelectorAll('.stepChip').forEach((el) => el.classList.remove('on'));}function startZone3(isRetry) {S.walkIn = null; S.walkCamBlend = 0; hideBossQuizHUD(); clearSchedules(); hideBossBrief(); clearDynamicGroup(); hideSubtitle(); hideFairyHint(); hideBossBar();S.modal = null; UI.modalOverlay.classList.add('hidden'); UI.modalSlot.innerHTML = '';setZoneBounds(3); setZoneVisibility(3); applyZoneAtmosphere(3); S.zone = 3; S.mode = 'game'; S.running = true; S.timerRunning = true; S.paused = false; S.chainInfo = null; S.maxHp = maxHpForZone(3); if (S.hp > S.maxHp) S.hp = S.maxHp; updateHearts(false);if (isRetry) { S.hp = S.maxHp; updateHearts(false); }S.player.x = 0; S.player.z = 5.8; S.player.yaw = Math.PI; S.player.kx = 0; S.player.kz = 0;S.gateOpen = false; S.boss = null; S.chainUntil = -99;resetSteps(); UI.stepsStrip.classList.add('show');S.zone3 = { startedAt: S.time };playerGroup.position.set(0, 0, 5.8); playerGroup.rotation.y = Math.PI; snapCamera();switchBgm('zone1'); updateSealBadge(); updateHudBadges(); UI.bottomHint.dataset.last = '';clearToasts(); hideSubtitle(); hideFairyHint(); S.phase = 'zone3_banner'; S.phaseT = tt(2.7);showBanner('3구역 · 연구환경·외부반출 관문', '6주차 · 자료 등급 — 1등급 중요정보 · 2등급 민감정보 · 3등급 공개정보', 2300, false);}const FINAL_BOSS_HP = { easy: 8, normal: 9, hard: 10 };
function pickQuizTiles() {const p = S.player; const cx = clamp(p.x, -4.5, 4.5); let rz = clamp(p.z - 2.6, -7.7, 4.5); if (Math.abs(cx) < 2.4 && rz > -0.85 && rz < 3.05) rz = rz < 1.1 ? -1.15 : 3.4; if (Math.abs(cx) + 3.4 > 6.4 && rz > -1.77 && rz < 4.17) rz = 4.4; return [ { x: cx - 3.4, z: rz }, { x: cx, z: rz }, { x: cx + 3.4, z: rz } ];}
const BOSS_QUIZ_COLORS = { blue: 0x3b82ff, green: 0x35d07f, orange: 0xff9a3c };
// v8: 최종 보스전 교육형 '안전 색깔 장판 퀴즈' — 19994 실제 용어만 사용 (일반 정보보안 용어 등 금지 용어 0회)
const BOSS_QUIZZES = [
  { q: '연구 데이터 위·변조 — 올바른 대책은?', options: [ { color: 'blue', label: '기술적 시스템' }, { color: 'orange', label: '무대응' }, { color: 'green', label: '단순 공지' } ], correct: 0, expl: '위·변조(파손) 대책 = 기술적 시스템 · 물리적 통제!' },
  { q: '3대 위험요소 중 인력 이동과 관련된 것은?', options: [ { color: 'green', label: '단순 분실' }, { color: 'orange', label: '채용(scout)' }, { color: 'blue', label: '기기 노후' } ], correct: 1, expl: '3대 위험요소 = 채용(scout) · 위·변조(파손) · 유출!' },
  { q: '연구보안 3특성이 아닌 것은?', options: [ { color: 'blue', label: '준거성' }, { color: 'orange', label: '예방성' }, { color: 'green', label: '일회성' } ], correct: 2, expl: '3특성 = 준거성 · 예방성 · 과정성! (일회성이 아님)' },
  { q: '연구보안 예방성의 순서는?', options: [ { color: 'blue', label: '예방 → 탐지 → 복구' }, { color: 'orange', label: '탐지 → 복구 → 예방' }, { color: 'green', label: '복구 → 예방 → 탐지' } ], correct: 0, expl: '예방성 = 예방 → 탐지 → 복구(+ 복원 탄력성)!' }
];
function cssOfColor(col) { return '#' + col.toString(16).padStart(6, '0'); }
function makeBossTileTexture(colorKey) {
  const col = BOSS_QUIZ_COLORS[colorKey], css = cssOfColor(col);
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); ctx.roundRect(10, 10, w - 20, h - 20, 26);
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, css + '77'); g.addColorStop(1, css + '26');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = css; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(32, 32, w - 64, h - 64, 16); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.roundRect(44, 44, w - 88, 20, 10); ctx.fill();
  });
}
function showBossQuizHUD(q, dur) {
  const el = $('bossQuiz'); if (!el) return;
  const opts = q.options.map((o) => `<span class="bqOpt bq-${o.color}"><i></i>${o.label}</span>`).join('');
  el.innerHTML = `<div class="bqKicker">🔎 연구보안 퀴즈 — 정답 색깔 발판 위로!</div><div class="bqQ">${q.q}</div><div class="bqOpts">${opts}</div><div class="bqTrack"><div class="bqFill" id="bqFill"></div></div><div class="bqHint">장판 밖이거나 오답이면 작은 피해!</div>`;
  el.classList.add('show');
  const fill = $('bqFill'); if (fill) fill.style.width = '100%';
}
function hideBossQuizHUD() { const el = $('bossQuiz'); if (el) { el.classList.remove('show'); el.innerHTML = ''; } }
function startBossQuiz(b) {
  if (!b || b.dead || b.kind !== 'finalboss') return;
  clearSchedules(); clearBossTelegraphs(b);
  const qi = (b.quizDone || 0) % BOSS_QUIZZES.length; const q = BOSS_QUIZZES[qi];
  b.quizDone = (b.quizDone || 0) + 1;
  const dur = clamp(3.9 * diff().teleMul, 3.5, 4.5);
  const group = new THREE.Group(); dynamicRoot.add(group);
  const tiles = [];
  const tilePos = pickQuizTiles();
  q.options.forEach((opt, i) => {
    const pos = tilePos[i]; const css = cssOfColor(BOSS_QUIZ_COLORS[opt.color]);
    const mat = new THREE.MeshBasicMaterial({ map: makeBossTileTexture(opt.color), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), mat); tile.rotation.x = -Math.PI / 2; tile.position.set(pos.x, 0.045, pos.z); group.add(tile);
    const label = makeTextSprite(opt.label, { w: 512, h: 110, fontSize: 46, scale: [2.55, 0.55], border: css, color: '#f4fcff', glow: css });
    label.position.set(pos.x, 1.6, pos.z); group.add(label);
    tiles.push({ mat, label, x: pos.x, z: pos.z, color: opt.color });
  });
  b.state = 'quiz';
  b.quiz = { q, dur, startAt: S.time, deadline: S.time + dur, tiles, group, resolved: false, standTime: 0, standing: -1, correct: q.correct };
  showBossQuizHUD(q, dur);
  if (soundOn) sfx('gold');
  showSubtitle('정답 색깔 발판 위로 이동! — 오답·장판 밖이면 작은 피해', 2400);
  updateBossBar();
}
function updateBossQuiz(b, dt) {
  const qz = b.quiz; if (!qz || qz.resolved) return;
  const rem = qz.deadline - S.time;
  const fill = $('bqFill'); if (fill) fill.style.width = Math.max(0, Math.min(100, (rem / qz.dur) * 100)) + '%';
  const pu = 0.8 + Math.sin(S.realTime * 6.5) * 0.1;
  qz.tiles.forEach((t) => { t.mat.opacity = pu; });
  const p = S.player; let on = -1;
  for (let i = 0; i < qz.tiles.length; i++) { const t = qz.tiles[i]; if (Math.abs(p.x - t.x) <= 1.3 && Math.abs(p.z - t.z) <= 1.3) { on = i; break; } }
  qz.standing = on;
  if (on === qz.correct) { qz.standTime += dt; if (qz.standTime >= 0.3) { resolveBossQuiz(b, true); return; } } else qz.standTime = 0;
  if (S.time >= qz.deadline) resolveBossQuiz(b, false);
}
function resolveBossQuiz(b, success) {
  const qz = b.quiz; if (!qz || qz.resolved) return;
  qz.resolved = true;
  const q = qz.q; const on = qz.standing;
  if (qz.group && qz.group.parent) qz.group.parent.remove(qz.group);
  hideBossQuizHUD();
  b.lastQuiz = { q: q.q, success: !!success, correct: q.correct, color: q.options[q.correct].color, label: q.options[q.correct].label, expl: q.expl, standing: on };
  b.quiz = null;
  if (success) {
    S.guardStart = S.time; // 보호막 플래시
    if (soundOn) { sfx('perfect'); sfx('gold'); }
    spawnFxRing(S.player.x, S.player.z, 0x9ff2ff, 0.5, 3.4, 0.5, 0.12); spawnShock(S.player.x, S.player.z, 0xffe08a, 4.6); spawnBurst(S.player.x, 1.6, S.player.z, 0x9ff2ff, 18); impactFlash(0x9ff2ff, 0.32);
    showPopup('안전!', '#9ff2ff', 50, 46);
    showSubtitle('안전! ' + q.expl, 3200);
    updateBossBar();
    setBossStagger(b, 2.4 * diff().staggerMul, '안전! 정답!', 0x3fd9ff); // 딜타임 오픈!
    updateBossBar();
  } else {
    const correctLabel = q.options[q.correct].label;
    showPopup(on >= 0 ? '오답!' : '발판 밖!', '#ff7b8b', 50, 52);
    showSubtitle('정답은 ‘' + correctLabel + '’ — ' + q.expl, 3400);
    hitPlayer(b.x, b.z, '오답 — 작은 피해', { amount: 0.5, ignoreInvuln: true });
    if (S.modal || b.dead || S.boss !== b) { updateBossBar(); return; }
    b.state = 'recover'; b.patternIndex = (b.patternIndex + 1) % 6;
    schedule(tt(1.15), () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startFinalPattern(); });
    updateBossBar();
  }
}
function startFinalBoss() {if (S.zone !== 3 || !S.running || S.modal) return;clearSchedules(); clearTelegraphs();const st = FINAL_STATIONS.P1;const model = buildFinalBossModel(); model.position.set(st.x, 0, st.z); dynamicRoot.add(model);
const fhp = FINAL_BOSS_HP[currentDifficulty] || 9;
const th1 = Math.max(2, fhp - 2), th2 = Math.max(1, Math.ceil(fhp / 2) - 2);
const b = {kind: 'finalboss', objKind: 'boss', def: { name: '유출 브로커' }, x: st.x, z: st.z, model,hp: fhp, maxHp: fhp, patternIndex: 0, phase: 1, state: 'intro', hitThisStagger: false, staggerUntil: 0,channelActive: false, channelSchedule: null, dead: false, yaw: 0, telegraphs: [], p2Got: 0, p2Perfect: true, p2Total: 0, quizDone: 0, quizThresholds: [th1, th2], quiz: null, lastQuiz: null
};S.boss = b;S.phase = 'final_walkin'; updateBossBar(); updateSteps(1);
// v8: 최종 보스전 — 텔포 없이 펭키퍼가 걸어 들어가고, 그 순간 바이올린 BGM으로 크로스페이드!
switchBgm('dungeon');
showSubtitle('최종 보스 · 유출 브로커 — 외부반출 문을 막아라!', 2400);
startAutoWalk(0, 2.55, { speed: 3.7, steps: 8, onArrive: () => { if (S.boss !== b || b.dead) return; S.phase = 'final_intro'; if (soundOn) sfx('roar'); showBossBrief('finalboss', () => { if (S.boss === b && !b.dead) { b.state = 'idle'; startFinalPattern(); } }); } });
}function triggerFinalPhase2(b) {if (!b || b.dead || b.phase === 2) return;b.phase = 2; updateSteps(3);clearToasts(); hideSubtitle(); showBanner('페이즈 2 · 유출 브로커', '“서류를 다 태워버려!”', 2300, true);sfx('roar'); S.shake = Math.max(S.shake, 0.7);spawnShock(b.x, b.z, 0xff4a4a, 8.5);if (b.model) {const u = b.model.userData;u.aura.material.color.setHex(0xff3b4e); u.pl.color.setHex(0xff4d3d); u.pl.intensity = 4.2; b.model.scale.setScalar(1.07);}}function startFinalPattern() {const b = S.boss; if (!b || b.kind !== 'finalboss' || b.dead) return;clearBossTelegraphs(b); b.channelActive = false; if (b.channelSchedule) { b.channelSchedule.cancelled = true; b.channelSchedule = null; }const type = ['P1', 'P2', 'P3', 'P1', 'P2', 'P3'][b.patternIndex % 6];b.patternType = type; b.state = 'warp'; b.hitThisStagger = false; b.p2Got = 0; b.p2Perfect = true; b.p2Total = 0;const st = type === 'P1' ? FINAL_STATIONS.P1 : type === 'P2' ? FINAL_STATIONS.P2 : FINAL_STATIONS.P3;spawnFxRing(b.x, b.z, 0xffa85c, 0.4, 2.6, 0.35, 0.1);b.x = st.x; b.z = st.z; b.yaw = Math.atan2(S.player.x - st.x, S.player.z - st.z);if (b.model) { b.model.position.set(st.x, 0, st.z); b.model.rotation.y = b.yaw; }spawnFxRing(st.x, st.z, 0xffb45e, 0.4, 2.1, 0.34, 0.1);if (soundOn) sfx('tele');schedule(tt(0.5), () => {if (S.boss !== b || b.dead) return;if (type === 'P1') startFinalP1(b); else if (type === 'P2') startFinalP2(b); else startFinalP3(b);});}function startFinalP1(b) {if (S.boss !== b || b.dead) return;b.state = 'telegraph'; const phase2 = b.hp <= 3; const dur = tw(phase2 ? 0.62 : 0.86);showSubtitle('“승인 도장 없이 나가겠다!”', 1800);const dx = S.player.x - b.x, dz = S.player.z - b.z; const yaw = Math.atan2(dx, dz); b.yaw = yaw; if (b.model) b.model.rotation.y = yaw;const tg = spawnTelegraph({ type: 'lane', x: b.x, z: b.z, yaw, length: 9, width: 2.0, dur, color: 0xff3b4e, tag: 'final-p1' }); addBossTelegraph(b, tg); const sched = schedule(dur, () => {if (S.boss !== b || b.dead || b.state !== 'telegraph') return;const grade = telegraphGrade(tg); S.parryUsed = true;if (grade) {doParrySuccess('승인·기록·점검!', 0xffb45e, null, grade);showSubtitle('사전 연구책임자 승인 → 반출 이력 저장·관리 → 주기적 점검', 3000);if (S.stepsActive < 2) updateSteps(2);setBossStagger(b, 1.6 * (grade === 'perfect' ? 1.2 : 1), '승인·기록·점검!', 0xffd86b);} else {registerMiss(); const hit = inLaneInfo({ type: 'lane', x: b.x, z: b.z, yaw, length: 9, width: 2.0 }) ? hitPlayer(b.x, b.z, '승인 없는 반출에 당했다!') : false;if (!hit) showPopup('회피 성공!', '#b9f4ff', 50, 56);b.state = 'recover'; schedule(tt(1.15), () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startFinalPattern(); });}}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };} function startFinalP2(b) {if (S.boss !== b || b.dead) return;b.state = 'telegraph'; showSubtitle('“접속 기록은 남는다!”', 1800);S.chainUntil = S.time + 4.2 * diff().teleMul;startFinalP2Ring(b, 0);}function startFinalP2Ring(b, idx) {if (S.boss !== b || b.dead) return;const phase2 = b.hp <= 3; const durs = phase2 ? [0.62, 0.62, 0.50] : [0.86, 0.62, 0.62];const dur = tw(durs[idx]); const cx = S.player.x, cz = S.player.z;S.chainUntil = Math.max(S.chainUntil, S.time + dur + 0.85);b.p2Total = idx + 1;const tg = spawnTelegraph({ type: 'ring', x: cx, z: cz, radius: 3.6, dur, color: 0x3b82ff, doubleRing: true, tag: 'final-p2' }); addBossTelegraph(b, tg); const sched = schedule(dur, () => {if (S.boss !== b || b.dead) return;const grade = telegraphGrade(tg); S.parryUsed = true;if (grade) {b.p2Got++;doParrySuccess('접속현황·활동내역 기록!', 0x4f90ff, null, grade);if (S.stepsActive < 2) updateSteps(2);} else {registerMiss(); b.p2Perfect = false;if (Math.hypot(S.player.x - cx, S.player.z - cz) <= 3.6 + 0.35) hitPlayer(cx, cz, '연구정보시스템 침입에 당했다!');else showPopup('회피 성공!', '#b9f4ff', 50, 56);}if (S.boss !== b || b.dead) return;if (idx < 2) {schedule(0.015, () => { if (S.boss === b && !b.dead) startFinalP2Ring(b, idx + 1); });} else {if (b.p2Got >= 3 && b.p2Perfect) setBossStagger(b, 1.8, '접속현황·활동내역 기록!', 0xffd86b);else { b.state = 'recover'; schedule(tt(1.2), () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startFinalPattern(); }); }}}); tg.accelerate = () => { if (sched && !sched.cancelled) sched.at = Math.min(sched.at, S.time); };} function startFinalP3(b) {if (S.boss !== b || b.dead) return;b.state = 'telegraph'; b.channelActive = true; const cx = S.player.x, cz = S.player.z; b.p3X = cx; b.p3Z = cz; const dur = tw(b.hp <= 3 ? 1.85 : 2.35); b.channelEnds = S.time + dur; S.channelFxAt = 0; S.shake = Math.max(S.shake, 0.28);showSubtitle('“흔적을 지워?”', 1900);const tg = spawnTelegraph({ type: 'ring', x: cx, z: cz, radius: 3.2, dur, color: 0xffd86b, gold: true, tag: 'final-p3' }); addBossTelegraph(b, tg);if (b.channelSchedule) b.channelSchedule.cancelled = true;b.channelSchedule = schedule(dur, () => resolveFinalP3(b, tg));tg.accelerate = () => { if (b.channelSchedule && !b.channelSchedule.cancelled) b.channelSchedule.at = Math.min(b.channelSchedule.at, S.time); };} function resolveFinalP3(b, tg) {if (!b || b.kind !== 'finalboss' || b.dead || !b.channelActive) return;const grade = telegraphGrade(tg || (b.telegraphs && b.telegraphs.length ? b.telegraphs[b.telegraphs.length - 1] : null)); S.parryUsed = true; b.channelActive = false; if (b.channelSchedule) { b.channelSchedule.cancelled = true; b.channelSchedule = null; }clearBossTelegraphs(b); if (grade) resolveFinalP3Success(b, grade); else { registerMiss(); resolveFinalP3Fail(b); }}function resolveFinalP3Success(b, grade) {const bx = b.p3X === undefined ? 0 : b.p3X, bz = b.p3Z === undefined ? 0.95 : b.p3Z;spawnBurst(bx, 1.3, bz, 0x43f0c5, 16); spawnFxRing(bx, bz, 0xffe08a, 0.4, 3.2, 0.45, 0.1); spawnStarBurst(bx, 1.6, bz, 0xffe08a, 4.2, 0.3); impactFlash(0xffe08a, 0.42);doParrySuccess('연구노트 복구 — 서명·날짜·워터마크!', 0xffe08a, '✨', grade); sfx('gold');showSubtitle('연구노트 수정·삭제 시 서명과 날짜 · 워터마크로 책임추적성', 3000);if (S.stepsActive < 2) updateSteps(2);setBossStagger(b, 1.8 * diff().staggerMul * (grade === 'perfect' ? 1.2 : 1), null, 0xffe08a);}function resolveFinalP3Fail(b) {if (!b || b.kind !== 'finalboss' || b.dead) return; const bx = b.p3X === undefined ? 0 : b.p3X, bz = b.p3Z === undefined ? 0.95 : b.p3Z; if (Math.hypot(S.player.x - bx, S.player.z - bz) <= 3.2 + 0.35) { showPopup('기록 조작됨 — 침해!', '#ff6b7a', 50, 56); hitPlayer(bx, bz, '기록 조작됨 — 침해!'); } else showPopup('회피 성공!', '#b9f4ff', 50, 56);if (!b || b.dead || S.boss !== b) return;b.state = 'recover'; b.patternIndex = (b.patternIndex + 1) % 6;schedule(tt(1.25), () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startFinalPattern(); });}function killFinalBoss(b) {if (!b || b.dead) return;b.dead = true; b.state = 'dead'; b.channelActive = false; hideBossQuizHUD(); if (b.quiz && b.quiz.group && b.quiz.group.parent) b.quiz.group.parent.remove(b.quiz.group); b.quiz = null; if (b.channelSchedule) b.channelSchedule.cancelled = true;clearSchedules(); clearBossTelegraphs(b); updateSteps(5);S.hitstop = 0.3; S.slowmo = 0.65; S.shake = 1.1; S.fovKick = 2.4; sfx('bossdie');spawnBurst(b.x, 2.2, b.z, 0xffe08a, 30); spawnFxRing(b.x, b.z, 0xffe08a, 0.6, 9, 0.9, 0.12); spawnFxRing(b.x, b.z, 0xff6b4a, 0.4, 7, 0.72, 0.13); spawnStarBurst(b.x, 2.5, b.z, 0xffe08a, 8.5, 0.5); spawnShock(b.x, b.z, 0xffd86b, 10.5); impactFlash(0xffe08a, 0.62);if (b.model && b.model.parent) b.model.parent.remove(b.model);// v8: 최종 봉인 붕괴 — 룬 문양 대신 깔끔한 골드 빛기둥 + 글로우
const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd86b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const beamCol = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 5.6, 28, 1, true), beamMat); beamCol.position.set(0, 2.8, -9.4); dynamicRoot.add(beamCol);
const glow = addGlowSprite(dynamicRoot, '#ffd86b', 7.5, 0, 2.7, -9.3, 0);
S.fx.push({ mesh: beamCol, age: 0, dur: 7, update: (m, t) => { beamMat.opacity = Math.min(1, t * 5) * 0.2 * (1 - Math.max(0, (t - 0.7) / 0.3)); m.rotation.y += 0.004; } });
S.fx.push({ mesh: glow, age: 0, dur: 7, update: (m, t) => { glow.material.opacity = 0.55 * Math.min(1, t * 4) * (1 - Math.max(0, (t - 0.7) / 0.3)); } });showPopup('유출 브로커 제압 — 최종 봉인 붕괴!', '#ffe08a', 50, 48);showSubtitle('유출 브로커 제압 — 최종 봉인 붕괴!', 3400);S.boss = null; hideBossBar();S.phase = 'zone3_seal'; S.phaseT = tt(6.0);}function updateZone3(dt) {if (S.zone !== 3 || !S.running || S.modal) return;const R3 = zoneRoots[3];if (R3.userData.doorLight) R3.userData.doorLight.intensity = 2.0 + Math.sin(S.realTime * 2.2) * 0.55;if (R3.userData.particles) R3.userData.particles.rotation.y += dt * 0.018;}function updateBossState(dt) {const b = S.boss; if (!b) return;if (b.kind === 'finalboss' && b.state === 'quiz' && b.quiz) updateBossQuiz(b, dt);if (b.model) {b.model.position.set(b.x, 0, b.z); b.model.rotation.y = b.yaw;const u = b.model.userData;if (b.kind === 'miniboss') {u.ring.rotation.z += dt * 1.0;u.book.position.y = 2.1 + Math.sin(S.realTime * 2.4) * 0.1; u.book.rotation.z = 0.15 + Math.sin(S.realTime * 1.6) * 0.08;u.pl.intensity = b.state === 'stagger' ? 4.0 : 2.4 + Math.sin(S.realTime * 3) * 0.35;b.model.scale.lerp(new THREE.Vector3(1, 1, 1), 1 - Math.exp(-4.5 * dt));u.blockKick = Math.max(0, (u.blockKick || 0) - dt * 1.8);if (b.state === 'stagger') b.model.rotation.z = Math.sin(S.realTime * 36) * 0.04; else b.model.rotation.z = lerp(b.model.rotation.z, 0, 0.22) + Math.sin(S.realTime * 42) * u.blockKick * 0.3;} else {u.ring.rotation.z += dt * 1.2;u.docs.forEach((d, i) => { const a = S.realTime * 1.55 + i / 6 * Math.PI * 2; d.position.set(Math.cos(a) * 1.9, 1.72 + (i % 2) * 0.44 + Math.sin(S.realTime * 3 + i) * 0.12, Math.sin(a) * 1.9); d.rotation.y = -a; d.rotation.z = Math.sin(S.realTime * 2 + i) * 0.22; });u.aura.material.opacity = 0.25 + (b.phase === 2 ? 0.17 : 0) + Math.sin(S.realTime * 3) * 0.04;u.pl.intensity = (b.phase === 2 ? 4.2 : 2.8) + Math.sin(S.realTime * 4) * 0.3;u.blockKick = Math.max(0, (u.blockKick || 0) - dt * 1.8);if (b.state === 'stagger') b.model.rotation.z = Math.sin(S.realTime * 36) * 0.045; else b.model.rotation.z = lerp(b.model.rotation.z, 0, 0.22) + Math.sin(S.realTime * 42) * u.blockKick * 0.25;}const gd = u.guard;if (gd) { const broken = b.state === 'stagger'; u.guardFlash = Math.max(0, (u.guardFlash || 0) - dt * 4.5); gd.visible = !broken; if (!broken) { gd.material.opacity = (b.kind === 'miniboss' ? 0.12 : 0.1) + Math.sin(S.realTime * 4) * 0.03 + u.guardFlash * 0.62; gd.scale.setScalar(1 + u.guardFlash * 0.1); gd.rotation.y += dt * 0.7; } }}if (b.kind === 'finalboss' && b.channelActive && S.time >= (S.channelFxAt || 0)) {S.channelFxAt = S.time + 0.26;const fx = b.p3X === undefined ? 0 : b.p3X, fz = b.p3Z === undefined ? 0.95 : b.p3Z;spawnFxRing(fx, fz, 0xffd86b, 3.2, 1.0, 0.3, 0.08); spawnFxRing(fx, fz, 0xff5a4a, 0.4, 2.4, 0.28, 0.09);}if (b.state === 'stagger' && S.time >= b.staggerUntil) {if (b.kind === 'miniboss') finishMiniBreak(b);else {b.state = 'recover'; b.patternIndex = (b.patternIndex + 1) % 6;schedule(tt(0.72), () => { if (S.boss === b && !b.dead && b.state !== 'stagger') startFinalPattern(); });}}}function startUnlock1() {S.phase = 'zone1_unlock'; S.phaseT = tt(3.0);showBanner('세 대책이 모두 켜졌다 — 봉인 해제!', '물리적 통제 · 기술적 시스템 · 관리적 규정', 2900, true);sfx('unlock'); S.shake = 0.65;setGateVisual(1, true);spawnFxRing(0, 8.1, 0xffe08a, 0.6, 7.0, 0.9, 0.12);showFairyHint('등불 3개 = 물리적 통제·기술적 시스템·관리적 규정. 세 대책이 모두 켜져야 지켜진다.', true, 3800);updateSealBadge();}function clearCardHTML(zone) {if (zone === 1) return `
    <div class="modalCard clearCard">
      <div class="modalKicker">ZONE 1 CLEAR · RESEARCH LOBBY</div>
      <h2>1구역 클리어 — 연구동 로비</h2>
      <div class="weekRow"><span class="weekChip">1주차 · 연구보안 개념과 중요성</span><span class="weekChip">2주차 · 연구보안사고와 정책동향</span></div>
      <div class="keyGrid">
        <div class="keyItem"><b>보호대상 4</b><span>人 · 物 · 空 · 技</span></div>
        <div class="keyItem"><b>위험의 구조</b><span>위험 = 위협 + 취약점</span></div>
        <div class="keyItem"><b>연구보안 3특성</b><span>준거성 · 예방성 · 과정성</span></div>
        <div class="keyItem"><b>3대 위험요소</b><span>채용(scout) · 위·변조(파손) · 유출</span></div>
        <div class="keyItem"><b>대책 3</b><span>물리적 통제 · 기술적 시스템 · 관리적 규정</span></div>
        <div class="keyItem"><b>예방의 3단계</b><span>예방 → 탐지 → 복구</span></div>
      </div>
      <div class="incidentBox">
        <h3>2주차 사고 기록</h3>
        <ul>
          <li>국방과학연구소(ADD) — PC 6,900대 중 <b>62%</b> 보안프로그램 미설치 · <b>35%</b> 미등록 PC</li>
          <li>카이스트 라이더 기술 유출 — <b>징역 2년</b> 확정</li>
          <li>천인계획 — <b>1,000명</b> 우수 학자 유치</li>
        </ul>
      </div>
      <div class="modalActions">
        <a class="btn" href="${COURSE_URL}" target="_blank" rel="noopener">1·2주차 강의 보기</a>
        <button id="btnContinue" class="btn primary">계속 <span aria-hidden="true">→</span></button>
      </div>
      <div class="autoNote">6초 후 자동으로 계속됩니다</div>
    </div>`;
return `
    <div class="modalCard clearCard">
      <div class="modalKicker">ZONE 2 CLEAR · HR &amp; LEGAL</div>
      <h2>2구역 클리어 — 인사·법무 구역</h2>
      <div class="weekRow"><span class="weekChip">3주차 · 연구보안 법·제도와 규정</span><span class="weekChip">4주차 · 연구보안관리 구성요소</span></div>
      <div class="cardsLawGrid">
        <div class="lawItem"><b>국가연구개발혁신법</b>제21조(보안대책) · 제31조 제4호(부정행위) · 시행령 제47조(10일 전 통보)</div>
        <div class="lawItem"><b>산업기술보호법</b>제9조 — 국가핵심기술은 산업기술보호위원회 심의를 거쳐 지정(12개 분야)</div>
        <div class="lawItem"><b>영업비밀 3요건</b>경제적 유용성 · 비공지성 · 비밀 관리성</div>
        <div class="lawItem"><b>4주차 핵심</b>국외 수혜정보 연 5,000달러 → IRIS / 접촉 외국인 관리와 해외출장 = 가장 중요한 항목</div>
      </div>
      <div class="modalActions">
        <a class="btn" href="${COURSE_URL}" target="_blank" rel="noopener">3·4주차 강의 보기</a>
        <button id="btnContinue" class="btn primary">계속 <span aria-hidden="true">→</span></button>
      </div>
      <div class="autoNote">6초 후 자동으로 계속됩니다</div>
    </div>`;
}function showClearCard(zone) {if (S.modal) return;S.running = false; S.timerRunning = false; hideFairyHint(); hideSubtitle(); clearTelegraphs();showModal(clearCardHTML(zone), 'clear', { zone });const btn = $('btnContinue'); if (btn) btn.addEventListener('click', () => continueFromClear(zone));const token = S.modalToken;setTimeout(() => { if (S.modal && S.modal.token === token && S.modal.type === 'clear') continueFromClear(zone); }, 6000);}function continueFromClear(zone) {if (!S.modal || S.modal.type !== 'clear' || S.modal.zone !== zone) return;closeModal();if (zone === 1) openPuzzle(0, () => startZone2(false)); else if (zone === 2) startZone3(false);}function updatePhase(dt) {if (S.modal || !S.running) return;if (S.zone === 1) {if (S.phase === 'zone1_intro') {S.phaseT -= dt;if (S.phaseT <= 0) { S.phase = 'zone1_banner'; S.phaseT = tt(2.5); showBanner('1구역 · 연구동 로비', '1주차 연구보안 개념과 중요성 · 2주차 연구보안사고와 정책동향', 2900, false); }} else if (S.phase === 'zone1_banner') {S.phaseT -= dt;if (S.phaseT <= 0) { S.phase = 'zone1_play'; S.zone1.nextSpawnAt = S.time + tt(0.65); showFairyHint('위험 = 위협 + 취약점. 위협을 막아도 취약점이 남으면 뚫려!', true, 3600); }} else if (S.phase === 'zone1_wait') {S.phaseT -= dt;if (S.phaseT <= 0) startUnlock1();} else if (S.phase === 'zone1_unlock') {S.phaseT -= dt;if (S.phaseT <= 0) showClearCard(1);}} else if (S.zone === 2) {if (S.phase === 'zone2_banner') {S.phaseT -= dt;if (S.phaseT <= 0) { S.phase = 'zone2_play'; S.zone2.nextSpawnAt = S.time + tt(0.65); }} else if (S.phase === 'zone2_seal') {S.phaseT -= dt;if (S.phaseT <= 0 && !(S.walkIn && S.walkIn.active)) { S.phase = 'zone2_puzzle'; openPuzzle(1, () => startMiniBossIntro()); }} else if (S.phase === 'zone2_win') {S.phaseT -= dt;if (S.phaseT <= 0) showClearCard(2);}} else if (S.zone === 3) {if (S.phase === 'zone3_banner') {S.phaseT -= dt;if (S.phaseT <= 0) { S.phase = 'zone3_puzzle'; openPuzzle(2, () => startFinalBoss()); }} else if (S.phase === 'zone3_seal') {S.phaseT -= dt;if (S.phaseT <= 0) { openAudit(); }}}}const AUDIT_QS = [
{q: '연구보안의 세 가지 특성으로 옳은 것은?',choices: ['물리적 통제 · 기술적 시스템 · 관리적 규정', '준거성 · 예방성 · 과정성', '채용(scout) · 위·변조(파손) · 유출', '예방 · 탐지 · 복구'],answer: 1, source: '1주 p.22~25',lead: '연구보안의 세 가지 특성은 <b>준거성 · 예방성 · 과정성</b>입니다.',points: [
'<b>준거성</b> — 과학기술기본법과 국가연구개발혁신법에 근거 <span class="pg">1주 p.23</span>','<b>예방성</b> — 예방 → 탐지 → 복구의 3단계 <span class="pg">1주 p.25</span>','<b>과정성</b> — 연구개발 전 과정을 연속적으로 관리 <span class="pg">1주 p.21</span>'
],distractors: '① 물리적 통제·기술적 시스템·관리적 규정 = 대책 3 (1주 p.14) · ③ 채용(scout)·위·변조(파손)·유출 = 3대 위험요소 (1주 p.14) · ④ 예방→탐지→복구 = 예방성의 3단계 (1주 p.25)'
},{q: '국가연구개발과제 수행 중 동일 기관으로부터 연간 얼마 이상의 지원을 받으면 국외 수혜정보를 신고해야 하는가?',choices: ['500달러', '5,000달러', '5만 달러', '5,000만 달러'],answer: 1, source: '4주 p.56~57',lead: '동일 기관으로부터 <b>연간 5,000달러(USD) 이상</b>을 제공받으면 국외 수혜정보를 <b>IRIS</b>에 보고합니다.',points: [
'대상 — 국가R&D과제 수행 중 외국 정부·기관·단체로부터 받는 금전·유가증권·교통·숙박 등 <span class="pg">4주 p.56</span>','신고처 — IRIS(iris.go.kr)에 국외 수혜정보 상세 입력 <span class="pg">4주 p.57</span>','계산 — 500달러(부족) · 5만 달러·5,000만 달러(과다) → 정답은 <b>5,000달러</b>'
],distractors: '④ 5,000만 달러는 미국 대통령 행정명령(2022.1)에서 이 금액 이상 지원받는 연구개발기관에 보안체계 구축을 요구한 기준(2주 p.39)으로, 개인의 국외 수혜정보 신고 기준이 아닙니다.'
},{q: '연구자료를 외부에 제공(반출)할 때 올바른 절차 순서는?',choices: ['반출 → 승인 → 기록', '사전 연구책임자 승인 → 반출 이력 저장·관리 → 주기적 점검', '점검 → 반출 → 승인', '기록 → 승인 → 폐기'],answer: 1, source: '6주 p.21~22',lead: '정답은 <b>사전 연구책임자 승인 → 반출 이력 저장·관리 → 주기적 점검</b>, 곧 ‘승인·기록·점검’ 순서입니다.',points: [
'연구자료를 외부에 제공할 때 <b>사전에 연구책임자 승인</b> <span class="pg">6주 p.21</span>','승인된 자료는 <b>반출 이력을 저장·관리</b>하고 <b>주기적으로 점검</b> <span class="pg">6주 p.22</span>','함께 기억 — 국가핵심기술을 외국기업 등에 수출할 때 <b>산업통상자원부 장관 승인</b> <span class="pg">6주 p.31</span>'
],distractors: '①·③·④처럼 ‘반출’이 ‘승인’보다 앞서거나 ‘기록 → 승인 → 폐기’ 순서가 되면 승인 없는 반출이 됩니다.'
}];function openAudit() {switchBgm('zone1'); clearSchedules(); clearTelegraphs(); hideFairyHint(); hideSubtitle(); hideBossBar(); UI.stepsStrip.classList.remove('show');S.running = false; S.timerRunning = false; S.mode = 'audit'; S.auditIndex = 0; S.auditCorrect = 0;renderAuditQuestion();}function renderAuditQuestion() {const i = S.auditIndex; const q = AUDIT_QS[i];const dots = [0, 1, 2].map((n) => `<span class="auditDot${n <= i ? ' on' : ''}"></span>`).join('');const choices = q.choices.map((c, n) => `<button class="choiceBtn" data-i="${n}"><span class="num">${['①', '②', '③', '④'][n]}</span><span class="cText">${c}</span><span class="keyHint">${n + 1}</span></button>`).join('');const html = `
<div class="modalCard auditCard">
<div class="auditHead">
<div><div class="modalKicker">SECURITY AUDIT · 7강 기말고사 축소판</div><h2>보안 감사 — 마지막 관문</h2></div>
<div class="auditDots">${dots}</div>
</div>
<p class="auditLead">7강 기말고사처럼, 1~6주차 핵심 개념 3문항입니다. 고르면 바로 정답·해설·근거 페이지를 보여 드립니다.</p>
<div class="qBox"><div class="qLabel">QUESTION ${i + 1} / 3</div><div class="qText">${q.q}</div></div>
<div class="choices" id="auditChoices">${choices}</div>
<div class="auditFeedback" id="auditFeedback" aria-live="polite">
<div class="afHead"><div class="afTitle" id="afTitle"></div><div class="afAnswer" id="afAnswer"></div></div>
<div class="afLead" id="afLead"></div>
<ul class="afList" id="afList"></ul>
<div class="afWrong" id="afWrong"></div>
<div><span class="afSource" id="afSource"></span></div>
</div>
<div class="auditFoot">
<div><a class="miniLink" href="${COURSE_URL}" target="_blank" rel="noopener">K-MOOC 19994 강좌 보기</a><span class="auditKeys">키보드 1~4 선택 · Enter 다음</span></div>
<button id="btnNextAudit" class="btn primary hidden">다음 문항 →</button>
</div>
</div>`;
showModal(html, 'audit', { q: i, answered: false });const card = UI.modalSlot.querySelector('.modalCard'); if (card) card.scrollTop = 0;UI.modalSlot.querySelectorAll('.choiceBtn').forEach((btn) => {btn.addEventListener('click', () => onAuditAnswer(Number(btn.dataset.i)));});const next = $('btnNextAudit'); if (next) next.addEventListener('click', onAuditNext);}function onAuditAnswer(choiceIdx) {if (!S.modal || S.modal.type !== 'audit' || S.modal.answered) return;const i = S.auditIndex; const q = AUDIT_QS[i]; const correct = choiceIdx === q.answer;S.modal.answered = true; S.modal.chosen = choiceIdx;if (correct) S.auditCorrect++;const buttons = Array.from(UI.modalSlot.querySelectorAll('.choiceBtn'));buttons.forEach((b, n) => {b.disabled = true;const kh = b.querySelector('.keyHint');if (n === q.answer) { b.classList.add('correct'); if (kh) kh.outerHTML = '<span class="mark ok">정답</span>'; }else if (n === choiceIdx) { b.classList.add('wrong'); if (kh) kh.outerHTML = '<span class="mark no">내 선택</span>'; }else b.classList.add('dim');});const fb = $('auditFeedback'); const title = $('afTitle');fb.classList.add('show'); title.className = 'afTitle ' + (correct ? 'ok' : 'no');title.textContent = correct ? '✅ 정답입니다!' : '❌ 아쉽습니다 — 정답과 해설을 확인하세요.';$('afAnswer').textContent = '정답 ' + ['①', '②', '③', '④'][q.answer] + ' · ' + q.choices[q.answer];$('afLead').innerHTML = q.lead;$('afList').innerHTML = q.points.map((p) => `<li>${p}</li>`).join('');$('afWrong').innerHTML = '<b>오답 정리</b>' + q.distractors;$('afSource').textContent = '📖 근거 · ' + q.source;const next = $('btnNextAudit'); if (next) { next.classList.remove('hidden'); next.textContent = i < 2 ? '다음 문항 →' : '등급 확인 →'; }if (soundOn) sfx(correct ? 'gold' : 'deny');try { fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}}function onAuditNext() {if (!S.modal || S.modal.type !== 'audit' || !S.modal.answered) return;if (S.auditIndex < 2) { S.auditIndex++; renderAuditQuestion(); }else showGrade();}const GRADE_INFO = {S: { title: '수석 연구보안 관리자', line: '완벽에 가까운 패링! 연구소를 지켜냈습니다.', cls: 'gradeS' },A: { title: '연구보안 담당자', line: '훌륭합니다. 조금만 더 다듬으면 S등급!', cls: 'gradeA' },B: { title: '신임 연구보안 담당자', line: '핵심을 익혔습니다. 강좌에서 더 깊게 배워보세요.', cls: 'gradeB' },C: { title: '보안 재교육 대상', line: '한 번 더 도전해 보세요 — 이제 감이 올 겁니다.', cls: 'gradeC' }};function computeGrade() {const P = S.parrySuccess, H = S.hits, A = S.auditCorrect, E = S.elapsed;const acc = 40 * P / Math.max(1, P + H);const maint = 20 * Math.max(0, 1 - H / 5);const audit = 30 * A / 3;const timeBonus = 10 * clamp(1 - Math.max(0, E - 210) / 60, 0, 1);const rhythm = Math.min(5, Math.round(S.perfectCount * 0.5 * 10) / 10);const raw = acc + maint + audit + timeBonus + rhythm; const score = Math.round(clamp(raw, 0, 100));const grade = score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : 'C';return { score, raw, grade, acc, maint, audit, timeBonus, rhythm, perfect: S.perfectCount, good: S.goodCount, miss: S.missCount, maxCombo: S.bestCombo, parryPct: Math.round(100 * P / Math.max(1, P + H)) };}function showGrade() {if (!S.modal || S.modal.type !== 'audit') return;const g = computeGrade(); const info = GRADE_INFO[g.grade];S.mode = 'ending'; S.lastGrade = g;const prevBest = S.best ? S.best.score : -1;const record = { v: 1, grade: g.grade, score: g.score, parryPct: g.parryPct, perfect: g.perfect, good: g.good, miss: g.miss, maxCombo: g.maxCombo, hits: S.hits, auditCorrect: S.auditCorrect, elapsedSec: Math.round(S.elapsed), at: new Date().toISOString() };S.isNewBest = g.score > prevBest;if (S.isNewBest) { S.best = record; try { localStorage.setItem('gatekeeper_best_v1', JSON.stringify(record)); } catch (e) {} }const perfect = g.grade === 'S' && S.hits === 0 && S.auditCorrect === 3;const bestChip = S.isNewBest ? '🏆 신기록!' : (S.best ? `최고 기록 ${S.best.grade} · ${S.best.score}점` : '');const html = `
    <div class="modalCard gradeCard ${info.cls}" id="gradeCard">
      <div class="modalKicker">MISSION COMPLETE · 72 HOURS CLEARED</div>
      <div class="gradeHero">
        <div class="gradeLetter">${g.grade}</div>
        <div>
          <div class="gradeTitle">${info.title}</div>
          <div class="gradeLine">“${info.line}”</div>
        </div>
      </div>
      ${perfect ? '<div class="perfectBadge">✨ 퍼펙트 연구보안</div>' : ''}
      <div class="statGrid">
        <div class="statCell"><small>패링 성공</small><b>${S.parrySuccess}</b></div>
        <div class="statCell"><small>피격</small><b>${S.hits}</b></div>
        <div class="statCell"><small>보안 감사</small><b>${S.auditCorrect}<span>/3</span></b></div>
        <div class="statCell"><small>완주 시간</small><b>${fmtElapsed(S.elapsed)}</b></div>
      </div>
      <div class="rhythmRow">
        <span class="rhythmChip perfect">PERFECT <b>${S.perfectCount}</b></span>
        <span class="rhythmChip good">GOOD <b>${S.goodCount}</b></span>
        <span class="rhythmChip miss">MISS <b>${S.missCount}</b></span>
        <span class="rhythmChip combo">MAX COMBO <b>x${S.bestCombo}</b></span>
      </div>
      <div class="scoreRow"><span class="scoreLabel">나의 연구보안 점수</span><b>${g.score}</b><span class="scoreOut">/ 100</span><span class="rhythmBonus">PERFECT 보너스 +${g.rhythm}</span><span class="bestChip">${bestChip}</span></div>
      <div class="ctaBox">
        <div class="ctaMain">펭키퍼, 72시간을 지켜냈습니다 — 이제, 7주를 배워보세요.</div>
        <div class="ctaCourse">「첨단전략산업과 기술보호 (연구개발보안)」</div>
        <div class="ctaMeta">중앙대학교 · 장항배 교수 · K-MOOC 19994<br>7주 · 영상 3시간 25분 51초 · 무료 · 성적 60점 이상 → 이수증 발급</div>
        <div class="modalActions">
          <a id="ctaLink" class="btn gold" href="${COURSE_URL}" target="_blank" rel="noopener">K-MOOC에서 이 강좌 보기</a>
          <button id="retryBtn" class="btn">다시 도전</button>
          <button id="shareBtn" class="btn small">공유 문구 복사</button>
        </div>
      </div>
      <div class="gradeFoot">7주 과정을 4분에 체험했습니다 — 첨단전략산업과 기술보호(연구개발보안) · 중앙대학교 · 장항배 교수 · 무료 · 7주 · 영상 3시간 25분 51초 · 성적 60점 이상 시 이수증 발급</div>
    </div>`;
showModal(html, 'grade', { grade: g.grade, score: g.score });const retry = $('retryBtn'); if (retry) retry.addEventListener('click', restartFromGrade);const share = $('shareBtn'); if (share) share.addEventListener('click', () => {const text = `나의 연구보안 등급: ${g.grade} — 「펭키퍼: 72시간」 · K-MOOC 19994 첨단전략산업과 기술보호(연구개발보안)`;const done = () => { share.textContent = '복사됨 ✓'; setTimeout(() => { if (share) share.textContent = '공유 문구 복사'; }, 2200); };const fallbackCopy = () => { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.focus(); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta); if (ok) done(); else { share.textContent = '복사 권한 없음'; } } catch (e) { share.textContent = '복사 권한 없음'; } };if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);else fallbackCopy();});if (soundOn) sfx('unlock');}function restartFromGrade() {closeModal(); resetRunStats(); S.mode = 'game'; S.isNewBest = false; startZone1(false);}function isGuardCode(code) { return keyPreset().guard.includes(code); }function isAttackCode(code) { return keyPreset().attack.includes(code); }function onKeyDown(e) {const code = e.code;if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();if (code === 'Tab') return;if (!e.repeat) {if (!$('helpOverlay').classList.contains('hidden')) {if (code === 'Enter' || code === 'Escape' || code === 'Space') { closeHelp(); }return;}if (S.paused) { if (code === 'Escape' || code === 'KeyP') togglePause(false); return; }if (S.brief && S.brief.active) { if (code === 'Space' || code === 'Enter') advanceBossBrief(); return; }if (S.modal) {if (S.modal.type === 'puzzle') {if (!S.modal.answered && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) { onPuzzleAnswer(Number(code.slice(-1)) - 1); return; }if (S.modal.answered && (code === 'Enter' || code === 'Space')) { onPuzzleNext(); return; }return;}if (S.modal.type === 'clear' && (code === 'Enter' || code === 'Escape' || code === 'Space')) { continueFromClear(S.modal.zone); return; }if (S.modal.type === 'fail' && (code === 'Enter' || code === 'Space' || code === 'Escape')) { restartCurrentZone(); return; }if (S.modal.type === 'audit') {if (!S.modal.answered && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) { onAuditAnswer(Number(code.slice(-1)) - 1); return; }if (S.modal.answered && (code === 'Enter' || code === 'Space')) { onAuditNext(); return; }}return;}if (S.mode === 'title') {if (code === 'Enter' || code === 'Space') { startGame(); return; }return;}if (!S.running) return;if (code === 'Escape' || code === 'KeyP') { togglePause(true); return; }if (isGuardCode(code)) { tryGuard(); return; }if (isAttackCode(code)) { tryAttack(); return; }}S.keysDown[code] = true;}function onKeyUp(e) { S.keysDown[e.code] = false; }function clearHeldKeys() { S.keysDown = {}; S.touchMoveActive = false; S.touchMove.x = 0; S.touchMove.y = 0; const knob = $('joyKnob'); if (knob) knob.style.transform = 'translate(-50%,-50%)'; }function bindInput() {window.addEventListener('keydown', onKeyDown);window.addEventListener('keyup', onKeyUp);window.addEventListener('blur', clearHeldKeys);document.addEventListener('visibilitychange', () => { if (document.hidden) clearHeldKeys(); });const onResize = () => {renderer.setPixelRatio(LOW_GPU ? 1 : Math.min(window.devicePixelRatio || 1, 2));renderer.setSize(Math.round(window.innerWidth * RENDER_SCALE), Math.round(window.innerHeight * RENDER_SCALE), false);camera.aspect = window.innerWidth / Math.max(1, window.innerHeight); camera.updateProjectionMatrix();if (S.mode === 'game' && !S.running && !S.modal && !S.titleExit) snapCamera();};window.addEventListener('resize', onResize);window.addEventListener('orientationchange', () => setTimeout(onResize, 180));if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);}function bindJoystick() {const base = $('joyBase'), knob = $('joyKnob'); let pid = null;const update = (e) => {const r = base.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;let dx = e.clientX - cx, dy = e.clientY - cy; const max = r.width * 0.36; const d = Math.hypot(dx, dy);if (d > max) { dx = dx / d * max; dy = dy / d * max; }knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;S.touchMove.x = dx / max; S.touchMove.y = dy / max; S.touchMoveActive = true;};base.addEventListener('pointerdown', (e) => { pid = e.pointerId; try { base.setPointerCapture(pid); } catch (err) {} update(e); e.preventDefault(); });base.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { update(e); e.preventDefault(); } });const end = (e) => { if (pid !== null && e.pointerId !== pid) return; pid = null; S.touchMoveActive = false; S.touchMove.x = 0; S.touchMove.y = 0; knob.style.transform = 'translate(-50%,-50%)'; };base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);}function bindTouchButtons() {const bind = (id, fn) => { const el = $(id); if (!el) return; el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); };bind('tGuard', tryGuard); bind('tAttack', tryAttack);}function refreshKeyPresetUI() {const k = keyPreset();const kp = $('keyPresetBtn'); if (kp) kp.textContent = `⌨️ 키 배열: ${k.name}`;const line = $('titleKeysLine');if (line) line.innerHTML = `<span><span class="kbd">${k.moveLabel.replace(/ /g, '</span><span class="kbd">')}</span> 이동</span><span><span class="kbd">${k.guardLabel}</span> 패링</span><span><span class="kbd">${k.attackLabel}</span> 공격</span><span><span class="kbd">Esc</span> 일시정지</span>`;const ids = { helpGuardH: k.guardLabel, helpAtkH: k.attackLabel };Object.keys(ids).forEach((id) => { const el = $(id); if (el) el.textContent = ids[id]; });UI.bottomHint.dataset.last = '';updateHudBadges();UI.riposteKey.textContent = k.attackLabel;const label = $('tGuard') && $('tGuard').querySelector('.lbl'); if (label) label.textContent = '패링 ' + k.guardLabel;const atk = $('tAttack') && $('tAttack').querySelector('.lbl'); if (atk) atk.textContent = '공격 ' + k.attackLabel;}
function toggleKeyPreset() {currentKeyPreset = currentKeyPreset === 'hollow' ? 'standard' : 'hollow';try { localStorage.setItem(KEY_PRESET_KEY, currentKeyPreset); } catch (e) {}refreshKeyPresetUI();if (soundOn) sfx('step');if (S.running) showToast(`키 배열: <b>${keyPreset().name}</b> — 패링 ${keyPreset().guardLabel} · 공격 ${keyPreset().attackLabel}`, '', 2200);}function updateSoundUI() {const label = soundOn ? '🔊 소리 켜기' : '🔇 소리 끄기';const sb = $('soundBtn'); if (sb) { sb.textContent = label; sb.classList.toggle('off', !soundOn); }const hb = $('hudSoundBtn'); if (hb) { hb.textContent = soundOn ? '🔊' : '🔇'; hb.classList.toggle('off', !soundOn); }}function toggleSound() {soundOn = !soundOn; try { localStorage.setItem('gatekeeper_sound', soundOn ? '1' : '0'); } catch (e) {}updateSoundUI();if (soundOn) { audioCtx(); bgm.blocked = false; if (bgm.active === 'none') bgm.active = 'zone1'; if (S.mode === 'title') { initBgm(); bgm.active = 'zone1'; if (bgm.zone1.paused) { try { const p = bgm.zone1.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } bgm.unlocked = !bgm.zone1.paused; bgm.blocked = !bgm.unlocked; if (!bgm.unlocked) armBgmUnlock(); } else if (S.running) { switchBgm((S.zone === 3 && S.boss && S.boss.kind === 'finalboss') ? 'dungeon' : 'zone1'); sfx('step'); } } refreshBgmBadge(); }function applyTouchUI() {document.body.classList.toggle('touchUI', !!touchUIOn);const ht = $('hudTouchBtn'); if (ht) ht.classList.toggle('on', !!touchUIOn);const tt = $('touchToggleBtn'); if (tt) tt.textContent = `🎮 터치 컨트롤 ${touchUIOn ? '켜짐' : '꺼짐'}`;}function openHelp() { $('helpOverlay').classList.remove('hidden'); }function closeHelp() { $('helpOverlay').classList.add('hidden'); }function refreshDifficultyUI() {const d = diff();document.querySelectorAll('.diffBtn').forEach((btn) => { const on = btn.dataset.diff === currentDifficulty; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); });if (UI.titleDiffDesc) UI.titleDiffDesc.textContent = d.name + ' — ' + d.desc;if (UI.pauseDiffDesc) UI.pauseDiffDesc.textContent = d.name + ' — ' + d.desc;if (UI.pauseDiffNow) UI.pauseDiffNow.textContent = d.name;}function setDifficulty(id) {if (!DIFFS[id] || id === currentDifficulty) { refreshDifficultyUI(); return; }const prev = diff(); currentDifficulty = id;try { localStorage.setItem(DIFF_KEY, id); } catch (e) {}const d = diff();if (S.mode === 'game' && S.running) {const prevMax = S.maxHp; S.maxHp = maxHpForZone(S.zone || 1);if (S.maxHp > prevMax) S.hp = Math.min(S.maxHp, S.hp + (S.maxHp - prevMax));S.hp = Math.min(S.hp, S.maxHp); updateHearts(false);showToast(`난이도: <b>${d.name}</b> — ${d.desc}`, '', 2400);} else { S.maxHp = d.maxHp; S.hp = S.maxHp; updateHearts(false); }refreshDifficultyUI();if (soundOn) sfx('step');}function togglePause(force) {if (S.mode !== 'game' || !S.running || S.modal) return;const to = force === undefined ? !S.paused : !!force;if (to === S.paused) return;S.paused = to;if (!UI.pauseOverlay) return;if (to) { UI.pauseOverlay.classList.remove('hidden'); clearHeldKeys(); refreshDifficultyUI(); if (soundOn) sfx('step'); }else UI.pauseOverlay.classList.add('hidden');UI.bottomHint.dataset.last = '';}function bindUIButtons() {$('missionStart').addEventListener('click', startGame);$('helpBtn').addEventListener('click', openHelp); $('closeHelp').addEventListener('click', closeHelp);document.querySelectorAll('.diffBtn').forEach((btn) => btn.addEventListener('click', () => setDifficulty(btn.dataset.diff)));$('hudPauseBtn').addEventListener('click', () => togglePause());$('resumeBtn').addEventListener('click', () => togglePause(false));$('pauseHelpBtn').addEventListener('click', openHelp);$('keyPresetBtn').addEventListener('click', toggleKeyPreset);$('soundBtn').addEventListener('click', toggleSound); $('hudSoundBtn').addEventListener('click', toggleSound);$('touchToggleBtn').addEventListener('click', () => { touchUIOn = !touchUIOn; try { localStorage.setItem('gatekeeper_touchui', touchUIOn ? '1' : '0'); } catch (e) {} applyTouchUI(); });$('hudTouchBtn').addEventListener('click', () => { touchUIOn = !touchUIOn; try { localStorage.setItem('gatekeeper_touchui', touchUIOn ? '1' : '0'); } catch (e) {} applyTouchUI(); });const _bb = $('bossBrief'); if (_bb) _bb.addEventListener('pointerdown', (e) => { e.preventDefault(); if (S.brief && S.brief.active) advanceBossBrief(); });}let lastTs = 0;const camLook = new THREE.Vector3(0, 1, 0);function updateCamera(dt) {if (S.camOverride) { camera.position.set(S.camOverride.px, S.camOverride.py, S.camOverride.pz); camera.lookAt(S.camOverride.tx, S.camOverride.ty, S.camOverride.tz); return; }const p = S.player; const aspect = window.innerWidth / Math.max(1, window.innerHeight); const m = aspect < 0.82 ? 1.3 : 1.0;camPos.set(p.x, 10.7 * m, p.z + 9.4 * m);camTarget.set(p.x, 1.05, p.z - 1.05);
const wTarget = (S.walkIn && S.walkIn.active) ? 1 : 0; S.walkCamBlend = lerp(S.walkCamBlend || 0, wTarget, 1 - Math.exp(-3.0 * dt)); const wb = S.walkCamBlend || 0; if (wb > 0.002) { _txPos.set(p.x, 4.9 * m, p.z + 5.9 * m); _txLook.set(p.x, 1.12, p.z - 2.1); camPos.lerp(_txPos, wb); camTarget.lerp(_txLook, wb); }
const k = 1 - Math.exp(-5.2 * dt);camera.position.lerp(camPos, k); camLook.lerp(camTarget, k); camera.lookAt(camLook);if (S.shake > 0) {const sh = S.shake;camera.position.x += rand(-1, 1) * sh * 0.38; camera.position.y += rand(-1, 1) * sh * 0.28; camera.position.z += rand(-1, 1) * sh * 0.18;S.shake = Math.max(0, S.shake - dt * 3.0);}if (S.fovKick !== 0) {S.fovKick = Math.abs(S.fovKick) < 0.02 ? 0 : S.fovKick * Math.exp(-7.5 * dt);const nf = 46 - S.fovKick * 3.4;if (Math.abs(camera.fov - nf) > 0.02) { camera.fov = nf; camera.updateProjectionMatrix(); }}}const TITLE_CAM = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const _txPos = new THREE.Vector3(), _txLook = new THREE.Vector3();
function titleCameraTarget(outPos, outLook) {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const short = window.innerHeight < 560 && aspect > 1.4;
  if (short) { outPos.set(TITLE_PENGUIN.x, 1.2, TITLE_PENGUIN.z + 8.5); outLook.set(TITLE_PENGUIN.x, 0.3, TITLE_PENGUIN.z); return; }
  if (aspect < 0.82) { outPos.set(TITLE_PENGUIN.x, 1.52, TITLE_PENGUIN.z + 7.2); outLook.set(TITLE_PENGUIN.x, 0.66, TITLE_PENGUIN.z); }
  else if (aspect < 1.25) { outPos.set(TITLE_PENGUIN.x, 1.58, TITLE_PENGUIN.z + 7.6); outLook.set(TITLE_PENGUIN.x, 0.86, TITLE_PENGUIN.z); }
  else { outPos.set(TITLE_PENGUIN.x, 1.6, TITLE_PENGUIN.z + 7.9); outLook.set(TITLE_PENGUIN.x, 0.95, TITLE_PENGUIN.z); }
}
function updateTitlePenguinIdle() {
  const a = S.titleTime;
  const peng = playerParts.peng; if (!peng) return;
  // 1) 숨쉬기 — 아주 작은 몸 들썩
  const breath = Math.sin(a * 1.9);
  peng.position.y = breath * 0.012;
  peng.scale.set(1 + breath * 0.006, 1 + breath * 0.012, 1 + breath * 0.006);
  peng.rotation.z = Math.sin(a * 0.75) * 0.018 + Math.sin(a * 0.31) * 0.008;
  peng.rotation.y = 0.03 + Math.sin(a * 0.5) * 0.025;
  peng.rotation.x = 0;
  // 2) 느긋한 눈 깜빡임 (5.4초 주기 · 가끔 두 번 깜빡)
  const p = a % 5.4;
  const blinkAt = (st, dur) => { if (p < st || p > st + dur) return 0; const u = (p - st) / dur; return Math.sin(u * Math.PI); };
  const bl = Math.max(blinkAt(4.32, 0.22), blinkAt(4.62, 0.18) * 0.9);
  (playerParts.eyes || []).forEach((e) => { e.scale.y = 1.30 * (1 - 0.92 * bl); });
  (playerParts.glints || []).forEach((gl) => { gl.visible = bl < 0.45; });
  // 3) 아주 살짝 고개 갸우뚱 + 문 쪽 두리번
  const lc = a % 7.6;
  let glance = 0;
  if (lc > 2.4 && lc < 4.3) glance = Math.sin(((lc - 2.4) / 1.9) * Math.PI);
  const hp = playerParts.headPivot;
  if (hp) {
    hp.rotation.y = glance * 0.3 + Math.sin(a * 0.43) * 0.035;
    hp.rotation.z = Math.sin(a * 0.62) * 0.03 + glance * 0.11 + Math.sin(a * 1.1) * 0.01;
    hp.rotation.x = Math.sin(a * 0.5) * 0.012 - glance * 0.015;
  }
  // 4) 작은 발 동동 (4.8초 주기로 한 발 살짝 톡톡 ×2)
  const ft = a % 4.8;
  let tap = 0;
  [[1.7, 0.15], [1.97, 0.15]].forEach(([st, d]) => { if (ft > st && ft < st + d) tap = Math.max(tap, Math.sin(((ft - st) / d) * Math.PI)); });
  const feet = playerParts.feet || [];
  if (feet[0]) { feet[0].position.y = 0.05 + tap * 0.04; feet[0].rotation.x = -tap * 0.26; }
  if (feet[1]) { feet[1].position.y = 0.05; feet[1].rotation.x = 0; }
  // 5) 날개 살짝 쉬는 자세
  if (playerParts.lWing) playerParts.lWing.rotation.z = (playerParts.lWing.userData.baseZ || -0.34) + Math.sin(a * 1.9) * 0.035;
  if (playerParts.rWing) playerParts.rWing.rotation.z = (playerParts.rWing.userData.baseZ || 0.34) - Math.sin(a * 1.9 + 0.25) * 0.03;
}

// ===== v8: 보스전 도보 입장(텔포 금지) — 네비 그리드 BFS 경로 + 자동 뒤뚱뒤뚱 걸음 =====
function navBlockedAt(x, z) {
  if (!insideBounds(x, z, S.zone)) return true;
  const R = 0.46;
  for (let i = 0; i < S.colliders.length; i++) { const c = S.colliders[i]; if (c.gate && S.gateOpen) continue; if (Math.abs(x - c.x) < c.hw + R && Math.abs(z - c.z) < c.hd + R) return true; }
  if (S.zone === 3) { if (Math.abs(x) < 1.05 + R && Math.abs(z - 1.1) < 0.58 + R) return true; }
  if (S.zone === 2) { if (Math.abs(x) < 1.76 + R && Math.abs(z - 0.15) < 0.72 + R) return true; }
  return false;
}
function findWalkPath(tx, tz) {
  const STEP = 0.35, minX = -9.6, minZ = -9.6, N = Math.round(19.2 / STEP) + 1;
  const idx = (ix, iz) => iz * N + ix, toCell = (x, z) => [clamp(Math.round((x - minX) / STEP), 0, N - 1), clamp(Math.round((z - minZ) / STEP), 0, N - 1)];
  const cx = (ix) => minX + ix * STEP, cz = (iz) => minZ + iz * STEP;
  const blocked = new Uint8Array(N * N);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) blocked[idx(ix, iz)] = navBlockedAt(cx(ix), cz(iz)) ? 1 : 0;
  const freeNear = (x, z) => { if (!blocked[idx(x, z)]) return [x, z]; for (let r = 1; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nx < N && nz >= 0 && nz < N && !blocked[idx(nx, nz)]) return [nx, nz]; } return null; };
  let sc = toCell(S.player.x, S.player.z), gc = toCell(tx, tz);
  const s2 = freeNear(sc[0], sc[1]), g2 = freeNear(gc[0], gc[1]); if (!s2 || !g2) return null;
  const sIdx = idx(s2[0], s2[1]), gIdx = idx(g2[0], g2[1]); blocked[sIdx] = 0; blocked[gIdx] = 0;
  const prev = new Int32Array(N * N).fill(-1); const q = [sIdx]; prev[sIdx] = sIdx; let head = 0, found = false;
  while (head < q.length) { const cur = q[head++]; if (cur === gIdx) { found = true; break; } const cxi = cur % N, czi = (cur - cxi) / N; const nb = [[cxi + 1, czi], [cxi - 1, czi], [cxi, czi + 1], [cxi, czi - 1]]; for (let k = 0; k < 4; k++) { const nx = nb[k][0], nz = nb[k][1]; if (nx < 0 || nx >= N || nz < 0 || nz >= N) continue; const ni = idx(nx, nz); if (blocked[ni] || prev[ni] !== -1) continue; prev[ni] = cur; q.push(ni); } }
  if (!found) return null;
  const cells = []; let cur2 = gIdx; while (true) { const cxi = cur2 % N, czi = (cur2 - cxi) / N; cells.push({ x: cx(cxi), z: cz(czi) }); if (cur2 === prev[cur2]) break; cur2 = prev[cur2]; }
  cells.reverse();
  const clearLine = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.max(1, Math.ceil(d / 0.18)); for (let i = 1; i < n; i++) { const t = i / n; if (navBlockedAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; };
  const out = []; let anchor = cells[0]; out.push(anchor); let j = 1;
  while (j < cells.length) { let far = j; for (let k = cells.length - 1; k >= j; k--) { if (clearLine(anchor, cells[k])) { far = k; break; } } anchor = cells[far]; out.push(anchor); j = far + 1; }
  if (out.length) out.push({ x: tx, z: tz }); else out.push({ x: tx, z: tz });
  if (out.length > 1) out.shift();
  return out;
}
function startAutoWalk(tx, tz, opts) {
  opts = opts || {};
  const pts = findWalkPath(tx, tz) || [{ x: tx, z: tz }];
  S.walkIn = { active: true, pts, idx: 0, speed: opts.speed || 3.6, onArrive: opts.onArrive || null, maxSteps: opts.steps === undefined ? 8 : opts.steps, steps: 0, lastStep: Math.floor((S.walkPhase || 0) / Math.PI) };
  S.moving = false;
}
function updateAutoWalk(dt) {
  if (S.walkFreeze) dt = 0;
  const w = S.walkIn; if (!w || !w.active) return;
  const p = S.player; const tgt = w.pts[w.idx]; if (!tgt) { finishAutoWalk(); return; }
  const dx = tgt.x - p.x, dz = tgt.z - p.z; const d = Math.hypot(dx, dz);
  let arrived = false;
  if (d <= 0.14 || d / w.speed <= dt) { p.x = tgt.x; p.z = tgt.z; w.idx++; if (w.idx >= w.pts.length) arrived = true; else S.moving = true; }
  else { const step = Math.min(d, w.speed * dt); p.x += dx / d * step; p.z += dz / d * step; p.yaw = Math.atan2(dx, dz); S.walkPhase = (S.walkPhase || 0) + dt * 6.6; S.moving = true; }
  const stp = Math.floor((S.walkPhase || 0) / Math.PI);
  if (stp !== w.lastStep) { w.lastStep = stp; if (w.steps < w.maxSteps) { w.steps++; if (soundOn) sfx('waddle'); } }
  playerGroup.position.set(p.x, 0, p.z); playerGroup.rotation.y = p.yaw;
  if (arrived) finishAutoWalk();
}
function finishAutoWalk() {
  const w = S.walkIn; if (!w) return; w.active = false; S.moving = false;
  const cb = w.onArrive; w.onArrive = null; if (cb) { try { cb(); } catch (e) { console.error(e); } }
}
function updateTitleSceneAnim(dt) {
  const a = S.titleTime;
  const A = titleRoot.userData.anim; if (!A) return;
  // 자동문: 11초 주기로 센서가 반응해 살짝 열렸다가 닫힘
  const dc = a % 11.0;
  let open = 0;
  if (dc > 2.0 && dc < 6.4) {
    const u0 = dc < 3.2 ? (dc - 2.0) / 1.2 : dc < 5.2 ? 1 : 1 - (dc - 5.2) / 1.2;
    open = Math.max(0, Math.min(1, u0)); open = open * open * (3 - 2 * open);
  }
  const slide = open * 0.46;
  if (A.doorL) A.doorL.position.x = -0.8 - slide;
  if (A.doorR) A.doorR.position.x = 0.8 + slide;
  const warm = Math.min(1, 0.86 + Math.sin(a * 1.6) * 0.06 + open * 0.14);
  if (A.lobbyMat) A.lobbyMat.color.setScalar(warm);
  if (A.lobbyLight) A.lobbyLight.intensity = 1.35 * (0.9 + open * 0.25) + Math.sin(a * 1.6) * 0.08;
  if (A.spillLight) A.spillLight.intensity = 0.68 + open * 0.25 + Math.sin(a * 1.6) * 0.05;
  if (A.poolMat) A.poolMat.opacity = 0.68 + Math.sin(a * 1.6) * 0.06 + open * 0.14;
  if (A.sensorMat) A.sensorMat.opacity = 0.55 + Math.sin(a * 2.4) * 0.3 + open * 0.15;
  const parts = titleRoot.userData.particles; if (parts) { parts.rotation.y += dt * 0.01; parts.position.y = Math.sin(a * 0.35) * 0.05; }
}
function updateTitle(dt) {
  S.titleTime += dt; const a = S.titleTime;
  // 정면 고정 카메라 + 아주 미세한 숨쉬기 드리프트 (펭귄이 화면 정중앙)
  const tc = S.titleCamOverride;
  if (tc) { camera.fov = tc.fov || 45; camera.position.set(tc.x, tc.y, tc.z); camLook.set(tc.lx, tc.ly, tc.lz); }
  else {
    titleCameraTarget(TITLE_CAM.pos, TITLE_CAM.look);
    camera.fov = (window.innerHeight < 560 && (window.innerWidth / Math.max(1, window.innerHeight)) > 1.4) ? 46 : 45;
    camera.position.set(TITLE_CAM.pos.x + Math.sin(a * 0.23) * 0.035, TITLE_CAM.pos.y + Math.sin(a * 0.31) * 0.02, TITLE_CAM.pos.z + Math.sin(a * 0.17) * 0.05);
    camLook.copy(TITLE_CAM.look);
  }
  camera.lookAt(camLook); camera.updateProjectionMatrix();
  updateTitlePenguinIdle(); updateTitleSceneAnim(dt);
}
function updateTitleExit(rawDt) {
  const tx = S.titleExit; if (!tx) return false;
  if (S.entranceFreeze) rawDt = 0;
  tx.t += rawDt; S.titleTime += rawDt;
  const A = titleRoot.userData.anim || {};
  if (!tx.swapped) {
    // ===== 1막: 유리 자동문이 활짝 열리고 펭키퍼가 돌아서서 문 쪽으로 뒤뚱뒤뚱 =====
    const df = clamp((tx.t - 0.04) / 0.72, 0, 1); const de = df * df * (3 - 2 * df);
    const slide = tx.slide0 + de * (ENTRANCE.doorSlideMax - tx.slide0);
    if (A.doorL) A.doorL.position.x = -0.8 - slide;
    if (A.doorR) A.doorR.position.x = 0.8 + slide;
    if (A.sensorMat) A.sensorMat.opacity = 0.55 + de * 0.45 + Math.sin(tx.t * 9) * 0.08 * (1 - de);
    if (A.lobbyMat) A.lobbyMat.color.setScalar(0.86 + de * 0.14);
    if (A.lobbyDeepMat) A.lobbyDeepMat.color.setScalar(0.86 + de * 0.14);
    if (A.lobbyLight) A.lobbyLight.intensity = 1.35 + de * 0.5;
    if (A.spillLight) A.spillLight.intensity = 0.68 + de * 0.42;
    if (A.poolMat) A.poolMat.opacity = 0.68 + de * 0.22;
    if (A.deepLight) A.deepLight.intensity = 0.45 + de * 0.3;
    // 펭키퍼: 몸 돌리기(0.10→0.58s) → 문 쪽으로 걷기
    let yaw = Math.PI;
    if (tx.t < 0.08) yaw = TITLE_PENGUIN.yaw;
    else if (tx.t < 0.42) { const u = (tx.t - 0.08) / 0.34; const e = u * u * (3 - 2 * u); yaw = TITLE_PENGUIN.yaw + (Math.PI - TITLE_PENGUIN.yaw) * e; }
    if (tx.t > 0.45) {
      tx.pz -= ENTRANCE.walkSpeed * rawDt;
      S.walkPhase = (S.walkPhase || 0) + rawDt * 5.0;
      if (!tx.doorPassed && tx.pz <= ENTRANCE.doorZ) { tx.doorPassed = true; if (soundOn) sfx('chirp'); }
      entranceFootstep(tx);
    }
    playerGroup.position.set(TITLE_PENGUIN.x, 0, tx.pz);
    playerGroup.rotation.y = yaw;
    poseEntrancePenguin(tx, rawDt);
    // 카메라: 타이틀 정면뷰 → 펭귄 등 뒤 추격뷰 (부드럽게)
    const followD = ENTRANCE.followD + Math.max(0, 0.65 - tx.t) * 1.1;
    const tgtPos = _txPos.set(TITLE_PENGUIN.x, 2.05 + Math.sin(tx.t * 2.2) * 0.03, tx.pz + followD);
    const tgtLook = _txLook.set(TITLE_PENGUIN.x, 1.02, tx.pz - 1.05);
    if (tx.t < 0.85) { const u = Math.min(1, tx.t / 0.85), e = u * u * (3 - 2 * u); tx.followCam.lerpVectors(tx.from, tgtPos, e); tx.followLook.lerpVectors(tx.fromLook, tgtLook, e); }
    else { const k = 1 - Math.exp(-7.5 * rawDt); tx.followCam.lerp(tgtPos, k); tx.followLook.lerp(tgtLook, k); }
    camera.position.copy(tx.followCam); camLook.copy(tx.followLook);
    camera.fov = 45; camera.updateProjectionMatrix(); camera.lookAt(camLook);
    // 문턱 통과 순간 → 1구역으로 스왑 (화이트-블루 점프컷 대신 아주 은은한 웜 라이트 블룸만)
    if (camera.position.z <= ENTRANCE.swapCamZ) {
      tx.swapped = true; tx.swapT = tx.t;
      const depthIn = ENTRANCE.doorZ - tx.pz;
      const camY0 = camera.position.y, camZ0 = camera.position.z;
      startZone1(false);
      UI.introQuote.classList.remove('show');
      lanterns[1].forEach((l) => { l.g.visible = false; }); // 입장 중엔 등불 줄을 잠시 숨김(추격 카메라가 등불을 뚫지 않도록)
      try { const wash = $('zoneWash'); wash.style.setProperty('--zw', 'rgba(255,236,208,.7)'); wash.classList.remove('play', 'soft'); void wash.offsetWidth; wash.classList.add('play', 'soft'); } catch (e) {}
      S.phase = 'zone1_entrance'; S.timerRunning = false;
      S.player.x = 0; S.player.z = ENTRANCE.z1GateZ - depthIn; S.player.yaw = Math.PI;
      S.player.kx = 0; S.player.kz = 0; S.player.vx = 0; S.player.vz = 0;
      S.walkPhase = 0; S.moving = true; tx.lastStep = 0;
      playerGroup.position.set(S.player.x, 0, S.player.z); playerGroup.rotation.y = Math.PI;
      safeGroup.visible = false;
      if (playerParts.sword) playerParts.sword.visible = false;
      if (playerParts.ring) playerParts.ring.visible = false;
      tx.postZ = S.player.z;
      // 스왑 순간 카메라는 문 안쪽에서 살짝 높은 앵글로 시작 (등불 줄 위로 시야 확보) — 웜 라이트 블룸이 전환을 부드럽게 감쌈
      tx.camFrom.set(0, Math.max(camY0, ENTRANCE.craneY), Math.min(ENTRANCE.z1GateZ + (ENTRANCE.doorZ - camZ0), ENTRANCE.z1GateZ - 0.28));
      tx.lookFrom.set(0, 1.02, tx.postZ - 1.25);
      S.camOverride = { px: tx.camFrom.x, py: tx.camFrom.y, pz: tx.camFrom.z, tx: tx.lookFrom.x, ty: tx.lookFrom.y, tz: tx.lookFrom.z };
      camera.position.copy(tx.camFrom); camLook.copy(tx.lookFrom); camera.lookAt(camLook);
    }
    return true;
  }
  // ===== 2막: 1구역 안으로 걸어 들어가며 카메라가 플레이 카메라로 크레인 상승 안착 =====
  const pt = tx.t - tx.swapT;
  const wu = clamp(pt / tx.postDur, 0, 1); const we = 1 - Math.pow(1 - wu, 2);
  if (wu < 1) {
    S.player.z = tx.postZ + (2.2 - tx.postZ) * we;
    S.walkPhase = (S.walkPhase || 0) + rawDt * 6.2;
    S.moving = true;
    entranceFootstep(tx);
  } else { S.player.z = 2.2; S.moving = false; }
  S.player.x = 0; S.player.yaw = Math.PI;
  playerGroup.position.set(0, 0, S.player.z); playerGroup.rotation.y = Math.PI;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight); const m = aspect < 0.82 ? 1.3 : 1.0;
  const cu = clamp(pt / tx.craneDur, 0, 1);
  const ey = 1 - Math.pow(1 - cu, 2.6);
  const u2 = clamp((cu - 0.18) / 0.82, 0, 1), ez = u2 * u2 * (3 - 2 * u2); // 게이트 상단(3.5) 위로 먼저 상승한 뒤 뒤로 빠짐
  const endX = S.player.x, endY = 10.7 * m, endZ = S.player.z + 9.4 * m, endLY = 1.05, endLZ = S.player.z - 1.05;
  const cx = tx.camFrom.x + (endX - tx.camFrom.x) * ez;
  const cy = tx.camFrom.y + (endY - tx.camFrom.y) * ey;
  const cz = tx.camFrom.z + (endZ - tx.camFrom.z) * ez;
  const lx = tx.lookFrom.x + (endX - tx.lookFrom.x) * ez;
  const ly = tx.lookFrom.y + (endLY - tx.lookFrom.y) * ez;
  const lz = tx.lookFrom.z + (endLZ - tx.lookFrom.z) * ez;
  S.camOverride = { px: cx, py: cy, pz: cz, tx: lx, ty: ly, tz: lz };
  camera.position.set(cx, cy, cz); camLook.set(lx, ly, lz);
  camera.fov = 46; camera.updateProjectionMatrix(); camera.lookAt(camLook);
  if (cu >= 1) {
    // 안착 완료 — 플레이 카메라로 자연스럽게 인계하고 1구역 시작
    S.camOverride = null; S.titleExit = null;
    camPos.set(endX, endY, endZ); camTarget.set(endX, endLY, endLZ);
    camera.position.copy(camPos); camLook.copy(camTarget); camera.lookAt(camLook);
    setTitlePenguinMode(false);
    if (playerParts.ring) playerParts.ring.visible = false;
    safeGroup.visible = true;
    // 등불 3개: 입장 중 숨겨 두었다가 안착 순간 스르륵 등장
    lanterns[1].forEach((l, i) => { l.g.visible = true; l.g.scale.setScalar(0.45); S.fx.push({ mesh: new THREE.Group(), age: -i * 0.09, dur: 0.42, update: (m, t) => { l.g.scale.setScalar(0.45 + 0.55 * (t * t * (3 - 2 * t))); } }); });
    document.body.classList.add('started');
    const el2 = $('entranceLine'); if (el2) el2.classList.remove('show');
    S.phase = 'zone1_intro'; S.phaseT = tt(1.45); S.timerRunning = true; showIntroQuote(); S.safeHintCd = 9.5;
  }
  return false;
}
function updateSafeVisual(dt) {const p = S.player; const yaw = p.yaw;const lx = -0.92, lz = -0.2; const ox = lx * Math.cos(yaw) + lz * Math.sin(yaw), oz = -lx * Math.sin(yaw) + lz * Math.cos(yaw);const bob = Math.sin(S.realTime * 2.8) * 0.15;safeGroup.position.set(p.x + ox, 2.62 + bob, p.z + oz);const u = safeGroup.userData; u.ring.rotation.z += dt * 1.4; u.ring.rotation.x = Math.PI / 2 + Math.sin(S.realTime * 1.8) * 0.15;const hintActive = UI.fairyHint.classList.contains('show');const targetScale = hintActive ? 1.36 : 1.15; const cur = u.sprite.scale.x; const ns = lerp(cur, targetScale + Math.sin(S.realTime * 4) * 0.03, 0.14); u.sprite.scale.set(ns, ns, 1);u.halo.material.opacity = hintActive ? 0.72 + Math.sin(S.realTime * 6) * 0.1 : 0.46;if (S.running && !S.modal && !S.boss) {S.safeHintCd -= dt;const noThreat = !(S.zone === 1 && S.zone1 && S.zone1.activeThreat && S.zone1.activeThreat.state === 'windup');const noMobAtk = !(S.zone === 2 && S.zone2 && S.zone2.activeMob && S.zone2.activeMob.state === 'windup');if (S.safeHintCd <= 0 && noThreat && noMobAtk && !UI.fairyHint.classList.contains('show') && (S.phase === 'zone1_play' || S.phase === 'zone2_play')) {showFairyHint(getSafeHint(), false, 3400);}} else S.safeHintCd = Math.max(S.safeHintCd, 4.0);}function updateFxAndSchedules(dt) { updateSchedules(); updateTelegraphs(); updateFx(dt); }function frame(ts) {requestAnimationFrame(frame);if (!S.ready) return;const rawDt = Math.min(0.075, Math.max(0.001, (ts - lastTs) / 1000 || 0.016)); lastTs = ts; S.realTime += rawDt;if (S.mode === 'title') {updateAtmosphere(rawDt); updateTitle(rawDt); updateBgm(rawDt); updateFx(rawDt); renderer.render(scene, camera); return;}if (S.titleExit) { updateAtmosphere(rawDt); updateBgm(rawDt); if (updateTitleExit(rawDt)) { updateFx(rawDt); renderer.render(scene, camera); return; } }if (S.modal) {if (S.modal.type === 'fail' && S.timerRunning) S.elapsed = Math.min(MAX_TIME, S.elapsed + rawDt);updateAtmosphere(rawDt); updateBgm(rawDt); updateFx(rawDt * 0.15); updateHud(); renderer.render(scene, camera); return;}if (S.paused) { updateAtmosphere(rawDt); updateBgm(rawDt); updateHud(); renderer.render(scene, camera); return; }if (!S.running) { updateAtmosphere(rawDt); updateBgm(rawDt); updateHud(); renderer.render(scene, camera); return; }let dt = rawDt;if (S.hitstop > 0) { S.hitstop -= rawDt; dt *= 0.07; }else if (S.slowmo > 0) { S.slowmo -= rawDt; dt *= 0.38; }S.time += dt;if (S.timerRunning) S.elapsed = Math.min(MAX_TIME, S.elapsed + dt);updateAtmosphere(rawDt); updateBgm(rawDt);dt = Math.min(0.065, dt);movePlayer(dt);updateCombatState(dt);updatePhase(dt);updateSchedules();updateTelegraphs();if (!S.modal && S.running) {if (S.zone === 1) updateZone1(dt); else if (S.zone === 2) updateZone2(dt); else if (S.zone === 3) updateZone3(dt);updateBossState(dt);}updateFx(dt);updateSafeVisual(dt);updateCamera(rawDt);updateHud();renderer.render(scene, camera);}function getDebugState() {const z1 = S.zone1, z2 = S.zone2, b = S.boss;return {version: 'v8', tempo: TEMPO, mode: S.mode, phase: S.phase, zone: S.zone, running: S.running, timerRunning: S.timerRunning,difficulty: currentDifficulty,perfectWindow: pPerfect(), lateGrace: pLate(), perfect: S.perfectCount, good: S.goodCount, miss: S.missCount, lastJudge: S.lastJudge, lastParryGrade: S.lastParryGrade || null, paused: S.paused, maxHp: S.maxHp, maxHpBase: diff().maxHp, puzzlesSolved: S.puzzleSolved || 0,swingDir: S.swingDir || 1, swingCount: S.swingCount || 0, attackK: S.time < S.attackUntil ? Math.round(clamp(1 - (S.attackUntil - S.time) / 0.38, 0, 1) * 100) / 100 : null,brief: S.brief ? { kind: S.brief.kind, step: S.brief.step, total: S.brief.total, active: !!S.brief.active } : null,puzzle: S.modal && S.modal.type === 'puzzle' && S.puzzle ? { idx: S.puzzle.idx, round: S.puzzle.round, answered: !!S.modal.answered, total: PUZZLES[S.puzzle.idx].rounds.length } : null, blocks: S.blocks, breakHitsTotal: S.breakHitsTotal,chainInfo: S.chainInfo ? { got: S.chainInfo.got, total: S.chainInfo.total } : null, z2Checkpoint: S.z2Checkpoint,hp: S.hp, hits: S.hits, parry: S.parrySuccess, combo: S.combo, bestCombo: S.bestCombo,elapsed: Math.round(S.elapsed * 100) / 100, timerText: UI.timer.textContent,player: { x: Math.round(S.player.x * 100) / 100, z: Math.round(S.player.z * 100) / 100, yaw: S.player.yaw },guardReady: Math.max(0, S.guardReadyAt - S.time), guardActive: isParryActive(S.time), guardStart: S.guardStart,telegraphs: S.telegraphs.map((t) => ({ type: t.type, tag: t.tag, remaining: Math.round((t.endAt - S.time) * 1000) / 1000, beatIn: Math.round((t.beatAt - S.time) * 1000) / 1000, beatSpan: Math.round(t.beatSpan * 1000) / 1000, progress: Math.round(clamp((S.time - t.startAt) / Math.max(0.05, t.beatSpan), 0, 1.2) * 100) / 100, duration: Math.round((t.endAt - t.startAt) * 100) / 100, x: t.x, z: t.z, yaw: t.yaw, radius: t.radius, length: t.length, width: t.width, boss: !!t.boss, golden: !!t.goldenFlash, gold: !!t.gold, parry: t.parryGrade || null, timingRadius: t.timingRadius || 0, hasTimingRing: !!t.timingGroup })),activeThreat: z1 && z1.activeThreat ? { color: z1.activeThreat.color, name: z1.activeThreat.def.name, state: z1.activeThreat.state, x: z1.activeThreat.x, z: z1.activeThreat.z, attackIn: Math.round((z1.activeThreat.attackAt - S.time) * 1000) / 1000 } : null,zone1: z1 ? { index: z1.index, killed: z1.killed, counts: Object.assign({}, z1.counts), lanterns: lanterns[1].map((l) => l.on) } : null,zone2: z2 ? { mobIndex: z2.mobIndex, mobsKilled: z2.mobsKilled, lanterns: lanterns[2].map((l) => l.on), gateOpen: S.gateOpen, activeMob: z2.activeMob ? { name: z2.activeMob.def.name, hp: z2.activeMob.hp, maxHp: z2.activeMob.maxHp, state: z2.activeMob.state, x: z2.activeMob.x, z: z2.activeMob.z, attackIn: Math.round((z2.activeMob.attackAt - S.time) * 1000) / 1000, staggerLeft: Math.max(0, z2.activeMob.staggerUntil - S.time), breakHits: z2.activeMob.breakHits || 0, breakCap: z2.activeMob.breakCap || 3 } : null } : null,boss: b ? { kind: b.kind, name: b.def.name, hp: b.hp, maxHp: b.maxHp, quizDone: b.quizDone || 0, quizThresholds: b.quizThresholds || [], quiz: b.quiz ? { q: b.quiz.q.q, options: b.quiz.q.options, correct: b.quiz.correct, standing: b.quiz.standing, resolved: !!b.quiz.resolved, deadlineIn: Math.round((b.quiz.deadline - S.time) * 1000) / 1000 } : null, lastQuiz: b.lastQuiz || null, pip: b.pip || 0, breakHits: b.breakHits || 0, breakCap: b.breakCap || 1, breakAdvance: !!b.breakAdvance, chainGot: b.chainGot || 0, chainTotal: b.chainTotal || 0, state: b.state, pattern: b.pattern, patternIndex: b.patternIndex, patternType: b.patternType, phase: b.phase, x: b.x, z: b.z, staggerLeft: Math.max(0, b.staggerUntil - S.time), channelActive: !!b.channelActive, channelLeft: b.channelEnds ? Math.max(0, b.channelEnds - S.time) : 0, p3X: b.p3X, p3Z: b.p3Z } : null,riposte: !!findRiposteTarget(true), riposteName: (findRiposteTarget(true) || {}).def ? findRiposteTarget(true).def.name : null,modal: S.modal ? { type: S.modal.type, q: S.modal.q, answered: !!S.modal.answered, zone: S.modal.zone, idx: S.modal.idx } : null,stepsActive: S.stepsActive, auditCorrect: S.auditCorrect, auditIndex: S.auditIndex,lastGrade: S.lastGrade ? { grade: S.lastGrade.grade, score: S.lastGrade.score, parryPct: S.lastGrade.parryPct, perfect: S.lastGrade.perfect, good: S.lastGrade.good, miss: S.lastGrade.miss, maxCombo: S.lastGrade.maxCombo, rhythm: S.lastGrade.rhythm } : null,hasBest: !!S.best, best: S.best ? { grade: S.best.grade, score: S.best.score } : null,switchPos: null, station: b && b.kind === 'finalboss' ? { x: b.x, z: b.z } : null,camera: { x: Math.round(camera.position.x * 100) / 100, y: Math.round(camera.position.y * 100) / 100, z: Math.round(camera.position.z * 100) / 100, fov: Math.round(camera.fov * 10) / 10 },atmoZone: atmo.zone, fovKick: Math.round(S.fovKick * 100) / 100, hitstop: Math.round(S.hitstop * 1000) / 1000, slowmo: Math.round(S.slowmo * 1000) / 1000, shake: Math.round(S.shake * 100) / 100, fxCount: S.fx.length,soundOn, keyPreset: currentKeyPreset, touchUI: touchUIOn, glLost,
bgm: { active: bgm.active, unlocked: bgm.unlocked, blocked: bgm.blocked, hasEl: !!bgm.zone1, paused: bgm.zone1 ? bgm.zone1.paused : null, currentTime: bgm.zone1 ? Math.round(bgm.zone1.currentTime * 100) / 100 : 0, volume: bgm.zone1 ? Math.round(bgm.zone1.volume * 100) / 100 : 0, z1: bgm.zone1 ? { vol: Math.round(bgm.zone1.volume * 1000) / 1000, paused: bgm.zone1.paused, t: Math.round(bgm.zone1.currentTime * 100) / 100 } : null, dg: bgm.dungeon ? { vol: Math.round(bgm.dungeon.volume * 1000) / 1000, paused: bgm.dungeon.paused, t: Math.round(bgm.dungeon.currentTime * 100) / 100 } : null, badgeHidden: $('bgmBadge') ? $('bgmBadge').classList.contains('hidden') : null, badgeText: $('bgmBadge') ? $('bgmBadge').textContent : '' },
tut: S.tut ? { step: S.tut.step, done: !!S.tut.done, shown: $('tutBadge') ? $('tutBadge').classList.contains('show') : false, text: $('tutBadge') ? $('tutBadge').textContent : '' } : null,
moving: !!S.moving, walkPhase: Math.round((S.walkPhase || 0) * 100) / 100, camOverride: !!S.camOverride, walkIn: S.walkIn ? { active: !!S.walkIn.active, i: S.walkIn.idx, n: S.walkIn.pts.length, steps: S.walkIn.steps } : null, walkCamBlend: Math.round((S.walkCamBlend || 0) * 1000) / 1000, entranceLine: $('entranceLine') ? $('entranceLine').classList.contains('show') : null,
lastParryGrade: S.lastParryGrade || null, parryUsed: !!S.parryUsed, blockedHits: S.blocks, breakHits: S.breakHitsTotal, parryFx: S.parryFx || null
};}window.__GK = { version: 'v8', getState: getDebugState, get PARRY_WINDOW() { return pWin(); }, get PERFECT_WINDOW() { return pPerfect(); }, get LATE_GRACE() { return pLate(); }, get PARRY_CD() { return diff().parryCd; }, get TEMPO() { return TEMPO; }, getDifficulty: () => currentDifficulty, setCamOverride: (o) => { S.camOverride = o || null; }, setPaused: (v) => { S.paused = !!v; }, forceStopPlayer: () => { S.moving = false; }, teleport: (x, z, yaw) => { S.player.x = x; S.player.z = z; if (yaw !== undefined) S.player.yaw = yaw; playerGroup.position.set(x, 0, z); playerGroup.rotation.y = S.player.yaw; }, spawnTut: (kind) => { showTutHint(kind, null); }, hideTut: () => hideTutHint(), setSound: (on) => { if (!!on !== soundOn) toggleSound(); }, setTitleCam: (o) => { S.titleCamOverride = o || null; }, setTitleTime: (v) => { S.titleTime = v; }, getParts: () => playerParts,
  getTitleInfo: () => {
    const A = titleRoot.userData.anim || {};
    const v = new THREE.Vector3(TITLE_PENGUIN.x, 0.9, TITLE_PENGUIN.z).project(camera);
    const vh = new THREE.Vector3(TITLE_PENGUIN.x, 1.62, TITLE_PENGUIN.z).project(camera);
    const vf = new THREE.Vector3(TITLE_PENGUIN.x, 0.02, TITLE_PENGUIN.z + 0.05).project(camera);
    const e = playerParts.eyes && playerParts.eyes[0];
    const f0 = playerParts.feet && playerParts.feet[0];
    const hp = playerParts.headPivot;
    return {
      titleTime: Math.round(S.titleTime * 100) / 100,
      titleRootVisible: titleRoot.visible,
      zone1Visible: zoneRoots[1].visible,
      dynamicVisible: dynamicRoot.visible,
      penguinVisible: playerGroup.visible,
      penguin: { x: Math.round(playerGroup.position.x * 100) / 100, z: Math.round(playerGroup.position.z * 100) / 100, yaw: Math.round(playerGroup.rotation.y * 1000) / 1000 },
      swordVisible: playerParts.sword ? playerParts.sword.visible : null,
      ringVisible: playerParts.ring ? playerParts.ring.visible : null,
      trailVisible: playerParts.trailGroup ? playerParts.trailGroup.visible : null,
      headTilt: hp ? Math.round(hp.rotation.z * 10000) / 10000 : null,
      headYaw: hp ? Math.round(hp.rotation.y * 10000) / 10000 : null,
      eyeScaleY: e ? Math.round(e.scale.y * 10000) / 10000 : null,
      footLift: f0 ? Math.round((f0.position.y - 0.05) * 10000) / 10000 : null,
      breathY: playerParts.peng ? Math.round(playerParts.peng.position.y * 10000) / 10000 : null,
      doorOpen: A.doorL ? Math.round(Math.abs(A.doorL.position.x + 0.8) * 10000) / 10000 : null,
      doorR: A.doorR ? Math.round(A.doorR.position.x * 10000) / 10000 : null,
      sensorOpacity: A.sensorMat ? Math.round(A.sensorMat.opacity * 1000) / 1000 : null,
      poolOpacity: A.poolMat ? Math.round(A.poolMat.opacity * 1000) / 1000 : null,
      lobbyIntensity: A.lobbyLight ? Math.round(A.lobbyLight.intensity * 100) / 100 : null,
      camera: { x: Math.round(camera.position.x * 1000) / 1000, y: Math.round(camera.position.y * 1000) / 1000, z: Math.round(camera.position.z * 1000) / 1000, fov: camera.fov },
      screen: { x: Math.round((v.x * 0.5 + 0.5) * 1000) / 1000, y: Math.round((1 - (v.y * 0.5 + 0.5)) * 1000) / 1000 },
      screenHead: Math.round((1 - (vh.y * 0.5 + 0.5)) * 1000) / 1000,
      screenFeet: Math.round((1 - (vf.y * 0.5 + 0.5)) * 1000) / 1000,
      exit: S.titleExit ? { t: Math.round(S.titleExit.t * 1000) / 1000, swapped: !!S.titleExit.swapped, doorPassed: !!S.titleExit.doorPassed, pz: Math.round(S.titleExit.pz * 100) / 100, steps: S.titleExit.steps, postT: Math.round((S.titleExit.t - S.titleExit.swapT) * 1000) / 1000 } : null,
      entranceLine: $('entranceLine') ? $('entranceLine').classList.contains('show') : null,
    };
  },
  getBossQuiz: () => { const b = S.boss; if (!b || b.kind !== 'finalboss') return null; const qz = b.quiz; return { state: b.state, hp: b.hp, maxHp: b.maxHp, phase: b.phase, quizDone: b.quizDone || 0, thresholds: b.quizThresholds || [], active: !!qz, question: qz ? qz.q.q : null, options: qz ? qz.q.options : null, correct: qz ? qz.correct : null, tiles: qz ? qz.tiles.map((t) => ({ x: t.x, z: t.z, color: t.color })) : null, deadlineIn: qz ? Math.round((qz.deadline - S.time) * 1000) / 1000 : null, standing: qz ? qz.standing : null, lastQuiz: b.lastQuiz || null }; },
  getWalkIn: () => S.walkIn ? { active: !!S.walkIn.active, i: S.walkIn.idx, n: S.walkIn.pts.length, steps: S.walkIn.steps, camBlend: Math.round((S.walkCamBlend || 0) * 1000) / 1000, player: { x: Math.round(S.player.x * 100) / 100, z: Math.round(S.player.z * 100) / 100 }, pts: S.walkIn.pts.map((p) => ({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 })) } : null,
  getBgmTracks: () => ({ active: bgm.active, zone1: bgm.zone1 ? { vol: Math.round(bgm.zone1.volume * 1000) / 1000, paused: bgm.zone1.paused, t: Math.round(bgm.zone1.currentTime * 100) / 100, dur: Math.round((bgm.zone1.duration || 0) * 100) / 100 } : null, dungeon: bgm.dungeon ? { vol: Math.round(bgm.dungeon.volume * 1000) / 1000, paused: bgm.dungeon.paused, t: Math.round(bgm.dungeon.currentTime * 100) / 100, dur: Math.round((bgm.dungeon.duration || 0) * 100) / 100 } : null }),
  getQuizDom: () => { const el = $('bossQuiz'); return el ? { show: el.classList.contains('show'), text: el.innerText } : null; },
  setEntranceFreeze: (v) => { S.entranceFreeze = !!v; },
  setWalkFreeze: (v) => { S.walkFreeze = !!v; },
  playSfx: (name) => { sfx(name); },
  debugZone: (n) => { if (S.modal) closeModal(); hideBossBrief(); if (n === 2) startZone2(false); else if (n === 3) startZone3(false); else startZone1(false); },
  debugFinalBoss: () => { if (S.zone !== 3) return false; if (S.modal) closeModal(); S.puzzle = null; S.phase = 'zone3_preready'; startFinalBoss(); return true; },
  getCamera: () => ({ x: Math.round(camera.position.x * 1000) / 1000, y: Math.round(camera.position.y * 1000) / 1000, z: Math.round(camera.position.z * 1000) / 1000, fov: camera.fov, lx: Math.round(camLook.x * 1000) / 1000, ly: Math.round(camLook.y * 1000) / 1000, lz: Math.round(camLook.z * 1000) / 1000 })
};function init() {if (LOW_GPU) scene.traverse((o) => { if (o.isPointLight) o.visible = false; });S.maxHp = diff().maxHp; S.hp = S.maxHp;refreshKeyPresetUI(); updateSoundUI(); applyTouchUI(); refreshDifficultyUI(); updateHearts(false); updateBestOnTitle();UI.stepsStrip.classList.remove('show'); hideBossBar(); hideBossBrief();setZoneVisibility(0); dynamicRoot.visible = false; fxRoot.visible = false; applyZoneAtmosphere(0, true);document.body.classList.remove('channeling');canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glLost = true; try { showToast('그래픽이 잠시 멈췄습니다 — 자동으로 복구됩니다', '', 3000); } catch (err) {} });
canvas.addEventListener('webglcontextrestored', () => { glLost = false; try { showToast('그래픽이 복구되었습니다', '', 2200); } catch (err) {} });
bindInput(); bindJoystick(); bindTouchButtons(); bindUIButtons();S.phase = 'title'; S.mode = 'title';tryStartTitleBgm();lastTs = performance.now();S.ready = true;requestAnimationFrame(frame);}if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();})();
