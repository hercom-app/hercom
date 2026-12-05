import type { ReactNode } from "react";
import {
  btnSecondaryClass,
  cardClass,
  pageShellClass,
  tableWrapClass,
} from "../lib/adminUi";

type AdminPageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function AdminPageHeader({
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[12px] font-medium text-[#64748B]">
          Operaciones
          <span className="px-1.5 text-[#CBD5E1]">/</span>
          {title}
        </p>
        <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#111827]">
          {title}
        </h2>
        {description !== undefined && (
          <p className="mt-1 max-w-2xl text-[13px] font-normal leading-relaxed text-[#6B7280]">
            {description}
          </p>
        )}
      </div>
      {actions !== undefined ? (
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

type AdminCardProps = {
  children: ReactNode;
  className?: string;
};

export function AdminCard({ children, className = "" }: AdminCardProps) {
  return <section className={`${cardClass} ${className}`.trim()}>{children}</section>;
}

type AdminPageProps = {
  children: ReactNode;
};

export function AdminPage({ children }: AdminPageProps) {
  return <div className={pageShellClass}>{children}</div>;
}

type AdminTableWrapProps = {
  children: ReactNode;
};

export function AdminTableWrap({ children }: AdminTableWrapProps) {
  return (
    <div>
      <p className="mb-2 text-[12px] text-[#94A3B8] md:hidden">
        Desliza hacia los lados para ver todas las columnas
      </p>
      <div className={tableWrapClass}>{children}</div>
    </div>
  );
}

type AdminStateProps = {
  message: string;
};

export function AdminLoading({ message = "Cargando…" }: AdminStateProps) {
  return (
    <p className="flex items-center gap-2 text-[13px] text-[#6B7280]">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#111827]" />
      {message}
    </p>
  );
}

export function AdminEmpty({
  message,
  onClear,
}: AdminStateProps & { onClear?: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 pb-14 pt-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[linear-gradient(180deg,#FFFFFF_0%,#F8FAFC_100%)] text-[#64748B] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(15,23,42,0.04)]">
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-[15px] font-semibold text-[#1F2937]">{message}</p>
      <p className="mt-1 max-w-sm text-[13px] text-[#6B7280]">
        Prueba otro criterio o limpia los filtros para ver el listado completo.
      </p>
      {onClear !== undefined ? (
        <button
          type="button"
          className={`${btnSecondaryClass} mt-5`}
          onClick={onClear}
        >
          Limpiar filtros
        </button>
      ) : null}
    </div>
  );
}
