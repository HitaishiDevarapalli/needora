export default function NeedoraLoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden bg-[#062B2A]/10 pointer-events-none"
    >
      <div className="nd-progress-bar h-full w-1/3 rounded-full bg-gradient-to-r from-[#0B7268] via-[#1FB592] to-[#0B7268]" />
    </div>
  );
}
