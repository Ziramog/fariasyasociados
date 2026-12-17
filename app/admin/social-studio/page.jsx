import { redirect } from 'next/navigation';
import Link from 'next/link';
import { resolveServerSocialAccess } from '@/utils/socialServerGate';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Social Studio 2.9 · Farias & Asociados',
  robots: { index: false, follow: false },
};

export default async function SocialStudioPage() {
  const { access } = await resolveServerSocialAccess();

  if (!access.visible || !access.enabled) {
    redirect('/admin');
  }

  const isSuperadmin = access.role === 'superadmin';

  return (
    <div className="fixed inset-0 z-[120] flex flex-col h-[100dvh] w-full bg-[#090b10] overflow-hidden select-none">
      {/* Top helper header */}
      <header className="h-[38px] bg-[#0b0e14] border-b border-[#232836] px-2 sm:px-3 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 z-30 shrink-0">
        <div className="justify-self-start flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded bg-[#161b26] hover:bg-[#1f2636] border border-[#2a3142] text-[#cbd5e1] hover:text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
            title="Volver al Panel de Control de Administración"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="hidden sm:inline">Volver al Panel</span>
            <span className="sm:hidden">Panel</span>
          </Link>
          <span className="bg-[#fe8b01]/15 border border-[#fe8b01]/40 text-[#fe8b01] text-[8.5px] sm:text-[9.5px] font-bold px-1 sm:px-1.5 py-0.5 rounded tracking-wider sm:tracking-widest uppercase truncate">
            {isSuperadmin ? 'Superadmin' : 'Admin'}
          </span>
        </div>

        <div className="justify-self-center flex items-center">
          <img
            src="/images/farias-iso-blanco.png"
            alt="Farias & Asociados"
            className="h-[20px] sm:h-[22px] w-auto object-contain opacity-95"
          />
        </div>

        <div className="justify-self-end flex items-center gap-2 sm:gap-3">
          <a
            href="/admin/social-studio/embed"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded bg-[#161b26] hover:bg-[#1f2636] border border-[#2a3142] text-[#cbd5e1] hover:text-white text-xs transition-colors"
            title="Abrir editor en pestaña independiente"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            <span className="hidden md:inline">Ventana completa</span>
          </a>
        </div>
      </header>

      {/* Editor iframe */}
      <div className="flex-1 min-h-0 w-full relative bg-[#090b10]">
        <iframe
          src="/admin/social-studio/embed"
          title="Farias & Asociados Social Studio 2.9"
          className="w-full h-full border-0 block"
          allow="clipboard-read; clipboard-write"
        />
      </div>
    </div>
  );
}
