export default function NeedoraLoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden bg-[#F5F8FC]/80 pointer-events-none"
    >
      <div
        className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#0B1830] via-[#2563EB] to-[#EAF3FF] animate-pulse"
        style={{ transform: 'translateX(90%)' }}
      />
    </div>
  );
}
