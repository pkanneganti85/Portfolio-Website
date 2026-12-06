// A small, dependency-free WebGL particle field: a breathing ember orb with an orbiting dust ring.
// Budget-aware: particle count and DPR scale with the device, rendering pauses off-screen / in hidden
// tabs, and reduced-motion users get a single still frame.

type Opts = { reduced: boolean; finePointer: boolean };

const VERT = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aRnd;
uniform float uTime;
uniform vec2 uMouse;     // smoothed pointer, NDC
uniform float uHover;    // 0..1 pointer influence
uniform float uAspect;
uniform float uScale;
uniform vec2 uCenter;
uniform float uPx;       // point size multiplier (dpr * size factor)
varying vec3 vColor;
varying float vAlpha;

mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }

void main(){
  float t = uTime;
  vec3 p;
  float n = 0.0;
  float ring = step(0.82, aRnd.w);
  if (ring < 0.5) {
    vec3 d = normalize(aPos);
    n = sin(d.x*3.1 + t*0.55) * cos(d.y*2.6 - t*0.42) + 0.6*sin(d.z*3.8 + t*0.33 + d.x*1.7);
    float r = 1.0 + n*0.17 + (aRnd.x - 0.5)*0.14;
    p = d * r;
  } else {
    float a = aPos.x + t*(0.12 + aRnd.y*0.12);
    float rr = 1.5 + aRnd.z*0.85;
    p = vec3(cos(a)*rr, (aRnd.x - 0.5)*0.06*rr, sin(a)*rr);
    p = rotZ(0.32) * rotX(0.38) * p;
  }
  p = rotY(t*0.07 + uMouse.x*0.55) * rotX(-0.18 - uMouse.y*0.35) * p;

  float z = 4.2 - p.z;
  vec2 q = p.xy / z * 2.7 * uScale;
  q.x /= uAspect;
  q += uCenter;

  // Push particles away from the pointer, in screen space.
  vec2 diff = q - uMouse;
  diff.x *= uAspect;
  float dist = length(diff);
  float f = smoothstep(0.32, 0.0, dist) * uHover;
  vec2 dir = diff / max(dist, 1e-4);
  q += vec2(dir.x / uAspect, dir.y) * f * 0.14;

  gl_Position = vec4(q, 0.0, 1.0);
  gl_PointSize = (1.1 + aRnd.y*2.4) * (4.2 / z) * uPx * (1.0 + f*0.8);

  float h = clamp(p.y*0.42 + 0.5 + n*0.12, 0.0, 1.0);
  vec3 cDeep = vec3(0.78, 0.16, 0.30);
  vec3 cCoral = vec3(1.0, 0.36, 0.30);
  vec3 cAmber = vec3(1.0, 0.74, 0.34);
  vec3 c = mix(mix(cDeep, cCoral, smoothstep(0.0, 0.5, h)), cAmber, smoothstep(0.5, 1.0, h));
  c = mix(c, vec3(0.61, 0.95, 0.78), f*0.85);      // mint where the cursor touches
  vColor = c;
  vAlpha = (0.25 + 0.75*smoothstep(-1.3, 1.3, p.z)) * (0.45 + aRnd.z*0.55) * (ring > 0.5 ? 0.7 : 1.0);
}
`;

const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}
`;

function budget() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = window.innerWidth < 768;
  const mobile = coarse || small;
  let count = mobile ? 5000 : 14000;
  let dprCap = mobile ? 1.5 : 2;
  if (cores <= 4 || mem <= 4) { count = mobile ? 3200 : 8000; dprCap = Math.min(dprCap, 1.5); }
  if (cores <= 2 || mem <= 2) { count = 1800; dprCap = 1; }
  return { count, dpr: Math.min(window.devicePixelRatio || 1, dprCap), mobile };
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s); // status is checked once, after linking (avoids a synchronous stall here)
  return s;
}

export function initParticles(canvas: HTMLCanvasElement, host: HTMLElement, opts: Opts) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;

  // No GPU (software rasterizer)? Keep the static CSS glow: a CPU-rendered particle field would hurt more than help.
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return;
  }

  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);

  // Let the driver compile in the background where supported, so the main thread never stalls.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const ready = () =>
    new Promise<void>((resolve) => {
      if (!parallel) return resolve();
      const poll = () => (gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR) ? resolve() : requestAnimationFrame(poll));
      poll();
    });
  ready().then(() => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    setup(gl, prog, canvas, host, opts);
  });
}

function setup(gl: WebGLRenderingContext, prog: WebGLProgram, canvas: HTMLCanvasElement, host: HTMLElement, opts: Opts) {
  const { count, dpr, mobile } = budget();
  gl.useProgram(prog);

  // Geometry: random directions on a sphere (orb) and angles (ring); shape is computed on the GPU.
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = s * Math.cos(th);
    pos[i * 3 + 1] = u;
    pos[i * 3 + 2] = s * Math.sin(th);
    rnd[i * 4] = Math.random();
    rnd[i * 4 + 1] = Math.random();
    rnd[i * 4 + 2] = Math.random();
    rnd[i * 4 + 3] = Math.random();
    if (rnd[i * 4 + 3] >= 0.82) pos[i * 3] = th; // ring particles store their angle in x
  }
  const bind = (data: Float32Array, name: string, size: number) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  bind(pos, 'aPos', 3);
  bind(rnd, 'aRnd', 4);

  const U = (n: string) => gl.getUniformLocation(prog, n);
  const uTime = U('uTime'), uMouse = U('uMouse'), uHover = U('uHover'), uAspect = U('uAspect');
  const uScale = U('uScale'), uCenter = U('uCenter'), uPx = U('uPx');

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE); // additive glow
  gl.clearColor(0, 0, 0, 0);

  let w = 0, h = 0;
  const resize = () => {
    const r = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 }; // ignores scroll transforms
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    const aspect = r.width / r.height;
    const wide = r.width >= 861;
    gl.uniform1f(uAspect, aspect);
    // Desktop: orb sits right of the name. Mobile: centred in the upper half, behind the text.
    gl.uniform2f(uCenter, wide ? 0.42 : 0.18, wide ? 0.04 : 0.5);
    gl.uniform1f(uScale, wide ? Math.min(1.1, 0.62 + aspect * 0.2) : Math.min(0.95, 1.3 * aspect));
    gl.uniform1f(uPx, dpr * (mobile ? 1.15 : 1.35));
  };
  resize();

  // Pointer (smoothed). On touch / no hover we drift on our own instead.
  let tx = 0, ty = 0, mx = 0, my = 0, hoverT = 0, hover = 0;
  if (opts.finePointer && !opts.reduced) {
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
      hoverT = 1;
    });
    host.addEventListener('pointerleave', () => { hoverT = 0; tx = 0; ty = 0; });
  }

  const t0 = performance.now();
  let raf = 0, visible = true, running = false;
  const draw = (now: number) => {
    const t = (now - t0) / 1000;
    if (!opts.finePointer) { tx = Math.sin(t * 0.21) * 0.35; ty = Math.cos(t * 0.17) * 0.2; }
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    hover += (hoverT - hover) * 0.05;
    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uHover, hover);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
  };
  const loop = (now: number) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const play = () => {
    if (running || opts.reduced || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const pause = () => { running = false; cancelAnimationFrame(raf); };

  if (opts.reduced) {
    draw(t0 + 4000); // one still frame
  } else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }, { threshold: 0 }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
    play();
  }

  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => { resize(); if (opts.reduced) draw(t0 + 4000); }, 150);
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pause(); canvas.classList.remove('is-on'); });

  requestAnimationFrame(() => canvas.classList.add('is-on'));
}
