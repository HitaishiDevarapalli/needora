'use client';

import { useEffect, useRef } from 'react';
import styles from './LiquidPhotos.module.css';

const PHOTOS = ['shop', 'produce', 'service'].map((name) => `/images/hero/${name}.webp`);
const MOST_RIPPLES = 160;
const LIFE = 2.6;

const RIPPLE_VERTEX = `#version 300 es
in vec2 corner; in vec4 ripple; in float turn; uniform vec2 size; out vec2 at; out float strength;
void main() {
  at = corner; strength = ripple.w;
  vec2 spun = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * corner;
  vec2 p = (ripple.xy + spun * ripple.z * .5) / size;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}`;
const RIPPLE_FRAGMENT = `#version 300 es
precision highp float; in vec2 at; in float strength; out vec4 field;
void main() {
  float a = atan(at.y, at.x);
  float r = length(at) * (1. + .07 * sin(3. * a) + .05 * sin(5. * a + 1.7));
  field = vec4((1. - smoothstep(.5, 1., r)) * mix(.45, 1., smoothstep(0., .55, r)) * strength, 0., 0., 1.);
}`;
const SCENE_VERTEX = `#version 300 es
in vec2 corner; out vec2 uv;
void main() { uv = vec2(corner.x + 1., 1. - corner.y) * .5; gl_Position = vec4(corner, 0., 1.); }`;
const SCENE_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour;
uniform sampler2D field, photo0, photo1, photo2; uniform vec2 size; uniform float reach; uniform vec4 boxes[3]; uniform vec2 shapes[3];
vec4 paint(sampler2D photo, vec4 box, vec2 shape, vec2 p, vec2 dx, vec2 dy) {
  vec2 soft = max(vec2(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))), 1e-4);
  vec2 inside = clamp((p - box.xy) / soft + .5, 0., 1.) * clamp((box.xy + box.zw - p) / soft + .5, 0., 1.);
  vec2 shown = shape * max(box.z / shape.x, box.w / shape.y);
  vec2 at = (p - box.xy - box.zw * .5) / shown + .5;
  return vec4(textureGrad(photo, at, dx / shown, dy / shown).rgb, 1.) * inside.x * inside.y;
}
void main() {
  float v = texture(field, vec2(uv.x, 1. - uv.y)).r;
  vec2 p = uv * size + vec2(sin(6.2831853 * v), cos(6.2831853 * v)) * v * reach;
  vec2 dx = dFdx(p), dy = dFdy(p);
  colour = min(paint(photo0, boxes[0], shapes[0], p, dx, dy) + paint(photo1, boxes[1], shapes[1], p, dx, dy) + paint(photo2, boxes[2], shapes[2], p, dx, dy), 1.);
}`;

interface Ripple { x: number; y: number; born: number; turn: number }
type Point = [number, number];

/** Draws the photos on the canvas. Returns a clean-up, or null when this device can't do it. */
function startLiquid(root: HTMLElement, canvas: HTMLCanvasElement, images: HTMLImageElement[]) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost() || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

  const program = (vertex: string, fragment: string) => {
    const made = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(made, 0, 'corner');
    gl.linkProgram(made);
    return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
  };
  const drops = program(RIPPLE_VERTEX, RIPPLE_FRAGMENT);
  const scene = program(SCENE_VERTEX, SCENE_FRAGMENT);
  if (!drops || !scene) return null;

  const corners = gl.createBuffer();
  const live = gl.createBuffer();
  const data = new Float32Array(MOST_RIPPLES * 5);
  const square = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  const sceneShape = gl.createVertexArray();
  gl.bindVertexArray(sceneShape);
  square();
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const dropShape = gl.createVertexArray();
  gl.bindVertexArray(dropShape);
  square();
  gl.bindBuffer(gl.ARRAY_BUFFER, live);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  ([['ripple', 4, 0], ['turn', 1, 16]] as const).forEach(([name, count, offset]) => {
    const place = gl.getAttribLocation(drops, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, count, gl.FLOAT, false, 20, offset);
    gl.vertexAttribDivisor(place, 1);
  });

  const field = gl.createTexture();
  const target = gl.createFramebuffer();
  const textures = images.map((image, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });

  const at = (name: string) => gl.getUniformLocation(scene, name);
  gl.useProgram(scene);
  gl.uniform1i(at('field'), 0);
  images.forEach((_, index) => gl.uniform1i(at(`photo${index}`), index + 1));
  gl.uniform2fv(at('shapes'), images.flatMap((image) => [image.naturalWidth, image.naturalHeight]));
  const places = { size: at('size'), reach: at('reach'), boxes: at('boxes') };
  const dropSize = gl.getUniformLocation(drops, 'size');

  let width = 0, height = 0, fieldWidth = 0, fieldHeight = 0, scale = 1, frame = 0, spins = 0, lastDrop = 0;
  let boxes: number[][] = [];
  let ripples: Ripple[] = [];
  let sweep: { from: number; path: (progress: number) => Point } | null = null;

  const draw = (now: number) => {
    ripples = ripples.filter((ripple) => now - ripple.born < LIFE * 1000);
    ripples.forEach((ripple, index) => {
      const t = Math.max(0, now - ripple.born) / 1000;
      const calm = Math.min(1, Math.max(0, (t - 2) / 0.6));
      data.set([ripple.x, ripple.y, (600 - 410 * Math.exp(-t / 0.9)) * scale, 0.5 * Math.exp(-t / 0.33) * (1 - calm * calm * (3 - 2 * calm)), ripple.turn + t * 0.5], index * 5);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, fieldWidth, fieldHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (ripples.length) {
      gl.useProgram(drops);
      gl.uniform2f(dropSize, width, height);
      gl.bindVertexArray(dropShape);
      gl.bindBuffer(gl.ARRAY_BUFFER, live);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, ripples.length * 5);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ripples.length);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(scene);
    gl.uniform2f(places.size, width, height);
    gl.uniform1f(places.reach, 150 * scale);
    gl.uniform4fv(places.boxes, boxes.flat());
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, field);
    gl.bindVertexArray(sceneShape);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const drop = (x: number, y: number, now: number) => {
    if (now - lastDrop < 15 || ripples.length >= MOST_RIPPLES) return;
    lastDrop = now;
    spins += 1;
    ripples.push({ x, y, born: now, turn: (spins * 2.4) % (Math.PI * 2) });
    wake();
  };
  const tick = () => {
    frame = 0;
    const now = performance.now();
    if (sweep) {
      const progress = (now - sweep.from) / 1300;
      if (progress >= 1) sweep = null;
      else drop(...sweep.path(progress), now);
    }
    draw(now);
    if (ripples.length || sweep) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const measure = () => {
    const area = root.getBoundingClientRect();
    if (!area.width || !area.height) return;
    width = area.width;
    height = area.height;
    boxes = images.map((image) => {
      const box = image.getBoundingClientRect();
      return [box.left - area.left, box.top - area.top, box.width, box.height];
    });
    scale = Math.min(1.8, Math.max(0.45, boxes[0][3] / 500));
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 3000 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    fieldWidth = Math.ceil(width / 2);
    fieldHeight = Math.ceil(height / 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, field);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fieldWidth, fieldHeight, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0);
    draw(performance.now());
  };
  measure();
  if (!width || gl.getError() !== gl.NO_ERROR) return null;

  /** One pass over the photos, so people see that they move. */
  const opening = () => {
    const middles = boxes.map(([x, y, w, h]): Point => [x + w / 2, y + h / 2]);
    const [a, b, c] = middles;
    const inRow = Math.abs(a[1] - c[1]) < boxes[0][3] / 2;
    const path = inRow
      ? (progress: number): Point => {
        const t = progress * 1.3 - 0.15;
        // The quadratic curve that passes through all three middles.
        const mix = (i: 0 | 1) => 2 * (t - 0.5) * (t - 1) * a[i] - 4 * t * (t - 1) * b[i] + 2 * t * (t - 0.5) * c[i];
        return [mix(0), mix(1) + Math.sin(progress * 6.8) * boxes[0][3] * 0.22];
      }
      : (progress: number): Point => {
        const [from, to, t] = progress < 0.5 ? [a, b, progress * 2] : [b, c, progress * 2 - 1];
        return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      };
    sweep = { from: performance.now(), path };
    wake();
  };

  let last: Point = [-9, -9];
  const move = (x: number, y: number) => {
    if (Math.hypot(x - last[0], y - last[1]) <= 1) return;
    last = [x, y];
    const area = root.getBoundingClientRect();
    // The rest of the page must not keep the hero busy.
    if (y < area.top - 40 || y > area.bottom + 40) return;
    drop(x - area.left, y - area.top, performance.now());
  };
  const onPointer = (event: PointerEvent) => { if (event.pointerType !== 'touch') move(event.clientX, event.clientY); };
  const onTouch = (event: TouchEvent) => { const touch = event.touches[0]; if (touch) move(touch.clientX, touch.clientY); };
  const onLost = () => { stop(); delete root.dataset.live; };
  const resized = new ResizeObserver(measure);
  resized.observe(root);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);
  root.dataset.live = 'true';
  const timer = window.setTimeout(() => { if (root.getBoundingClientRect().bottom > 0) opening(); }, 900);

  function stop() {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    resized.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('touchstart', onTouch);
    window.removeEventListener('touchmove', onTouch);
    canvas.removeEventListener('webglcontextlost', onLost);
  }
  return () => {
    stop();
    delete root.dataset.live;
    [...textures, field].forEach((texture) => gl.deleteTexture(texture));
    gl.deleteFramebuffer(target);
    [corners, live].forEach((buffer) => gl.deleteBuffer(buffer));
    [sceneShape, dropShape].forEach((shape) => gl.deleteVertexArray(shape));
    [drops, scene].forEach((made) => gl.deleteProgram(made));
  };
}

/** Three teal photos behind the home page search. They melt like liquid under the pointer, then settle. */
export default function LiquidPhotos() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let gone = false;
    let end: (() => void) | null = null;
    const begin = async () => {
      if (!root.current || still.matches) return;
      const images = [...root.current.querySelectorAll('img')];
      try { await Promise.all(images.map((image) => image.decode())); } catch { return; }
      if (gone || end || still.matches || !root.current || !canvas.current) return;
      end = startLiquid(root.current, canvas.current, images);
    };
    const changed = () => { if (still.matches) { end?.(); end = null; } else void begin(); };
    void begin();
    still.addEventListener('change', changed);
    return () => { gone = true; still.removeEventListener('change', changed); end?.(); };
  }, []);

  return (
    <div ref={root} className={styles.liquid} aria-hidden="true">
      {PHOTOS.map((src) => <img key={src} src={src} alt="" width={720} height={900} decoding="async" />)}
      <canvas ref={canvas} />
      <svg viewBox="0 0 1440 900"><circle cx="720" cy="450" r="507" /><circle cx="720" cy="450" r="680" /></svg>
    </div>
  );
}
