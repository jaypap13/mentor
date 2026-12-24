// Οθόνη φόρτωσης «Συνάντηση»: δύο φιγούρες στροβιλίζονται, κουμπώνουν και γίνονται το λογότυπο.
// Αν το three.js αργήσει ή λείπει το WebGL, μένει το απλό λογότυπο (CSS) και η εφαρμογή ανοίγει κανονικά.
window.mentorSplash = (() => {
  const LENGTH = 2.6;          // δευτερόλεπτα που παίζει η κίνηση
  const TEXT_AT = 1.35;        // πότε εμφανίζεται η φράση
  const LATEST_START = 1500;   // ms: αν δεν έχει ξεκινήσει ως τότε, μένει το απλό λογότυπο
  const el = document.getElementById("app-splash"), born = performance.now();
  let state = "waiting", doneCallbacks = [], renderer = null, raf = 0;

  const finish = (s) => { if (state === "done" || state === "off") return; state = s; doneCallbacks.forEach((f) => f()); doneCallbacks = []; };
  const api = {
    // Καλεί το f όταν τελειώσει η κίνηση· αμέσως αν δεν παίζει.
    whenDone(f) { if (state === "running") doneCallbacks.push(f); else { if (state === "waiting") state = "off"; f(); } },
    dispose() { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; } },
    start,
  };

  function start() {
    if (state !== "waiting" || !window.THREE || !el) return;
    if (performance.now() - born > LATEST_START || matchMedia("(prefers-reduced-motion: reduce)").matches) { state = "off"; return; }
    try { play(); } catch (e) { state = "off"; api.dispose(); el.classList.remove("is-3d"); }
  }

  function play() {
    const T = window.THREE, TAU = Math.PI * 2;
    const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
    const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const bounce = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };

    const canvas = document.createElement("canvas"); canvas.className = "app-splash-canvas";
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Απαλές αντανακλάσεις πάνω στις φιγούρες
    const room = new T.Scene(); room.background = new T.Color(.55, .52, .5);
    [[-5, 5, 5, 4, 4, 5], [6, 2, 3, 2, 6, 2.4], [0, 7, -3, 8, 2, 2], [0, -6, 0, 9, 9, .25]].forEach(([x, y, z, w, h, v]) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, .1), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    });
    const pmrem = new T.PMREMGenerator(renderer), envMap = pmrem.fromScene(room, .03).texture; pmrem.dispose();

    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60), root = new T.Group();
    scene.add(new T.HemisphereLight(0xffffff, 0xd8b49a, .34));
    const sun = new T.DirectionalLight(0xfff1df, .6); sun.position.set(-3.5, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 26 }); scene.add(sun);
    const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .24 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.71; floor.receiveShadow = true; scene.add(floor);

    // Ίδιες καμπύλες με το mentor-mark.svg (πλαίσιο 200×200)
    const v = (x, y) => new T.Vector3((x - 100) / 50, (100 - y) / 50, 0);
    const figure = (side, n, headX, color, roughness) => {
      const mat = new T.MeshPhysicalMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness, clearcoat: .55, clearcoatRoughness: .25, envMap, envMapIntensity: .42 });
      const path = new T.CurvePath(); let a = v(n[0], n[1]);
      for (let i = 2; i < n.length; i += 6) { const e = v(n[i + 4], n[i + 5]); path.add(new T.CubicBezierCurve3(a, v(n[i], n[i + 1]), v(n[i + 2], n[i + 3]), e)); a = e; }
      const g = new T.Group(), body = new T.Group(); body.position.x = -side * .88;
      const add = (geo, p) => { const m = new T.Mesh(geo, mat); if (p) m.position.copy(p); m.castShadow = m.receiveShadow = true; body.add(m); return m; };
      add(new T.TubeGeometry(path, 90, .22, 28, false)); const cap = new T.SphereGeometry(.22, 28, 20); add(cap, path.getPoint(0)); add(cap, path.getPoint(1));
      g.head = add(new T.SphereGeometry(.38, 48, 36), v(headX, 38)); g.add(body); root.add(g); return g;
    };
    const left = figure(-1, [24, 174, 36, 130, 42, 82, 56, 80, 70, 78, 84, 122, 100, 140], 56, "#1e1a17", .34);
    const right = figure(1, [100, 140, 116, 122, 130, 78, 144, 80, 158, 82, 164, 130, 176, 174], 144, "#c0643f", .42);
    scene.add(root);

    let W = 0, H = 0;
    const draw = (s) => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 2 * Math.atan(Math.max(3.2, 2.45 / camera.aspect) / 12) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.position.set(0, 1.5, 11.9); camera.lookAt(0, .05, 0); }
      const t = s < 1.9 ? lerp(.45, 2.7, s / 1.9) : s + .8;
      [[left, -1], [right, 1]].forEach(([g, d], i) => {
        const k = ease(seg(t, .05, 1.75)), b = seg(t, 1.55 + i * .12, 2.35 + i * .12);
        g.position.set(d * lerp(4.3, .88, k), Math.abs(Math.sin(k * Math.PI * 3)) * .42 * (1 - k * .6), (k - 1) * 1.5 + d * .02);
        g.rotation.y = d * (1 - k) * Math.PI * 2.25; g.head.position.y = lerp(4.6, 1.24, bounce(b)); g.head.visible = b > 0;
      });
      const hit = seg(t, 1.75, 2.7), q = hit > 0 && hit < 1 ? Math.sin(hit * Math.PI * 3) * Math.exp(-4 * hit) * .09 : 0;
      root.scale.set(1 + q, 1 - q, 1); root.rotation.y = Math.sin(Math.max(0, t - 2.5) * 1.25) * .5;
      renderer.render(scene, camera);
    };

    draw(0);                    // το πρώτο καρέ ετοιμάζει τα γραφικά πριν μετρήσει ο χρόνος
    el.prepend(canvas); el.classList.add("is-3d"); state = "running";
    let s = 0, last = performance.now();
    const step = (now) => {
      if (!renderer) return;
      s += Math.min(.08, Math.max(0, now - last) / 1000); last = now;   // αν κολλήσει στιγμιαία, δεν πηδάει καρέ
      draw(s); if (s >= TEXT_AT) el.classList.add("show-text"); if (s >= LENGTH) finish("done");
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    setTimeout(() => finish("done"), 3800);   // π.χ. αν ο χρήστης άλλαξε καρτέλα
  }

  // Δύο φράσεις που εναλλάσσονται σε κάθε άνοιγμα
  if (el) {
    const PHRASES = ["Έτοιμος?", "Από πού ξεκινάμε;"], KEY = "mentor_splash_phrase"; let i = 0;
    try { i = localStorage.getItem(KEY) === "0" ? 1 : 0; localStorage.setItem(KEY, String(i)); } catch (e) { i = Math.random() < .5 ? 0 : 1; }
    el.querySelector(".app-splash-text").textContent = PHRASES[i];
  }
  start();   // αν το three.js ήρθε ήδη από τη μνήμη
  return api;
})();
