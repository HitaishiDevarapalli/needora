export default function NeedoraLoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden bg-[#FAF3E3]/80 pointer-events-none"
    >
      <div
        className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#584632] via-[#C8792C] to-[#F4D9A0] animate-pulse"
        style={{ transform: 'translateX(90%)' }}
      />
    </div>
  );
}
