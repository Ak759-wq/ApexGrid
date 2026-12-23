import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export async function scene(host, color, parts, ctrl, cancel) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.02, 100),
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  host.appendChild(renderer.domElement);
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pm.fromScene(room);
  scene.environment = env.texture;
  room.dispose();
  pm.dispose();
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 1;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.enableDamping = true;
  const vec = (...x) => new T.Vector3(...x),
    body = new T.Group();
  scene.add(body);
  const mat = (c, m = 0.2, r = 0.36) =>
    new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
  const targetPaint = new T.Color(color);
  const paint = mat(color, 0.55, 0.19),
    black = mat(0x101216, 0.4),
    tyre = mat(0x101012, 0.1, 0.76),
    chrome = mat(0x84888b, 0.8),
    glass = mat(0x03060c, 0.3, 0.1),
    stripe = mat(0xffba21);
  const groups = parts.map(() => new T.Group());
  body.add(...groups);
  function mesh(g, m, x, y, z, index) {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, z);
    (groups[index] || body).add(obj);
    return obj;
  }
  const box = (x, y, z, w, h, d, m, n) =>
    mesh(new T.BoxGeometry(w, h, d), m, x, y, z, n);
  const oval = (x, y, z, w, h, d, m, n) => {
    const o = mesh(new T.SphereGeometry(1, 42, 26), m, x, y, z, n);
    o.scale.set(w, h, d);
    return o;
  };
  function rod(a, b, width, m, n) {
    const v = vec(...a),
      u = vec(...b),
      mid = v.clone().lerp(u, 0.5),
      o = mesh(
        new T.CylinderGeometry(width, width, v.distanceTo(u), 12),
        m,
        ...mid.toArray(),
        n,
      );
    o.quaternion.setFromUnitVectors(vec(0, 1, 0), u.sub(v).normalize());
    return o;
  }
  function shell(stations, m, n) {
    let pos = [],
      ix = [];
    const N = 40;
    stations.forEach(([x, y, w, h], i) => {
      for (let j = 0; j < N; j++) {
        const a = (j * 2 * Math.PI) / N;
        pos.push(x, y + h * Math.sin(a), w * Math.cos(a));
        let k = i * N + j,
          l = i * N + ((j + 1) % N);
        if (i) ix.push(k - N, k, l, l, l - N, k - N);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    m.side = T.DoubleSide;
    mesh(g, m, 0, 0, 0, n);
  }
  if (import.meta.env.VITE_MODEL_URL) {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const model = await new GLTFLoader().loadAsync(
      import.meta.env.VITE_MODEL_URL,
    );
    body.add(model.scene);
  } else {
    shell(
      [
        [-2.76, 0.22, 0.018, 0.018],
        [-2.65, 0.24, 0.11, 0.07],
        [-2.05, 0.39, 0.14, 0.114],
        [-1.45, 0.47, 0.185, 0.149],
        [-1.03, 0.48, 0.27, 0.217],
        [-0.78, 0.45, 0.33, 0.3],
        [-0.3, 0.43, 0.364, 0.293],
        [0.44, 0.405, 0.335, 0.31],
        [1.84, 0.36, 0.13, 0.16],
        [2.1, 0.38, 0.03, 0.04],
      ],
      paint,
      3,
    );
    box(0.49, 0.105, 0, 3.18, 0.07, 1.59, black, 5);
    box(1.91, 0.16, 0, 0.79, 0.05, 1.25, black, 6).rotation.z = 0.21;
    shell(
      [
        [-0.47, 0.37, 0.4, 0.22],
        [-0.3, 0.44, 0.77, 0.224],
        [0.4, 0.465, 0.788, 0.231],
        [1.2, 0.35, 0.56, 0.16],
        [1.68, 0.31, 0.27, 0.144],
      ],
      paint,
      4,
    );
    shell(
      [
        [0.04, 0.63, 0.29, 0.305],
        [0.19, 0.78, 0.225, 0.438],
        [0.55, 0.725, 0.23, 0.42],
        [1.32, 0.604, 0.17, 0.256],
        [2, 0.5, 0.053, 0.1],
      ],
      paint,
      10,
    );
    oval(-0.29, 0.724, 0, 0.455, 0.084, 0.274, glass, 3);
    oval(0.172, 1.09, 0, 0.19, 0.149, 0.169, black, 11);
    oval(0.059, 1.094, 0, 0.12, 0.11, 0.121, glass, 11);
    rod([-0.71, 0.718, 0], [-0.625, 0.97, 0], 0.024, black, 2);
    rod([-0.57, 0.749, -0.14], [-0.57, 0.749, 0.14], 0.05, black, 12);
    const path = new T.CatmullRomCurve3(
      [
        [0.07, 0.758, -0.292],
        [-0.235, 0.913, -0.287],
        [-0.62, 0.97, 0],
        [-0.235, 0.913, 0.287],
        [0.07, 0.758, 0.292],
      ].map((x) => vec(...x)),
    );
    mesh(new T.TubeGeometry(path, 42, 0.03, 10, false), black, 0, 0, 0, 2);
    for (let j = 0; j < 4; j++) {
      box(
        -2.59 + 0.11 * j,
        0.126 + 0.04 * j,
        0,
        0.17,
        0.035,
        1.87,
        j === 3 ? paint : black,
        0,
      ).rotation.z = 0.2;
      box(
        2.16 + 0.073 * j,
        0.87 + 0.063 * j,
        0,
        0.18,
        0.038,
        1.054,
        j === 3 ? paint : black,
        1,
      ).rotation.z = 0.35;
    }
    for (const s of [-1, 1]) {
      box(-2.44, 0.193, s * 0.939, 0.54, 0.23, 0.027, paint, 0);
      box(2.2, 0.84, s * 0.53, 0.47, 0.5, 0.024, black, 1);
      rod([1.91, 0.42, s * 0.1], [2.18, 0.91, s * 0.1], 0.045, black, 1);
      rod([-0.7, 0.63, s * 0.26], [-0.59, 0.733, s * 0.515], 0.017, black, 3);
      box(-0.58, 0.74, s * 0.52, 0.09, 0.07, 0.162, black, 3);
      oval(-0.36, 0.482, s * 0.492, 0.073, 0.133, 0.247, glass, 4);
      for (const x of [-1.65, 1.62]) {
        const z = 0.826 * s,
          w = x < 0 ? 0.31 : 0.375;
        for (const v of [-1, 1])
          for (const h of [0.255, 0.498])
            rod([x + 0.44 * v, h, s * 0.14], [x, h, z], 0.021, black, 7);
        box(x, 0.39, 0.647 * s, 0.19, 0.203, 0.076, black, 8);
        const wheel = (r, d, m, offset) => {
          const o = mesh(
            new T.CylinderGeometry(r, r, d, 72),
            m,
            x,
            0.37,
            z + offset * s,
            9,
          );
          o.rotation.x = Math.PI / 2;
          return o;
        };
        wheel(0.37, w, tyre, 0);
        wheel(0.245, w + 0.012, black, 0);
        wheel(0.059, w + 0.025, chrome, 0);
        for (let j = 0; j < 14; j++) {
          const a = (j * Math.PI) / 7;
          box(
            x + 0.133 * Math.sin(a),
            0.37 + 0.133 * Math.cos(a),
            z + s * (w / 2 + 0.01),
            0.022,
            0.164,
            0.012,
            chrome,
            9,
          ).rotation.z = -a;
        }
        for (const r of [0.276, 0.324])
          mesh(
            new T.TorusGeometry(r, 0.006, 6, 64),
            stripe,
            x,
            0.37,
            z + (w / 2 + 0.003) * s,
            9,
          );
      }
    }
  }
  const light = new T.DirectionalLight(0xffffff, 2.1);
  light.position.set(-3, 4, 3);
  const rim = new T.DirectionalLight(0xb6d9ff, 2.6);
  rim.position.set(2, 3.5, -4);
  scene.add(light, rim);
  const warm = new T.Color(0xff943e),
    cool = new T.Color(0x67bdff),
    neutral = new T.Color(0xffffff);
  const marker = mesh(
    new T.SphereGeometry(0.068, 24, 20),
    new T.MeshBasicMaterial({ color: 0xff8e00 }),
    0,
    0,
    0,
  );
  const shadow = mesh(
    new T.PlaneGeometry(6.7, 3.5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.84*(1.-smoothstep(.14,.5,length(v-.5))));}",
    }),
    0,
    0.004,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  let pos,
    focus,
    prev = -1,
    active = true,
    frame;
  const center = vec(0, 0.47, 0),
    base = vec(-5, 2.65, 6.6);
  camera.position.copy(base);
  controls.target.copy(center);
  function command(type) {
    focus = center.clone();
    pos = {
      Reset: base,
      Front: vec(-6, 1, 0),
      Rear: vec(6, 1, 0),
      Side: vec(0, 1.15, 8.8),
      Top: vec(0, 9, 0.001),
    }[type];
    if (!pos) {
      focus = controls.target.clone();
      pos = camera.position.clone().lerp(focus, type === "in" ? 0.2 : -0.2);
    }
  }
  ctrl.current = { ...ctrl.current, command };
  controls.addEventListener("start", () => {
    pos = null;
  });
  const resize = new ResizeObserver(() => {
    let w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / h;
    camera.fov = w / h < 1.3 ? 46 : 33;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resize.observe(host);
  const io = new IntersectionObserver(([e]) => (active = e.isIntersecting));
  io.observe(host);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function render() {
    frame = requestAnimationFrame(render);
    if (!active || cancel()) return;
    const { part, light: mode, explode } = ctrl.current;
    light.color.lerp(
      mode === "Sunset" ? warm : mode === "Cool" ? cool : neutral,
      reduced ? 1 : 0.09,
    );
    if (ctrl.current.teamColor)
      paint.color.lerp(
        targetPaint.set(ctrl.current.teamColor),
        reduced ? 1 : 0.13,
      );
    marker.visible = part >= 0;
    groups.forEach((g, i) => {
      const [, x, y, z] = parts[i];
      g.position.lerp(
        explode ? vec(x * 0.37, y * 0.9, z * 0.57) : vec(0, 0, 0),
        reduced ? 1 : 0.09,
      );
      if (i === part) marker.position.set(x, y, z).add(g.position);
    });
    if (part !== prev) {
      prev = part;
      if (part >= 0) {
        focus = marker.position.clone();
        pos = focus.clone().add(vec(part === 1 ? 1.5 : -1.5, 1.25, 2.65));
      } else command("Reset");
    }
    if (pos) {
      camera.position.lerp(pos, reduced ? 1 : 0.11);
      controls.target.lerp(focus, reduced ? 1 : 0.11);
      if (camera.position.distanceTo(pos) < 0.005) pos = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  render();
  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    resize.disconnect();
    controls.dispose();
    body.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose?.();
    });
    env.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
