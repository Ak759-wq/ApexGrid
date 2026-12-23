import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const vec = (...x) => new T.Vector3(...x);
const center = vec(0, 0.49, 0);
const angles = {
  Reset: [-0.89, 0.48, 1],
  Front: [-1, 0.12, 0],
  Rear: [1, 0.12, 0],
  Side: [0, 0.095, 1],
  Top: [0, 1, 0.0001],
};
function dispose(root) {
  const resources = new Set();
  root.traverse((o) => {
    if (o.geometry) resources.add(o.geometry);
    if (!o.material) return;
    for (const m of [].concat(o.material)) {
      resources.add(m);
      for (const prop of Object.values(m))
        if (prop?.isTexture) resources.add(prop);
    }
  });
  for (const r of resources) {
    r.dispose();
    r.image?.close?.();
  }
}

// The body, wings and wheel hubs use different origins across the eleven models.
// Centre each car in metres and travel in world coordinates, above any quantized meshes.
function assemble(car, custom, url) {
  // Several exports keep the wing skin in Body and only its decals in
  // the named wing node. Only move independently modelled assemblies.
  const gp4 = /\/(alpine-a526|racing-bulls-vcarb03)\.glb$/.test(url);
  const freeFront =
    gp4 ||
    /\/(mclaren-mcl40|ferrari-sf26|aston-martin-amr26|haas-vf26|williams-fw48|redbull-rb22)\.glb$/.test(
      url,
    );
  const bounds = new T.Box3().setFromObject(car, true);
  const shift = bounds.getCenter(vec()).negate();
  shift.y = -bounds.min.y;
  car.position.add(shift);
  const pieces = [];
  const wheels = [];
  car.updateMatrixWorld(true);
  car.traverse((obj) => {
    if (!custom) {
      const wheel = /^([FR])([LR])_Wheel/.exec(obj.name);
      if (wheel) {
        const p = new T.Box3().setFromObject(obj, true).getCenter(vec());
        wheels.push(p);
        pieces.push({
          obj,
          origin: obj.position.clone(),
          offset: vec(0, 0.04, Math.sign(p.z) * 0.63),
        });
      } else if (/front_wing/i.test(obj.name) || /rear_wing/i.test(obj.name)) {
        const front = /front_wing/i.test(obj.name);
        if (front ? !freeFront : !gp4) return;
        pieces.push({
          obj,
          origin: obj.position.clone(),
          part: front ? 0 : 1,
          offset: front ? vec(-0.58, 0.08, 0) : vec(0.48, 0.34, 0),
        });
      }
    }
    if (!obj.isMesh || custom) return;
    const m = obj.material,
      name = m.name.toLowerCase();
    if (m.map) m.map.anisotropy = 4;
    if (m.alphaTest > 0) m.alphaToCoverage = true;
    if (/tyre|tread|sidewall/.test(name)) {
      m.roughness = 0.77;
      m.metalness = 0.02;
    } else if (/decal|sticker|logo|number/.test(name)) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -1;
      m.roughness = 0.43;
    } else if (/paint|body|chassis|livery|\.tga/.test(name)) {
      m.roughness = 0.29;
      m.metalness = 0.18;
    } else if (/carbon/.test(name)) {
      m.roughness = 0.47;
      m.metalness = 0.18;
    }
  });
  return { pieces, wheels, half: bounds.getSize(vec()).multiplyScalar(0.5) };
}

// Layer soft contact shadows under the floor, wing and actual wheel contact patches.
function footprint(wheels) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.translate(512, 256);
  ctx.scale(128, 128);
  function shade(x, z, rx, rz, a) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(rx, rz);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [t, f] of [
      [0, 1],
      [0.42, 0.88],
      [0.68, 0.47],
      [1, 0],
    ])
      g.addColorStop(t, "rgba(0,0,0," + a * f + ")");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  shade(0, 0, 3.65, 1.65, 0.61);
  shade(0.42, 0, 2.15, 1.06, 0.91);
  shade(-1.35, 0, 1.33, 0.51, 0.72);
  shade(-2.37, 0, 0.5, 1.23, 0.7);
  for (const w of wheels) {
    shade(w.x, w.z, 0.55, 0.42, 0.5);
    shade(w.x, w.z, 0.22, 0.26, 0.86);
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(8, 4),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.006;
  return mesh;
}
export async function scene(host, url, parts, ctrl, signal, custom, compact) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  let car;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw Error("Car unavailable");
    const data = await response.arrayBuffer();
    signal.throwIfAborted();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    car = (await loader.parseAsync(data, new URL(".", response.url).href))
      .scene;
    signal.throwIfAborted();
  } catch (e) {
    if (car) dispose(car);
    renderer.dispose();
    renderer.forceContextLoss();
    throw e;
  }
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.025, 90);
  const samples = Math.max(1.35, Math.min(1.85, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer),
    env = pm.fromScene(room, 0.025, 0.1, 100, { size: 64 });
  stage.environment = env.texture;
  stage.environmentIntensity = 0.92;
  room.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xffffff, 2.0);
  key.position.set(-3, 5, 2);
  const edge = new T.DirectionalLight(0xdbe9ff, 3.0);
  edge.position.set(2, 3, -4);
  const { pieces, wheels, half } = assemble(car, custom, url);
  const shadow = footprint(wheels);
  const pin = new T.Mesh(
    new T.SphereGeometry(0.035, 20, 12),
    new T.MeshBasicMaterial({
      color: 0xffca26,
      depthTest: false,
      toneMapped: false,
    }),
  );
  pin.renderOrder = 99;
  stage.add(car, shadow, key, edge, pin);
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 0.72;
  controls.maxDistance = 25;
  controls.maxPolarAngle = Math.PI * 0.51;
  controls.target.copy(center);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tones = { Studio: 0xffffff, Sunset: 0xffa05b, Cool: 0x78bcff };
  let lastFrame = 0,
    updating = false,
    view = "Reset",
    goal,
    amount = 0,
    frame,
    first = true;
  const focus = vec();
  const hw = wheels.find((p) => p.x < 0 && p.z > 0);
  const explosion = (i) =>
    i === 9
      ? vec(0, 0.04, 0.63)
      : pieces.find((p) => p.part === i)?.offset || vec();
  function partPoint(i) {
    const [, , x, y, z] = parts[i];
    if (i === 9 && hw) return hw.clone().setZ(hw.z + 0.18);
    return vec(x, y, z);
  }
  function fit(name) {
    const expanded = ctrl.current.explode;
    const axis = vec(...angles[name]).normalize();
    const right = vec().crossVectors(camera.up, axis).normalize();
    const up = vec().crossVectors(axis, right);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const wide =
      tan *
      camera.aspect *
      (compact
        ? 0.83
        : expanded || name === "Rear" || name === "Front"
          ? 0.86
          : 0.96);
    const high = tan * (compact ? 0.86 : height < 480 ? 0.62 : 0.7);
    focus.copy(center);
    if (expanded) focus.y += 0.13;
    if (name === "Reset") focus.x = expanded ? -0.08 : -0.22;
    let distance = 0;
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1]) {
        const corners = [
          [
            sign * (half.x + (expanded ? 0.58 : 0)),
            sign < 0 ? 0.14 : 1.02,
            side * (sign < 0 ? 0.95 : 0.57),
          ],
          [sign * 2.16, 0, side * (expanded ? 1.7 : 1.06)],
          [sign * 2.16, 0.78, side * (expanded ? 1.7 : 1.06)],
          [0.18, 1.26, side * 0.15],
          [half.x + (expanded ? 0.48 : 0), expanded ? 1.48 : 1.1, side * 0.6],
          [-half.x - (expanded ? 0.58 : 0), 0.1, side * 0.95],
        ];
        for (const p of corners) {
          const v = vec(...p).sub(focus);
          distance = Math.max(
            distance,
            v.dot(axis) +
              Math.max(
                Math.abs(v.dot(right)) / wide,
                Math.abs(v.dot(up)) / high,
              ),
          );
        }
      }
    }
    goal = focus.clone().addScaledVector(axis, distance);
  }
  function command(type) {
    lastFrame = performance.now();
    view = type;
    if (angles[type]) fit(type);
    else if (type === "part" && ctrl.current.part >= 0) {
      const i = ctrl.current.part;
      focus
        .copy(partPoint(i))
        .addScaledVector(explosion(i), Number(ctrl.current.explode));
      const dir =
        i === 1 || i === 6
          ? [1.4, 0.95, 2]
          : i === 12 || i === 3
            ? [1, 1.55, 0.58]
            : i === 11
              ? [-1.5, 0.75, 0.6]
              : [-1.3, 0.94, 2];
      goal = focus
        .clone()
        .add(vec(...dir).multiplyScalar(Math.max(1, 1 / camera.aspect)));
    } else {
      focus.copy(controls.target);
      goal = camera.position.clone().lerp(focus, type === "in" ? 0.22 : -0.25);
    }
    request();
  }
  function update(reset = false) {
    const state = ctrl.current;
    pin.visible = state.part >= 0;
    key.color.set(tones[state.light] || tones.Studio);
    if (reset) command(pin.visible ? "part" : "Reset");
    request();
  }
  function request() {
    if (!updating && !frame && !signal.aborted)
      frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = null;
    const { part, explode } = ctrl.current;
    const now = performance.now();
    const blend =
      first || reduced
        ? 1
        : 1 - Math.exp(-Math.min(230, Math.max(16, now - lastFrame)) / 75);
    lastFrame = now;
    first = false;
    if (goal) {
      camera.position.lerp(goal, blend);
      controls.target.lerp(focus, blend);
      if (camera.position.distanceTo(goal) < 0.003) {
        camera.position.copy(goal);
        controls.target.copy(focus);
        goal = null;
      } else request();
    }
    const next = Number(explode);
    amount += (next - amount) * blend;
    if (Math.abs(next - amount) > 0.002) request();
    else amount = next;
    for (const { obj, origin, offset } of pieces)
      obj.position.copy(origin).addScaledVector(offset, amount);
    shadow.material.opacity = 1 - 0.58 * amount;
    if (part >= 0)
      pin.position
        .copy(partPoint(part))
        .addScaledVector(explosion(part), amount);
    updating = true;
    controls.update();
    updating = false;
    renderer.render(stage, camera);
  }
  let width, height;
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h || (width === w && height === h)) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(samples, Math.sqrt(2200000 / (w * h))));
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(0.31 / Math.min(1.7, camera.aspect)),
    );
    if (!compact) camera.setViewOffset(w, h, 0, Math.min(h * 0.075, 32), w, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (angles[view]) fit(view);
    request();
  }
  controls.addEventListener("start", () => {
    goal = null;
    view = "orbit";
  });
  controls.addEventListener("change", request);
  const resize = new ResizeObserver(size);
  ctrl.current = { ...ctrl.current, command, update };
  size();
  update(true);
  cancelAnimationFrame(frame);
  draw();
  resize.observe(host);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    controls.dispose();
    dispose(stage);
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
