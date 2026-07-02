import * as THREE from './three.module.min.js';

/* ============================================================
   Rainbow Pet Clinic — a mystical animal doctor game for kids
   ============================================================ */

// ---------- Localization (auto-detects German, falls back to English) ----------
const DE = (navigator.language || 'en').toLowerCase().startsWith('de');

const L = DE ? {
  welcome: 'Willkommen in der Regenbogen-Tierklinik! Du bist heute die Tierärztin!',
  animals: { unicorn: 'das Einhorn', mermaid: 'die Meerjungfrau', pegasus: 'der Pegasus', horse: 'das Pferdchen', dolphin: 'der Regenbogen-Delfin' },
  arrive: (name) => `Hallo! Hier kommt ${name}!`,
  problems: {
    boo_boo: { say: 'Aua! Mein Bein hat ein Wehwehchen. Findest du das Pflaster?', hint: 'Pflaster' },
    tummy:   { say: 'Ohh, mein Bauch tut weh. Gibst du mir den Zaubertrank?', hint: 'Zaubertrank' },
    fever:   { say: 'Puh, mir ist so heiß! Ich habe Fieber. Hilfst du mir mit dem Kühlpack?', hint: 'Kühlpack' },
    sad:     { say: 'Ich habe mein Funkeln verloren und bin traurig. Zauberst du mit dem Zauberstab?', hint: 'Zauberstab' },
    dirty:   { say: 'Ich bin ganz schmutzig und es juckt! Wäschst du mich mit der Zauberseife?', hint: 'Seife' },
    hungry:  { say: 'Mein Bauch knurrt! Ich habe großen Hunger. Gibst du mir den Apfel?', hint: 'Apfel' },
  },
  praise: ['Juhu! Alles wieder gut! Danke, Frau Doktor!', 'Super gemacht! Ich fühle mich viel besser!', 'Toll! Du bist die beste Tierärztin der Welt!', 'Hurra! Jetzt kann ich wieder spielen! Danke!'],
  wrong: ['Hmm, das ist es nicht. Probier etwas anderes!', 'Das kitzelt! Aber es hilft nicht. Versuch es nochmal!', 'Fast! Schau nochmal in deine Doktortasche!'],
  next: 'Der nächste Patient wartet schon!',
} : {
  welcome: 'Welcome to the Rainbow Pet Clinic! You are the animal doctor today!',
  animals: { unicorn: 'the unicorn', mermaid: 'the mermaid', pegasus: 'the pegasus', horse: 'the little horse', dolphin: 'the rainbow dolphin' },
  arrive: (name) => `Hello! Here comes ${name}!`,
  problems: {
    boo_boo: { say: 'Ouch! I have a boo-boo on my leg. Can you find the bandage?', hint: 'bandage' },
    tummy:   { say: 'Ohh, my tummy hurts. Can you give me the magic potion?', hint: 'potion' },
    fever:   { say: 'Phew, I feel so hot! I have a fever. Can you help me with the ice pack?', hint: 'ice pack' },
    sad:     { say: 'I lost my sparkle and I feel sad. Can you wave the magic wand?', hint: 'magic wand' },
    dirty:   { say: 'I am all muddy and itchy! Can you wash me with the bubbly soap?', hint: 'soap' },
    hungry:  { say: 'My tummy is rumbling! I am so hungry. Can you give me the apple?', hint: 'apple' },
  },
  praise: ['Yay! All better! Thank you, doctor!', 'Great job! I feel so much better!', 'Wonderful! You are the best animal doctor ever!', 'Hooray! Now I can play again! Thank you!'],
  wrong: ['Hmm, that is not it. Try something else!', 'That tickles! But it does not help. Try again!', 'Almost! Look in your doctor bag again!'],
  next: 'The next patient is already waiting!',
};

// ---------- Problems & tools ----------
const PROBLEMS = [
  { id: 'boo_boo', tool: 'bandage', emoji: '🤕' },
  { id: 'tummy',   tool: 'potion',  emoji: '🤢' },
  { id: 'fever',   tool: 'ice',     emoji: '🥵' },
  { id: 'sad',     tool: 'wand',    emoji: '😢' },
  { id: 'dirty',   tool: 'soap',    emoji: '🫧' },
  { id: 'hungry',  tool: 'apple',   emoji: '🍽️' },
];
const TOOLS = [
  { id: 'bandage', emoji: '🩹' },
  { id: 'potion',  emoji: '🧪' },
  { id: 'ice',     emoji: '🧊' },
  { id: 'wand',    emoji: '🪄' },
  { id: 'soap',    emoji: '🧼' },
  { id: 'apple',   emoji: '🍎' },
];
const ANIMALS = ['unicorn', 'mermaid', 'pegasus', 'horse', 'dolphin'];

// ---------- Text to speech ----------
const tts = {
  voice: null,
  pick() {
    const wanted = DE ? 'de' : 'en';
    const voices = speechSynthesis.getVoices();
    this.voice =
      voices.find(v => v.lang.toLowerCase().startsWith(wanted) && /female|anna|samantha|kind|child/i.test(v.name)) ||
      voices.find(v => v.lang.toLowerCase().startsWith(wanted)) || null;
  },
  say(text) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (!this.voice) this.pick();
      if (this.voice) u.voice = this.voice;
      u.lang = DE ? 'de-DE' : 'en-US';
      u.rate = 0.92;
      u.pitch = 1.25;
      speechSynthesis.speak(u);
    } catch (e) { /* TTS not available — game still playable */ }
  },
};
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => tts.pick();

// ---------- Sound: soothing procedural music + gentle effects ----------
const sound = {
  ctx: null, master: null, musicGain: null, musicOn: true, timer: null, step: 0,
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startMusic();
  },
  note(freq, t0, dur, gainVal, dest, type = 'sine') {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.5, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.1);
  },
  // Gentle lullaby: slow pad chords + sparse pentatonic bells
  startMusic() {
    const chords = [
      [261.63, 329.63, 392.0],   // C
      [220.0, 261.63, 329.63],   // Am
      [174.61, 220.0, 261.63],   // F
      [196.0, 246.94, 293.66],   // G
    ];
    const penta = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const bar = 3.2;
    const tick = () => {
      if (!this.musicOn) return;
      const t0 = this.ctx.currentTime + 0.05;
      const chord = chords[this.step % chords.length];
      chord.forEach((f, i) => {
        this.note(f, t0, bar + 0.8, 0.05, this.musicGain, 'sine');
        this.note(f * 2, t0, bar + 0.8, 0.012, this.musicGain, 'triangle');
      });
      // two random soft bells per bar
      for (let i = 0; i < 2; i++) {
        const bt = t0 + 0.4 + Math.random() * (bar - 1.2);
        const f = penta[Math.floor(Math.random() * penta.length)];
        this.note(f, bt, 1.6, 0.035, this.musicGain, 'sine');
        this.note(f * 1.002, bt, 1.6, 0.02, this.musicGain, 'sine');
      }
      this.step++;
      this.timer = setTimeout(tick, bar * 1000);
    };
    tick();
  },
  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicOn) this.startMusic();
    else clearTimeout(this.timer);
    return this.musicOn;
  },
  chime() { // happy ascending sparkle
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.note(f, t0 + i * 0.11, 0.9, 0.12, this.master, 'sine');
    });
  },
  ohno() { // very gentle "not quite" — two soft descending tones
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    this.note(392, t0, 0.4, 0.08, this.master, 'sine');
    this.note(329.63, t0 + 0.22, 0.55, 0.08, this.master, 'sine');
  },
  pop() {
    if (!this.ctx) return;
    this.note(880, this.ctx.currentTime, 0.15, 0.08, this.master, 'triangle');
  },
};

// ---------- Three.js scene ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();

// Sky: soft rainbow gradient dome
function makeGradientTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#8ec5fc');
  grad.addColorStop(0.35, '#e0c3fc');
  grad.addColorStop(0.6, '#ffd6e8');
  grad.addColorStop(0.85, '#fff6c9');
  grad.addColorStop(1.0, '#d3ffe8');
  g.fillStyle = grad; g.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
scene.background = makeGradientTexture();

const camera = new THREE.PerspectiveCamera(42, 2, 0.1, 100);
camera.position.set(0, 2.6, 9.5);
camera.lookAt(0, 1.3, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.4));
scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x9ed49a, 0.6));
const sun = new THREE.DirectionalLight(0xfff2d8, 1.5);
sun.position.set(5, 9, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -4;
sun.shadow.camera.near = 2; sun.shadow.camera.far = 30;
sun.shadow.bias = -0.0005;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd8e8ff, 0.45);
fill.position.set(-5, 3, 4);
scene.add(fill);

// Floor: big pastel disc
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(30, 48),
  new THREE.MeshStandardMaterial({ color: 0xa8dcb2, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Soft rug under the patient
const rug = new THREE.Mesh(
  new THREE.CircleGeometry(3.2, 48),
  new THREE.MeshStandardMaterial({ color: 0xffd6ec, roughness: 1 })
);
rug.rotation.x = -Math.PI / 2;
rug.position.y = 0.01;
rug.receiveShadow = true;
scene.add(rug);

// Rainbow arc in the background (half torus per color band)
const RAINBOW = [0xff5e7e, 0xffa14e, 0xffe14e, 0x6ee86e, 0x5ec9ff, 0xb08aff];
const rainbow = new THREE.Group();
RAINBOW.forEach((col, i) => {
  const t = new THREE.Mesh(
    new THREE.TorusGeometry(7.5 - i * 0.36, 0.18, 12, 60, Math.PI),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })
  );
  rainbow.add(t);
});
rainbow.position.set(0, 0, -9);
scene.add(rainbow);

// Fluffy drifting clouds
function makeCloud() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 16, 12), mat);
    s.position.set(i * 0.7 - 1, Math.random() * 0.25, Math.random() * 0.3);
    g.add(s);
  }
  return g;
}
const clouds = [];
for (let i = 0; i < 5; i++) {
  const c = makeCloud();
  c.position.set(-12 + i * 6, 4.5 + Math.random() * 2.5, -7 - Math.random() * 3);
  c.userData.speed = 0.15 + Math.random() * 0.2;
  scene.add(c); clouds.push(c);
}

// Little flowers scattered in the grass
const FLOWER_COLORS = [0xff8fb3, 0xffc46e, 0xb79bff, 0x7fd8ff, 0xfff29e];
for (let i = 0; i < 16; i++) {
  const f = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x5aa860, roughness: 1 }));
  stem.position.y = 0.15;
  f.add(stem);
  const petalMat = new THREE.MeshStandardMaterial({ color: FLOWER_COLORS[i % FLOWER_COLORS.length], roughness: 0.9 });
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), petalMat);
    petal.scale.set(1, 0.45, 1);
    petal.position.set(Math.cos(a) * 0.07, 0.31, Math.sin(a) * 0.07);
    f.add(petal);
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffe14e, roughness: 0.8 }));
  heart.position.y = 0.32;
  f.add(heart);
  // keep the stage clear: only place flowers away from the rug
  let x = 0, z = 0;
  do {
    x = (Math.random() - 0.5) * 22;
    z = -6 + Math.random() * 10;
  } while (Math.hypot(x, z) < 3.8);
  f.position.set(x, 0, z);
  f.traverse(m => { if (m.isMesh) m.castShadow = true; });
  scene.add(f);
}

// Emoji sprite helper (for the floating problem icon and decorations)
function emojiSprite(emoji, size = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.font = '100px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 64, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(size, size, 1);
  return sp;
}

// Sparkle particle system (used for ambient magic + heal bursts)
const sparkleCount = 240;
const sparkleGeo = new THREE.BufferGeometry();
const sparklePos = new Float32Array(sparkleCount * 3);
const sparkleVel = [];
const sparkleCol = new Float32Array(sparkleCount * 3);
for (let i = 0; i < sparkleCount; i++) {
  sparklePos[i * 3] = (Math.random() - 0.5) * 20;
  sparklePos[i * 3 + 1] = Math.random() * 8;
  sparklePos[i * 3 + 2] = -2 - Math.random() * 8;
  sparkleVel.push({ burst: false, vx: 0, vy: 0, vz: 0, life: 0 });
  const col = new THREE.Color(RAINBOW[i % RAINBOW.length]);
  sparkleCol[i * 3] = col.r; sparkleCol[i * 3 + 1] = col.g; sparkleCol[i * 3 + 2] = col.b;
}
sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
sparkleGeo.setAttribute('color', new THREE.BufferAttribute(sparkleCol, 3));
const sparkles = new THREE.Points(sparkleGeo, new THREE.PointsMaterial({
  size: 0.14, vertexColors: true, transparent: true, opacity: 0.9,
  blending: THREE.AdditiveBlending, depthWrite: false,
}));
scene.add(sparkles);

function burstSparkles(center) {
  for (let i = 0; i < sparkleCount; i++) {
    if (i % 2 === 0) continue; // keep half as ambient
    sparklePos[i * 3] = center.x;
    sparklePos[i * 3 + 1] = center.y;
    sparklePos[i * 3 + 2] = center.z;
    const v = sparkleVel[i];
    v.burst = true;
    const a = Math.random() * Math.PI * 2;
    const s = 1.5 + Math.random() * 3;
    v.vx = Math.cos(a) * s;
    v.vy = 2 + Math.random() * 3.5;
    v.vz = Math.sin(a) * s * 0.5;
    v.life = 1.4 + Math.random() * 0.8;
  }
}

/* ============================================================
   Procedural animals — built from smoothly overlapping volumes
   so silhouettes read as one connected body.
   All animals face +x; the group origin sits on the ground.
   ============================================================ */

const MAT = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });

function orb(g, mat, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(10, seg - 6)), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  g.add(m);
  return m;
}

// A smooth tapered chain of tightly overlapping spheres along a curve
function chain(g, mat, points, rStart, rEnd, count = 12, squashZ = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const grp = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const p = curve.getPoint(t);
    const r = rStart + (rEnd - rStart) * t;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), Array.isArray(mat) ? mat[i % mat.length] : mat);
    m.position.copy(p);
    m.scale.z = squashZ;
    grp.add(m);
  }
  g.add(grp);
  return grp;
}

function addEyes(head, x, y, z, scale = 1) {
  [-z, z].forEach(zz => {
    const eye = orb(head, MAT(0x241c26, { roughness: 0.25 }), 0.085 * scale, x, y, zz, 1, 1.2, 0.75, 14);
    eye.renderOrder = 1;
    orb(head, MAT(0xffffff, { roughness: 0.15 }), 0.028 * scale, x + 0.03, y + 0.045, zz + (zz > 0 ? 0.045 : -0.045), 1, 1, 1, 8);
  });
}

function buildHorseLike({ coat, maneColors, muzzleColor, hoofColor, horn = false, wings = false }) {
  const g = new THREE.Group();
  const coatMat = MAT(coat);

  // --- body: chest + barrel + hindquarters blended into one volume ---
  orb(g, coatMat, 0.52, 0, 1.15, 0, 1.55, 1.0, 0.95);        // barrel
  orb(g, coatMat, 0.55, 0.6, 1.2, 0, 0.95, 1.0, 0.85);       // chest
  orb(g, coatMat, 0.57, -0.66, 1.22, 0, 1.0, 1.05, 0.9);     // hindquarters
  orb(g, coatMat, 0.42, 0.55, 1.5, 0, 1.0, 0.8, 0.8);        // withers/shoulder

  // --- neck: thick at the chest, tapering up to the head ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.4, 1.0, 16), coatMat);
  neck.position.set(0.92, 1.85, 0);
  neck.rotation.z = -0.45;
  g.add(neck);
  orb(g, coatMat, 0.24, 1.1, 2.12, 0); // blend into the skull

  // --- head: long skull + tapered muzzle, nose tilted down ---
  const head = new THREE.Group();
  head.position.set(1.22, 2.28, 0);
  head.rotation.z = -0.3;
  g.userData.headBase = -0.3;
  orb(head, coatMat, 0.3, 0, 0, 0, 1.15, 0.95, 0.85);                 // skull
  orb(head, coatMat, 0.2, -0.05, 0.16, 0, 1.0, 0.85, 0.8);            // brow
  orb(head, coatMat, 0.19, 0.33, -0.14, 0, 1.55, 0.75, 0.72);         // muzzle
  orb(head, MAT(muzzleColor), 0.15, 0.5, -0.19, 0, 1.05, 0.72, 0.68); // soft nose band
  orb(head, MAT(0x3a2c28), 0.032, 0.62, -0.13, 0.09, 1, 1.3, 1, 8);   // nostrils
  orb(head, MAT(0x3a2c28), 0.032, 0.62, -0.13, -0.09, 1, 1.3, 1, 8);
  addEyes(head, 0.06, 0.1, 0.235);
  // ears with pink inner
  [0.13, -0.13].forEach(z => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 10), coatMat);
    ear.position.set(-0.18, 0.36, z);
    ear.rotation.x = z > 0 ? 0.22 : -0.22;
    ear.rotation.z = 0.12;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.17, 8), MAT(0xf0bcc8));
    inner.position.set(-0.16, 0.34, z * 1.05);
    inner.rotation.copy(ear.rotation);
    head.add(inner);
  });
  // forelock between the ears
  const maneMat = maneColors.map(c => MAT(c));
  orb(head, maneMat[0], 0.11, -0.04, 0.34, 0);
  orb(head, maneMat[1 % maneMat.length], 0.09, 0.07, 0.32, 0.05);
  orb(head, maneMat[2 % maneMat.length], 0.09, 0.05, 0.31, -0.06);
  if (horn) {
    const hornGrp = new THREE.Group();
    hornGrp.position.set(0.02, 0.38, 0);
    hornGrp.rotation.z = 0.22;
    const goldMat = MAT(0xffd76e, { roughness: 0.3, metalness: 0.55, emissive: 0x8a6a00, emissiveIntensity: 0.35 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.56, 12), goldMat);
    cone.position.y = 0.28;
    hornGrp.add(cone);
    // spiral ridges
    [[0.05, 0.1], [0.038, 0.24], [0.026, 0.38]].forEach(([r, y]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 18), goldMat);
      ring.position.y = y;
      ring.rotation.x = Math.PI / 2;
      hornGrp.add(ring);
    });
    head.add(hornGrp);
    g.userData.horn = cone;
  }
  g.add(head);
  g.userData.head = head;

  // --- mane: a tight smooth crest running down the neck ---
  chain(g, maneMat,
    [[1.12, 2.55, 0], [0.95, 2.35, 0], [0.72, 2.0, 0], [0.5, 1.72, 0], [0.38, 1.55, 0]],
    0.11, 0.15, 12, 0.75);

  // --- tail: draping curve ---
  g.userData.tail = chain(g, maneMat,
    [[-0.98, 1.42, 0], [-1.18, 1.18, 0], [-1.32, 0.85, 0], [-1.4, 0.5, 0]],
    0.14, 0.07, 12);

  // --- legs: thigh + shin + hoof, front under chest, hind under rump ---
  const hoofMat = MAT(hoofColor, { roughness: 0.5 });
  g.userData.legs = [];
  [[0.52, 0.3, 0], [0.52, -0.3, Math.PI], [-0.62, 0.3, Math.PI], [-0.62, -0.3, 0]].forEach(([x, z, phase]) => {
    const leg = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.55, 12), coatMat);
    thigh.position.y = -0.28;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.5, 10), coatMat);
    shin.position.y = -0.73;
    leg.add(shin);
    orb(leg, coatMat, 0.09, 0, -0.52, 0); // knee blend
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.13, 12), hoofMat);
    hoof.position.y = -0.955;
    leg.add(hoof);
    leg.position.set(x, 1.02, z);
    leg.userData.phase = phase;
    g.add(leg);
    g.userData.legs.push(leg);
  });

  // --- pegasus wings: feathers fanning from the shoulder ---
  if (wings) {
    g.userData.wings = [];
    [1, -1].forEach(side => {
      const wing = new THREE.Group();
      orb(wing, MAT(0xffffff, { roughness: 0.6 }), 0.22, 0, 0.02, 0, 1.1, 0.5, 0.65); // shoulder cover
      const lengths = [1.05, 0.95, 0.82, 0.66, 0.5];
      const angles = [0.08, 0.26, 0.45, 0.64, 0.82];
      lengths.forEach((len, i) => {
        const feather = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, len, 6, 10),
          MAT(i % 2 ? 0xf2eefb : 0xffffff, { roughness: 0.6 }));
        const a = angles[i];
        feather.rotation.z = a - Math.PI / 2;
        feather.position.set(Math.cos(a) * (len / 2 + 0.12), Math.sin(a) * (len / 2 + 0.12), i * 0.018);
        feather.scale.z = 0.45;
        wing.add(feather);
      });
      wing.position.set(0.15, 1.66, side * 0.4);
      wing.rotation.y = side > 0 ? -0.95 : 0.95 + Math.PI; // swept back so both wings read from the front
      g.add(wing);
      g.userData.wings.push({ mesh: wing, side });
    });
  }

  g.rotation.y = -0.22; // gentle 3/4 view toward the camera
  g.userData.baseYaw = -0.22;
  return g;
}

function buildMermaid() {
  const g = new THREE.Group();
  const skinMat = MAT(0xffd9b8, { roughness: 0.65 });
  const hairMat = MAT(0xff7eb6, { roughness: 0.75 });
  const tailMat = MAT(0x39d0c3, { roughness: 0.4, metalness: 0.3 });
  const finMat = MAT(0x6ee8dc, { roughness: 0.4, transparent: true, opacity: 0.92 });

  // water puddle she sits in
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32),
    MAT(0x7fd8ff, { roughness: 0.3, transparent: true, opacity: 0.8 }));
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.02;
  g.add(puddle);

  // --- tail: one smooth tapering curve resting on the ground ---
  chain(g, tailMat,
    [[0, 0.6, 0], [0.55, 0.32, 0], [1.05, 0.22, 0], [1.42, 0.4, 0]],
    0.33, 0.11, 26, 0.9);
  // flukes at the tail tip
  const flukes = new THREE.Group();
  [1, -1].forEach(side => {
    const fin = orb(flukes, finMat, 0.3, 0.18, 0.22, side * 0.08, 1.15, 0.45, 0.16);
    fin.rotation.z = 0.75;
    fin.rotation.y = side * 0.45;
  });
  flukes.position.set(1.42, 0.42, 0);
  g.add(flukes);
  g.userData.tail = flukes;

  // --- hips + torso with a waist ---
  orb(g, tailMat, 0.37, 0, 0.62, 0, 1.0, 0.85, 0.95);            // hips
  orb(g, tailMat, 0.29, 0, 0.92, 0, 1.0, 0.65, 0.95);            // waist band
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 8, 16), skinMat);
  torso.position.set(0, 1.22, 0);
  g.add(torso);
  // seashell top
  orb(g, MAT(0xb28ce8, { roughness: 0.5 }), 0.145, 0.12, 1.38, 0.13, 1, 0.85, 0.9);
  orb(g, MAT(0xb28ce8, { roughness: 0.5 }), 0.145, 0.12, 1.38, -0.13, 1, 0.85, 0.9);

  // --- arms resting gently at her sides ---
  [1, -1].forEach(side => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 6, 10), skinMat);
    upper.position.set(0.02, 1.28, side * 0.33);
    upper.rotation.x = side * 0.35;
    upper.rotation.z = 0.15;
    g.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 10), skinMat);
    fore.position.set(0.14, 0.98, side * 0.42);
    fore.rotation.x = side * 0.5;
    fore.rotation.z = -0.7;
    g.add(fore);
    orb(g, skinMat, 0.062, 0.24, 0.9, side * 0.45); // hand
  });

  // --- head + flowing hair ---
  const head = new THREE.Group();
  head.position.set(0.02, 1.85, 0);
  g.userData.headBase = 0;
  orb(head, skinMat, 0.27, 0, 0, 0, 1, 1.05, 0.95);                       // face
  orb(head, hairMat, 0.3, -0.09, 0.09, 0);                                // hair cap
  orb(head, hairMat, 0.12, 0.15, 0.24, 0.1);                              // bangs
  orb(head, hairMat, 0.12, 0.18, 0.22, -0.08);
  orb(head, hairMat, 0.1, 0.22, 0.18, 0.02);
  orb(head, hairMat, 0.14, -0.02, 0.32, 0);                               // top
  // long strands flowing down her back
  [1, -1].forEach(side => {
    chain(head, hairMat,
      [[-0.12, 0.12, side * 0.17], [-0.24, -0.25, side * 0.24], [-0.3, -0.62, side * 0.27], [-0.28, -0.95, side * 0.22]],
      0.11, 0.05, 10);
  });
  addEyes(head, 0.2, 0.03, 0.1, 0.85);
  // smile + blush
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.013, 8, 14, Math.PI), MAT(0xd66a8a));
  smile.position.set(0.24, -0.08, 0);
  smile.rotation.y = Math.PI / 2;
  smile.rotation.z = Math.PI;
  head.add(smile);
  orb(head, MAT(0xffb3c1, { roughness: 1 }), 0.04, 0.2, -0.05, 0.17, 1, 0.7, 0.6, 8);
  orb(head, MAT(0xffb3c1, { roughness: 1 }), 0.04, 0.2, -0.05, -0.17, 1, 0.7, 0.6, 8);
  g.add(head);
  g.userData.head = head;

  // little starfish in her hair
  const star = emojiSprite('⭐', 0.35);
  star.position.set(0.05, 2.18, 0.18);
  g.add(star);

  g.rotation.y = -0.5; // face the camera a little
  g.userData.baseYaw = -0.5;
  return g;
}

function buildDolphin() {
  const g = new THREE.Group();

  // pastel rainbow ramp along the body (+x nose … -x tail)
  const rampColor = (x) => {
    const t = THREE.MathUtils.clamp((x + 1.4) / 2.8, 0, 1);
    const c = new THREE.Color();
    c.setHSL(0.95 - 0.8 * t, 0.55, 0.68);
    return c;
  };
  const rampMat = (x, opts = {}) => MAT(rampColor(x), { roughness: 0.4, metalness: 0.05, ...opts });

  // --- main body with smooth vertex-color gradient ---
  const bodyGeo = new THREE.SphereGeometry(0.55, 32, 20);
  bodyGeo.scale(1.55, 0.95, 0.82);
  const pos = bodyGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = rampColor(pos.getX(i) + 0.15);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 }));
  body.position.set(0.15, 0.78, 0);
  g.add(body);

  // --- tail stock tapering smoothly into the flukes ---
  const stockMats = [];
  for (let i = 0; i < 10; i++) stockMats.push(rampMat(-0.6 - (i / 9) * 0.65));
  chain(g, stockMats,
    [[-0.55, 0.8, 0], [-0.85, 0.86, 0], [-1.08, 0.92, 0], [-1.25, 0.98, 0]],
    0.34, 0.13, 10, 0.8);
  const flukes = new THREE.Group();
  [1, -1].forEach(side => {
    const fl = orb(flukes, rampMat(-1.35, { roughness: 0.35 }), 0.28, 0.12, 0.08, side * 0.18, 1.1, 0.35, 0.16);
    fl.rotation.y = side * 0.55;
    fl.rotation.z = 0.15;
  });
  flukes.position.set(-1.38, 1.0, 0);
  g.add(flukes);
  g.userData.tail = flukes;

  // --- melon + smiling rostrum ---
  orb(g, rampMat(0.72), 0.36, 0.72, 0.85, 0, 1.05, 0.88, 0.82);
  orb(g, rampMat(1.12), 0.15, 1.12, 0.7, 0, 1.6, 0.62, 0.7); // rostrum
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 20, Math.PI * 1.15), MAT(0x8a5c86));
  smile.position.set(1.02, 0.68, 0);
  smile.rotation.x = Math.PI / 2;
  smile.rotation.z = -0.2;
  g.add(smile);
  orb(g, MAT(0x574560), 0.028, 0.55, 1.16, 0, 1, 0.6, 1.4, 8); // blowhole

  // --- fins ---
  const dorsal = orb(g, rampMat(-0.1, { roughness: 0.35 }), 0.24, -0.08, 1.32, 0, 0.9, 1.1, 0.22);
  dorsal.rotation.z = 0.5;
  [1, -1].forEach(side => {
    const fin = orb(g, rampMat(0.42, { roughness: 0.35 }), 0.2, 0.42, 0.52, side * 0.42, 1.35, 0.35, 0.5);
    fin.rotation.y = side * -0.5;
    fin.rotation.z = -0.45;
  });

  // --- friendly face ---
  const head = new THREE.Group();
  head.position.set(0.88, 0.84, 0);
  g.userData.headBase = 0;
  addEyes(head, 0.05, 0.05, 0.26, 0.9);
  g.add(head);
  g.userData.head = head;

  // splashy water disc
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32),
    MAT(0x7fd8ff, { roughness: 0.3, transparent: true, opacity: 0.8 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.02;
  g.add(water);
  g.userData.swims = true;

  g.rotation.y = -0.18;
  g.userData.baseYaw = -0.18;
  return g;
}

const PASTEL_MANE = RAINBOW.map(c => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.25).getHex());

function buildAnimal(kind) {
  let g;
  switch (kind) {
    case 'unicorn':
      g = buildHorseLike({ coat: 0xfdf8ff, maneColors: PASTEL_MANE, muzzleColor: 0xffd9e8, hoofColor: 0xcabcd6, horn: true });
      break;
    case 'pegasus':
      g = buildHorseLike({ coat: 0xfaf5ec, maneColors: [0xf3e6c8, 0xead9b2, 0xdfcb9e], muzzleColor: 0xe8cdb4, hoofColor: 0xb8a888, wings: true });
      break;
    case 'horse':
      g = buildHorseLike({ coat: 0xa0663a, maneColors: [0x5b3a24, 0x6b452c, 0x4a2f1d], muzzleColor: 0xd9b48f, hoofColor: 0x4a3c33 });
      break;
    case 'mermaid': g = buildMermaid(); break;
    case 'dolphin': g = buildDolphin(); break;
  }
  g.userData.kind = kind;
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// ---------- Game state ----------
const state = {
  started: false,
  animal: null,
  problem: null,
  problemSprite: null,
  healed: false,
  hearts: 0,
  entering: 0,      // entrance animation progress
  happyJump: 0,
  lastSaid: '',
  queue: [],
};

const bubble = document.getElementById('bubble');
const bubbleText = document.getElementById('bubble-text');
const heartsEl = document.getElementById('hearts');
const nextBtn = document.getElementById('next-btn');
const celebrateEl = document.getElementById('celebrate');

function say(text) {
  state.lastSaid = text;
  bubbleText.textContent = text;
  bubble.style.display = 'flex';
  tts.say(text);
}

function nextAnimalKind() {
  if (state.queue.length === 0) state.queue = [...ANIMALS].sort(() => Math.random() - 0.5);
  return state.queue.pop();
}

function spawnPatient() {
  if (state.animal) scene.remove(state.animal);
  celebrateEl.classList.remove('show');
  nextBtn.style.display = 'none';
  state.healed = false;

  const kind = nextAnimalKind();
  const animal = buildAnimal(kind);
  animal.position.x = -14; // slides in from the left
  scene.add(animal);
  state.animal = animal;
  state.entering = 1;

  // pick a problem (mermaid & dolphin never get "leg" boo-boo — no legs!)
  let pool = PROBLEMS;
  if (kind === 'mermaid' || kind === 'dolphin') pool = PROBLEMS.filter(p => p.id !== 'boo_boo');
  state.problem = pool[Math.floor(Math.random() * pool.length)];

  // floating problem icon above the animal
  if (state.problemSprite) animal.remove(state.problemSprite);
  const sprite = emojiSprite(state.problem.emoji, 1.1);
  sprite.position.set(0, 3.2, 0);
  animal.add(sprite);
  state.problemSprite = sprite;

  const name = L.animals[kind];
  setTimeout(() => {
    say(`${L.arrive(name)} ${L.problems[state.problem.id].say}`);
  }, 900);
}

function heal() {
  state.healed = true;
  state.hearts++;
  heartsEl.textContent = `💜 ${state.hearts}`;
  if (state.problemSprite) {
    state.animal.remove(state.problemSprite);
    state.problemSprite = null;
  }
  sound.chime();
  burstSparkles(new THREE.Vector3(state.animal.position.x, 1.8, state.animal.position.z));
  state.happyJump = 1;
  celebrateEl.textContent = ['🌟', '🌈', '💖', '🎉'][state.hearts % 4];
  celebrateEl.classList.add('show');
  say(L.praise[Math.floor(Math.random() * L.praise.length)]);
  setTimeout(() => { nextBtn.style.display = 'flex'; }, 1800);
  // auto-advance for kids who don't find the button
  clearTimeout(state.autoNext);
  state.autoNext = setTimeout(() => { if (state.healed) spawnPatient(); }, 9000);
}

function wrongTool() {
  sound.ohno();
  say(L.wrong[Math.floor(Math.random() * L.wrong.length)]);
  // gentle head shake
  state.shake = 1;
}

// ---------- Tool tray + drag & drop (pointer events: mouse + touch) ----------
const tray = document.getElementById('tray');
const ghost = document.getElementById('drag-ghost');
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let dragging = null;

TOOLS.forEach(tool => {
  const btn = document.createElement('div');
  btn.className = 'tool';
  btn.textContent = tool.emoji;
  btn.dataset.tool = tool.id;
  tray.appendChild(btn);

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragging = { tool, el: btn };
    btn.classList.add('dragging');
    ghost.textContent = tool.emoji;
    ghost.style.display = 'flex';
    moveGhost(e.clientX, e.clientY);
    sound.pop();
  });
});

function moveGhost(x, y) {
  ghost.style.left = x + 'px';
  ghost.style.top = y + 'px';
}

window.addEventListener('pointermove', (e) => {
  if (dragging) moveGhost(e.clientX, e.clientY);
});

window.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  const { tool, el } = dragging;
  dragging = null;
  el.classList.remove('dragging');
  ghost.style.display = 'none';
  if (!state.animal || state.healed) return;

  // did we drop it on the animal? (raycast against all its meshes)
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(state.animal, true);

  // be generous with little fingers: also accept drops near the middle of the screen
  const nearCenter = Math.abs(pointerNDC.x) < 0.42 && Math.abs(pointerNDC.y) < 0.55;
  if (hits.length > 0 || nearCenter) {
    if (tool.id === state.problem.tool) heal();
    else { wrongTool(); el.classList.add('wiggle'); setTimeout(() => el.classList.remove('wiggle'), 600); }
  }
});
window.addEventListener('pointercancel', () => {
  if (dragging) {
    dragging.el.classList.remove('dragging');
    dragging = null;
    ghost.style.display = 'none';
  }
});

// ---------- UI buttons ----------
document.getElementById('speak-btn').addEventListener('click', () => {
  if (state.lastSaid) tts.say(state.lastSaid);
});
bubble.addEventListener('click', () => { if (state.lastSaid) tts.say(state.lastSaid); });
document.getElementById('music-btn').addEventListener('click', (e) => {
  const on = sound.toggleMusic();
  e.currentTarget.classList.toggle('off', !on);
});
nextBtn.addEventListener('click', () => { clearTimeout(state.autoNext); spawnPatient(); });

function startGame() {
  document.getElementById('start-overlay').style.display = 'none';
  try { sound.init(); } catch (e) { /* no audio available */ }
  state.started = true;
  say(L.welcome);
  setTimeout(spawnPatient, 3500);
}
document.getElementById('start-btn').addEventListener('click', startGame);
if (new URLSearchParams(location.search).has('autostart')) startGame();

// debug/test handle
window.__game = { state, spawnPatient };

// ---------- Resize ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- Animation loop ----------
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // clouds drift
  clouds.forEach(c => {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 14) c.position.x = -14;
  });

  // ambient sparkles float up + burst physics
  for (let i = 0; i < sparkleCount; i++) {
    const v = sparkleVel[i];
    if (v.burst) {
      v.life -= dt;
      v.vy -= 4.5 * dt;
      sparklePos[i * 3] += v.vx * dt;
      sparklePos[i * 3 + 1] += v.vy * dt;
      sparklePos[i * 3 + 2] += v.vz * dt;
      if (v.life <= 0) {
        v.burst = false;
        sparklePos[i * 3] = (Math.random() - 0.5) * 20;
        sparklePos[i * 3 + 1] = Math.random() * 8;
        sparklePos[i * 3 + 2] = -2 - Math.random() * 8;
      }
    } else {
      sparklePos[i * 3 + 1] += dt * 0.25;
      if (sparklePos[i * 3 + 1] > 8.5) sparklePos[i * 3 + 1] = 0;
    }
  }
  sparkleGeo.attributes.position.needsUpdate = true;

  const a = state.animal;
  if (a) {
    const baseYaw = a.userData.baseYaw || 0;

    // entrance: walk in from the left
    if (state.entering > 0) {
      state.entering = Math.max(0, state.entering - dt * 0.55);
      const t = 1 - state.entering;
      a.position.x = -14 + 14 * (1 - Math.pow(1 - t, 3));
      if (!a.userData.swims) a.position.y = Math.abs(Math.sin(t * Math.PI * 5)) * 0.06;
    } else {
      a.position.x = 0;
    }

    // legs trot while walking in, then settle
    if (a.userData.legs) {
      const stride = Math.min(1, state.entering * 5);
      a.userData.legs.forEach(leg => {
        const target = stride > 0 ? Math.sin(elapsed * 9 + leg.userData.phase) * 0.35 * stride : 0;
        leg.rotation.z += (target - leg.rotation.z) * dt * 10;
      });
    }

    // gentle breathing / bobbing
    const breathe = Math.sin(elapsed * 2.2) * 0.025;
    a.scale.y = 1 + breathe;
    if (a.userData.swims && state.entering <= 0) {
      a.position.y = 0.12 + Math.sin(elapsed * 1.6) * 0.1;
      a.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
    }

    // sick: head droops. healed: head lifts proudly
    if (a.userData.head) {
      const base = a.userData.headBase || 0;
      const target = base + (state.healed ? 0.2 : -0.16);
      a.userData.head.rotation.z += (target - a.userData.head.rotation.z) * dt * 3;
      if (state.shake > 0) { // gentle "no no" head shake for wrong tool
        state.shake = Math.max(0, state.shake - dt * 1.2);
        a.userData.head.rotation.y = Math.sin(elapsed * 14) * 0.18 * state.shake;
      }
    }

    // tail sway
    if (a.userData.tail) a.userData.tail.rotation.x = Math.sin(elapsed * 2.8) * 0.18;

    // pegasus wing flap (roll around the body axis so wings sweep up and down)
    if (a.userData.wings) a.userData.wings.forEach(({ mesh, side }) => {
      const flap = 0.55 + Math.sin(elapsed * (state.healed ? 9 : 3.2)) * 0.3;
      mesh.rotation.x = -side * flap;
    });

    // unicorn horn glow pulse
    if (a.userData.horn) a.userData.horn.material.emissiveIntensity = 0.35 + Math.sin(elapsed * 3) * 0.25;

    // happy jump after healing
    if (state.happyJump > 0) {
      state.happyJump = Math.max(0, state.happyJump - dt * 0.7);
      const j = Math.sin((1 - state.happyJump) * Math.PI * 3);
      a.position.y = Math.max(a.position.y, Math.abs(j) * 0.6);
      a.rotation.y = baseYaw + Math.sin((1 - state.happyJump) * Math.PI * 2) * 0.3;
    } else if (!a.userData.swims && state.entering <= 0) {
      a.position.y = 0;
      a.rotation.y = baseYaw + (a.rotation.y - baseYaw) * 0.9;
    }

    // problem icon bobs
    if (state.problemSprite) {
      state.problemSprite.position.y = 3.2 + Math.sin(elapsed * 3) * 0.15;
    }
  }

  // rainbow shimmer
  rainbow.children.forEach((band, i) => {
    const glow = (Math.sin(elapsed * 1.5 + i * 0.7) + 1) * 0.08;
    band.material.emissive.setScalar(glow);
  });

  renderer.render(scene, camera);
}
animate();
