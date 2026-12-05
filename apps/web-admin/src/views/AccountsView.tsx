import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import { AdminRegionFilters } from "../components/AdminRegionFilters";
import {
  EMPTY_REGION_FILTER,
  hasRegionFilter,
  inputClass,
  matchesTextSearch,
  regionToQueryArgs,
  selectClass,
  type RegionFilter,
} from "../lib/adminFilters";
import {
  AdminCard,
  AdminEmpty,
  AdminLoading,
  AdminPage,
  AdminPageHeader,
  AdminTableWrap,
} from "../components/AdminLayout";
import { AdminPagination, usePagedItems } from "../components/AdminPagination";
import {
  btnPrimaryClass,
  btnSecondaryClass,
  rowClass,
  selectClass as uiSelectClass,
  tableClass,
  tableHeadClass,
  tdClass,
  thClass,
} from "../lib/adminUi";
import type { DistrictScopeOption } from "../components/AdminRegionFilters";
import { CreateAdminUserForm, CreateHrUserForm } from "./TeamView";

const ROLE_LABELS: Record<string, string> = {
  client: "Cliente",
  admin: "Admin",
  superadmin: "Superadmin",
  hr: "Recursos humanos",
  operations: "Operaciones",
};

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

type StaffRoleFilter = "" | "admin" | "superadmin" | "hr" | "operations";

type AccountsViewProps = {
  isFullAdmin: boolean;
  canManageMasters?: boolean;
  districtScopes: DistrictScopeOption[];
  audience?: "staff" | "clients";
};

export function AccountsView({
  isFullAdmin,
  canManageMasters = false,
  districtScopes,
  audience = "staff",
}: AccountsViewProps) {
  const isClients = audience === "clients";
  const [region, setRegion] = useState<RegionFilter>(EMPTY_REGION_FILTER);
  const [roleFilter, setRoleFilter] = useState<StaffRoleFilter>("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showCreateHr, setShowCreateHr] = useState(false);

  const users = useQuery(
    api.users.listAll,
    isClients
      ? { role: "client" }
      : roleFilter !== ""
        ? { role: roleFilter }
        : {},
  );
  const regionalServices = useQuery(
    api.services.listAllForAdmin,
    isClients && hasRegionFilter(region)
      ? regionToQueryArgs(region)
      : "skip",
  );
  const admins = useQuery(
    api.users.listAdmins,
    !isClients && isFullAdmin ? {} : "skip",
  );
  const zonesByUser = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const admin of admins ?? []) {
      map.set(
        admin._id,
        admin.districtScopes.map((scope) =>
          scope.district === "" ? `Toda ${scope.province}` : scope.district,
        ),
      );
    }
    return map;
  }, [admins]);
  const setRole = useMutation(api.users.setRole);

  const filteredUsers = useMemo(() => {
    if (users === undefined) {
      return undefined;
    }

    let result = users.filter((user) =>
      matchesTextSearch(search, [user.name, user.email, user.phone]),
    );

    if (isClients) {
      result = result.filter((user) => user.role === "client");
      if (hasRegionFilter(region) && regionalServices !== undefined) {
        const clientIds = new Set(
          regionalServices.map((service) => service.clientId),
        );
        result = result.filter((user) => clientIds.has(user._id));
      }
    } else {
      result = result.filter(
        (user) =>
          user.role === "admin" ||
          user.role === "superadmin" ||
          user.role === "hr" ||
          user.role === "operations",
      );
    }

    return result;
  }, [users, regionalServices, region, search, isClients]);

  const { page, setPage, pageCount, total, paged } = usePagedItems(
    filteredUsers,
    `${isClients}|${roleFilter}|${search}|${region.department}|${region.province}|${region.district}`,
  );

  async function handleRoleChange(
    userId: Id<"users">,
    role: Doc<"users">["role"],
  ) {
    await setRole({ userId, role });
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title={isClients ? "Clientes" : "Cuentas de usuario"}
        actions={
          !isClients && canManageMasters ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                className={`${showCreate ? btnSecondaryClass : btnPrimaryClass} w-full sm:w-auto`}
                onClick={() => {
                  setShowCreate((open) => !open);
                  setShowCreateHr(false);
                }}
              >
                {showCreate ? "Cerrar admin" : "Crear admin"}
              </button>
              <button
                type="button"
                className={`${showCreateHr ? btnSecondaryClass : btnPrimaryClass} w-full sm:w-auto`}
                onClick={() => {
                  setShowCreateHr((open) => !open);
                  setShowCreate(false);
                }}
              >
                {showCreateHr ? "Cerrar RR.HH." : "Crear RR.HH."}
              </button>
            </div>
          ) : undefined
        }
      />

      {!isClients && canManageMasters && showCreate ? (
        <AdminCard>
          <h3 className="text-base font-semibold text-zinc-900">
            Nuevo usuario admin
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            Para gestionar zonas de cuentas existentes, usa Equipo y zonas en el
            menú. Aquí puedes crear un admin rápido con distritos.
          </p>
          <div className="mt-4">
            <CreateAdminUserForm onCreated={() => setShowCreate(false)} />
          </div>
        </AdminCard>
      ) : null}

      {!isClients && canManageMasters && showCreateHr ? (
        <AdminCard>
          <h3 className="text-base font-semibold text-zinc-900">
            Nueva cuenta RR.HH.
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            Asigna al menos una zona operativa (botones Lima Norte, Sur, etc.).
          </p>
          <div className="mt-4">
            <CreateHrUserForm onCreated={() => setShowCreateHr(false)} />
          </div>
        </AdminCard>
      ) : null}

      {isClients ? (
        <AdminRegionFilters
          value={region}
          onChange={setRegion}
          allowedScopes={isFullAdmin ? undefined : districtScopes}
          onClear={() => setSearch("")}
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar nombre, correo o teléfono"
            className={inputClass}
          />
        </AdminRegionFilters>
      ) : (
        <div className="rounded-2xl border border-[#ECEEF2] bg-white p-5 shadow-card sm:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-6 xl:grid-cols-12">
            {isFullAdmin ? (
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value as StaffRoleFilter)
                }
                className={`${selectClass} col-span-1 min-w-0 md:col-span-3 xl:col-span-3`}
              >
                <option value="">Todos los roles</option>
                <option value="admin">Admins</option>
                <option value="superadmin">Superadmin</option>
                <option value="hr">Recursos humanos</option>
                <option value="operations">Operaciones</option>
              </select>
            ) : null}
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar nombre, correo o teléfono"
              className={`${inputClass} col-span-1 min-w-0 md:col-span-3 xl:col-span-9`}
            />
          </div>
        </div>
      )}

      <AdminCard>
        {filteredUsers === undefined ? (
          <AdminLoading
            message={isClients ? "Cargando clientes…" : "Cargando usuarios…"}
          />
        ) : filteredUsers.length === 0 ? (
          <AdminEmpty
            message={
              isClients
                ? "No hay clientes con estos filtros."
                : "No hay cuentas con estos filtros."
            }
          />
        ) : (
          <>
          <AdminTableWrap>
            <table className={tableClass}>
              <thead className={tableHeadClass}>
                <tr>
                  <th className={thClass}>Usuario</th>
                  <th className={thClass}>Correo</th>
                  <th className={thClass}>Teléfono</th>
                  <th className={thClass}>Rol</th>
                  {!isClients && isFullAdmin ? (
                    <th className={thClass}>Zona</th>
                  ) : null}
                  <th className={thClass}>Registro</th>
                </tr>
              </thead>
              <tbody>
                {(paged ?? []).map((user) => (
                  <tr key={user._id} className={rowClass}>
                    <td className={`${tdClass} font-medium text-slate-900`}>
                      {user.name ?? "Sin nombre"}
                    </td>
                    <td className={tdClass}>{user.email ?? "—"}</td>
                    <td className={tdClass}>{user.phone ?? "—"}</td>
                    <td className={tdClass}>
                      {canManageMasters && user.role !== "admin" ? (
                        <select
                          value={user.role}
                          onChange={(event) =>
                            void handleRoleChange(
                              user._id,
                              event.target.value as Doc<"users">["role"],
                            )
                          }
                          className={`${uiSelectClass} !py-1.5 text-xs`}
                        >
                          <option value="client">{ROLE_LABELS.client}</option>
                          <option value="superadmin">
                            {ROLE_LABELS.superadmin}
                          </option>
                          <option value="operations">
                            {ROLE_LABELS.operations}
                          </option>
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-zinc-600">
                          {ROLE_LABELS[user.role] ?? user.role}
                        </span>
                      )}
                    </td>
                    {!isClients && isFullAdmin ? (
                      <td className={`${tdClass} max-w-[16rem] text-xs`}>
                        {user.role === "admin" ? (
                          admins === undefined ? (
                            "…"
                          ) : zonesByUser.has(user._id) &&
                          (zonesByUser.get(user._id) ?? []).length > 0 ? (
                            <span
                              title={(zonesByUser.get(user._id) ?? []).join(", ")}
                            >
                              {`${(zonesByUser.get(user._id) ?? []).length} distrito(s)`}
                            </span>
                          ) : (
                            "Todo el país"
                          )
                        ) : user.role === "superadmin" ? (
                          "Todo el país"
                        ) : (
                          "—"
                        )}
                      </td>
                    ) : null}
                    <td className={`${tdClass} text-slate-500`}>
                      {formatDate(user._creationTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableWrap>
          <AdminPagination
            page={page}
            pageCount={pageCount}
            total={total}
            onPageChange={setPage}
          />
          </>
        )}
      </AdminCard>
    </AdminPage>
  );
}
