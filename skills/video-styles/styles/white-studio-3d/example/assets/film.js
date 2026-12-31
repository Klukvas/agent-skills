// The camera and the light. Every picture is the average of many quick renders: each one moves the lamp,
// picks another spot of the white ceiling, and shifts the picture by part of a pixel. The average gives
// large soft shadows, dark corners where things touch, smooth edges and motion blur.
import * as THREE from "three";
import { createCat } from "./cat.js";
import { createCove, createTable, createGlass, createSpill } from "./props.js";

const { poseAt, clamp, EASE } = window.Acting;
const W = 1080, H = 1350, DURATION = 6;
const PASSES = 96;
const LENS = 0.035;            // radius of the lens: a very small blur far behind the subject
const SHUTTER = 0.5 / 30;      // seconds
const LAMP = { at: [-4.2, 6.6, 5.2], size: 1.9, power: 2.15 };
const DOME = 3.0;
const REWIND = [5.14, 5.8, 4.3, 2.6]; // film time from-to, story time from-to: the spill runs backwards

const canvas = document.getElementById("studio");
const fract = (x) => x - Math.floor(x);
const disc = (u, v) => [Math.sqrt(u) * Math.cos(v * Math.PI * 2), Math.sqrt(u) * Math.sin(v * Math.PI * 2)];

function studioReflections(renderer) { // what the shiny parts see: a white room, two soft boxes, dark flags for the glass edges
  const room = new THREE.Scene();
  const add = (color, power, size, at) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(...at); mesh.lookAt(0, 0, 0); room.add(mesh);
  };
  room.background = new THREE.Color(0.62, 0.64, 0.67);
  add("#ffffff", 5, [4, 3], [-5, 5, 4]); add("#ffffff", 2.4, [1.4, 6], [6, 1.5, 2.5]); add("#ffffff", 1.6, [8, 8], [0, 8, 0]);
  add("#20262c", 1, [1.1, 9], [-6, 0, -1.2]); add("#20262c", 1, [1.1, 9], [6, 0, -1.6]); add("#8d949c", 1, [14, 14], [0, -6, 0]);
  const generator = new THREE.PMREMGenerator(renderer), map = generator.fromScene(room, 0.01).texture;
  generator.dispose();
  return map;
}

function lamp(power, spread) {
  const light = new THREE.DirectionalLight("#ffffff", power);
  light.castShadow = true; light.shadow.mapSize.set(1536, 1536); light.shadow.normalBias = 0.006; light.shadow.bias = -0.0004; light.shadow.radius = 1.5;
  Object.assign(light.shadow.camera, { left: -spread, right: spread, top: spread, bottom: -spread, near: 0.5, far: 24 });
  light.target.position.set(0, 0.2, 0);
  return light;
}

function finisher(renderer) {
  const options = { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
  const single = new THREE.WebGLRenderTarget(W, H, { ...options, type: THREE.HalfFloatType, depthBuffer: true });
  const sum = new THREE.WebGLRenderTarget(W, H, options);
  const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const quad = (fragmentShader, uniforms, extra) => {
    const scene = new THREE.Scene();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra }));
    mesh.frustumCulled = false; scene.add(mesh); return scene;
  };
  const flat = new THREE.Camera();
  const collect = quad(`varying vec2 vUv; uniform sampler2D map; void main(){ gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(6.0)) / ${PASSES}.0, 1.0); }`,
    { map: { value: single.texture } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // Straight up to 0.78, then a soft shoulder on the brightest channel, so white keeps its shading and orange its hue.
  const develop = quad(`varying vec2 vUv; uniform sampler2D map;
    float noise(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(map, vUv).rgb * 1.0;
      float m = max(c.r, max(c.g, c.b)), s = m < 0.78 ? m : 0.78 + 0.22 * (1.0 - exp(-(m - 0.78) / 0.22));
      c *= s / max(m, 1e-4);
      c = mix(1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308)));
      gl_FragColor = vec4(c + (noise(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
    }`, { map: { value: sum.texture } });
  return {
    single,
    begin() { renderer.setRenderTarget(sum); renderer.setClearColor(0x000000, 0); renderer.clear(); },
    add() { renderer.setRenderTarget(sum); renderer.render(collect, flat); },
    end() { renderer.setRenderTarget(null); renderer.render(develop, flat); },
  };
}

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#eef0f2");
  scene.environment = studioReflections(renderer);
  const key = lamp(LAMP.power, 3.4), dome = lamp(DOME, 3.6);
  const cat = createCat(), glass = createGlass(), spill = createSpill();
  scene.add(createCove(), createTable(), cat.group, glass.group, spill.mesh, key, key.target, dome, dome.target);
  scene.add(new THREE.AmbientLight("#ffffff", 0.2));
  const camera = new THREE.PerspectiveCamera(22.1, W / H, 1, 40);
  const film = finisher(renderer);
  const target = new THREE.Vector3(), eye = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();

  const storyTime = (t) => (t < REWIND[0] ? t : THREE.MathUtils.lerp(REWIND[2], REWIND[3], EASE.io(clamp((t - REWIND[0]) / (REWIND[1] - REWIND[0])))));

  return (time) => {
    const t = clamp(time, 0, DURATION - 1e-6), swing = (t / DURATION) * Math.PI * 2;
    const orbit = Math.sin(swing - 0.6) * 0.105, distance = 11.6 - 0.45 * Math.sin(swing - 1.9);
    eye.set(0.12 + Math.sin(orbit) * distance, 2.35 + 0.16 * Math.cos(swing), Math.cos(orbit) * distance);
    target.set(0.12, 0.72, 0);
    const pose = poseAt(t, { eye: eye.toArray() }), story = storyTime(t);
    cat.set(pose);
    spill.set(poseAt(story));
    camera.position.copy(eye); camera.lookAt(target); camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);

    film.begin();
    for (let i = 0; i < PASSES; i++) {
      const [lx, ly] = disc((i + 0.5) / PASSES, fract(i * 0.61803)), [kx, ky] = disc(fract(i * 0.7548 + 0.13), fract(i * 0.5698 + 0.37));
      camera.position.copy(eye).addScaledVector(right, lx * LENS).addScaledVector(up, ly * LENS); camera.lookAt(target);
      camera.setViewOffset(W, H, fract(i * 0.4142 + 0.2) - 0.5, fract(i * 0.7321 + 0.6) - 0.5, W, H);
      key.position.set(LAMP.at[0] + kx * LAMP.size, LAMP.at[1] + ky * LAMP.size * 0.6, LAMP.at[2] - kx * LAMP.size * 0.6);
      const height = 0.2 + 0.8 * ((i + 0.5) / PASSES), around = fract(i * 0.61803 + 0.31) * Math.PI * 2, flat = Math.sqrt(1 - height * height);
      dome.position.set(Math.cos(around) * flat * 10, height * 10 + 0.2, Math.sin(around) * flat * 10);
      glass.set(poseAt(storyTime(clamp(t + ((i + 0.5) / PASSES - 0.5) * SHUTTER, 0, DURATION - 1e-6))).glass);
      glass.shell.castShadow = i % 4 === 0; glass.water.castShadow = i % 2 === 0; // clear things give a thin shadow
      renderer.setRenderTarget(film.single); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, camera);
      film.add();
    }
    film.end();
    renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); // wait until the picture is really there
  };
}

const drawFrame = build();
let drawn = -1;
const clock = { now: 0, get t() { return this.now; }, set t(v) { this.now = v; if (Math.abs(v - drawn) > 1e-5) { drawn = v; drawFrame(v); } } };
const tl = gsap.timeline({ paused: true });
tl.fromTo(clock, { t: 0 }, { t: DURATION, duration: DURATION, ease: "none" }, 0);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
clock.t = 0;
