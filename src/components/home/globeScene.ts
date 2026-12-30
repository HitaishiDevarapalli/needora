/** The photo globe on the home page: curved tiles on a sphere, joined by a network of lines. */

const COLUMNS = 4;
const ROWS = 6;
const BANDS = [11, 14, 17, 21, 24, 21, 17, 14, 11];
const GAP = 2.1;
const REST_TILT = 0.2;
const CAMERA = 3.7;
/** Room around the sphere for the lines that rise above it. */
const ROOM = 1.13;
const LINES_AFTER = 1.5;
/** The globe always turns by itself: about one full turn in 28 seconds. */
const DRIFT = 0.22;

const PLACE = `
uniform vec2 turn; uniform vec4 grow; uniform float focal;
vec3 pose(vec3 p) {
  float cy = cos(turn.x), sy = sin(turn.x), cx = cos(turn.y), sx = sin(turn.y);
  p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
  return vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
}
vec3 seen(vec3 p) { return pose(p) * grow.xyx + vec3(0., grow.z, -${CAMERA}); }
vec4 flat_(vec3 v) { return vec4(v.xy * focal, 0., -v.z); }`;

const TILE_VERTEX = `#version 300 es
in vec3 at; in vec2 uv; in vec4 rect; in vec2 kind; ${PLACE}
uniform float clock; out vec2 tile; out vec2 photo; out float aspect; out float facing; out float show;
void main() {
  float p = clamp((clock - kind.y) / .5, 0., 1.); show = 1. - pow(1. - p, 3.);
  vec3 v = seen(at * mix(.9, 1., show));
  tile = uv; aspect = kind.x; photo = rect.xy + uv * rect.zw;
  facing = dot(pose(at), normalize(-v)); gl_Position = flat_(v);
}`;
const TILE_FRAGMENT = `#version 300 es
precision highp float; in vec2 tile; in vec2 photo; in float aspect; in float facing; in float show;
uniform sampler2D photos; uniform sampler2D real; uniform vec4 look; out vec4 colour;
void main() {
  // Near the cursor a photo shows its real colours. look: place, strength, canvas size.
  float lit = look.z * (1. - smoothstep(.26, .6, distance(gl_FragCoord.xy / look.w * 2. - 1., look.xy)));
  vec4 c = mix(texture(photos, photo), texture(real, photo), lit);
  vec2 q = abs(tile - .5) * vec2(aspect, 1.) - vec2(aspect, 1.) * .5 + .085;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .085, w = fwidth(d) * 1.2;
  float a = (1. - smoothstep(-w, w, d)) * show;
  if (facing <= 0. || a < .003) discard;
  colour = vec4(mix(c.rgb, vec3(.043, .400, .369), pow(1. - facing, 2.2) * (.8 - .55 * lit)) * a, a);
}`;
const LINE_VERTEX = `#version 300 es
in vec3 at; in vec3 next; in vec4 kind; ${PLACE}
uniform float pixel; out vec3 view; out vec4 line;
void main() {
  view = seen(at); vec4 a = flat_(view), b = flat_(seen(next));
  vec2 along = normalize(b.xy / b.w - a.xy / a.w + 1e-6);
  line = kind; gl_Position = a;
  gl_Position.xy += vec2(-along.y, along.x) * kind.x * pixel * 4. * a.w;
}`;
/** A point is hidden when the sphere stands between it and the eye. */
const HIDDEN = `
float clear_(vec3 view) {
  float far = length(view), b = dot(view / far, vec3(0., 0., -${CAMERA})), h = b * b - ${(CAMERA * CAMERA - 1).toFixed(4)};
  return h <= 0. ? 1. : 1. - smoothstep(0., .06, far - (b - sqrt(h)) - .02);
}`;
const LINE_FRAGMENT = `#version 300 es
precision highp float; in vec3 view; in vec4 line; uniform float clock; uniform float pulse; out vec4 colour; ${HIDDEN}
void main() {
  float drawn = step(line.y, clamp((clock - line.w) / .9, 0., 1.));
  float edge = 1. - smoothstep(.35, 1., abs(line.x));
  // A light with a short tail runs along the line, which is thin except where the light is.
  float spot = fract(pulse * .3 + line.z) * 1.6 - line.y;
  float light = exp(-spot * spot * (spot > 0. ? 45. : 900.));
  float thin = 1. - smoothstep(.2, .62, abs(line.x));
  float a = drawn * clear_(view) * max(thin * .62, edge * light);
  colour = vec4(mix(vec3(.62, .95, .86), vec3(1.), light) * a, a);
}`;
const NODE_VERTEX = `#version 300 es
in vec3 at; in float delay; ${PLACE}
uniform float dot_; out vec3 view; out float wait;
void main() { view = seen(at); wait = delay; gl_Position = flat_(view); gl_PointSize = dot_; }`;
const NODE_FRAGMENT = `#version 300 es
precision highp float; in vec3 view; in float wait; uniform float clock; uniform float pulse; out vec4 colour; ${HIDDEN}
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  // A ring spreads out from each place, like a signal.
  float ring = fract(pulse * .45 + wait * 3.7);
  float wave = (1. - smoothstep(.0, .1, abs(r - .3 - ring * .6))) * (1. - ring) * .85;
  float a = min(1., 1. - smoothstep(.24, .32, r) + wave) * clamp((clock - wait) / .4, 0., 1.) * clear_(view);
  colour = vec4(vec3(1.) * a, a);
}`;

type Vec = [number, number, number];
const radians = Math.PI / 180;
/** Polar angle from the top, longitude from the front. */
const point = (theta: number, phi: number): Vec => [Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi)];

function build() {
  let seed = 20261113;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tiles: number[] = [];
  const triangles: number[] = [];
  const middles: Vec[] = [];
  let count = 0;
  let top = (180 - BANDS.reduce((sum, band) => sum + band, 0) - GAP * (BANDS.length - 1)) / 2;
  BANDS.forEach((height, ring) => {
    const across = Math.sin((top + height / 2) * radians);
    const gap = GAP / across;
    const widths: number[] = [];
    let used = 0;
    while (used < 360) { const width = (height * (0.82 + random() * 0.62)) / across; widths.push(width); used += width + gap; }
    const fit = 360 / used;
    let left = random() * 360;
    widths.forEach((raw, index) => {
      const width = raw * fit;
      const cut = random() < 0.45 ? random() * 0.2 * height : 0;
      const from = top + (cut && random() < 0.5 ? cut : 0);
      const tall = height - cut;
      const aspect = (width * Math.sin((from + tall / 2) * radians)) / tall;
      const cell = count % (COLUMNS * ROWS);
      const [w, h] = [aspect >= 1 ? 0.93 : 0.93 * aspect, aspect >= 1 ? 0.93 / aspect : 0.93];
      const rect = [(cell % COLUMNS + 0.5 - w / 2) / COLUMNS, (Math.floor(cell / COLUMNS) + 0.5 - h / 2) / ROWS, w / COLUMNS, h / ROWS];
      const delay = (BANDS.length - 1 - ring) * 0.2 + (index / widths.length) * 0.42;
      const [nx, ny] = [Math.max(6, Math.ceil(width / 3)), Math.max(6, Math.ceil(tall / 3))];
      const first = tiles.length / 11;
      for (let y = 0; y <= ny; y += 1) for (let x = 0; x <= nx; x += 1) {
        tiles.push(...point((from + (tall * y) / ny) * radians, (left + (width * x) / nx) * radians), x / nx, y / ny, ...rect, aspect, delay);
        if (x < nx && y < ny) { const a = first + y * (nx + 1) + x; triangles.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      }
      middles.push(point((from + tall / 2) * radians, (left + width / 2) * radians));
      left += width + gap * fit;
      count += 1;
    });
    top += height + GAP;
  });

  // Every third tile is a place in the network, joined to its two nearest that aren't next door.
  const places = middles.filter((_, index) => index % 3 === 0);
  const angle = (a: Vec, b: Vec) => Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const joined = new Set<string>();
  const lines: number[] = [];
  const steps = 28;
  places.forEach((from, index) => {
    const near = places.map((to, other) => ({ to, other, far: angle(from, to) })).filter(({ far }) => far > 0.42 && far < 1.15).sort((a, b) => a.far - b.far);
    [near[0], near[1], near[2], near[5]].forEach((link) => {
      const key = link && [index, link.other].sort((a, b) => a - b).join();
      if (!link || joined.has(key)) return;
      joined.add(key);
      const lift = 0.025 + link.far * 0.075;
      const on = (t: number): Vec => {
        const [a, b] = [Math.sin((1 - t) * link.far) / Math.sin(link.far), Math.sin(t * link.far) / Math.sin(link.far)];
        const out = 1.004 + lift * 4 * t * (1 - t);
        return [0, 1, 2].map((axis) => (from[axis] * a + link.to[axis] * b) * out) as Vec;
      };
      const [phase, delay] = [random(), LINES_AFTER + random() * 1.4];
      const corner = (step: number, side: number) => lines.push(...on(step / steps), ...on((step + 0.5) / steps), side, step / steps, phase, delay);
      for (let step = 0; step < steps; step += 1) {
        corner(step, -1); corner(step, 1); corner(step + 1, -1);
        corner(step + 1, -1); corner(step, 1); corner(step + 1, 1);
      }
    });
  });
  const nodes = places.flatMap((place) => [...place.map((value) => value * 1.004), LINES_AFTER + random() * 0.8]);
  return { tiles: new Float32Array(tiles), triangles: new Uint16Array(triangles), lines: new Float32Array(lines), nodes: new Float32Array(nodes) };
}

/** Runs the globe on a canvas. Returns a clean-up, or null when this device can't draw it. */
export function startGlobe(canvas: HTMLCanvasElement, photos: HTMLImageElement, still: boolean, onLost: () => void) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: false });
  if (!gl || gl.isContextLost()) return null;
  const program = (vertex: string, fragment: string) => {
    const made = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(made);
    return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
  };
  const shapes = build();
  const buffers: WebGLBuffer[] = [];
  const layer = (vertex: string, fragment: string, data: Float32Array, parts: [string, number][]) => {
    const made = program(vertex, fragment);
    if (!made) return null;
    const shape = gl.createVertexArray();
    const buffer = gl.createBuffer()!;
    buffers.push(buffer);
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = parts.reduce((sum, [, size]) => sum + size, 0);
    let offset = 0;
    parts.forEach(([name, size]) => {
      const place = gl.getAttribLocation(made, name);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset * 4);
      offset += size;
    });
    const spots = new Map<string, WebGLUniformLocation | null>();
    const set = (name: string) => { if (!spots.has(name)) spots.set(name, gl.getUniformLocation(made, name)); return spots.get(name)!; };
    return { made, shape, set, amount: data.length / stride };
  };
  const tiles = layer(TILE_VERTEX, TILE_FRAGMENT, shapes.tiles, [['at', 3], ['uv', 2], ['rect', 4], ['kind', 2]]);
  if (tiles) {
    const order = gl.createBuffer()!;
    buffers.push(order);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shapes.triangles, gl.STATIC_DRAW);
  }
  const lines = layer(LINE_VERTEX, LINE_FRAGMENT, shapes.lines, [['at', 3], ['next', 3], ['kind', 4]]);
  const nodes = layer(NODE_VERTEX, NODE_FRAGMENT, shapes.nodes, [['at', 3], ['delay', 1]]);
  if (!tiles || !lines || !nodes) return null;

  const textures = [gl.createTexture(), gl.createTexture()];
  const paint = (slot: number, image: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, textures[slot]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  paint(0, photos);
  paint(1, photos);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const focal = Math.sqrt((CAMERA * CAMERA) / (ROOM * ROOM) - 1);
  let frame = 0, last = 0, clock = still ? 99 : 0, pulse = 0, spin = -0.6, tilt = REST_TILT, speed = 0, onScreen = false, ratio = 1;
  let drag: { x: number; y: number; at: number; speed: number } | null = null;
  let scrolled = window.scrollY;
  // Where the cursor is on the canvas, from -1 to 1, and how much colour shows there.
  const look = { x: 0, y: 0, toX: 0, toY: 0, on: false, shown: 0 };
  const limit = (value: number) => Math.min(6, Math.max(-6, value));

  const draw = () => {
    const p = 1 - (1 - Math.min(1, clock / 1.1)) ** 3;
    const size = 0.42 + 0.58 * p;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    [tiles, lines, nodes].forEach((part) => {
      gl.useProgram(part.made);
      gl.bindVertexArray(part.shape);
      gl.uniform2f(part.set('turn'), spin, tilt);
      gl.uniform4f(part.set('grow'), size, size * (0.22 + 0.78 * p), -(1 - p) * 0.62, 0);
      gl.uniform1f(part.set('focal'), focal);
      gl.uniform1f(part.set('clock'), clock);
      if (part === tiles) {
        gl.uniform1i(part.set('real'), 1);
        gl.uniform4f(part.set('look'), look.x, look.y, look.shown, canvas.width);
        gl.drawElements(gl.TRIANGLES, shapes.triangles.length, gl.UNSIGNED_SHORT, 0);
      } else if (part === lines) {
        gl.uniform1f(part.set('pixel'), ratio / canvas.width);
        gl.uniform1f(part.set('pulse'), pulse);
        gl.drawArrays(gl.TRIANGLES, 0, part.amount);
      } else {
        gl.uniform1f(part.set('dot_'), 30 * ratio);
        gl.uniform1f(part.set('pulse'), pulse);
        gl.drawArrays(gl.POINTS, 0, part.amount);
      }
    });
  };
  const tick = (now: number) => {
    frame = 0;
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!still) {
      // The first pictures of the build-up use the true time, so a slow phone still finishes it.
      clock += clock < 5 ? step : 0;
      pulse += step;
      spin += (1 - Math.min(1, clock / 1.1)) ** 2 * 2.6 * step;
    }
    if (!drag) {
      spin += (speed + (still ? 0 : DRIFT)) * step;
      speed *= Math.exp(-2.6 * step);
      tilt += (REST_TILT - tilt) * (1 - Math.exp(-2.2 * step));
    }
    const goal = look.on && coloured ? 1 : 0;
    look.shown = still ? goal : look.shown + (goal - look.shown) * (1 - Math.exp(-(goal ? 7 : 3) * step));
    const follow = still ? 1 : 1 - Math.exp(-14 * step);
    look.x += (look.toX - look.x) * follow;
    look.y += (look.toY - look.y) * follow;
    draw();
    const settled = still && !drag && Math.abs(speed) < 0.005 && Math.abs(tilt - REST_TILT) < 0.002;
    if (onScreen && !settled) wake();
  };
  const wake = () => { if (!frame) { if (!onScreen) return; frame = requestAnimationFrame(tick); } };
  const start = () => { if (!frame) last = 0; wake(); };

  const measure = () => {
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const side = Math.round(canvas.clientWidth * ratio);
    if (!side) return;
    canvas.width = side;
    canvas.height = side;
    draw();
  };
  let coloured = false, asked = false, over = false;
  /** The coloured photos are a second file: fetched at once for a mouse, on the first touch otherwise. */
  const fetchColour = async () => {
    if (asked) return;
    asked = true;
    const image = new Image();
    image.src = '/images/hero/globe-colour.webp';
    try { await image.decode(); } catch { asked = false; return; }
    if (over) return;
    paint(1, image);
    coloured = true;
    start();
  };
  const pointAt = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    look.toX = ((event.clientX - box.left) / box.width) * 2 - 1;
    look.toY = 1 - ((event.clientY - box.top) / box.height) * 2;
    if (!look.on && look.shown < 0.05) { look.x = look.toX; look.y = look.toY; }
    look.on = true;
    start();
  };
  const leave = () => { look.on = false; start(); };
  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button) return;
    void fetchColour();
    pointAt(event);
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, at: event.timeStamp, speed: 0 };
    speed = 0;
    canvas.dataset.drag = 'true';
    start();
  };
  const move = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse' || drag) pointAt(event);
    if (!drag) return;
    const reach = 2.6 / canvas.clientWidth;
    const turned = (event.clientX - drag.x) * reach;
    const time = Math.max(0.004, (event.timeStamp - drag.at) / 1000);
    spin += turned;
    tilt = Math.min(0.75, Math.max(-0.55, tilt + (event.clientY - drag.y) * reach * 0.8));
    drag = { x: event.clientX, y: event.clientY, at: event.timeStamp, speed: 0.6 * drag.speed + 0.4 * (turned / time) };
  };
  const up = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') leave();
    if (!drag || !event.isPrimary) return;
    // Holding still before letting go means stop.
    speed = still || event.timeStamp - drag.at > 120 ? 0 : limit(drag.speed);
    drag = null;
    delete canvas.dataset.drag;
    start();
  };
  const scroll = () => {
    const moved = window.scrollY - scrolled;
    scrolled = window.scrollY;
    if (!still && onScreen && !drag) speed = limit(speed + moved * 0.0042);
  };
  const lost = () => { stop(); onLost(); };
  const watcher = new IntersectionObserver((entries) => { const entry = entries[entries.length - 1]; onScreen = entry.isIntersecting; if (onScreen) start(); }, { rootMargin: '0px 0px -12% 0px' });
  const resized = new ResizeObserver(measure);
  const listen = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave } as const;
  (Object.keys(listen) as (keyof typeof listen)[]).forEach((name) => canvas.addEventListener(name, listen[name]));
  canvas.addEventListener('webglcontextlost', lost);
  window.addEventListener('scroll', scroll, { passive: true });
  resized.observe(canvas);
  watcher.observe(canvas);
  measure();
  if (window.matchMedia('(hover: hover)').matches) void fetchColour();

  function stop() {
    over = true;
    onScreen = false;
    cancelAnimationFrame(frame);
    watcher.disconnect();
    resized.disconnect();
    (Object.keys(listen) as (keyof typeof listen)[]).forEach((name) => canvas.removeEventListener(name, listen[name]));
    canvas.removeEventListener('webglcontextlost', lost);
    window.removeEventListener('scroll', scroll);
  }
  return () => {
    stop();
    buffers.forEach((buffer) => gl.deleteBuffer(buffer));
    [tiles, lines, nodes].forEach((part) => { gl.deleteVertexArray(part.shape); gl.deleteProgram(part.made); });
    textures.forEach((texture) => gl.deleteTexture(texture));
  };
}
