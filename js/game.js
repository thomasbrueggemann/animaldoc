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

scene.add(new THREE.AmbientLight(0xffffff, 0.85));
const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
sun.position.set(4, 8, 6);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd8e8ff, 0.6);
fill.position.set(-5, 3, 4);
scene.add(fill);

// Floor: big pastel disc
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(30, 48),
  new THREE.MeshStandardMaterial({ color: 0xbfe9c9, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// Soft rug under the patient
const rug = new THREE.Mesh(
  new THREE.CircleGeometry(3.2, 48),
  new THREE.MeshStandardMaterial({ color: 0xffd6ec, roughness: 1 })
);
rug.rotation.x = -Math.PI / 2;
rug.position.y = 0.01;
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

// ---------- Procedural animals ----------
const MAT = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts });

function addEyes(head, dx, y, z, scale = 1) {
  [-dx, dx].forEach(x => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 12, 10), MAT(0x2b2233, { roughness: 0.35 }));
    eye.position.set(x, y, z);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.03 * scale, 8, 6), MAT(0xffffff, { roughness: 0.2 }));
    glint.position.set(x + 0.03, y + 0.04, z + 0.06);
    head.add(glint);
  });
}

function buildHorseLike({ bodyColor, mane = 'plain', horn = false, wings = false }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.15, 8, 16), MAT(bodyColor));
  body.rotation.z = Math.PI / 2;
  body.position.y = 1.05;
  g.add(body);

  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.95, 14), MAT(bodyColor));
  neck.position.set(0.78, 1.62, 0);
  neck.rotation.z = -0.5;
  g.add(neck);

  const head = new THREE.Group();
  head.position.set(1.08, 2.05, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), MAT(bodyColor));
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.42, 12), MAT(bodyColor));
  snout.rotation.z = -1.15;
  snout.position.set(0.36, -0.08, 0);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), MAT(0xffc4d6));
  nose.position.set(0.55, -0.16, 0);
  head.add(nose);
  [-0.16, 0.16].forEach(z => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 8), MAT(bodyColor));
    ear.position.set(-0.08, 0.36, z);
    ear.rotation.x = z > 0 ? 0.25 : -0.25;
    head.add(ear);
  });
  addEyes(head, 0.17, 0.12, 0.26);
  if (horn) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 10),
      MAT(0xffd76e, { roughness: 0.3, metalness: 0.5, emissive: 0x8a6a00, emissiveIntensity: 0.35 }));
    h.position.set(0.08, 0.5, 0);
    h.rotation.z = 0.15;
    head.add(h);
    g.userData.horn = h;
  }
  g.add(head);
  g.userData.head = head;

  // legs
  const legMat = MAT(bodyColor);
  const hoofMat = MAT(0x9a7bb8);
  g.userData.legs = [];
  [[0.55, 0.28], [0.55, -0.28], [-0.55, 0.28], [-0.55, -0.28]].forEach(([x, z]) => {
    const leg = new THREE.Group();
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.85, 10), legMat);
    bone.position.y = -0.42;
    leg.add(bone);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.14, 10), hoofMat);
    hoof.position.y = -0.88;
    leg.add(hoof);
    leg.position.set(x, 0.95, z);
    g.add(leg);
    g.userData.legs.push(leg);
  });

  // mane along neck + tail
  const maneColors = mane === 'rainbow' ? RAINBOW : [0xf3d1ff, 0xd9b8ff, 0xc4a2f5, 0xb28ce8, 0xa07adb, 0x9068ce];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.008, 10, 8), MAT(maneColors[i % maneColors.length]));
    const t = i / 5;
    // sit on the upper edge of the neck so the colors stay visible
    puff.position.set(0.4 + t * 0.52, 1.78 + t * 0.6, 0);
    g.add(puff);
  }
  const tail = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), MAT(maneColors[i % maneColors.length]));
    puff.position.set(-0.05 - i * 0.1, -i * 0.18, 0);
    tail.add(puff);
  }
  tail.position.set(-1.05, 1.35, 0);
  g.add(tail);
  g.userData.tail = tail;

  if (wings) {
    g.userData.wings = [];
    [1, -1].forEach(side => {
      const wing = new THREE.Group();
      // feathers fan outward along the wing's local +x, wing is then yawed sideways
      for (let i = 0; i < 3; i++) {
        const feather = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), MAT(0xffffff, { roughness: 0.6 }));
        feather.scale.set(1.05 - i * 0.14, 0.13, 0.42 - i * 0.06);
        feather.position.set(0.38 + i * 0.4, i * 0.04, 0);
        feather.rotation.z = i * 0.18; // fan the tips upward so they overlap like real feathers
        wing.add(feather);
      }
      wing.position.set(0.05, 1.72, side * 0.5);
      wing.rotation.y = side > 0 ? -1.25 : 1.25 + Math.PI; // point outward from each flank
      g.add(wing);
      g.userData.wings.push({ mesh: wing, side });
    });
  }
  return g;
}

function buildMermaid() {
  const g = new THREE.Group();
  const skin = 0xffd9b8, hairC = 0xff7eb6, tailC = 0x39d0c3;

  // water puddle she sits in
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32),
    MAT(0x7fd8ff, { roughness: 0.3, transparent: true, opacity: 0.8 }));
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.02;
  g.add(puddle);

  // tail: curve of shrinking spheres ending in a fin
  const tail = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.42 - t * 0.22, 14, 10),
      MAT(tailC, { roughness: 0.4, metalness: 0.25 }));
    seg.position.set(t * 1.15, 0.42 + Math.sin(t * 2.2) * 0.32, 0);
    tail.add(seg);
  }
  [0.28, -0.28].forEach(rz => {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 10), MAT(0x6ee8dc, { roughness: 0.4 }));
    fin.scale.z = 0.25;
    fin.position.set(1.45, 0.95, 0);
    fin.rotation.z = 2.2 + rz * 2.4;
    tail.add(fin);
  });
  g.add(tail);
  g.userData.tail = tail;

  // torso + arms
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.5, 8, 14), MAT(0xb28ce8));
  torso.position.set(-0.35, 1.15, 0);
  g.add(torso);
  [0.32, -0.32].forEach(z => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 10), MAT(skin));
    arm.position.set(-0.42, 1.05, z);
    arm.rotation.x = z > 0 ? 0.6 : -0.6;
    arm.rotation.z = 0.5;
    g.add(arm);
  });

  // head + hair
  const head = new THREE.Group();
  head.position.set(-0.38, 1.95, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), MAT(skin));
  head.add(face);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), MAT(hairC));
  hairBack.position.set(-0.12, 0.06, 0);
  head.add(hairBack);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), MAT(hairC));
  bun.position.set(-0.05, 0.42, 0);
  head.add(bun);
  for (let i = 0; i < 4; i++) { // flowing hair strands
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 6, 8), MAT(hairC));
    strand.position.set(-0.35, -0.25 - i * 0.05, (i - 1.5) * 0.16);
    strand.rotation.z = 0.4;
    head.add(strand);
  }
  addEyes(head, 0.14, 0.05, 0.29);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 12, Math.PI), MAT(0xd66a8a));
  smile.position.set(0.05, -0.12, 0.3);
  smile.rotation.z = Math.PI;
  head.add(smile);
  g.add(head);
  g.userData.head = head;

  // little starfish accessory
  const star = emojiSprite('⭐', 0.4);
  star.position.set(-0.15, 2.35, 0.2);
  g.add(star);
  return g;
}

function buildDolphin() {
  const g = new THREE.Group();

  // rainbow body via vertex colors along the body length
  const bodyGeo = new THREE.SphereGeometry(0.6, 32, 20);
  bodyGeo.scale(1.9, 1, 1);
  const pos = bodyGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cTmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -1.14 .. 1.14
    const t = THREE.MathUtils.clamp((x + 1.14) / 2.28, 0, 1);
    cTmp.setHSL(0.95 - t * 0.8, 0.75, 0.62);
    cols[i * 3] = cTmp.r; cols[i * 3 + 1] = cTmp.g; cols[i * 3 + 2] = cTmp.b;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }));
  body.position.y = 0.82;
  g.add(body);

  // snout
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.28, 0.55, 14), MAT(0xb08aff, { roughness: 0.35 }));
  snout.rotation.z = -Math.PI / 2 + 0.25;
  snout.position.set(1.28, 0.69, 0);
  g.add(snout);

  const head = new THREE.Group(); // eye anchor
  head.position.set(0.85, 1.02, 0);
  addEyes(head, 0.28, 0, 0.42, 1.1);
  g.add(head);
  g.userData.head = head;

  // dorsal fin + side fins + tail flukes
  const finMat = MAT(0x8a6cf0, { roughness: 0.4 });
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 10), finMat);
  dorsal.scale.z = 0.3;
  dorsal.position.set(-0.1, 1.52, 0);
  dorsal.rotation.z = 0.5;
  g.add(dorsal);
  [0.45, -0.45].forEach(z => {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 10), finMat);
    fin.scale.z = 0.25;
    fin.position.set(0.35, 0.52, z);
    fin.rotation.x = z > 0 ? 2.2 : -2.2;
    fin.rotation.z = 0.7;
    g.add(fin);
  });
  const tail = new THREE.Group();
  [0.32, -0.32].forEach(rz => {
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 10), finMat);
    fluke.scale.z = 0.25;
    fluke.rotation.z = Math.PI / 2 + rz * 2;
    fluke.position.z = rz * 0.5;
    tail.add(fluke);
  });
  tail.position.set(-1.35, 0.87, 0);
  tail.rotation.z = 0.2;
  g.add(tail);
  g.userData.tail = tail;

  // splashy water disc
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32),
    MAT(0x7fd8ff, { roughness: 0.3, transparent: true, opacity: 0.8 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.02;
  g.add(water);
  g.userData.swims = true;
  return g;
}

function buildAnimal(kind) {
  let g;
  switch (kind) {
    case 'unicorn': g = buildHorseLike({ bodyColor: 0xfff4fb, mane: 'rainbow', horn: true }); break;
    case 'pegasus': g = buildHorseLike({ bodyColor: 0xf2f6ff, mane: 'plain', wings: true }); break;
    case 'horse':   g = buildHorseLike({ bodyColor: 0xc98a5b, mane: 'plain' }); break;
    case 'mermaid': g = buildMermaid(); break;
    case 'dolphin': g = buildDolphin(); break;
  }
  g.userData.kind = kind;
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
    // entrance: slide in with a bounce
    if (state.entering > 0) {
      state.entering = Math.max(0, state.entering - dt * 0.55);
      const t = 1 - state.entering;
      a.position.x = -14 + 14 * (1 - Math.pow(1 - t, 3));
      if (!a.userData.swims) a.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * 0.35 * (1 - t);
    } else {
      a.position.x = 0;
    }

    // gentle breathing / bobbing
    const breathe = Math.sin(elapsed * 2.2) * 0.03;
    a.scale.y = 1 + breathe;
    if (a.userData.swims && state.entering <= 0) {
      a.position.y = 0.15 + Math.sin(elapsed * 1.6) * 0.12;
      a.rotation.z = Math.sin(elapsed * 1.6) * 0.06;
    }

    // sick: head droops. healed: head up high
    if (a.userData.head) {
      const target = state.healed ? 0.18 : -0.22;
      a.userData.head.rotation.z += (target - a.userData.head.rotation.z) * dt * 3;
      if (state.shake > 0) { // gentle "no no" head shake for wrong tool
        state.shake = Math.max(0, state.shake - dt * 1.2);
        a.userData.head.rotation.y = Math.sin(elapsed * 14) * 0.18 * state.shake;
      }
    }

    // tail sway
    if (a.userData.tail) a.userData.tail.rotation.x = Math.sin(elapsed * 2.8) * 0.25;

    // pegasus wing flap (roll around the body axis so wings sweep up and down)
    if (a.userData.wings) a.userData.wings.forEach(({ mesh, side }) => {
      const flap = 0.45 + Math.sin(elapsed * (state.healed ? 9 : 3.5)) * 0.28;
      mesh.rotation.z = side > 0 ? flap : -flap;
    });

    // unicorn horn glow pulse
    if (a.userData.horn) a.userData.horn.material.emissiveIntensity = 0.35 + Math.sin(elapsed * 3) * 0.25;

    // happy jump after healing
    if (state.happyJump > 0) {
      state.happyJump = Math.max(0, state.happyJump - dt * 0.7);
      const j = Math.sin((1 - state.happyJump) * Math.PI * 3);
      a.position.y = Math.max(a.position.y, Math.abs(j) * 0.6);
      a.rotation.y = Math.sin((1 - state.happyJump) * Math.PI * 2) * 0.3;
    } else if (!a.userData.swims && state.entering <= 0) {
      a.position.y = 0;
      a.rotation.y *= 0.9;
    }

    // problem icon bobs
    if (state.problemSprite) {
      state.problemSprite.position.y = 3.2 + Math.sin(elapsed * 3) * 0.15;
    }
  }

  // rainbow shimmer
  rainbow.children.forEach((band, i) => {
    band.material.emissive = band.material.emissive || new THREE.Color(0x000000);
    const glow = (Math.sin(elapsed * 1.5 + i * 0.7) + 1) * 0.08;
    band.material.emissive.setScalar(glow);
  });

  renderer.render(scene, camera);
}
animate();
