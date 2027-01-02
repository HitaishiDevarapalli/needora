'use client';

import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useReducedMotion } from './hooks';
import styles from './RollingWords.module.css';

const SIDE = 224;
const FAR = 1e9;

/** The exact distance to the nearest marked point, along one line (Felzenszwalb and Huttenlocher). */
function spread(line: Float32Array, length: number, out: Float32Array, spots: Int16Array, edges: Float32Array) {
  let top = 0;
  spots[0] = 0;
  edges[0] = -FAR;
  edges[1] = FAR;
  for (let q = 1; q < length; q += 1) {
    let cut = 0;
    do {
      const r = spots[top];
      cut = (line[q] + q * q - line[r] - r * r) / (2 * (q - r));
    } while (cut <= edges[top] && --top > -1);
    top += 1;
    spots[top] = q;
    edges[top] = cut;
    edges[top + 1] = FAR;
  }
  for (let q = 0, k = 0; q < length; q += 1) {
    while (edges[k + 1] < q) k += 1;
    out[q] = (q - spots[k]) ** 2 + line[spots[k]];
  }
}
function distances(marked: (at: number) => boolean) {
  const grid = Float32Array.from({ length: SIDE * SIDE }, (_, at) => (marked(at) ? 0 : FAR / 4));
  const line = new Float32Array(SIDE), out = new Float32Array(SIDE), spots = new Int16Array(SIDE), edges = new Float32Array(SIDE + 1);
  for (let x = 0; x < SIDE; x += 1) {
    for (let y = 0; y < SIDE; y += 1) line[y] = grid[y * SIDE + x];
    spread(line, SIDE, out, spots, edges);
    for (let y = 0; y < SIDE; y += 1) grid[y * SIDE + x] = out[y];
  }
  for (let y = 0; y < SIDE; y += 1) {
    line.set(grid.subarray(y * SIDE, (y + 1) * SIDE));
    spread(line, SIDE, out, spots, edges);
    grid.set(out, y * SIDE);
  }
  return grid.map(Math.sqrt);
}

/** How far every point is from the lines of an icon: below zero inside them. */
async function shapeOf(svg: SVGElement) {
  const copy = svg.cloneNode(true) as SVGElement;
  copy.setAttribute('width', String(SIDE));
  copy.setAttribute('height', String(SIDE));
  copy.setAttribute('viewBox', '-5 -5 34 34');
  copy.setAttribute('stroke', '#fff');
  copy.setAttribute('stroke-width', '2.7');
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0, SIDE, SIDE);
  const { data } = pen.getImageData(0, 0, SIDE, SIDE);
  const outside = distances((at) => data[at * 4 + 3] > 127), inside = distances((at) => data[at * 4 + 3] <= 127);
  let shape = outside.map((far, at) => ((far - inside[at]) / SIDE) * 2);
  // A little smoothing takes the crease out of the middle of every line.
  for (let round = 0; round < 2; round += 1) {
    const from = shape;
    shape = from.map((value, at) => {
      const x = at % SIDE, y = (at / SIDE) | 0;
      if (!x || !y || x === SIDE - 1 || y === SIDE - 1) return value;
      return (value * 4 + (from[at - 1] + from[at + 1] + from[at - SIDE] + from[at + SIDE]) * 2 + from[at - SIDE - 1] + from[at - SIDE + 1] + from[at + SIDE - 1] + from[at + SIDE + 1]) / 16;
    });
  }
  return shape;
}

const VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, -corner.y); gl_Position = vec4(corner, 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D before, after; uniform float turn, time, pixel; uniform vec3 drop; uniform vec2 tilt;
const float R = .088;
float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float shape(vec2 p) {
  float melt = sin(3.14159 * turn);
  // The surface is never quite still, and boils while it changes.
  p += vec2(sin(p.y * 5. + time * 1.3), cos(p.x * 4.6 - time * 1.1)) * (.007 + .05 * melt);
  vec2 uv = p * .5 + .5;
  float d = mix(texture(before, uv).r, texture(after, uv).r, smoothstep(.2, .8, turn));
  float ball = length(p * vec2(1. + .12 * sin(time * 3.), 1. - .12 * sin(time * 3.))) - .36;
  d = mix(d, ball, melt * melt * .86);
  // Small drops go round the shape and run into it.
  for (float n = 0.; n < 3.; n++) {
    float a = time * (.34 + n * .09) + n * 2.2;
    d = join(d, length(p - vec2(cos(a), sin(a * 1.13)) * (.76 + .06 * sin(time * .7 + n))) - (.034 + n * .012), .13);
  }
  return join(d, length(p - drop.xy) - .085 * drop.z, .24 * drop.z + .001);
}
float height(vec2 p) { float x = clamp(-shape(p) / R, 0., 1.); return sqrt(1. - (1. - x) * (1. - x)) * R; }
// The room that the metal mirrors: teal below, a dark line at eye height, and two white lamps.
vec3 room(vec3 r) {
  float y = r.y * .5 + .5;
  vec3 c = mix(vec3(.05, .33, .30), vec3(.46, .86, .79), smoothstep(.02, .40, y));
  c = mix(c, vec3(.03, .19, .18), smoothstep(.41, .47, y));
  c = mix(c, vec3(.70, .93, .88), smoothstep(.50, .66, y));
  c = mix(c, vec3(1.), smoothstep(.70, .86, y));
  c += vec3(1.) * smoothstep(.90, .97, dot(r, normalize(vec3(-.62, .45, .64)))) * .9;
  return c + vec3(.5, .95, .85) * smoothstep(.86, .98, dot(r, normalize(vec3(.85, -.25, .45)))) * .55;
}
void main() {
  float d = shape(at);
  float e = .011;
  vec2 slope = vec2(height(at + vec2(e, 0.)) - height(at - vec2(e, 0.)), height(at + vec2(0., e)) - height(at - vec2(0., e))) / (2. * e);
  vec3 n = normalize(vec3(-slope.x, slope.y, .85));
  vec3 r = reflect(vec3(0., 0., -1.), n);
  r = normalize(r + vec3(tilt * .55, 0.));
  vec3 c = room(r);
  c = mix(c, vec3(.88, 1., .97), pow(1. - n.z, 4.) * .55);
  float solid = 1. - smoothstep(-pixel, pixel, d);
  float shade = (1. - smoothstep(-.05, .17, shape(at - vec2(.035, .085)))) * .42;
  colour = vec4(c * solid, solid + shade * (1. - solid));
}`;

/** Liquid silver that melts out of one icon and runs together into the next, and reaches for the cursor. */
export default function LiquidIcon({ icons, active, visible }: { icons: LucideIcon[]; active: number; visible: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawings = useRef<HTMLDivElement>(null);
  const change = useRef<(to: number) => void>(() => undefined);
  const latest = useRef(active);
  const shown = useRef(visible);
  const wake = useRef<() => void>(() => undefined);
  const still = useReducedMotion();
  const [flat, setFlat] = useState(false);
  const [seen, setSeen] = useState(false);
  if (visible && !seen) setSeen(true);

  useEffect(() => {
    const board = canvas.current;
    if (!board || !seen || flat) return;
    const gl = board.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl || gl.isContextLost()) { setFlat(true); return; }
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { setFlat(true); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const spot = (name: string) => gl.getUniformLocation(program, name);
    const place = { turn: spot('turn'), time: spot('time'), pixel: spot('pixel'), drop: spot('drop'), tilt: spot('tilt') };
    gl.uniform1i(spot('before'), 0);
    gl.uniform1i(spot('after'), 1);

    const shapes = new Map<number, WebGLTexture>();
    const textureOf = async (index: number) => {
      const made = shapes.get(index);
      if (made) return made;
      const data = await shapeOf(drawings.current!.children[index] as SVGElement);
      const texture = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, SIDE, SIDE, 0, gl.RED, gl.FLOAT, data);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      shapes.set(index, texture);
      return texture;
    };

    let live = true, frame = 0, last = 0, clock = 0, turn = 1, now: WebGLTexture | null = null, next: WebGLTexture | null = null, wanted = -1;
    const mouse = { x: 0, y: 0, in: false }, drop = { x: 0.9, y: -0.9, size: 0 };
    const paint = (step: number) => {
      if (!now || !next) return;
      clock += step;
      turn = Math.min(1, turn + step / 1.15);
      const pull = 1 - Math.exp(-7 * step);
      drop.x += (mouse.x - drop.x) * pull;
      drop.y += (mouse.y - drop.y) * pull;
      drop.size += ((mouse.in ? 1 : 0) - drop.size) * pull;
      gl.viewport(0, 0, board.width, board.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, now);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, next);
      gl.uniform1f(place.turn, turn);
      gl.uniform1f(place.time, clock);
      gl.uniform1f(place.pixel, 2 / board.width);
      gl.uniform3f(place.drop, drop.x, drop.y, drop.size);
      gl.uniform2f(place.tilt, Math.sin(clock * 0.5) * 0.35 + mouse.x * 0.3, Math.cos(clock * 0.37) * 0.2 - mouse.y * 0.3);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // A slow computer draws a smaller picture, so the page stays quick.
    let ratio = Math.min(1.5, window.devicePixelRatio || 1), late = 0;
    const measure = () => {
      board.width = board.height = Math.max(160, Math.round(board.clientWidth * ratio));
      paint(0);
    };
    const run = (time: number) => {
      const gap = last ? time - last : 16;
      last = time;
      late = gap > 26 ? late + 1 : Math.max(0, late - 0.5);
      if (late > 18 && ratio > 0.5) { ratio *= 0.75; late = 0; measure(); }
      paint(Math.min(0.04, gap / 1000));
      frame = requestAnimationFrame(run);
    };
    wake.current = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (shown.current && !still) frame = requestAnimationFrame(run);
    };
    change.current = (to) => {
      if (to === wanted) return;
      wanted = to;
      void textureOf(to).then((texture) => {
        if (!live || wanted !== to) return;
        // Called away halfway: go on from whichever shape is nearer.
        now = !next ? texture : turn > 0.5 ? next : now;
        next = texture;
        turn = still || now === next ? 1 : 0;
        if (still) paint(0);
      }).catch(() => live && setFlat(true));
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !shown.current) return;
      const box = board.getBoundingClientRect();
      mouse.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      mouse.y = ((event.clientY - box.top) / box.height) * 2 - 1;
      mouse.in = Math.abs(mouse.x) < 0.9 && Math.abs(mouse.y) < 0.9;
      mouse.x = Math.max(-0.86, Math.min(0.86, mouse.x));
      mouse.y = Math.max(-0.86, Math.min(0.86, mouse.y));
    };
    const lost = (event: Event) => { event.preventDefault(); setFlat(true); };
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    board.addEventListener('webglcontextlost', lost);
    window.addEventListener('pointermove', follow, { passive: true });
    change.current(latest.current);
    wake.current();
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      resized.disconnect();
      board.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', follow);
      shapes.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteProgram(program);
      change.current = wake.current = () => undefined;
    };
  }, [seen, still, flat]);
  useEffect(() => { latest.current = active; change.current(active); }, [active]);
  useEffect(() => { shown.current = visible; wake.current(); }, [visible]);

  const Icon = icons[active];
  return (
    <div className={styles.place} aria-hidden="true">
      {flat ? <Icon key={active} className={styles.flat} strokeWidth={1.4} /> : <canvas ref={canvas} />}
      <div ref={drawings} hidden>{icons.map((Drawing, index) => <Drawing key={index} />)}</div>
    </div>
  );
}
