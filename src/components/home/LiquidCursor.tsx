'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Home.module.css';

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
// Teal ink, bent by the field. Its brightest tone stays dark enough for the white text above it.
const SCENE_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour;
uniform sampler2D field; uniform vec2 size; uniform float reach;
void main() {
  float v = texture(field, vec2(uv.x, 1. - uv.y)).r;
  vec2 p = (uv * size + vec2(sin(6.2831853 * v), cos(6.2831853 * v)) * v * reach) / reach;
  float ink = .5 + .5 * sin(p.x * 2.6 + sin(p.y * 2.1) * 1.3 + v * 5.);
  vec3 tone = mix(vec3(.016, .176, .169), vec3(.047, .439, .404), smoothstep(.12, .88, ink));
  colour = vec4(tone, 1.) * smoothstep(.03, .3, v);
}`;

interface Ripple { x: number; y: number; born: number; turn: number }

/** Draws the liquid on the canvas. Returns a clean-up, or null when this device can't do it. */
function startLiquid(canvas: HTMLCanvasElement) {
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
  const at = (name: string) => gl.getUniformLocation(scene, name);
  gl.useProgram(scene);
  gl.uniform1i(at('field'), 0);
  const places = { size: at('size'), reach: at('reach') };
  const dropSize = gl.getUniformLocation(drops, 'size');

  let width = 0, height = 0, fieldWidth = 0, fieldHeight = 0, scale = 1, frame = 0, spins = 0, lastDrop = 0;
  let ripples: Ripple[] = [];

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
    draw(now);
    if (ripples.length) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const measure = () => {
    const area = canvas.getBoundingClientRect();
    if (!area.width || !area.height) return;
    width = area.width;
    height = area.height;
    scale = Math.min(1.3, Math.max(0.5, width / 1400));
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25, 2200 / width);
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

  let last = [-9, -9];
  const move = (x: number, y: number) => {
    if (Math.hypot(x - last[0], y - last[1]) <= 1) return;
    last = [x, y];
    const area = canvas.getBoundingClientRect();
    // The rest of the page must not keep the hero busy.
    if (y < area.top - 40 || y > area.bottom + 40) return;
    drop(x - area.left, y - area.top, performance.now());
  };
  const onPointer = (event: PointerEvent) => { if (event.pointerType !== 'touch') move(event.clientX, event.clientY); };
  const onTouch = (event: TouchEvent) => { const touch = event.touches[0]; if (touch) move(touch.clientX, touch.clientY); };
  const onLost = () => { stop(); canvas.hidden = true; };
  const resized = new ResizeObserver(measure);
  resized.observe(canvas);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);

  function stop() {
    cancelAnimationFrame(frame);
    resized.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('touchstart', onTouch);
    window.removeEventListener('touchmove', onTouch);
    canvas.removeEventListener('webglcontextlost', onLost);
  }
  return () => {
    stop();
    gl.deleteTexture(field);
    gl.deleteFramebuffer(target);
    [corners, live].forEach((buffer) => gl.deleteBuffer(buffer));
    [sceneShape, dropShape].forEach((shape) => gl.deleteVertexArray(shape));
    [drops, scene].forEach((made) => gl.deleteProgram(made));
  };
}

/** Teal liquid that follows the pointer or a finger across the green area it is placed in, then settles. */
export default function LiquidCursor() {
  const place = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);

  // Made when the green area is close to being seen and given back after it has gone,
  // because a phone that holds many of these at once runs out of memory and closes the page.
  useEffect(() => {
    const watcher = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), { rootMargin: '200px 0px' });
    if (place.current) watcher.observe(place.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const board = canvas.current;
    if (!near || !board) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let end: (() => void) | null = null;
    const change = () => { end?.(); end = still.matches ? null : startLiquid(board); };
    change();
    still.addEventListener('change', change);
    return () => {
      still.removeEventListener('change', change);
      if (end) board.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      end?.();
    };
  }, [near]);

  return <span ref={place} className={styles.liquid} aria-hidden="true">{near && <canvas ref={canvas} />}</span>;
}
