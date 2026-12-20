import type { ReactNode } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { AdminSection } from "./AdminNav";
import { clearAdminSessionMarkers } from "../lib/adminSessionPolicy";

type NavItem = {
  id: AdminSection;
  label: string;
  description: string;
  icon: ReactNode;
};

const ICON_CLASS = "h-4 w-4 shrink-0";

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <span className={`${ICON_CLASS} text-current opacity-90`}>{children}</span>
  );
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "drivers",
    label: "Choferes",
    description: "Perfiles y solicitudes",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M5 17l2-6h10l2 6M7 11l2-4h6l2 4" strokeLinejoin="round" />
          <circle cx="7.5" cy="17.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="16.5" cy="17.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "markets",
    label: "Moneda y tipo de cambio",
    description: "Soles, USD y tarifas por país",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "services",
    label: "Servicios",
    description: "Operación en vivo",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M3 7h18M3 12h18M3 17h18" strokeLinecap="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "topups",
    label: "Recargas",
    description: "Billeteras chofer",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M3 10h18" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "ratingTags",
    label: "Comentarios de valoración",
    description: "Etiquetas al calificar",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M12 3.6l2.1 4.3 4.7.7-3.4 3.3.8 4.7L12 14.4 7.8 16.6l.8-4.7L5.2 8.6l4.7-.7L12 3.6z" strokeLinejoin="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "promotions",
    label: "Promociones",
    description: "Campañas por región",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M12 3l2.2 6.8H21l-5.5 4 2.1 6.7L12 16.5 6.4 20.5l2.1-6.7L3 9.8h6.8L12 3z" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "accounts",
    label: "Cuentas de usuario",
    description: "Admins y cuentas internas",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 19c0-3 2.5-5 6-5s6 2 6 5" strokeLinecap="round" />
          <path d="M16 11h5M18.5 8.5v5" strokeLinecap="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "team",
    label: "Equipo y zonas",
    description: "Admins y RR.HH. por zona",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="8" cy="9" r="2.5" />
          <circle cx="16" cy="9" r="2.5" />
          <path d="M4 19c0-2.5 2-4 4-4M12 19c0-2.5 2-4 4-4" strokeLinecap="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "clients",
    label: "Clientes",
    description: "Usuarios de la app",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="12" cy="8" r="3" />
          <path d="M5 19c0-3.3 3.1-6 7-6s7 2.7 7 6" strokeLinecap="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "quotes",
    label: "Servicios premium",
    description: "",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" />
          <path d="M14 3v6h6M8 13h8M8 17h5" strokeLinecap="round" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "support",
    label: "Chat con usuarios",
    description: "Chats de la app",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M5 6h14a2 2 0 012 2v7a2 2 0 01-2 2H9l-4 3v-3H5a2 2 0 01-2-2V8a2 2 0 012-2z" />
        </svg>
      </NavIcon>
    ),
  },
  {
    id: "errors",
    label: "Errores de app",
    description: "Reportes de la app",
    icon: (
      <NavIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M12 9v4M12 17h.01" strokeLinecap="round" />
          <path d="M10.3 4.7L2.8 17.5A2 2 0 004.5 20.5h15a2 2 0 001.7-3L13.7 4.7a2 2 0 00-3.4 0z" />
        </svg>
      </NavIcon>
    ),
  },
];

const SCOPED_ADMIN_SECTIONS: AdminSection[] = [
  "drivers",
  "services",
  "clients",
  "support",
];

const HR_SECTIONS: AdminSection[] = ["drivers"];

export const SECTION_META: Record<
  AdminSection,
  { title: string; description: string }
> = Object.fromEntries(
  NAV_ITEMS.map((item) => [
    item.id,
    { title: item.label, description: item.description },
  ]),
) as Record<AdminSection, { title: string; description: string }>;

type AdminSidebarProps = {
  active: AdminSection;
  onChange: (section: AdminSection) => void;
  userName: string;
  userEmail?: string | undefined;
  isFullAdmin: boolean;
  isHrOnly?: boolean;
  isOperations?: boolean;
  canManageMasters?: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

export function AdminSidebar({
  active,
  onChange,
  userName,
  userEmail,
  isFullAdmin,
  isHrOnly = false,
  isOperations = false,
  canManageMasters = false,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const { signOut } = useAuthActions();
  const supportUnread = useQuery(api.support.getAdminUnreadCount) ?? 0;
  const navItems = isHrOnly
    ? NAV_ITEMS.filter((item) => HR_SECTIONS.includes(item.id))
    : isFullAdmin
      ? NAV_ITEMS.filter((item) => {
          if (!canManageMasters && item.id === "markets") {
            return false;
          }
          if (isOperations && item.id === "errors") {
            return false;
          }
          return true;
        })
      : NAV_ITEMS.filter((item) => SCOPED_ADMIN_SECTIONS.includes(item.id));

  const displayName = userName.trim() !== "" ? userName.trim() : "Administrador";
  const profileLabel = isHrOnly
    ? "Recursos humanos"
    : isOperations
      ? "Operaciones"
      : isFullAdmin
        ? "Gerencia"
        : "Admin";
  const profileIsRedundant =
    !isOperations &&
    displayName.localeCompare(profileLabel, "es", { sensitivity: "accent" }) === 0;
  const hasEmail = userEmail !== undefined && userEmail !== "";

  const initials = displayName
    .split(/\s+/)
    .filter((part) => part !== "")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="px-4 pb-3 pt-5">
        <img src="/hercom-mark.png" alt="Hercom" className="h-9 w-auto" />
        <div className="mt-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-semibold text-[#111827]">
            {initials || "H"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold leading-tight text-[#111827]">
              {displayName}
            </p>
            {profileIsRedundant ? null : (
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#0B70FE]">
                {profileLabel}
              </p>
            )}
            {hasEmail ? (
              <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">
                {userEmail}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <p className="mb-1.5 px-3.5 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
          Menú
        </p>
        {navItems.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onChange(item.id);
                onMobileClose();
              }}
              className={`group flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition ${
                isActive
                  ? "border border-[#E2E8F0] bg-white font-semibold text-[#111827] shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                  : "border border-transparent text-[#4B5563] hover:bg-[#F1F5F9] hover:text-[#111827]"
              }`}
            >
              {item.icon}
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="block truncate text-[13.5px]">
                    {item.label}
                  </span>
                  {item.id === "support" && supportUnread > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        isActive
                          ? "bg-hercom-dark text-white"
                          : "bg-hercom-muted text-hercom-dark"
                      }`}
                    >
                      {supportUnread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-3">
        <button
          type="button"
          onClick={() => {
            clearAdminSessionMarkers();
            void signOut();
          }}
          className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-transparent px-4 text-[13.5px] font-medium text-[#4B5563] transition hover:bg-[#F8FAFC]"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onMobileClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[min(240px,calc(100vw-1.5rem))] border-r border-[#ECEEF2] bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] transition-transform duration-200 lg:w-[240px] lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebar}
      </aside>
    </>
  );
}
