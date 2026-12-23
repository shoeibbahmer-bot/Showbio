/* ShowBio – shared site script: nav, reveal, 3D tilt, enquiry form, live 3D orchard / crop field */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var fine = matchMedia('(pointer:fine)').matches && !reduce;

  /* header + mobile menu */
  var h = document.getElementById('top');
  addEventListener('scroll', function () { h.classList.toggle('solid', scrollY > 40); }, { passive: true });
  var b = document.getElementById('burger'), m = document.getElementById('menu');
  b.onclick = function () { var o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); };
  m.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { m.classList.remove('open'); }); });

  /* scroll reveal */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  /* 3D tilt cards + photo stack */
  if (fine) {
    document.querySelectorAll('.tilt').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(900px) rotateY(' + x * 8 + 'deg) rotateX(' + (-y * 8) + 'deg) translateY(-4px)';
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
    var st = document.getElementById('stage'), sk = document.getElementById('stack');
    if (st) st.closest('section').addEventListener('mousemove', function (e) {
      var r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      sk.style.setProperty('--ry', (-14 + x * 22) + 'deg'); sk.style.setProperty('--rx', (6 - y * 14) + 'deg');
    });
  }

  /* enquiry form → email (address kept out of the page text) */
  var f = document.getElementById('form');
  if (f) {
    var msg = document.getElementById('msg');
    var k = '=02bj5CbpFWbnBkcl1Gah5iYilWZvh2c'.split('').reverse().join('');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var d = Object.fromEntries(new FormData(f));
      if (d._honey) return;
      var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Sending…';
      d._subject = 'New ShowBio enquiry – ' + d.service + ' – ' + d.name; d._template = 'table'; d._captcha = 'false';
      fetch('https://formsubmit.co/ajax/' + atob(k), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function () { f.reset(); show('#2f7d4a', 'Thank you! Our team will call you shortly.'); })
        .catch(function () { show('#b3261e', 'Could not send right now. Please call or WhatsApp 83318 01000.'); })
        .finally(function () { btn.disabled = false; btn.textContent = 'Send enquiry →'; });
    });
    function show(c, t) { msg.style.display = 'block'; msg.style.color = c; msg.textContent = t; }
  }

  /* ---------- live 3D field (golden-hour orchard / crop field) ---------- */
  var cv = document.getElementById('field3d');
  if (!cv) return;
  function noGL() { document.documentElement.classList.add('no-webgl'); }
  if (!window.THREE) { noGL(); return; }
  var T = THREE, renderer, small = innerWidth < 760;
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { noGL(); return; }

  var orchard = (cv.dataset.scene || 'orchard') === 'orchard';
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  function L(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var HORIZON = 0xf3c789;

  var scene = new T.Scene();
  scene.fog = new T.Fog(HORIZON, orchard ? 22 : 18, orchard ? 125 : 100);
  var cam = new T.PerspectiveCamera(42, 1, .1, 1200);

  /* sky dome with sun glow */
  var sunDir = new T.Vector3(.42, .09, -1).normalize();
  var sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { top: { value: new T.Color(0x16363a) }, mid: { value: new T.Color(0x7d9a83) }, hor: { value: new T.Color(HORIZON) }, sun: { value: sunDir } },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,hor,sun;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=d.y;' +
      'vec3 c=mix(hor,mid,smoothstep(.0,.18,h));c=mix(c,top,smoothstep(.15,.6,h));if(h<0.)c=hor;' +
      'float s=max(dot(d,sun),0.);c+=vec3(1.,.93,.75)*pow(s,900.)*2.+vec3(1.,.78,.45)*pow(s,40.)*.45+vec3(1.,.7,.4)*pow(s,6.)*.18;gl_FragColor=vec4(c,1.);}'
  }));
  scene.add(sky);

  /* lights */
  scene.add(new T.HemisphereLight(0xffe7c2, 0x3b5a2a, .75));
  var sunL = new T.DirectionalLight(0xffcf94, 2.1);
  var tgt = new T.Object3D(); tgt.position.set(0, 0, -8); scene.add(tgt); sunL.target = tgt;
  sunL.position.set(30, 32, -70);
  sunL.castShadow = true;
  sunL.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  var sc = sunL.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 10; sc.far = 200;
  sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .03;
  scene.add(sunL);
  var fill = new T.DirectionalLight(0xbfd9ff, .35); fill.position.set(-10, 18, 30); scene.add(fill);

  /* procedural textures */
  function tex(size, base, n, fn, rep) {
    var c = document.createElement('canvas'); c.width = c.height = size; var x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, size, size);
    for (var i = 0; i < n; i++) fn(x, size);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep);
    t.encoding = T.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }
  function hsl(hh, s, l) { return 'hsl(' + hh + ',' + s + '%,' + l + '%)'; }
  var grassT = tex(256, '#557d36', 5000, function (x, s) {
    x.strokeStyle = hsl(75 + rnd() * 40, 35 + rnd() * 30, 22 + rnd() * 26); x.lineWidth = 1 + rnd();
    var px = rnd() * s, py = rnd() * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 4, py - 3 - rnd() * 6); x.stroke();
  }, 90);
  var soilT = tex(256, '#6e4a2f', 6000, function (x, s) {
    x.fillStyle = hsl(20 + rnd() * 16, 25 + rnd() * 25, 16 + rnd() * 26); x.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 3, 1 + rnd() * 3);
  }, 70);
  var leafT = tex(256, '#3d6b28', 2200, function (x, s) {
    x.fillStyle = hsl(80 + rnd() * 40, 40 + rnd() * 30, 16 + rnd() * 30);
    x.beginPath(); x.ellipse(rnd() * s, rnd() * s, 2 + rnd() * 4, 1 + rnd() * 2, rnd() * 3.14, 0, 6.29); x.fill();
  }, 1);
  leafT.repeat.set(4, 3);

  /* terrain */
  var rowGap = orchard ? 4 : 1.6;
  function H(x, z) {
    var base = orchard ? Math.sin(x * .05) * .7 + Math.cos(z * .04 + 1) * .9 + Math.sin((x + z) * .09) * .2
                       : Math.sin(x * .03) * .35 + Math.cos(z * .03) * .45;
    return base + (z < -50 ? (-(z + 50)) * .06 : 0);
  }
  function ridge(x) { return orchard ? 0 : .16 * Math.cos(x / rowGap * 6.2832); }
  var gw = orchard ? 420 : 160, gd = orchard ? 420 : 220, sx = orchard ? 170 : 480, sz = orchard ? 170 : 220;
  var g = new T.PlaneGeometry(gw, gd, sx, sz); g.rotateX(-Math.PI / 2);
  var p = g.attributes.position, cols = [], c = new T.Color();
  for (var i = 0; i < p.count; i++) {
    var x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z) + ridge(x));
    var v = .82 + rnd() * .1 + Math.sin(x * .11) * Math.cos(z * .09) * .08;
    if (!orchard && ridge(x) > .06) v *= .92;
    c.setRGB(v, v, v * .97); cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  var ground = new T.Mesh(g, new T.MeshStandardMaterial({ map: orchard ? grassT : soilT, vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true; scene.add(ground);

  /* helpers */
  var dummy = new T.Object3D(), meshes = [];
  function inst(geo, mat, count, cast) {
    var mm = new T.InstancedMesh(geo, mat, count);
    mm.castShadow = !!cast; mm.receiveShadow = true;
    mm.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(mm); meshes.push(mm); return mm;
  }
  function std(hex, o) { var mt = new T.MeshStandardMaterial({ color: L(hex), roughness: .85 }); for (var k in o) mt[k] = o[k]; return mt; }
  function merge(list) {
    var pos = [], nor = [], uv = [], idx = [], off = 0;
    list.forEach(function (gg) {
      var pp = gg.attributes.position, nn = gg.attributes.normal, uu = gg.attributes.uv;
      for (var i = 0; i < pp.count; i++) { pos.push(pp.getX(i), pp.getY(i), pp.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); uv.push(uu.getX(i), uu.getY(i)); }
      if (gg.index) for (var j = 0; j < gg.index.count; j++) idx.push(gg.index.getX(j) + off);
      else for (j = 0; j < pp.count; j++) idx.push(j + off);
      off += pp.count;
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    out.setIndex(idx); return out;
  }

  /* plant layout */
  var items = [], half = orchard ? 7 : 18, depth = orchard ? 24 : 75, step = orchard ? 4.3 : .95;
  for (var ix = -half; ix <= half; ix++) for (var iz = 0; iz < depth; iz++) {
    if (!orchard && rnd() < .05) continue;
    var px = ix * rowGap + (orchard ? (rnd() - .5) * .35 : 0), pz = (orchard ? 12 : 9) - iz * step + (rnd() - .5) * (orchard ? .4 : .2);
    items.push({ x: px, z: pz, y: H(px, pz) + ridge(px), s: (orchard ? .85 : .8) + rnd() * .35, r: rnd() * 6.28,
      sx: .9 + rnd() * .25, sy: .85 + rnd() * .3, sz: .9 + rnd() * .25, ph: rnd() * 6.28,
      d: ((orchard ? 12 : 9) - pz) * (orchard ? .03 : .018) + Math.abs(px) * .01 + rnd() * .25 });
  }
  var N = items.length, place;

  if (orchard) {
    /* lumpy, smooth tree canopy with leaf texture */
    var R = 1.3;
    function lump(nx, ny, nz) { return 1 + .14 * Math.sin(3.1 * nx + 1.3) * Math.cos(2.7 * nz + .4) + .1 * Math.sin(5.2 * ny + 2 * nx) + .06 * Math.sin(7.1 * nz + 3 * ny); }
    var canG = new T.SphereGeometry(R, 22, 16), cp = canG.attributes.position, vv = new T.Vector3();
    for (i = 0; i < cp.count; i++) {
      vv.fromBufferAttribute(cp, i).normalize(); var r = R * lump(vv.x, vv.y, vv.z);
      var yy = vv.y * r * (vv.y < -.2 ? .72 : .92); cp.setXYZ(i, vv.x * r, yy, vv.z * r);
    }
    canG.translate(0, 2.4, 0); canG.computeVertexNormals();
    var trunkG = merge([
      new T.CylinderGeometry(.1, .19, 1.9, 8).translate(0, .95, 0),
      new T.CylinderGeometry(.05, .08, 1, 6).rotateZ(.7).translate(.32, 1.75, 0),
      new T.CylinderGeometry(.05, .08, 1, 6).rotateZ(-.6).rotateY(1.9).translate(-.2, 1.7, .2)
    ]);
    var fruitG = new T.SphereGeometry(.1, 12, 9); fruitG.scale(.9, 1.25, .85);
    var basinG = new T.CircleGeometry(1.25, 24); basinG.rotateX(-Math.PI / 2);

    var trunks = inst(trunkG, std(0x5a3c24, { roughness: 1 }), N, true);
    var cans = inst(canG, new T.MeshStandardMaterial({ map: leafT, roughness: .9 }), N, true);
    var fruits = inst(fruitG, new T.MeshStandardMaterial({ roughness: .45 }), N * 5, false);
    var basins = inst(basinG, std(0x4a3222, { roughness: 1 }), N, false);
    var fruitPos = [];
    for (i = 0; i < N; i++) {
      var it = items[i];
      cans.setColorAt(i, c.setHSL(.22 + rnd() * .1, .35 + rnd() * .25, .55 + rnd() * .2).convertSRGBToLinear());
      dummy.position.set(it.x, it.y + .03, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(it.s); dummy.updateMatrix();
      basins.setMatrixAt(i, dummy.matrix);
      for (var kk = 0; kk < 5; kk++) {
        var a = rnd() * 6.28, ny = -.55 + rnd() * .8, rr = Math.sqrt(1 - ny * ny), nx = Math.cos(a) * rr, nz = Math.sin(a) * rr;
        var rad = R * lump(nx, ny, nz) * .97;
        fruitPos.push([nx * rad, 2.4 + ny * rad * (ny < -.2 ? .72 : .92), nz * rad]);
        fruits.setColorAt(i * 5 + kk, c.setHSL(.07 + rnd() * .07, .85, .48 + rnd() * .12).convertSRGBToLinear());
      }
    }
    var e = new T.Euler(), q = new T.Quaternion(), sv = new T.Vector3(), pv = new T.Vector3(), mtx = new T.Matrix4(), off3 = new T.Vector3();
    place = function (it, i, s, t, fruitS) {
      s = Math.max(s, .001);
      dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.r, 0); dummy.scale.setScalar(s * it.s); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      var sw = Math.sin(t * 1.3 + it.ph) * .035;
      dummy.rotation.set(sw, it.r, sw * .7); dummy.scale.set(s * it.s * it.sx, s * it.s * it.sy, s * it.s * it.sz); dummy.updateMatrix();
      cans.setMatrixAt(i, dummy.matrix);
      if (fruitS !== undefined) {
        var fs = Math.max(fruitS, .001);
        for (var kk = 0; kk < 5; kk++) {
          var fp = fruitPos[i * 5 + kk];
          off3.set(fp[0], fp[1], fp[2]).applyMatrix4(dummy.matrix);
          mtx.compose(off3, q.setFromEuler(e.set(0, it.r, 0)), sv.setScalar(fs * it.s));
          fruits.setMatrixAt(i * 5 + kk, mtx);
        }
      }
    };
    /* grass tufts near the camera */
    var tuftG = new T.ConeGeometry(.035, .32, 3); tuftG.translate(0, .16, 0);
    var TN = small ? 1800 : 4000, tufts = new T.InstancedMesh(tuftG, new T.MeshStandardMaterial({ roughness: 1 }), TN);
    for (i = 0; i < TN; i++) {
      var tx = (rnd() - .5) * 60, tz = 24 - rnd() * 50;
      dummy.position.set(tx, H(tx, tz), tz); dummy.rotation.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5);
      dummy.scale.setScalar(.6 + rnd() * .9); dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix);
      tufts.setColorAt(i, c.setHSL(.2 + rnd() * .1, .45 + rnd() * .2, .3 + rnd() * .2).convertSRGBToLinear());
    }
    tufts.receiveShadow = true; scene.add(tufts);
  } else {
    /* leafy crop plant built from curved leaves */
    var leaves = [], n = 7;
    for (i = 0; i < n; i++) {
      var lf = new T.SphereGeometry(1, 10, 6);
      lf.scale(.11, .035, .46); lf.translate(0, 0, .44);
      lf.rotateX(-(.45 + rnd() * .5)); lf.rotateY(i / n * 6.283 + rnd() * .4); lf.translate(0, .06, 0);
      leaves.push(lf);
    }
    var heart = new T.SphereGeometry(1, 8, 6); heart.scale(.08, .3, .08); heart.translate(0, .28, 0); leaves.push(heart);
    var plantG = merge(leaves); plantG.computeVertexNormals();
    var plants = inst(plantG, new T.MeshStandardMaterial({ roughness: .7, side: T.DoubleSide }), N, true);
    for (i = 0; i < N; i++) plants.setColorAt(i, c.setHSL(.22 + rnd() * .07, .5 + rnd() * .2, .3 + rnd() * .14).convertSRGBToLinear());
    place = function (it, i, s, t) {
      s = Math.max(s, .001); var sw = Math.sin(t * 1.6 + it.ph + it.z * .2) * .06;
      dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(sw, it.r, sw * .6);
      dummy.scale.set(s * it.s * 1.3, s * it.s * 1.5, s * it.s * 1.3); dummy.updateMatrix();
      plants.setMatrixAt(i, dummy.matrix);
    };
  }
  meshes.forEach(function (mm) { if (mm.instanceColor) mm.instanceColor.needsUpdate = true; });

  /* drip-irrigation lines along every row */
  var lineMat = new T.LineBasicMaterial({ color: 0x14140f, transparent: true, opacity: .6 });
  for (ix = -half; ix <= half; ix++) {
    var pts = [], lx = ix * rowGap + (orchard ? .65 : 0);
    for (var zz = 16; zz > 10 - depth * step; zz -= 1) pts.push(new T.Vector3(lx, H(lx, zz) + ridge(lx) + .05, zz));
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), lineMat));
  }

  /* sunlit pollen */
  var PC = small ? 160 : 320, pg = new T.BufferGeometry(), pp = new Float32Array(PC * 3);
  for (i = 0; i < PC; i++) { pp[i * 3] = (rnd() - .5) * 50; pp[i * 3 + 1] = rnd() * 7 + .5; pp[i * 3 + 2] = 18 - rnd() * 60; }
  pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  var pollen = new T.Points(pg, new T.PointsMaterial({ color: 0xfff1c4, size: .07, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending }));
  scene.add(pollen);

  /* growth + wind */
  var DUR = 1.2, maxD = 0; items.forEach(function (it) { maxD = Math.max(maxD, it.d); });
  function ease(t) { t = Math.min(Math.max(t, 0), 1); var c1 = 1.5; return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  var fruitDone = false;
  function update(t) {
    var growing = t < maxD + DUR + 1.5;
    for (var i = 0; i < N; i++) {
      var it = items[i];
      place(it, i, ease((t - it.d) / DUR), t, (orchard && (growing || !fruitDone)) ? ease((t - it.d - 1) / .6) : undefined);
    }
    if (!growing) fruitDone = true;
    meshes.forEach(function (mm) { mm.instanceMatrix.needsUpdate = true; });
  }

  /* camera, resize, input */
  var mx = 0, my = 0, tx2 = 0, ty2 = 0;
  function resize() {
    var w = cv.clientWidth, hh = cv.clientHeight; if (!w || !hh) return;
    small = w < 760;
    renderer.setSize(w, hh, false); cam.aspect = w / hh; cam.fov = small ? 60 : 42; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  if (fine) addEventListener('mousemove', function (ev) { tx2 = ev.clientX / innerWidth - .5; ty2 = ev.clientY / innerHeight - .5; }, { passive: true });

  function frame(t) {
    update(t);
    mx += (tx2 - mx) * .035; my += (ty2 - my) * .035;
    var sy = Math.min(scrollY, 900) * .004;
    if (orchard) {
      cam.position.set(2 + Math.sin(t * .06) * .6 + mx * 1.6, 6.2 + sy - my * .8, 27 - Math.sin(t * .045) * 2.5);
      cam.lookAt(2 + mx * 3, 1.6, -40);
    } else {
      cam.position.set(Math.sin(t * .05) * 1.2 + mx * 2, 3.1 + sy - my * .7, 15 - Math.sin(t * .04) * 1.5);
      cam.lookAt(mx * 3, .4, -40);
    }
    sky.position.copy(cam.position);
    var a = pollen.geometry.attributes.position.array;
    for (var i = 0; i < PC; i++) {
      a[i * 3] += Math.sin(t * .5 + i) * .005 + .004; a[i * 3 + 1] += Math.cos(t * .4 + i * .3) * .003;
      if (a[i * 3] > 25) a[i * 3] = -25;
    }
    pollen.geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, cam);
    if (!cv.classList.contains('ready')) cv.classList.add('ready');
  }

  var running = true, start = performance.now(), queued = false;
  function loop() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false; if (!running) return;
      frame((performance.now() - start) / 1000); loop();
    });
  }
  if (reduce) { frame(99); addEventListener('resize', function () { frame(99); }); }
  else {
    new IntersectionObserver(function (es) { running = es[0].isIntersecting; if (running) loop(); }).observe(cv);
    loop();
  }
})();
