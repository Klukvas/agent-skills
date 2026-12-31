// The cat as a vinyl figure: a body that is re-skinned for every frame and a head that only turns.
import * as THREE from "three";
import { skin, blend, ball, egg, rod } from "./skin.js";

const { lerp, clamp, add, norm } = window.Acting;
const FUR = "#dc7012", STRIPE = "#7d2805", WHITE = "#e3e6ea", PINK = "#d97b7e", INK = "#14171b";
const EYE = { x: 0.225, y: 0.05, z: 0.375, r: 0.14 };
const CLEAR = 0.06; // "not a mark here"

// mark.x < 0 stripe, mark.y < 0 white, mark.z < 0 pink; the edge is cut in the shader, so it is always sharp.
function vinyl() {
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.26 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { fur: { value: new THREE.Color(FUR) }, stripe: { value: new THREE.Color(STRIPE) }, white: { value: new THREE.Color(WHITE) }, pink: { value: new THREE.Color(PINK) } });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 mark; varying vec3 vMark;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMark = mark;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMark; uniform vec3 fur, stripe, white, pink;")
      .replace("#include <color_fragment>", "vec3 cut = 1.0 - smoothstep(vec3(-0.004), vec3(0.004), vMark);\ndiffuseColor.rgb = mix(mix(mix(fur, stripe, cut.x), white, cut.y), pink, cut.z);");
  };
  return material;
}

function headShape(x, y, z) {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0, 0], [0.6, 0.5, 0.5]);
  const [ear] = rod(ax, y, z * 1.5, [0.35, 0.3, -0.03], [0.485, 0.72, -0.06], 0.235, 0.042);
  const [hollow] = rod(ax, y, z * 1.2, [0.37, 0.36, 0.17], [0.49, 0.68, 0.06], 0.13, 0.012);
  d = blend(d, Math.max(ear * 0.8, -hollow), 0.05);
  d = blend(d, egg(ax, y, z, [0.085, -0.2, 0.43], [0.135, 0.1, 0.12]), 0.035);
  return blend(d, ball(x, y, z, [0, -0.275, 0.38], 0.08), 0.1);
}
function headMarks(x, y, z) {
  const ax = Math.abs(x);
  const bar = (cx, cy, half, width, slope) => Math.abs(cx) - width * (1 - (Math.min(1, Math.abs(cy) / half)) ** 2) + (Math.abs(cy) > half ? 0.03 : 0) + slope;
  let stripe = CLEAR;
  if (z > -0.15 && ax < 0.3) stripe = Math.min(bar(x, y - 0.34, 0.15, 0.028, 0), bar(ax - 0.13 - (y - 0.34) * 0.2, y - 0.35, 0.12, 0.026, 0));
  if (ax > 0.38 && y < 0.2) stripe = Math.min(stripe, bar(y - 0.0 - (ax - 0.5) * 0.15, ax - 0.55, 0.16, 0.024, 0), bar(y + 0.12 - (ax - 0.5) * 0.25, ax - 0.54, 0.14, 0.022, 0));
  const muzzle = egg(ax, y, z, [0.085, -0.2, 0.43], [0.155, 0.118, 0.16]);
  const chin = ball(x, y, z, [0, -0.27, 0.41], 0.09);
  const [hollow] = rod(ax, y, z * 1.2, [0.37, 0.36, 0.17], [0.49, 0.68, 0.06], 0.13, 0.012);
  return [stripe, Math.min(muzzle, chin), z > 0 ? Math.max(hollow - 0.004, (0.37 - y) * 0.7) : CLEAR];
}

function bodyShape(pose) {
  const tail = new THREE.CatmullRomCurve3(pose.tail.map((p) => new THREE.Vector3(...p))).getPoints(24).map((p) => p.toArray());
  const { chestPos: c, haunch: h, armA, armB } = pose;
  const neck = add(pose.headPos, [0, -0.32, -0.06]);
  const parts = (x, y, z) => {
    let torso = blend(egg(x, y, z, [c[0], c[1] - 0.04, c[2]], [0.35, 0.42, 0.33]), egg(x, y, z, [h[0], h[1] - 0.02, h[2]], [0.5, 0.46, 0.44]), 0.3);
    torso = blend(torso, rod(x, y, z, c, neck, 0.27, 0.22)[0], 0.12);
    const thigh = egg(Math.abs(x - h[0]), y, z, [0.35, 0.27, 0.12], [0.21, 0.27, 0.3]);
    const foot = egg(Math.abs(x - h[0]), y, z, [0.4, 0.085, 0.36], [0.13, 0.09, 0.19]);
    torso = blend(blend(torso, thigh, 0.09), foot, 0.05);
    const limb = ([a, b, p]) => {
      const [upper, u] = rod(x, y, z, a, b, 0.155, 0.125), [lower, v] = rod(x, y, z, b, p, 0.125, 0.1);
      const paw = egg(x, y, z, add(p, [0.01, -0.005, 0.03]), [0.125, 0.108, 0.135]);
      return [blend(blend(upper, lower, 0.05), paw, 0.05), upper < lower ? u : 1 + v];
    };
    const [left, leftAt] = limb(armA), [right, rightAt] = limb(armB);
    let back = 9, at = 0;
    for (let i = 0; i < tail.length - 1; i++) { const [d, u] = rod(x, y, z, tail[i], tail[i + 1], lerp(0.11, 0.09, i / 24), lerp(0.11, 0.09, (i + 1) / 24)); if (d < back) { back = d; at = ((i + u) * 14) / (tail.length - 1); } }
    return { torso, foot, left, leftAt, right, rightAt, back, at };
  };
  const distance = (x, y, z) => { const p = parts(x, y, z); return blend(blend(blend(p.torso, p.back, 0.06), p.left, 0.03), p.right, 0.03); };
  const ring = (at, places, half, scale) => Math.min(...places.map((place) => Math.abs(at - place) * scale - half));
  const marks = (x, y, z) => {
    const p = parts(x, y, z), nearest = Math.min(p.torso, p.left, p.right, p.back);
    const bib = egg(x, y, z, [c[0] + 0.01, c[1] + 0.03, c[2] + 0.34], [0.19, 0.29, 0.2]);
    const next = [p.torso, p.left, p.right, p.back].sort((a, b) => a - b)[1];
    const seam = 0.03 - (next - nearest); // stripes stop just before a joint, so no pattern is cut in half
    const chest = p.torso < 0.1 && nearest !== p.back ? bib : CLEAR;
    if (nearest === p.back) return [Math.max(seam, ring(p.at, [3.4, 5.4, 7.4, 9.4], 0.034, 0.13)), (12.1 - p.at) * 0.13, CLEAR];
    if (nearest === p.left) return [Math.max(seam, ring(p.leftAt, [1.02, 1.36], 0.028, 0.42)), Math.min(chest, ball(x, y, z, add(armA[2], [0, -0.03, 0.05]), 0.19)), CLEAR];
    if (nearest === p.right) return [Math.max(seam, ring(p.rightAt, [1.02, 1.36], 0.028, 0.42)), Math.min(chest, ball(x, y, z, add(armB[2], [0, -0.03, 0.05]), 0.19)), CLEAR];
    const side = Math.abs(x - lerp(h[0], c[0], clamp((y - 0.45) / 0.5)));
    const wave = Math.abs((((y - 0.06 + side * 0.12) / 0.19) % 1) - 0.5) * 0.19;
    const taper = clamp((side - 0.2 + Math.max(0, z) * 0.25) / 0.2) * 0.034;
    return [y > 0.24 && y < 1.1 && taper > 0.002 ? Math.max(seam, wave - taper) : CLEAR, Math.min(bib, p.foot - 0.022), CLEAR];
  };
  return { distance, marks };
}

export function createCat() {
  const group = new THREE.Group(), fur = vinyl();
  const plain = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.3, envMapIntensity: 0.26, ...extra });
  const body = new THREE.Mesh(new THREE.BufferGeometry(), fur);
  body.frustumCulled = false;
  const head = new THREE.Group();
  head.add(new THREE.Mesh(skin(headShape, [-0.78, -0.62, -0.62], [0.78, 0.9, 0.68], 0.017, headMarks), fur));

  // plain black plus one painted glint: a shiny pupil would show every lamp position as a dot
  const gloss = new THREE.MeshBasicMaterial({ color: INK });
  const eyes = [-1, 1].map((side) => {
    const socket = new THREE.Group();
    socket.position.set(side * EYE.x, EYE.y, EYE.z); socket.rotation.y = side * 0.32;
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(EYE.r, 48, 32), plain("#f2f4f6", { roughness: 0.3, clearcoatRoughness: 0.3 }));
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(EYE.r * 1.02, 48, 24, 0, Math.PI * 2, 0, 0.66), gloss);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(EYE.r * 1.035, 20, 10, 0, Math.PI * 2, 0, 0.16), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(EYE.r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), plain(FUR, { roughness: 0.46, side: THREE.DoubleSide }));
    socket.add(ballMesh, pupil, glint, lid); head.add(socket);
    return { side, socket, pupil, glint, lid };
  });
  const nose = new THREE.Mesh(skin((x, y, z) => blend(egg(x, y, z, [0, 0.012, 0], [0.062, 0.03, 0.04]), egg(x, y, z, [0, -0.02, 0], [0.026, 0.036, 0.034]), 0.03), [-0.1, -0.1, -0.08], [0.1, 0.1, 0.08], 0.012), plain(PINK, { roughness: 0.25 }));
  nose.position.set(0, -0.098, 0.53); head.add(nose);

  const front = (x, y) => { let z = 0.75; for (let i = 0; i < 40; i++) z -= headShape(x, y, z) * 0.8; return z; };
  const mouths = [-1, 1].map((side) => { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), plain("#5a2412")); head.add(mesh); return { side, mesh }; });
  const hair = plain("#6b5a52", { roughness: 0.5 });
  [-1, 1].forEach((side) => [0, 1, 2].forEach((i) => {
    const root = [side * 0.17, -0.165 - i * 0.04]; const z = front(...root) - 0.01;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...root, z), new THREE.Vector3(side * 0.45, -0.1 - i * 0.075, z + 0.02), new THREE.Vector3(side * 0.76, -0.14 - i * 0.1, z - 0.16));
    head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.0055, 8), hair));
  }));
  group.add(body, head);
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  eyes.forEach(({ pupil, glint }) => [pupil, glint].forEach((mesh) => { mesh.castShadow = mesh.receiveShadow = false; }));

  const up = new THREE.Vector3(0, 1, 0), aim = new THREE.Vector3();
  function set(pose) {
    const { distance, marks } = bodyShape(pose);
    body.geometry.dispose();
    body.geometry = skin(distance, [-1.62, -0.06, -0.62], [0.86, 1.62, 0.86], 0.034, marks);
    const m = pose.headRot;
    head.matrixAutoUpdate = false;
    head.matrix.set(m[0], m[1], m[2], pose.headPos[0], m[3], m[4], m[5], pose.headPos[1], m[6], m[7], m[8], pose.headPos[2], 0, 0, 0, 1);
    eyes.forEach(({ side, socket, pupil, glint, lid }) => {
      aim.set(...norm([pose.gaze[0] * 0.72, pose.gaze[1] * 0.9, 1])).applyAxisAngle(up, -socket.rotation.y * 0.55);
      pupil.quaternion.setFromUnitVectors(up, aim);
      glint.quaternion.setFromUnitVectors(up, aim.clone().add(new THREE.Vector3(-0.2, 0.3, 0)).normalize());
      lid.rotation.set(THREE.MathUtils.degToRad(lerp(-66, 74, clamp(pose.lid, -0.1, 1))), 0, side * 0.06);
    });
    mouths.forEach(({ side, mesh }) => {
      const points = Array.from({ length: 9 }, (_, i) => { const k = i / 8, x = side * 0.135 * k, y = -0.165 - Math.sin(k * Math.PI * 0.84) * 0.05 + pose.smile * 0.055 * k * k; return new THREE.Vector3(x, y, front(x, y) + 0.001); });
      mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.0085, 8);
    });
  }
  return { group, set };
}
