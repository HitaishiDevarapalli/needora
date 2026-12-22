'use client';

import { useEffect, useRef, useState } from 'react';

const INTRO_SEEN_KEY = 'needora_intro_seen_v1';
const SESSION_SNAP_KEY = 'needora_header_session_v1';

export default function NeedoraIntroSplash() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [show, setShow] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Never show if already signed in (cached snapshot) or already seen in this browser
    try {
      const snap = sessionStorage.getItem(SESSION_SNAP_KEY);
      if (snap && JSON.parse(snap)?.userId) return;
      if (localStorage.getItem(INTRO_SEEN_KEY) === '1') return;
    } catch {
      // Ignore storage read errors
    }

    let cancelled = false;

    // Double-check live session so signed-in users never see the intro again
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.authenticated && data?.session) {
          try {
            localStorage.setItem(INTRO_SEEN_KEY, '1');
          } catch {
            // Ignore
          }
          return;
        }
        setShow(true);
      })
      .catch(() => {
        if (!cancelled) setShow(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore
    }
    setFading(true);
    window.setTimeout(() => setShow(false), 450);
  };

  useEffect(() => {
    if (!show) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;

    const TAU = Math.PI * 2;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
    const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const back = (k: number) => (k <= 0 ? 0 : 1 + 2.9 * Math.pow(k - 1, 3) + 1.9 * Math.pow(k - 1, 2));

    interface Dot {
      x: number;
      y: number;
      sx: number;
      sy: number;
      mx: number;
      my: number;
      d: number;
      s: number;
    }
    interface WordMetrics {
      size: number;
      y: number;
      x: number;
      a: number;
      p: number;
      pin: number;
    }

    let D: Dot[] = [];
    let M: WordMetrics;
    let t0 = 0;
    let rafId = 0;
    let finished = false;

    const word = (size: number, y: number): WordMetrics => {
      g.font = `700 ${size}px "Plus Jakarta Sans", Poppins, Arial, sans-serif`;
      const a = g.measureText('Need').width;
      const p = size * 0.55;
      const b = g.measureText('ra').width;
      const x = (1600 - a - p - b) / 2;
      return { size, y, x, a, p, pin: x + a + p / 2 };
    };

    const text = (s: string, x: number, y: number, size: number, col: string, weight = 700) => {
      g.font = `${weight} ${size}px "Plus Jakarta Sans", Poppins, Arial, sans-serif`;
      g.textAlign = 'center';
      g.fillStyle = col;
      g.fillText(s, x, y);
    };

    const letters = (w: WordMetrics, col: string) => {
      g.font = `700 ${w.size}px "Plus Jakarta Sans", Poppins, Arial, sans-serif`;
      g.textAlign = 'left';
      g.fillStyle = col;
      g.fillText('Need', w.x, w.y);
      g.fillText('ra', w.x + w.a + w.p, w.y);
    };

    const pin = (x: number, tip: number, r: number, k: number) => {
      if (k <= 0) return;
      g.save();
      g.translate(x, tip);
      g.scale(k, k);
      g.translate(0, -r * 1.7);
      g.beginPath();
      g.arc(0, 0, r, Math.PI * 0.82, Math.PI * 0.18);
      g.quadraticCurveTo(r * 0.45, r * 1.05, 0, r * 1.7);
      g.quadraticCurveTo(
        -r * 0.45,
        r * 1.05,
        Math.cos(Math.PI * 0.82) * r,
        Math.sin(Math.PI * 0.82) * r
      );
      g.fillStyle = '#2563EB';
      g.fill();
      g.beginPath();
      g.arc(0, 0, r * 0.38, 0, TAU);
      g.fillStyle = '#EAF3FF';
      g.fill();
      g.restore();
    };

    const setup = () => {
      M = word(290, 560);
      const o = document.createElement('canvas');
      o.width = 1600;
      o.height = 1000;
      const c = o.getContext('2d');
      if (!c) return;
      c.font = '700 290px "Plus Jakarta Sans", Poppins, Arial, sans-serif';
      c.fillText('Need', M.x, M.y);
      c.fillText('ra', M.x + M.a + M.p, M.y);
      const d = c.getImageData(0, 0, 1600, 1000).data;
      D = [];
      for (let y = 0; y < 1000; y += 8) {
        for (let x = 0; x < 1600; x += 8) {
          if (d[(y * 1600 + x) * 4 + 3] > 128) {
            const a = Math.random() * TAU;
            const r = 600 + Math.random() * 600;
            D.push({
              x,
              y,
              sx: 800 + Math.cos(a) * r,
              sy: 500 + Math.sin(a) * r,
              mx: Math.random() * 1600,
              my: 870 + Math.random() * 20,
              d: x / 1600 + Math.random() * 0.3,
              s: 2.8 + Math.random() * 1.8,
            });
          }
        }
      }
    };

    const P = (d: string) => new Path2D(d);
    const ICONS: ([string, Path2D] | null)[] = [
      ['Retailers', P('M-26-12L-20-26H20L26-12Q20-3 13-12Q7-3 0-12Q-7-3-13-12Q-20-3-26-12ZM-20-4V26H20V-4M-7 26V9H7V26')],
      ['Services', P('M-20-20L20 20M20-20L-20 20M-24-12A10 10 0 1 0-12-24M12-24A10 10 0 1 0 24-12M-24 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0M16 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0')],
      null,
      ['Shopping', P('M-20-10H20L24 26H-24ZM-10-4V-16A10 10 0 0 1 10-16V-4')],
      ['Food', P('M-18-26V-10A8 8 0 0 0-2-10V-26M-10-26V26M14 26V-26C2-18 4 0 14 2')],
      ['Health', P('M-8-24H8V-8H24V8H8V24H-8V8H-24V-8H-8Z')],
      ['Auto', P('M-26 14V0L-18-4L-11-18H11L18-4L26 0V14ZM-18-4H18M-18 14V22M18 14V22')],
    ];
    const SPOTS: [number, number][] = [
      [150, 250],
      [370, 350],
      [800, 210],
      [1020, 190],
      [1120, 370],
      [1300, 300],
      [1470, 190],
    ];

    const building = (x: number, w: number, h: number, sign: string) => {
      const y = 870 - h;
      g.fillStyle = '#DAE5FB';
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
      g.strokeRect(x - 8, y - 18, w + 16, 18);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = k % 2 ? '#EAF3FF' : '#2563EB';
        g.fillRect(x + (k * w) / 6, y + 66, w / 6, 28);
      }
      g.strokeRect(x + 22, y + 120, w * 0.35, h - 150);
      g.strokeRect(x + w * 0.62, y + 120, w * 0.22, h - 120);
      text(sign, x + w / 2, y + 48, 34, '#0B1830');
    };

    const scene = (t: number) => {
      g.fillStyle = '#F5F8FC';
      g.fillRect(0, 0, 1600, 1000);
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(11, 24, 48,.25)';
      [120, 210, 160, 280, 190, 330, 150, 250, 200, 300, 170, 230, 140, 260, 180, 220].forEach((h, i) => {
        const x = i * 100 + 8;
        const y = 870 - h * 1.25;
        g.strokeRect(x, y, 70, 870 - y);
        g.beginPath();
        g.moveTo(x + 35, y);
        g.lineTo(x + 35, y - 35);
        g.stroke();
        for (let r = y + 20; r < 850; r += 28) {
          g.beginPath();
          g.moveTo(x + 10, r);
          g.lineTo(x + 60, r);
          g.stroke();
        }
      });
      g.strokeStyle = '#0B1830';
      g.lineWidth = 3;
      (
        [
          [50, 'CAFÉ', 270],
          [380, 'STORE', 230],
          [980, 'CLINIC', 300],
          [1300, 'SERVICE', 250],
        ] as [number, string, number][]
      ).forEach(([x, n, h], i) => {
        const k = back(seg(t, 4.2 + i * 0.2, 5 + i * 0.2));
        g.save();
        g.translate(0, 870);
        g.scale(1, k || 0.001);
        g.translate(0, -870);
        building(x, 250, h, n);
        g.restore();
      });
      g.beginPath();
      g.moveTo(0, 870);
      g.lineTo(1600, 870);
      g.stroke();

      const cx = ((t - 4) * 300) % 1900 - 150;
      const carIcon = ICONS[6];
      if (carIcon) {
        g.save();
        g.translate(cx, 850);
        g.scale(2.2, 2.2);
        g.fillStyle = '#2563EB';
        g.fill(carIcon[1]);
        g.restore();
      }
      [-38, 38].forEach((dx) => {
        g.beginPath();
        g.arc(cx + dx, 898, 14, 0, TAU);
        g.fillStyle = '#212A3D';
        g.fill();
      });

      g.save();
      g.setLineDash([3, 10]);
      g.lineDashOffset = -t * 30;
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(11, 24, 48,.55)';
      [1, -1].forEach((f) => {
        g.beginPath();
        for (let x = 0; x <= 1600; x += 20) {
          g.lineTo(x, 280 + f * Math.sin(x / 170) * 75);
        }
        g.stroke();
      });
      g.restore();

      SPOTS.forEach(([x, y], i) => {
        const k = back(seg(t, 4.8 + i * 0.2, 5.5 + i * 0.2));
        if (!k) return;
        g.save();
        g.translate(x, y + Math.sin(t * 2 + i) * 8);
        g.scale(k, k);
        const R = i === 2 ? 100 : 72;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.fillStyle = '#F5F8FC';
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = i % 2 ? '#0B1830' : '#2563EB';
        g.stroke();
        if (i === 2) {
          pin(0, 58, 40, 1);
        } else {
          const ic = ICONS[i];
          if (ic) {
            g.lineWidth = 5;
            g.lineCap = g.lineJoin = 'round';
            g.stroke(ic[1]);
          }
        }
        g.restore();
      });
      text('Discover what’s nearby', 800, 500, 58, '#0B1830');
    };

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      if (t >= 14 && !finished) {
        finished = true;
        dismiss();
        return;
      }
      g.clearRect(0, 0, 1600, 1000);
      if (t < 9.9) {
        g.fillStyle = '#F5F8FC';
        g.fillRect(0, 0, 1600, 1000);
        const m = ease(seg(t, 3.6, 5));
        if (t > 4) {
          g.globalAlpha = seg(t, 4, 5);
          scene(t);
          g.globalAlpha = 1;
        }
        g.fillStyle = '#0B1830';
        g.globalAlpha = 1 - seg(t, 4.6, 5.2);
        for (const q of D) {
          const k = 1 - Math.pow(1 - clamp((t - q.d) / 1.3), 3);
          let x = q.sx + (q.x - q.sx) * k;
          let y = q.sy + (q.y - q.sy) * k;
          x += (q.mx - x) * m;
          y += (q.my - y) * m;
          g.beginPath();
          g.arc(x, y, q.s, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1 - seg(t, 3.4, 3.9);
        pin(M.pin, M.y + 6, 70, back(seg(t, 1.8, 2.5)));
        g.globalAlpha = 1;
        const c = ease(seg(t, 8.8, 9.9));
        if (c > 0) {
          g.beginPath();
          g.rect(0, 0, 1600, 1000);
          g.arc(800, 500, 950 * (1 - c), 0, TAU, true);
          g.fillStyle = '#0B1830';
          g.fill();
        }
      } else {
        g.fillStyle = '#0B1830';
        g.fillRect(0, 0, 1600, 1000);
        const o = ease(seg(t, 10.4, 11.6));
        g.save();
        g.beginPath();
        g.arc(800, 500, 950 * o, 0, TAU);
        g.clip();
        g.fillStyle = '#EAF3FF';
        g.fillRect(0, 0, 1600, 1000);
        const w = word(360, 590);
        const z = 0.85 + 0.15 * ease(seg(t, 10.6, 12.2));
        g.translate(800, 500);
        g.scale(z, z);
        g.translate(-800, -500);
        letters(w, '#0B1830');
        const fall = back(seg(t, 11.4, 12.2));
        if (t > 11.4) pin(w.pin, w.y + 8 - (1 - fall) * 500, 92, 1);
        g.globalAlpha = seg(t, 12.3, 13);
        text('Discover what’s nearby', 800, 780, 64, '#0B1830', 500);
        g.restore();
        g.globalAlpha = 1;
      }
      rafId = requestAnimationFrame(frame);
    };

    setup();
    t0 = performance.now();
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [show]);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="Needora intro animation"
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-[#F5F8FC] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <canvas
        ref={canvasRef}
        width={1600}
        height={1000}
        className="block h-full w-full object-contain"
        aria-label="Needora logo, a city scene, and the tagline Discover what’s nearby"
      />
      <button
        type="button"
        onClick={dismiss}
        className="fixed right-5 top-5 z-10 rounded-full bg-[#0B1830] px-4 py-2 text-xs font-semibold text-[#EAF3FF] shadow-md transition hover:bg-[#2563EB] hover:text-white cursor-pointer"
      >
        Skip →
      </button>
    </div>
  );
}
