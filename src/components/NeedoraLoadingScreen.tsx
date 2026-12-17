export default function NeedoraLoadingScreen() {
  const dots = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 30 * Math.PI) / 180;
    const cx = 24 + Math.cos(angle - Math.PI / 2) * 17;
    const cy = 24 + Math.sin(angle - Math.PI / 2) * 17;
    const r = 1.15 + (i / 11) * 2.15;
    const opacity = 0.16 + (i / 11) * 0.84;
    return { cx, cy, r, opacity, i };
  });

  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex min-h-[42vh] w-full flex-col items-center justify-center gap-3 bg-transparent py-10"
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        className="animate-spin"
        style={{ animationDuration: '0.95s' }}
        aria-hidden="true"
      >
        {dots.map((d) => (
          <circle
            key={d.i}
            cx={d.cx.toFixed(2)}
            cy={d.cy.toFixed(2)}
            r={d.r.toFixed(2)}
            fill={d.i >= 9 ? '#C8792C' : '#584632'}
            fillOpacity={d.opacity.toFixed(2)}
          />
        ))}
      </svg>
      <span className="text-xs font-semibold tracking-wide text-[#584632]">
        Loading…
      </span>
    </div>
  );
}
