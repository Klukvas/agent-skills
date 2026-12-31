// Draws one clay pose as the average of many shader passes. Each pass moves the sub-pixel, the lens
// position and the light a little, so edges, depth of field and soft shadows all come from the average.
(function () {
  const { poseAt, POSES_PER_SECOND, CAMERA, FLOOR, TABLE_END } = window.ClayActing;
  const PASSES = 32;
  const LENS_RADIUS = 0.15;
  const LIGHT = [-4.6, 7.4, 6.2];
  const LIGHT_RADIUS = 1.25;

  const canvas = document.getElementById("set");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("Clay set needs WebGL2");
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("Clay set needs float render targets");

  function program(fragment) {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, window.ClayShader.vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const cache = {};
    return { prog, at: (name) => (cache[name] ??= gl.getUniformLocation(prog, name)) };
  }

  const scene = program(window.ClayShader.scene);
  const finish = program(window.ClayShader.finish);
  const W = canvas.width, H = canvas.height;
  const target = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, target);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, H);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, W, H);

  const fract = (x) => x - Math.floor(x);
  const disc = (u, v) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; };

  function setPose(pose) {
    const { at } = scene;
    const v3 = (name, v) => gl.uniform3fv(at(name), v.flat());
    const m3 = (name, m) => gl.uniformMatrix3fv(at(name), true, m);
    gl.uniform2f(at("uRes"), W, H);
    gl.uniform1f(at("uPose"), pose.index);
    gl.uniform1f(at("uFloor"), FLOOR);
    gl.uniform1f(at("uTableEnd"), TABLE_END);
    v3("uCam", CAMERA);
    v3("uHead", pose.headPos); m3("uHeadInv", pose.headInv);
    v3("uChest", pose.chestPos); v3("uHaunch", pose.haunch);
    v3("uTail[0]", pose.tail); v3("uArmA[0]", pose.armA); v3("uArmB[0]", pose.armB);
    v3("uGaze", pose.gaze);
    gl.uniform2f(at("uFace"), pose.lid, pose.smile);
    v3("uGlass", pose.glass.pos); m3("uGlassInv", pose.glass.inv);
    gl.uniform3f(at("uMould"), pose.glass.mould, pose.glass.fill, pose.glass.cloudy);
    gl.uniform4fv(at("uLump[0]"), pose.lumps.flat());
    gl.uniform1f(at("uSplat"), pose.splat);
    gl.uniform1f(at("uKey"), pose.light);
  }

  let drawn = -1;
  function renderAt(time) {
    const index = Math.floor(time * POSES_PER_SECOND + 1e-4);
    const pose = poseAt(index);
    if (pose.index === drawn) return; // the pose is held: same picture, no work
    drawn = pose.index;

    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(scene.prog);
    setPose(pose);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(scene.at("uWeight"), 1 / PASSES);
    for (let i = 0; i < PASSES; i++) {
      const lens = disc((i + 0.5) / PASSES, fract(i * 0.61803));
      const lamp = disc(fract(i * 0.7548 + 0.13), fract(i * 0.5698 + 0.37));
      gl.uniform2f(scene.at("uJitter"), fract(i * 0.4142 + 0.2) - 0.5, fract(i * 0.7321 + 0.6) - 0.5);
      gl.uniform2f(scene.at("uLens"), lens[0] * LENS_RADIUS, lens[1] * LENS_RADIUS);
      gl.uniform3f(scene.at("uLight"), LIGHT[0] + lamp[0] * LIGHT_RADIUS, LIGHT[1] + lamp[1] * LIGHT_RADIUS, LIGHT[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(finish.prog);
    gl.uniform2f(finish.at("uRes"), W, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait until the picture is really there
  }

  const clock = { t: 0 };
  const timeline = gsap.timeline({ paused: true });
  timeline.to(clock, { t: 6, duration: 6, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = timeline;
  window.addEventListener("hf-seek", (event) => renderAt(event.detail.time));
  renderAt(window.__hfThreeTime || 0);
})();
