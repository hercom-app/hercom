import { useEffect, useState } from "react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
  useQuery,
} from "convex/react";
import { api } from "@proyecto/backend";
import { SignInForm } from "./components/SignInForm";
import { AdminSessionManager } from "./components/AdminSessionManager";
import { AdminCard } from "./components/AdminLayout";
import { AdminSidebar, SECTION_META } from "./components/AdminSidebar";
import type { AdminSection } from "./components/AdminNav";
import { formatAdminScopeLabel } from "./lib/adminFilters";
import { AccountsView } from "./views/AccountsView";
import { DriversView } from "./views/DriversView";
import { TopUpsView } from "./views/TopUpsView";
import { ServicesView } from "./views/ServicesView";
import { PromotionsView } from "./views/PromotionsView";
import { MarketsView } from "./views/MarketsView";
import { SupportView } from "./views/SupportView";
import { AppErrorsView } from "./views/AppErrorsView";
import { QuotesView } from "./views/QuotesView";
import { TeamView } from "./views/TeamView";

const SCOPED_SECTIONS: AdminSection[] = ["drivers", "services", "clients", "support"];

function Dashboard() {
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const me = useQuery(api.users.getAdminContext);
  const [section, setSection] = useState<AdminSection>("drivers");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [driversListResetKey, setDriversListResetKey] = useState(0);

  function handleNavSection(next: AdminSection) {
    if (next === "drivers") {
      setDriversListResetKey((key) => key + 1);
    }
    setSection(next);
  }

  const isHr = me?.isHr === true;
  const isStaff = me?.isStaff === true;
  const isFullAdmin = me?.isFullAdmin === true;

  useEffect(() => {
    if (!isStaff) {
      return;
    }
    if (isHr) {
      if (section !== "drivers") {
        setSection("drivers");
      }
      return;
    }
    if (!isFullAdmin && !SCOPED_SECTIONS.includes(section)) {
      setSection("drivers");
    }
  }, [isFullAdmin, isHr, isStaff, section]);

  useEffect(() => {
    if (!mobileNavOpen) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileNavOpen]);

  const meta = SECTION_META[section];
  const userName = me?.name ?? me?.email ?? "Administrador";

  if (authLoading || me === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-admin-canvas">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
          Cargando panel…
        </div>
      </div>
    );
  }

  if (isAuthenticated && me === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-admin-canvas p-6">
        <AdminCard className="max-w-md">
          <p className="text-sm font-medium text-slate-800">
            Sesión iniciada, pero no hay perfil de usuario en el sistema.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Cierra sesión e intenta de nuevo, o contacta a soporte Hercom.
          </p>
        </AdminCard>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-admin-canvas p-6">
        <AdminCard className="max-w-md">
          <p className="text-sm font-medium text-red-600">
            Tu cuenta no tiene permisos de administrador.
          </p>
          {me !== null && me.role !== undefined ? (
            <p className="mt-2 text-sm text-slate-600">
              Rol actual: <span className="font-medium">{me.role}</span>. Si
              deberías ser RR.HH. o admin, pide que revisen tu cuenta en Convex.
            </p>
          ) : null}
        </AdminCard>
      </div>
    );
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-admin-canvas">
      <AdminSidebar
        active={section}
        onChange={handleNavSection}
        userName={userName}
        userEmail={me.email}
        isFullAdmin={isFullAdmin}
        isHrOnly={isHr}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Abrir menú"
                aria-expanded={mobileNavOpen}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              </button>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold leading-tight tracking-tight text-slate-900 sm:truncate sm:text-xl">
                  {meta.title}
                </h1>
                {(isFullAdmin ? meta.description : me.districtScopes
                    .map(formatAdminScopeLabel)
                    .join(" · ") || meta.description) !== "" ? (
                  <p className="mt-0.5 text-xs leading-snug text-slate-500 sm:truncate sm:text-sm">
                    {isFullAdmin
                      ? meta.description
                      : me.districtScopes
                          .map(formatAdminScopeLabel)
                          .join(" · ") || meta.description}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {section === "drivers" && (
            <DriversView
              isFullAdmin={isFullAdmin}
              showFinance={isFullAdmin}
              canEditHrExtras={isHr || isFullAdmin}
              districtScopes={me.districtScopes}
              listResetKey={driversListResetKey}
            />
          )}
          {isFullAdmin && section === "markets" && <MarketsView />}
          {section === "services" && (
            <ServicesView
              isFullAdmin={isFullAdmin}
              districtScopes={me.districtScopes}
            />
          )}
          {isFullAdmin && section === "topups" && <TopUpsView />}
          {isFullAdmin && section === "promotions" && <PromotionsView />}
          {isFullAdmin && section === "accounts" && (
            <AccountsView
              isFullAdmin={isFullAdmin}
              districtScopes={me.districtScopes}
              audience="staff"
            />
          )}
          {isFullAdmin && section === "team" && <TeamView />}
          {isFullAdmin && section === "quotes" && <QuotesView />}
          {section === "clients" && (
            <AccountsView
              isFullAdmin={isFullAdmin}
              districtScopes={me.districtScopes}
              audience="clients"
            />
          )}
          {section === "support" && <SupportView />}
          {isFullAdmin && section === "errors" && <AppErrorsView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <AuthLoading>
        <div className="flex min-h-dvh items-center justify-center bg-white">
          <p className="text-sm text-slate-500">Cargando…</p>
        </div>
      </AuthLoading>
      <Unauthenticated>
        <SignInForm />
      </Unauthenticated>
      <Authenticated>
        <AdminSessionManager>
          <Dashboard />
        </AdminSessionManager>
      </Authenticated>
    </>
  );
}
