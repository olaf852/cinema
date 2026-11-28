import * as THREE from 'three';

export const ROWS = 10;
export const LET = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const COLX = [-2.9, -2.25, -1.6, -0.95, 0.95, 1.6, 2.25, 2.9];
export const xOf = (l) => COLX[LET.indexOf(l)];
export const zOf = (r) => 2.4 + (r - 1) * 1.0;
export const yOf = (r) => (r - 1) * 0.22;

// 3D cinema hall (plain three.js). React talks to it through the returned API.
export function createCinema(stage) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) {
    stage.innerHTML = '<div class="err">متصفحك لا يدعم WebGL، لذلك لا يمكن عرض القاعة ثلاثية الأبعاد.</div>';
    return { select() {}, setMovie() {}, setPlaying() {}, setSnack() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  stage.insertBefore(renderer.domElement, stage.firstChild);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080b);
  scene.fog = new THREE.Fog(0x07080b, 8, 22);
  const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 60);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  const ambient = new THREE.AmbientLight(0xffe6c8, 0.9);
  const glow = new THREE.PointLight(0x9fb8ff, 0, 14, 1.4);
  glow.position.set(0, 2.6, 1.2);
  scene.add(ambient, glow);

  const M = (c) => new THREE.MeshLambertMaterial({ color: c });
  const box = (w, h, d, m, x, y, z) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); scene.add(o); return o;
  };
  const len = zOf(ROWS) + 2.2;
  const mFloor = M(0x1b1416), mWall = M(0x1a1d24), mSeat = M(0x7a1e2c), mSeatTop = M(0x932636), mAisle = new THREE.MeshBasicMaterial({ color: 0xf2a541 });

  // stepped floor, walls, ceiling
  for (let r = 1; r <= ROWS; r++) box(8.4, yOf(r) + 0.05, 1.0, mFloor, 0, (yOf(r) + 0.05) / 2, zOf(r));
  box(8.4, 0.05, 2.4, mFloor, 0, 0.02, 0.9);
  box(0.2, 6, len, mWall, -4.3, 2.6, len / 2 - 0.5);
  box(0.2, 6, len, mWall, 4.3, 2.6, len / 2 - 0.5);
  box(8.8, 0.2, len, M(0x0e1015), 0, 5.4, len / 2 - 0.5);
  box(8.8, 6, 0.2, mWall, 0, 2.6, len - 0.4);
  box(8.8, 6, 0.2, M(0x0e1015), 0, 2.6, -0.6);
  // aisle lights
  for (let r = 1; r <= ROWS; r++) { box(0.05, 0.03, 0.2, mAisle, -0.18, yOf(r) + 0.08, zOf(r)); box(0.05, 0.03, 0.2, mAisle, 0.18, yOf(r) + 0.08, zOf(r)); }

  // screen
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 272;
  const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 2.7, -0.45); scene.add(screen);
  box(8.3, 3.7, 0.08, M(0x050507), 0, 2.7, -0.52);

  let movie = null, video = null, vtex = null, playing = false, frame = null;
  const FW = 960, FH = 408; // iframe size, same aspect as the 8 x 3.4 screen
  const corners = [[-4, 4.4], [4, 4.4], [4, 1.0], [-4, 1.0]].map(([x, y]) => new THREE.Vector3(x, y, -0.45));
  function hideFrame() { if (frame) { frame.remove(); frame = null; } }
  function showFrame(id) {
    hideFrame();
    frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&controls=0&rel=0&playsinline=1&modestbranding=1';
    frame.allow = 'autoplay; encrypted-media'; frame.title = movie ? movie.title : 'trailer';
    frame.style.cssText = 'position:absolute;left:0;top:0;border:0;background:#000;pointer-events:none;transform-origin:0 0;visibility:hidden;width:' + FW + 'px;height:' + FH + 'px';
    stage.appendChild(frame);
  }
  // pin the iframe onto the 3D screen: unit square -> projected quad (homography)
  function placeFrame() {
    const w = stage.clientWidth, h = stage.clientHeight, p = [];
    cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    for (const c of corners) {
      if (c.clone().applyMatrix4(cam.matrixWorldInverse).z > -0.1) { frame.style.visibility = 'hidden'; return; }
      const v = c.clone().project(cam); p.push([(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]);
    }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1; if (!den) return;
    const g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    frame.style.transform = 'matrix3d(' + [a / FW, d / FW, 0, g / FW, b / FH, e / FH, 0, k / FH, 0, 0, 1, 0, x0, y0, 0, 1].join(',') + ')';
    frame.style.visibility = 'visible';
  }
  function drawPoster(t) {
    const g = cx.createLinearGradient(0, 0, 640, 272);
    const c = (movie && movie.color) || '#26324a';
    g.addColorStop(0, c); g.addColorStop(1, '#0b0d14');
    cx.fillStyle = g; cx.fillRect(0, 0, 640, 272);
    cx.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 6; i++) cx.fillRect(((t * 40 + i * 140) % 740) - 100, 0, 36, 272);
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.direction = 'rtl';
    cx.font = '900 46px Cairo,Tahoma,sans-serif'; cx.fillText(movie ? movie.title : '—', 320, 140);
    cx.font = '600 20px Cairo,Tahoma,sans-serif';
    cx.fillStyle = 'rgba(255,255,255,.75)';
    cx.fillText(playing ? 'يعرض الآن (نسخة تجريبية)' : 'اضغط «شغّل الفيلم» لتبدأ العرض', 320, 190);
    tex.needsUpdate = true;
  }

  // snacks held in front of the camera
  const snack = new THREE.Group(); cam.add(snack); snack.position.set(0.3, -0.34, -0.6);
  const bucket = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.2, 16), new THREE.MeshLambertMaterial({ color: 0xc8283a }));
  bucket.add(cup);
  const pm = new THREE.MeshLambertMaterial({ color: 0xfff1c4 });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), pm);
    p.position.set((Math.random() - 0.5) * 0.14, 0.12 + Math.random() * 0.05, (Math.random() - 0.5) * 0.14); bucket.add(p);
  }
  bucket.position.set(0, 0, 0); bucket.visible = false;
  const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.18, 12), new THREE.MeshLambertMaterial({ color: 0x2f7a9c }));
  drink.position.set(-0.2, 0.0, 0.05); drink.visible = false;
  snack.add(bucket, drink);

  // seats
  const seats = {};
  const gB = new THREE.BoxGeometry(0.5, 0.14, 0.5), gK = new THREE.BoxGeometry(0.5, 0.62, 0.12), gA = new THREE.BoxGeometry(0.07, 0.3, 0.5);
  for (let r = 1; r <= ROWS; r++) LET.forEach((l) => {
    const g = new THREE.Group();
    const s = new THREE.Mesh(gB, mSeat); s.position.set(0, 0.42, 0); g.add(s);
    const k = new THREE.Mesh(gK, mSeatTop); k.position.set(0, 0.8, 0.26); k.rotation.x = -0.12; g.add(k);
    [-0.28, 0.28].forEach((ax) => { const a = new THREE.Mesh(gA, mSeat); a.position.set(ax, 0.55, 0); g.add(a); });
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), M(0x111111)); leg.position.set(0, 0.2, 0); g.add(leg);
    g.position.set(xOf(l), yOf(r), zOf(r));
    scene.add(g); seats[r + l] = g;
  });

  // look around
  let yaw = 0, pitch = 0.02, drag = null, cur = null;
  const target = new THREE.Vector3(), first = { v: true };
  renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!drag) return;
    yaw = Math.max(-2.4, Math.min(2.4, yaw + (e.clientX - drag.x) * 0.005));
    pitch = Math.max(-0.8, Math.min(0.7, pitch + (e.clientY - drag.y) * 0.004));
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => { drag = null; };
  renderer.domElement.addEventListener('pointerup', end);
  renderer.domElement.addEventListener('pointercancel', end);

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf, lastT = 0, dim = 0;
  (function loop() {
    raf = requestAnimationFrame(loop);
    const t = performance.now() / 1000;
    cam.position.lerp(target, first.v ? 1 : 0.08); first.v = false;
    cam.rotation.set(pitch + (RM ? 0 : Math.sin(t * 1.2) * 0.003), yaw, 0);
    const goal = playing ? 1 : 0; dim += (goal - dim) * 0.04;
    ambient.intensity = 0.9 - 0.82 * dim;
    glow.intensity = dim * 0.9;
    scene.fog.color.setScalar(0.03 * (1 - dim));
    if (!vtex && t - lastT > 0.06) { lastT = t; drawPoster(t); }
    if (vtex) vtex.needsUpdate = true;
    if (frame) placeFrame();
    renderer.render(scene, cam);
  })();

  return {
    select(r, l) {
      if (cur && seats[cur]) seats[cur].visible = true;
      cur = r + l; if (seats[cur]) seats[cur].visible = false;
      target.set(xOf(l), yOf(r) + 1.15, zOf(r) + 0.05);
      glow.position.x = 0; yaw = 0; pitch = 0.02;
    },
    setMovie(m) {
      movie = m; hideFrame();
      if (video) { video.pause(); video = null; }
      if (vtex) { vtex.dispose(); vtex = null; screen.material.map = tex; screen.material.needsUpdate = true; }
      if (m && m.src) {
        video = document.createElement('video');
        video.src = m.src; video.loop = true; video.playsInline = true; video.crossOrigin = 'anonymous';
      }
    },
    setPlaying(p) {
      playing = p;
      if (movie && movie.yt) { if (p) showFrame(movie.yt); else hideFrame(); }
      if (video) {
        if (p) {
          video.play().catch(() => {});
          if (!vtex) { vtex = new THREE.VideoTexture(video); screen.material.map = vtex; screen.material.needsUpdate = true; }
        } else video.pause();
      }
    },
    setSnack(s) { bucket.visible = !!s.popcorn; drink.visible = !!s.drink; },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      if (video) video.pause(); hideFrame();
      renderer.domElement.remove(); renderer.dispose();
    },
  };
}
