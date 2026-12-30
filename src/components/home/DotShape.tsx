'use client';

import { useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useReducedMotion } from './hooks';
import styles from './RollingWords.module.css';

interface Dot { x: number; y: number; z: number; vx: number; vy: number; vz: number; tx: number; ty: number; tz: number; wait: number; size: number }

/** Points spread evenly over the lines of an icon, from -1 to 1. */
async function pointsOf(svg: SVGElement, count: number) {
  const copy = svg.cloneNode(true) as SVGElement;
  const side = 192;
  copy.setAttribute('width', String(side));
  copy.setAttribute('height', String(side));
  copy.setAttribute('stroke', '#fff');
  copy.setAttribute('stroke-width', '1.45');
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0, side, side);
  const { data } = pen.getImageData(0, 0, side, side);
  const inked: number[] = [];
  for (let at = 0; at < side * side; at += 1) if (data[at * 4 + 3] > 140) inked.push(at);
  return Array.from({ length: count }, (_, n) => {
    // Every stretch of the drawing gets its share, so no line comes out thin.
    const at = inked[Math.floor(((n + Math.random()) / count) * inked.length)] || 0;
    return [((at % side) + Math.random()) / side * 2 - 1, (Math.floor(at / side) + Math.random()) / side * 2 - 1];
  });
}

/** Thousands of dots that gather into the chosen icon, fly apart and gather again. */
export default function DotShape({ icons, active, visible }: { icons: LucideIcon[]; active: number; visible: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawings = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const dots = useRef<Dot[]>([]);
  const shapes = useRef(new Map<number, number[][]>());
  const redraw = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!visible) return;
    let live = true;
    const count = window.innerWidth < 861 ? 1700 : 4200;
    const gather = async () => {
      let shape = shapes.current.get(active);
      if (!shape) {
        const svg = drawings.current?.children[active] as SVGElement | undefined;
        if (!svg) return;
        shape = await pointsOf(svg, count);
        shapes.current.set(active, shape);
      }
      if (!live) return;
      if (!dots.current.length) {
        dots.current = shape.map(() => {
          const turn = Math.random() * 6.283, far = 0.9 + Math.random() * 0.9;
          return { x: Math.cos(turn) * far, y: Math.sin(turn) * far, z: Math.random() * 2 - 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0, wait: 0, size: 0.65 + Math.random() ** 3 * 1.1 };
        });
      }
      const order = shape.map((_, n) => n).sort(() => Math.random() - 0.5);
      dots.current.forEach((dot, n) => {
        // A few stay loose around the shape, like dust.
        const loose = n % 14 === 0;
        const [x, y] = shape![order[n % order.length]];
        const turn = Math.random() * 6.283, far = 0.95 + Math.random() * 0.5;
        dot.tx = loose ? Math.cos(turn) * far : x * 0.94;
        dot.ty = loose ? Math.sin(turn) * far : y * 0.94;
        dot.tz = (Math.random() - 0.5) * (loose ? 1.6 : 0.17);
        dot.wait = Math.random() * 0.4;
        if (still) { dot.x = dot.tx; dot.y = dot.ty; dot.z = dot.tz; return; }
        // The burst: outwards, with a turn.
        const push = 0.9 + Math.random() * 2.2;
        dot.vx += (dot.x - dot.y * 1.3) * push;
        dot.vy += (dot.y + dot.x * 1.3) * push;
        dot.vz += (Math.random() - 0.5) * 5;
      });
      redraw.current();
    };
    void gather().catch(() => undefined);
    return () => { live = false; };
  }, [active, visible, still]);

  useEffect(() => {
    const board = canvas.current;
    const pen = board?.getContext('2d');
    if (!board || !pen || !visible) return;
    const speck = document.createElement('canvas');
    speck.width = speck.height = 32;
    const ink = speck.getContext('2d')!;
    const glow = ink.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.42, '#fff');
    glow.addColorStop(0.6, 'rgba(255,255,255,.22)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ink.fillStyle = glow;
    ink.fillRect(0, 0, 32, 32);
    let frame = 0, last = 0, clock = 0, side = 0, ratio = 1, share = 1;
    const mouse = { x: 9, y: 9 };
    const paint = (now: number) => {
      const step = last ? Math.min(0.033, (now - last) / 1000) : 0.016;
      last = now;
      clock += step;
      pen.clearRect(0, 0, side, side);
      const yaw = still ? -0.3 : Math.sin(clock * 0.55) * 0.5;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const scale = side * 0.355;
      const slow = Math.exp(-5.2 * step);
      const shown = Math.round(dots.current.length * share);
      for (let n = 0; n < shown; n += 1) {
        const dot = dots.current[n];
        if (!still) {
          dot.wait -= step;
          const pull = dot.wait > 0 ? 3 : 34;
          dot.vx = (dot.vx + (dot.tx - dot.x) * pull * step) * slow;
          dot.vy = (dot.vy + (dot.ty - dot.y) * pull * step) * slow;
          dot.vz = (dot.vz + (dot.tz - dot.z) * pull * step) * slow;
        }
        const turned = dot.x * cos + dot.z * sin;
        const deep = dot.z * cos - dot.x * sin;
        const near = 2.8 / (2.8 + deep);
        const sx = turned * near, sy = dot.y * near;
        if (!still) {
          const dx = sx - mouse.x, dy = sy - mouse.y, gap = dx * dx + dy * dy;
          if (gap < 0.12) { const force = (0.12 - gap) * 190 * step; dot.vx += dx * force * 5; dot.vy += dy * force * 5; }
          dot.x += dot.vx * step;
          dot.y += dot.vy * step;
          dot.z += dot.vz * step;
        }
        const width = dot.size * near * near * 3.6 * ratio;
        pen.globalAlpha = Math.min(1, Math.max(0.16, 0.86 - deep * 0.6));
        pen.drawImage(speck, side / 2 + sx * scale - width / 2, side / 2 + sy * scale - width / 2, width, width);
      }
      pen.globalAlpha = 1;
    };
    // A slow computer draws fewer dots, so the page and the cursor stay quick.
    let late = 0;
    const run = (now: number) => {
      if (last && now - last > 26) late += 1; else late = Math.max(0, late - 0.5);
      if (late > 20 && share > 0.3) { share *= 0.7; late = 0; }
      paint(now);
      frame = requestAnimationFrame(run);
    };
    const measure = () => {
      ratio = Math.min(1.5, window.devicePixelRatio || 1);
      side = board.width = board.height = Math.round(board.clientWidth * ratio);
      paint(performance.now());
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = board.getBoundingClientRect();
      mouse.x = ((event.clientX - box.left) / box.width - 0.5) / 0.355;
      mouse.y = ((event.clientY - box.top) / box.height - 0.5) / 0.355;
    };
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    redraw.current = () => { if (still) paint(performance.now()); };
    if (!still) { frame = requestAnimationFrame(run); window.addEventListener('pointermove', follow, { passive: true }); }
    return () => { cancelAnimationFrame(frame); resized.disconnect(); window.removeEventListener('pointermove', follow); };
  }, [visible, still]);

  return (
    <div className={styles.place} aria-hidden="true">
      <canvas ref={canvas} />
      <div ref={drawings} hidden>{icons.map((Icon, index) => <Icon key={index} />)}</div>
    </div>
  );
}
