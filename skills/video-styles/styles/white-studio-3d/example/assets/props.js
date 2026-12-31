// Everything that is not the cat: the white cove, the table, the glass and its water.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { skin, blend, ball, egg } from "./skin.js";

const { FLOOR, TABLE_END, GLASS, clamp, lerp } = window.Acting;
const WATER = "#1f93dc";

// Floor and wall are one bent sheet, so there is no horizon line.
export function createCove() {
  const back = -5.5, bend = 3.2, profile = [];
  profile.push([9, FLOOR], [back + bend, FLOOR]);
  for (let i = 1; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); profile.push([back + bend - Math.sin(a) * bend, FLOOR + (1 - Math.cos(a)) * bend]); }
  profile.push([back, 12]);
  const position = profile.flatMap(([z, y]) => [-14, y, z, 14, y, z]);
  const index = profile.slice(1).flatMap((_, i) => { const a = i * 2; return [a, a + 1, a + 2, a + 1, a + 3, a + 2]; });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  // the wall gets its own light, as in a real studio: it turns white without washing out the subject
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(profile.flatMap(([, y]) => Array(6).fill(1 + 0.42 * clamp((y - FLOOR) / 3))), 3));
  geometry.setIndex(index); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: "#f3f4f6", vertexColors: true, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

export function createTable() {
  const group = new THREE.Group();
  const lacquer = new THREE.MeshPhysicalMaterial({ color: "#33475c", roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.25, envMapIntensity: 0.3 });
  const width = 2.16, depth = 1.4;
  const top = new THREE.Mesh(new RoundedBoxGeometry(width, 0.11, depth, 6, 0.05), lacquer);
  top.position.set(TABLE_END - width / 2, -0.055, 0.1); group.add(top);
  const height = -FLOOR - 0.1;
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, height, 32), lacquer);
    leg.position.set(top.position.x + sx * (width / 2 - 0.2), -0.1 - height / 2, 0.1 + sz * (depth / 2 - 0.2)); group.add(leg);
  });
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return group;
}

export function createGlass() {
  const { height: h, top, bottom } = GLASS, wall = 0.017;
  const profile = [[0, 0], [bottom - 0.02, 0], [bottom, 0.018], [top - 0.003, h - 0.01], [top - wall / 2, h], [top - wall, h - 0.01], [bottom - wall + 0.002, 0.07], [bottom - wall - 0.02, 0.055], [0, 0.055]];
  const shell = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 96),
    new THREE.MeshPhysicalMaterial({ color: "#ffffff", transmission: 1, roughness: 0, ior: 1.47, thickness: 0.05, attenuationColor: "#9cc4cf", attenuationDistance: 1.6, envMapIntensity: 1.1, specularIntensity: 1 }));
  // glass on white is only visible by its dark edges, so they are drawn in: strong where the wall is seen edge-on
  const edge = new THREE.Mesh(shell.geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN, vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.10, 0.17, 0.21), 0.9 * pow(f, 2.4)); }",
  }));
  edge.renderOrder = 2;
  const inner = (y) => lerp(bottom, top, y / h) - wall - 0.003;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1), new THREE.MeshPhysicalMaterial({ color: WATER, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.35 }));
  const unit = water.geometry.attributes.position.array.slice();
  const group = new THREE.Group(); group.add(shell, edge, water);

  function set({ pos, angle, fill }) {
    group.position.set(...pos); group.rotation.z = angle;
    water.visible = fill > 0.03;
    if (!water.visible) return;
    const p = water.geometry.attributes.position, slope = Math.tan(clamp(angle, -1.2, 1.2));
    for (let i = 0; i < p.count; i++) { // the water stays level while the glass tips
      const isTop = unit[i * 3 + 1] > 0, base = isTop ? fill * h : 0.06, r = inner(base);
      const x = unit[i * 3] * r, y = isTop ? clamp(fill * h - slope * x, 0.065, h - 0.02) : base, fit = inner(y) / r;
      p.setXYZ(i, x * fit, y, unit[i * 3 + 2] * r * fit);
    }
    p.needsUpdate = true; water.geometry.computeVertexNormals();
  }
  return { group, shell, water, set };
}

// Flying water and the puddle are one liquid: lumps melt into each other and into the pool.
export function createSpill() {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: WATER, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 0.45 }));
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  function set({ drops, puddle }) {
    mesh.visible = drops.length > 0 || puddle > 0.02;
    if (!mesh.visible) return;
    const pools = puddle > 0.02 ? [[1.2, 0.2, 0.36, 0.26], [1.45, 0.34, 0.24, 0.17], [0.98, 0.4, 0.22, 0.14], [1.62, 0.12, 0.12, 0.09]] : [];
    const distance = (x, y, z) => {
      let d = 9;
      drops.forEach(([a, b, c, r]) => { d = blend(d, egg(x, y, z, [a, b, c], [r * 0.85, r * 1.2, r * 0.85]), 0.07); });
      pools.forEach(([a, c, rx, rz]) => { d = blend(d, egg(x, y, z, [a, FLOOR, c], [rx * puddle, 0.05, rz * puddle]), 0.05); });
      return d;
    };
    const top = Math.max(FLOOR + 0.15, ...drops.map(([, y, , r]) => y + r * 1.4));
    mesh.geometry.dispose();
    mesh.geometry = skin(distance, [0.5, FLOOR - 0.08, -0.35], [2, top, 0.85], drops.length ? 0.026 : 0.016);
  }
  return { mesh, set };
}
