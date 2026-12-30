// A continuously flowing ribbon made of thin lines, shaped like the curves of a running track (Three.js).
// The whole shape is computed on the graphics card from two numbers per point (how far along, which strand),
// so the page only updates a few values per frame. The light travels along one strand using the same formula.
import { BufferAttribute, BufferGeometry, AdditiveBlending, Color, Group, LineSegments, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';

const STRANDS = 34, STEPS = 260;

const shape = /* glsl */ `
  uniform float uTime, uScroll; uniform vec2 uPointer;
  const float TAU = 6.2831853;
  vec3 ribbon(float t, float s) {
    float a = t * TAU;
    // a stadium-like loop: rounded ends, long straights
    vec2 dir = vec2(cos(a), sin(a));
    float k = pow(pow(abs(dir.x), 2.25) + pow(abs(dir.y), 2.25), -1.0 / 2.25);
    float twist = a * 1.0 + uTime * 0.22 + uScroll * 2.4;
    float wide = 0.62 + 0.26 * sin(a * 2.0 - uTime * 0.31);
    float off = s * wide;
    vec3 p = vec3(dir.x * k * 2.75, dir.y * k * 1.45, 0.0);
    p.xy += dir * off * cos(twist);
    p.z += off * sin(twist) * 1.1;
    // slow swell, slightly different for each strand, so the lines breathe apart and together
    p.z += 0.34 * sin(a * 2.0 + uTime * 0.42 + s * 0.9);
    p.y += 0.17 * sin(a * 3.0 - uTime * 0.36 + s * 1.3);
    p.x += 0.10 * cos(a * 2.0 + uTime * 0.27 - s);
    return p;
  }
`;

export function startRibbon(canvas: HTMLCanvasElement, section: HTMLElement) {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(nav.connection?.saveData) || (navigator.hardwareConcurrency || 8) <= 2;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 30);
  camera.position.z = 8.2;
  const uniforms = {
    uTime: { value: 6 }, uScroll: { value: 0 }, uPointer: { value: new Vector2() }, uDot: { value: 0.1 }, uSize: { value: 60 },
    uWarm: { value: new Color('#ecd3a4') }, uCool: { value: new Color('#e4e6e6') },
  };

  // lines: (along, strand) pairs only
  const data = new Float32Array(STRANDS * STEPS * 2 * 3);
  let o = 0;
  for (let s = 0; s < STRANDS; s++) for (let i = 0; i < STEPS; i++) for (const e of [0, 1]) {
    data[o++] = (i + e) / STEPS; data[o++] = (s / (STRANDS - 1)) * 2 - 1; data[o++] = 0;
  }
  const lines = new BufferGeometry();
  lines.setAttribute('position', new BufferAttribute(data, 3));
  const lineMat = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `${shape}
      uniform float uDot; varying float vMix, vA;
      void main() {
        vec3 p = ribbon(position.x, position.y);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float near = smoothstep(-10.2, -6.4, mv.z);
        vMix = 0.5 + 0.5 * sin(position.x * TAU * 2.0 + position.y * 1.6 + uTime * 0.25);
        float d = abs(fract(position.x - uDot + 0.5) - 0.5); // the light brightens the strands it passes
        vA = mix(0.12, 0.72, near) * (0.55 + 0.45 * abs(position.y)) + 0.5 * exp(-d * d * 900.0) * (1.0 - 0.6 * abs(position.y - 0.03));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uWarm, uCool; varying float vMix, vA; void main() { gl_FragColor = vec4(mix(uWarm, uCool, vMix), vA); }`,
  });

  const dot = new BufferGeometry();
  dot.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0]), 3));
  const dotMat = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, premultipliedAlpha: true,
    vertexShader: `${shape} uniform float uDot, uSize; void main() { vec4 mv = modelViewMatrix * vec4(ribbon(uDot, ${(1 / (STRANDS - 1)).toFixed(4)}), 1.0); gl_PointSize = uSize * 8.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float c = smoothstep(0.13, 0.06, d) + 0.5 * pow(max(0.0, 1.0 - d), 2.4); gl_FragColor = vec4(vec3(1.0, 0.94, 0.8) * c, c); }`,
  });

  const group = new Group();
  const a = new LineSegments(lines, lineMat), b = new Points(dot, dotMat);
  a.frustumCulled = b.frustumCulled = false; // the shape lives in the shader, so three.js cannot know its bounds
  group.add(a, b);
  scene.add(group);

  let tx = 0, ty = 0, px = 0, py = 0, sc = 0, last = 0, raf = 0;
  const progress = () => { const r = section.getBoundingClientRect(); return (window.innerHeight - r.top) / (r.height + window.innerHeight); };
  const paint = () => {
    group.rotation.set(-0.62 + py * 0.16, 0.36 + px * 0.24 + sc * 0.5, -0.34 + sc * 0.42);
    group.position.y = (sc - 0.5) * 0.7;
    uniforms.uScroll.value = sc;
    renderer.render(scene, camera);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (!w || !h) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 8.2 * Math.max(1, Math.min(1.5, 1.5 / camera.aspect)); // step back on narrow screens so the ribbon is never cut off
    camera.updateProjectionMatrix();
    uniforms.uSize.value = 84 * dpr;
    if (!raf) paint();
  };
  new ResizeObserver(size).observe(canvas);
  size();
  canvas.classList.add('is-live');
  if (still) { sc = 0.5; paint(); return; }

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const f = 1 - Math.exp(-dt * 3.5); // same easing at any refresh rate
    px += (tx - px) * f; py += (ty - py) * f; sc += (progress() - sc) * f;
    uniforms.uTime.value += dt;
    uniforms.uDot.value = (uniforms.uDot.value + dt / 15) % 1;
    paint();
    raf = requestAnimationFrame(frame);
  };
  const run = (on: boolean) => {
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
  if (fine) section.addEventListener('pointermove', (e) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; }, { passive: true });
}
