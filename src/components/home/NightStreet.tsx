'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './hooks';
import styles from './RollingWords.module.css';

/** The colour that runs along the road for each line of words. All of them are greens. */
export const ROAD_GREENS = ['#3fd9a6', '#6fe39c', '#35c9bb', '#84d98a', '#2fc88d', '#93ecca', '#3fb8ac', '#58e095', '#a3e5a4'];

const VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, -corner.y) * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`;
/**
 * The street is drawn from its parts: the town, and the light of the road, of the pin, and of the lines to the other shops.
 * Two more parts say how far along the road, or along a line, a place is, so a light can travel.
 */
const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D town, light; uniform vec2 view; uniform float focus, time, front; uniform vec3 old, now, mouse;
vec3 open3(vec3 e) { e *= e; return e / max(1. - e, .004); }
float part(vec2 uv, float n) { float e = texture(light, vec2(uv.x, (clamp(uv.y, .0015, .9985) + n) / 5.)).r; return e; }
float open1(float e) { e *= e; return e / max(1. - e, .004); }
void main() {
  float shape = 1800. / 795., mine = view.x / view.y;
  vec2 size = mine > shape ? vec2(1., shape / mine) : vec2(mine / shape, 1.);
  vec2 uv = vec2(clamp(focus - size.x * .5, 0., 1. - size.x) + at.x * size.x, (1. - size.y) * .62 + at.y * size.y);
  float road = open1(part(uv, 0.)), pin = open1(part(uv, 1.)), along = part(uv, 2.), line = open1(part(uv, 3.)), out_ = part(uv, 4.);
  float behind = smoothstep(front + .015, front - .07, along);
  float flash = exp(-pow((along - front) * 15., 2.)) * step(front, 1.25);
  // Lights that keep driving along the road.
  float cars = pow(.5 + .5 * sin(along * 34. - time * 2.7), 7.) + .6 * pow(.5 + .5 * sin(along * 21. - time * 1.7 + 2.), 9.);
  vec2 away = (at - mouse.xy) * vec2(mine, 1.);
  float near = exp(-dot(away, away) * 26.) * mouse.z;
  vec3 c = open3(texture(town, uv).rgb) * 1.05;
  c += pin * vec3(.40, 1., .76) * (.95 + .08 * sin(time * 1.3) + .25 * exp(-pow((front - .72) * 5., 2.)));
  c += road * mix(old, now, behind) * (.24 + .24 * cars + .85 * flash + .6 * near);
  // A spark leaves this shop and reaches the others.
  float spark = exp(-pow((out_ - fract(time * .22) * 1.5 + .2) * 11., 2.));
  c += line * vec3(.42, 1., .74) * (.34 + .9 * spark);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;
const linear = (hex: string) => [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2) as [number, number, number];

/** A town at night. Each time the words change, a new green runs down the road past the shop. */
export default function NightStreet({ active, visible }: { active: number; visible: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const [seen, setSeen] = useState(false);
  const shown = useRef(visible);
  const latest = useRef(active);
  const change = useRef<(to: number) => void>(() => undefined);
  const wake = useRef<() => void>(() => undefined);
  if (visible && !seen) setSeen(true);

  useEffect(() => {
    const board = canvas.current;
    if (!board || !seen) return;
    const gl = board.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl || gl.isContextLost()) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const at = Object.fromEntries(['view', 'focus', 'time', 'front', 'old', 'now', 'mouse'].map((name) => [name, gl.getUniformLocation(program, name)]));
    const load = async (unit: number, name: string, url: string) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (!live) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    };

    let live = true, loaded = false, frame = 0, last = 0, clock = 0, front = 2, ratio = Math.min(1.5, window.devicePixelRatio || 1), late = 0;
    let old = linear(ROAD_GREENS[latest.current % ROAD_GREENS.length]), now = old;
    const mouse = { x: 0.5, y: 0.5, on: 0, wanted: 0 };
    const paint = (step: number) => {
      if (!loaded || gl.isContextLost()) return;
      clock += step;
      front += step / 1.5;
      mouse.on += (mouse.wanted - mouse.on) * (1 - Math.exp(-6 * step));
      gl.viewport(0, 0, board.width, board.height);
      gl.uniform2f(at.view, board.width, board.height);
      // A narrow screen looks at the shop; a wide one sees the whole street.
      gl.uniform1f(at.focus, 0.765);
      gl.uniform1f(at.time, clock);
      gl.uniform1f(at.front, front);
      gl.uniform3f(at.old, ...old);
      gl.uniform3f(at.now, ...now);
      gl.uniform3f(at.mouse, mouse.x, mouse.y, mouse.on);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const measure = () => {
      board.width = Math.max(2, Math.round(board.clientWidth * ratio));
      board.height = Math.max(2, Math.round(board.clientHeight * ratio));
      paint(0);
    };
    // A slow computer draws a smaller picture, so the page stays quick.
    const run = (time: number) => {
      const gap = last ? time - last : 16;
      last = time;
      late = gap > 26 ? late + 1 : Math.max(0, late - 0.5);
      if (late > 18 && ratio > 0.6) { ratio *= 0.75; late = 0; measure(); }
      paint(Math.min(0.05, gap / 1000));
      frame = requestAnimationFrame(run);
    };
    wake.current = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (loaded && shown.current && !still) frame = requestAnimationFrame(run);
    };
    change.current = (to) => {
      if (front > 0.5) old = now;
      now = linear(ROAD_GREENS[to % ROAD_GREENS.length]);
      front = still ? 2 : -0.1;
      if (still) paint(0);
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !shown.current) return;
      const box = board.getBoundingClientRect();
      mouse.x = (event.clientX - box.left) / box.width;
      mouse.y = (event.clientY - box.top) / box.height;
      mouse.wanted = mouse.y > 0 && mouse.y < 1 ? 1 : 0;
    };
    const lost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); setDrawn(false); };
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    board.addEventListener('webglcontextlost', lost);
    window.addEventListener('pointermove', follow, { passive: true });
    void Promise.all([load(0, 'town', '/images/home/street.webp'), load(1, 'light', '/images/home/street-light.webp')]).then(() => {
      if (!live) return;
      loaded = true;
      paint(0);
      setDrawn(true);
      wake.current();
    }).catch(() => undefined);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      resized.disconnect();
      board.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', follow);
      gl.deleteProgram(program);
      change.current = wake.current = () => undefined;
    };
  }, [seen, still]);
  useEffect(() => { if (latest.current !== active) { latest.current = active; change.current(active); } }, [active]);
  useEffect(() => { shown.current = visible; wake.current(); }, [visible]);

  return (
    <div className={styles.street} aria-hidden="true">
      <img src="/images/home/street-still.webp" alt="" loading="lazy" decoding="async" />
      <canvas ref={canvas} data-drawn={drawn || undefined} />
    </div>
  );
}
