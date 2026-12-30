import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';

/** One white page with one card, over a faint street map whose routes draw themselves. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page auth-fullbleed">
      <svg className="auth-map" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="auth-streets">
          <path d="M-20 170H420L560 60V-20M-20 420H360L470 520V920M-20 700H300L380 780V920M150 -20V920M320 -20V560L240 660V920M1460 150H1110L980 40V-20M1460 380H1090L960 500V920M1460 640H1160L1060 740V920M1290 -20V920M1130 -20V300L1210 380V920" />
        </g>
        <path className="auth-route" pathLength="1" d="M150 780V420H320V170" />
        <path className="auth-route auth-route-2" pathLength="1" d="M1290 150V380H1210V640H1290V760" />
        {[[320, 170], [1290, 760]].map(([x, y], i) => (
          <g key={x} className={`auth-pin auth-pin-${i + 1}`} transform={`translate(${x} ${y})`}>
            <circle r="22" className="auth-ping" />
            <path d="M0 0C-5 -9 -15 -16 -15 -27A15 15 0 1 1 15 -27C15 -16 5 -9 0 0Z" /><circle cy="-27" r="5.5" fill="#fff" />
          </g>
        ))}
        <circle cx="150" cy="780" r="7" className="auth-dot" /><circle cx="1290" cy="150" r="7" className="auth-dot" />
      </svg>
      <section className="auth-form-side">
        <div className="auth-mobile-brand"><Link href="/" aria-label="Needora home"><NeedoraLogo /></Link></div>
        <Link href="/" className="auth-back"><ArrowLeft size={17} /> Back to Needora</Link>
        <div className="auth-form-content">{children}</div>
      </section>
    </main>
  );
}
