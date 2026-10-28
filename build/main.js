/* OnTime Gym — 3D hero: glowing dumbbell + orbit rings + particle field,
   mouse parallax, bloom post-processing. Falls back silently if WebGL fails. */
const container = document.getElementById('hero-3d');

try {
  const THREE = await import('three');
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x010308, 0.055);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0.4, 7.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // ---- lighting: low-key, warm-ish key + steel rim (palette blues) ----
  scene.add(new THREE.AmbientLight(0x061a4e, 0.7));
  const key = new THREE.DirectionalLight(0x529ec5, 2.2); key.position.set(-4, 5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x1d40a2, 3.0); rim.position.set(5, -2, -4); scene.add(rim);
  const core = new THREE.PointLight(0x529ec5, 14, 12); core.position.set(0, 0, 1.2); scene.add(core);

  // ---- hero object: matte-metal dumbbell with emissive plates ----
  const gym = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a3442, metalness: 0.9, roughness: 0.35 });
  const glowPlate = new THREE.MeshStandardMaterial({ color: 0x061a4e, metalness: 0.6, roughness: 0.25,
    emissive: 0x1d40a2, emissiveIntensity: 1.6 });
  const glowPlate2 = new THREE.MeshStandardMaterial({ color: 0x061a4e, metalness: 0.6, roughness: 0.25,
    emissive: 0x529ec5, emissiveIntensity: 1.2 });

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 32), metal);
  bar.rotation.z = Math.PI / 2; gym.add(bar);

  const plateSpecs = [[0.72, 0.16, -1.15, glowPlate], [0.56, 0.14, -1.42, glowPlate2], [0.4, 0.1, -1.62, glowPlate],
                      [0.72, 0.16,  1.15, glowPlate], [0.56, 0.14,  1.42, glowPlate2], [0.4, 0.1,  1.62, glowPlate]];
  for (const [r, h, x, mat] of plateSpecs) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat);
    p.rotation.z = Math.PI / 2; p.position.x = x; gym.add(p);
  }
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 32), metal);
  for (const x of [-0.95, 0.95]) { const c = collar.clone(); c.rotation.z = Math.PI / 2; c.position.x = x; gym.add(c); }
  gym.rotation.x = 0.35; gym.rotation.y = -0.5;
  scene.add(gym);

  // ---- orbit rings (the "energy" framing) ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x1d40a2, transparent: true, opacity: 0.35 });
  const rings = [];
  for (const [r, tilt] of [[2.6, 1.1], [3.3, -0.6], [4.1, 0.4]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 128), ringMat.clone());
    ring.rotation.x = tilt; ring.material.color.setHex(tilt > 0 ? 0x529ec5 : 0x1d40a2);
    scene.add(ring); rings.push(ring);
  }

  // ---- particle field ----
  const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 7);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x529ec5, size: 0.035,
    transparent: true, opacity: 0.6, sizeAttenuation: true }));
  scene.add(points);

  // ---- bloom ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.9, 0.6, 0.15));

  // ---- sizing (hero canvas sits behind copy; object biased right) ----
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    gym.position.x = w > 900 ? 1.1 : 0.2;
    gym.position.y = w > 900 ? 0.2 : 1.6;
  }
  resize(); addEventListener('resize', resize);

  // ---- mouse parallax ----
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2;
  });

  const clock = new THREE.Clock();
  (function loop() {
    const t = clock.getElapsedTime();
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    gym.rotation.y = -0.5 + t * 0.25 + tx * 0.35;
    gym.rotation.x = 0.35 + Math.sin(t * 0.7) * 0.06 + ty * 0.25;
    gym.position.y = (innerWidth > 900 ? 0.2 : 1.6) + Math.sin(t * 0.9) * 0.12;
    rings.forEach((r, i) => { r.rotation.z = t * (0.12 + i * 0.05) * (i % 2 ? -1 : 1); });
    points.rotation.y = t * 0.02;
    composer.render();
    requestAnimationFrame(loop);
  })();
} catch (err) {
  console.warn('3D hero unavailable, CSS glow carries it:', err);
}

/* ---- nav blur on scroll + burger ---- */
const nav = document.getElementById('nav');
addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 30), { passive: true });
document.getElementById('burger').addEventListener('click', () =>
  document.querySelector('.nav-links').classList.toggle('open'));

/* ---- scroll reveal ---- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* ---- lead capture form -> /api/subscribe (D1) ---- */
const joinForm = document.getElementById('join-form');
const joinMsg  = document.getElementById('join-msg');
joinForm.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(joinForm).entries());
  const email = (data.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setMsg('That email doesn\'t look right — mind checking it?', 'bad'); return;
  }
  const btn = joinForm.querySelector('button');
  btn.disabled = true; const was = btn.textContent; btn.textContent = 'Sending…';
  try {
    const r = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: data.name, email, company: data.company }),
    });
    const res = await r.json().catch(() => ({}));
    if (r.ok) {
      joinForm.reset();
      setMsg(`You're in, ${data.name.trim() || 'friend'} — your free pass is on its way. 💳`, 'ok');
    } else setMsg(res.error || 'Something went wrong — try again?', 'bad');
  } catch { setMsg('Network hiccup — try again in a second.', 'bad'); }
  finally { btn.disabled = false; btn.textContent = was; }
});
function setMsg(text, kind) {
  joinMsg.textContent = text;
  joinMsg.classList.toggle('ok', kind === 'ok');
  joinMsg.classList.toggle('bad', kind === 'bad');
}

/* ---- animated stat counters ---- */
const statIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  statIO.unobserve(e.target);
  const el = e.target, target = +el.dataset.count, t0 = performance.now();
  (function tick(now) {
    const p = Math.min((now - t0) / 1400, 1);
    el.textContent = Math.round(target * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}), { threshold: 0.5 });
document.querySelectorAll('[data-count]').forEach(el => statIO.observe(el));
