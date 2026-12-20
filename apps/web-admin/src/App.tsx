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
import { AdminSidebar } from "./components/AdminSidebar";
import type { AdminSection } from "./components/AdminNav";
import { AccountsView } from "./views/AccountsView";
import { DriversView } from "./views/DriversView";
import { TopUpsView } from "./views/TopUpsView";
import { ServicesView } from "./views/ServicesView";
import { PromotionsView } from "./views/PromotionsView";
import { RatingTagsView } from "./views/RatingTagsView";
import { MarketsView } from "./views/MarketsView";
import { SupportView } from "./views/SupportView";
import { AppErrorsView } from "./views/AppErrorsView";
import { QuotesView } from "./views/QuotesView";
import { TeamView } from "./views/TeamView";
import { AdminErrorBoundary } from "./components/AdminErrorBoundary";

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
  const isOperations =
    me?.role === "operations" || me?.isOperations === true;
  const canManageMasters = me?.canManageMasters === true;
  const canReviewDriverApplications =
    me?.canReviewDriverApplications === true;
  const canEditRatingTags = me?.role === "superadmin";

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
    if (!canManageMasters && section === "markets") {
      setSection("drivers");
    }
    if (isOperations && section === "errors") {
      setSection("drivers");
    }
    if (!isFullAdmin && section === "ratingTags") {
      setSection("drivers");
    }
  }, [canManageMasters, isFullAdmin, isHr, isOperations, isStaff, section]);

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
        isOperations={isOperations}
        canManageMasters={canManageMasters}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />

      <div className="lg:pl-[240px]">
        <div className="flex items-center px-5 pt-4 lg:hidden">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#4B5563]"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Abrir menú"
            aria-expanded={mobileNavOpen}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-[18px] w-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <main className="px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
          {section === "drivers" && (
            <DriversView
              isFullAdmin={isFullAdmin}
              showFinance={isFullAdmin}
              canEditHrExtras={isHr || me?.role === "superadmin"}
              canReviewDriverApplication={canReviewDriverApplications}
              districtScopes={me.districtScopes}
              listResetKey={driversListResetKey}
            />
          )}
          {canManageMasters && section === "markets" && <MarketsView />}
          {section === "services" && (
            <ServicesView
              isFullAdmin={isFullAdmin}
              districtScopes={me.districtScopes}
            />
          )}
          {isFullAdmin && section === "topups" && <TopUpsView />}
          {isFullAdmin && section === "promotions" && (
            <AdminErrorBoundary screen="promotions">
              <PromotionsView readOnly={!canManageMasters} />
            </AdminErrorBoundary>
          )}
          {isFullAdmin && section === "ratingTags" && (
            <AdminErrorBoundary screen="ratingTags">
              <RatingTagsView readOnly={!canEditRatingTags} />
            </AdminErrorBoundary>
          )}
          {isFullAdmin && section === "accounts" && (
            <AccountsView
              isFullAdmin={isFullAdmin}
              canManageMasters={canManageMasters}
              districtScopes={me.districtScopes}
              audience="staff"
            />
          )}
          {isFullAdmin && section === "team" && (
            <TeamView readOnly={isOperations} />
          )}
          {isFullAdmin && section === "quotes" && <QuotesView />}
          {section === "clients" && (
            <AccountsView
              isFullAdmin={isFullAdmin}
              canManageMasters={canManageMasters}
              districtScopes={me.districtScopes}
              audience="clients"
            />
          )}
          {section === "support" && <SupportView />}
          {isFullAdmin && !isOperations && section === "errors" && (
            <AppErrorsView />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <AuthLoading>
        <div className="flex min-h-dvh items-center justify-center bg-[#F7F8FA]">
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
