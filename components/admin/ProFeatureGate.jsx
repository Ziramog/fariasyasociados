'use client';

import { useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';

/**
 * Envuelve una feature lista pero inhabilitada ("shadowed") hasta activar el módulo Pro.
 *
 * - `shadowed = false`: renderiza `children` sin restricciones.
 * - `shadowed = true`:
 *   - `variant="card"`: tarjeta atenuada con badge `PRO · LISTO` y popover al hacer hover.
 *   - `variant="panel"`: vista previa real de los controles (`pointer-events-none`)
 *     atenuada + overlay informativo al hacer hover indicando que la feature está lista
 *     para activar.
 */
export default function ProFeatureGate({
  shadowed = false,
  variant = 'panel',
  title = 'Módulo Social Pro',
  description = 'Esta herramienta ya está integrada y lista para usar. Activá el Módulo Social Pro para desbloquearla.',
  badgeText = 'Feature Pro · Lista',
  ctaHref = null,
  ctaLabel = 'Consultar activación',
  className = '',
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!shadowed) {
    return <>{children}</>;
  }

  if (variant === 'card') {
    return (
      <div
        className={`relative group/pro h-full select-none ${className}`}
        onClick={() => setMobileOpen((prev) => !prev)}
      >
        {/* Badge superior */}
        <span className="pointer-events-none absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
          <Lock className="w-2.5 h-2.5" />
          <span>{badgeText}</span>
        </span>

        {/* Contenido shadowed */}
        <div
          aria-disabled="true"
          className="h-full opacity-55 grayscale-[35%] cursor-not-allowed pointer-events-none transition-all duration-200 group-hover/pro:opacity-70"
        >
          {children}
        </div>

        {/* Tooltip/Popover en hover (y tap en mobile) */}
        <div
          className={`pointer-events-none transition-all duration-200 absolute left-1/2 -translate-x-1/2 bottom-full mb-2.5 w-64 sm:w-72 z-30 rounded-md bg-[#0b0d12]/95 backdrop-blur-md border border-amber-500/40 p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] ${
            mobileOpen
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-1 group-hover/pro:opacity-100 group-hover/pro:translate-y-0'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-1">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{title}</span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">{description}</p>
          <p className="mt-2 pt-2 border-t border-white/10 text-[10px] text-amber-300/90 font-semibold">
            Requiere activación de plan para habilitar el acceso.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative group/pro rounded-sm overflow-hidden cursor-not-allowed ${className}`}
      aria-disabled="true"
      onClick={() => setMobileOpen((prev) => !prev)}
    >
      {/* Vista previa real de los controles, atenuada e interactivamente bloqueada */}
      <div
        className={`pointer-events-none select-none transition-all duration-200 ${
          mobileOpen
            ? 'opacity-30 blur-[1px] grayscale-[35%]'
            : 'opacity-45 grayscale-[35%] group-hover/pro:opacity-30 group-hover/pro:blur-[1px]'
        }`}
      >
        {children}
      </div>

      {/* Pill persistente discreta */}
      <div className="pointer-events-none absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-[#121212]/90 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 shadow">
        <Lock className="w-3 h-3" />
        <span>{badgeText}</span>
      </div>

      {/* Overlay elegante en hover (mouse) o tap (mobile) */}
      <div
        className={`absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100' : 'opacity-0 group-hover/pro:opacity-100'
        }`}
      >
        <div className="w-full max-w-sm rounded-md bg-[#111318]/95 border border-amber-500/45 p-4 text-center shadow-2xl">
          <div className="mx-auto mb-2 w-9 h-9 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
            <Lock className="w-4 h-4" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400 mb-1">
            {title}
          </p>
          <p className="text-[12px] text-zinc-200 leading-relaxed">
            {description}
          </p>
          {ctaHref ? (
            <a
              href={ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-bold uppercase tracking-wider transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{ctaLabel}</span>
            </a>
          ) : (
            <p className="mt-2.5 text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Feature integrada · Requiere habilitación Pro
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
