// The card as an object: its tilt and flip, the numbers, and the order in which the picture is painted.
(function () {
  const A = window.Acting, S = window.CatShape, P = window.Portrait;
  const { track, clamp } = A;
  const FLIP = 5.2, FLIP_END = 5.86;
  const byId = (id) => document.getElementById(id);
  const back = byId("portrait").getContext("2d"), front = byId("actors").getContext("2d");
  P.reverse(byId("reverse").getContext("2d"));

  // Values react to the story: every nudge adds mischief. "rival" is the mark to compare with.
  const STATS = [
    { id: "charm", rival: 70, value: track([[0.1, 0], [0.8, 92, "out"]]) },
    { id: "mischief", rival: 45, value: track([[0.25, 0], [0.95, 48, "out"], [2.72, 48], [2.9, 62, "out"], [3.14, 62], [3.36, 80, "out"], [3.94, 80], [4.3, 99, "back"]]) },
    { id: "remorse", rival: 30, value: track([[0.4, 0], [1.0, 12, "out"], [4.6, 12], [4.95, 0]]) },
  ].map((stat) => ({ ...stat, number: byId(stat.id).querySelector("b"), fill: byId(stat.id).querySelector(".fill"), mark: byId(stat.id).querySelector(".rival") }));
  STATS.forEach(({ mark, rival }) => { mark.style.left = `${rival}%`; });

  const flip = track([[FLIP, 0], [FLIP_END, 360]]);
  const lift = track([[FLIP, 0], [(FLIP + FLIP_END) / 2, 1], [FLIP_END, 0]]);
  const bump = track([[3.94, 0], [3.99, 1, "out"], [4.25, 0]]);

  function drawFrame(time) {
    const t = clamp(time, 0, 6 - 1e-6);
    const fresh = t > (FLIP + FLIP_END) / 2; // the card comes back round as a new one
    const pose = A.poseAt(fresh ? 0 : t, { turn: 0.72 });
    if (fresh) pose.tail = A.poseAt(t).tail;
    const shapes = S.shapes(pose);
    back.clearRect(0, 0, 1080, 1350); front.clearRect(0, 0, 1080, 1350);
    const light = (((t + 0.1) / 6) * 2) % 1;
    P.room(back); P.sheen(back, light, 0.55);
    P.frame(front); P.glass(front, pose); P.cat(front, pose, shapes); P.sheen(front, light, 0.22);
    STATS.forEach(({ value, number, fill }) => {
      const v = fresh ? 0 : value(t);
      number.textContent = String(Math.round(Math.min(v, 99)));
      fill.style.transform = `scaleX(${Math.max(0.0001, v / 100)})`;
    });
    const turn = (t / 6) * Math.PI * 2, up = lift(t);
    const ry = Math.sin(turn) * 5 + flip(t), rx = Math.cos(turn) * 1.6 - bump(t) * 1.6;
    byId("card").style.transform = `translateY(${-up * 26}px) translateZ(${-up * 260}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${bump(t) * 0.5}deg)`;
    byId("shadow").style.transform = `translate(${-Math.sin(turn) * 14}px, ${26 + up * 30}px) scaleX(${Math.max(0.12, Math.abs(Math.cos((ry * Math.PI) / 180))) * (1 - up * 0.08)})`;
  }

  const clock = { now: 0, get t() { return this.now; }, set t(v) { this.now = v; drawFrame(v); } };
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(clock, { t: 0 }, { t: 6, duration: 6, ease: "none" }, 0);
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
  drawFrame(0);
})();
