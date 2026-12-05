import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { RegionFields } from "../components/RegionFields";
import {
  AdminCard,
  AdminEmpty,
  AdminLoading,
  AdminPage,
  AdminPageHeader,
} from "../components/AdminLayout";
import { AdminPagination, usePagedItems } from "../components/AdminPagination";
import {
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from "../lib/adminUi";
import { DEFAULT_COUNTRY_CODE } from "../lib/adminFilters";
import {
  ADMIN_ZONES,
  adminZoneScopes,
  type AdminZone,
} from "@proyecto/backend/limaZones";

export type DistrictDraft = {
  countryCode: string;
  department: string;
  province: string;
  district: string;
};

const EMPTY_DRAFT: DistrictDraft = {
  countryCode: DEFAULT_COUNTRY_CODE,
  department: "",
  province: "",
  district: "",
};

function districtKey(item: DistrictDraft): string {
  return `${item.countryCode}|${item.department}|${item.province}|${item.district}`;
}

export function DistrictPicker({
  districts,
  onChange,
}: {
  districts: DistrictDraft[];
  onChange: (next: DistrictDraft[]) => void;
}) {
  const [draft, setDraft] = useState<DistrictDraft>(EMPTY_DRAFT);

  function addDistrict() {
    if (draft.department === "" || draft.province === "") {
      return;
    }
    const key = districtKey(draft);
    if (districts.some((item) => districtKey(item) === key)) {
      setDraft(EMPTY_DRAFT);
      return;
    }
    onChange([...districts, draft]);
    setDraft(EMPTY_DRAFT);
  }

  function addAdminZone(zone: AdminZone) {
    const known = new Set(districts.map(districtKey));
    const additions = adminZoneScopes(zone)
      .map((scope) => ({ ...scope }))
      .filter((scope) => !known.has(districtKey(scope)));
    onChange([...districts, ...additions]);
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-medium text-zinc-500">
          Zonas operativas (agrega todos sus distritos)
        </p>
        <div className="flex flex-wrap gap-2">
          {ADMIN_ZONES.map((zone) => (
            <button
              key={zone.key}
              type="button"
              onClick={() => addAdminZone(zone)}
              className={btnSecondaryClass}
            >
              {`${zone.label} (${zone.districts.length})`}
            </button>
          ))}
        </div>
      </div>
      <RegionFields
        countryCode={draft.countryCode}
        department={draft.department}
        province={draft.province}
        district={draft.district}
        onCountryCodeChange={(value) =>
          setDraft({
            countryCode: value,
            department: "",
            province: "",
            district: "",
          })
        }
        onDepartmentChange={(value) =>
          setDraft((previous) => ({
            ...previous,
            department: value,
            province: "",
            district: "",
          }))
        }
        onProvinceChange={(value) =>
          setDraft((previous) => ({
            ...previous,
            province: value,
            district: "",
          }))
        }
        onDistrictChange={(value) =>
          setDraft((previous) => ({ ...previous, district: value }))
        }
        provinceOptionalLabel="Provincia"
        districtOptionalLabel="Toda la provincia"
      />
      <button
        type="button"
        onClick={addDistrict}
        disabled={draft.department === "" || draft.province === ""}
        className={`${btnSecondaryClass} w-full sm:w-auto`}
      >
        Agregar zona
      </button>
      {districts.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Sin distrito = toda la provincia. Puedes mezclar provincias distintas.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {districts.map((item) => (
            <li
              key={districtKey(item)}
              className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700"
            >
              <span>
                {item.district === ""
                  ? `Toda ${item.province} (${item.department})`
                  : `${item.district}, ${item.province}, ${item.department}`}
              </span>
              <button
                type="button"
                className="font-semibold text-zinc-500 hover:text-zinc-900"
                onClick={() =>
                  onChange(
                    districts.filter(
                      (district) => districtKey(district) !== districtKey(item),
                    ),
                  )
                }
                aria-label="Quitar distrito"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CreateAdminUserForm({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const createAdmin = useMutation(api.users.createAdminUser);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPasswordState] = useState("");
  const [districts, setDistricts] = useState<DistrictDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createAdmin({
        name,
        email,
        password,
        districts,
      });
      setName("");
      setEmail("");
      setPasswordState("");
      setDistricts([]);
      onCreated?.();
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "No se pudo crear el usuario.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleCreate} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>Nombre</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
            required
          />
        </label>
        <label className="block">
          <span className={labelClass}>Correo</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            required
          />
        </label>
      </div>
      <label className="block max-w-md">
        <span className={labelClass}>Clave (mín. 8 caracteres)</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPasswordState(event.target.value)}
          className={inputClass}
          minLength={8}
          required
        />
      </label>
      <div>
        <p className={labelClass}>Zonas asignadas</p>
        <DistrictPicker districts={districts} onChange={setDistricts} />
      </div>
      {error !== null && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || districts.length === 0}
        className={`${btnPrimaryClass} w-full sm:w-auto`}
      >
        {saving ? "Creando…" : "Crear usuario"}
      </button>
    </form>
  );
}

export function CreateHrUserForm({ onCreated }: { onCreated?: () => void }) {
  const createHr = useMutation(api.users.createHrUser);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPasswordState] = useState("");
  const [districts, setDistricts] = useState<DistrictDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createHr({ name, email, password, districts });
      setName("");
      setEmail("");
      setPasswordState("");
      setDistricts([]);
      onCreated?.();
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "No se pudo crear la cuenta RR.HH.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleCreate} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>Nombre</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
            required
          />
        </label>
        <label className="block">
          <span className={labelClass}>Correo</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            required
          />
        </label>
      </div>
      <label className="block max-w-md">
        <span className={labelClass}>Clave (mín. 8 caracteres)</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPasswordState(event.target.value)}
          className={inputClass}
          minLength={8}
          required
        />
      </label>
      <div>
        <p className={labelClass}>Zonas asignadas</p>
        <DistrictPicker districts={districts} onChange={setDistricts} />
      </div>
      <p className="text-sm text-slate-500">
        Solo verá expedientes de choferes en sus zonas (sin viajes, ingresos ni
        clientes). Usa un botón de zona para agregar todos los distritos de una
        vez.
      </p>
      {error !== null && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || districts.length === 0}
        className={`${btnPrimaryClass} w-full sm:w-auto`}
      >
        {saving ? "Creando…" : "Crear cuenta RR.HH."}
      </button>
    </form>
  );
}

function StaffZoneList({
  staff,
  editingId,
  editingDistricts,
  newPassword,
  error,
  onStartEdit,
  onCloseEdit,
  onDistrictsChange,
  onSaveDistricts,
  onPasswordChange,
  onSavePassword,
  readOnly = false,
}: {
  staff:
    | Array<{
        _id: Id<"users">;
        name?: string | null;
        email?: string | null;
        districtScopes: DistrictDraft[];
      }>
    | undefined;
  editingId: Id<"users"> | null;
  editingDistricts: DistrictDraft[];
  newPassword: string;
  error: string | null;
  onStartEdit: (user: { _id: Id<"users">; districtScopes: DistrictDraft[] }) => void;
  onCloseEdit: () => void;
  onDistrictsChange: (districts: DistrictDraft[]) => void;
  onSaveDistricts: (userId: Id<"users">) => void;
  onPasswordChange: (value: string) => void;
  onSavePassword: (userId: Id<"users">) => void;
  readOnly?: boolean;
}) {
  const { page, setPage, pageCount, total, paged } = usePagedItems(staff);

  return (
    <>
      {error !== null && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {staff === undefined ? (
        <AdminLoading message="Cargando…" />
      ) : staff.length === 0 ? (
        <AdminEmpty message="Todavía no hay cuentas." />
      ) : (
        <>
          <ul className="mt-4 divide-y divide-zinc-100">
            {(paged ?? []).map((member) => {
              const isEditing = editingId === member._id;
              return (
                <li key={member._id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {member.name ?? "Sin nombre"}
                      </p>
                      <p className="text-sm text-zinc-500">
                        {member.email ?? "—"}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                        {member.districtScopes.length === 0
                          ? "Sin zonas: no verá expedientes hasta que asignes distritos."
                          : member.districtScopes
                              .map((scope) =>
                                scope.district === ""
                                  ? `Toda ${scope.province} (${scope.department})`
                                  : `${scope.district} (${scope.province})`,
                              )
                              .join(" · ")}
                      </p>
                    </div>
                    {readOnly ? null : (
                      <button
                        type="button"
                        className={`${btnSecondaryClass} w-full sm:w-auto`}
                        onClick={() => {
                          if (isEditing) {
                            onCloseEdit();
                            return;
                          }
                          onStartEdit(member);
                        }}
                      >
                        {isEditing ? "Cerrar" : "Editar"}
                      </button>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="mt-4 space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                      <DistrictPicker
                        districts={editingDistricts}
                        onChange={onDistrictsChange}
                      />
                      <button
                        type="button"
                        className={`${btnPrimaryClass} w-full sm:w-auto`}
                        onClick={() => onSaveDistricts(member._id)}
                      >
                        Guardar distritos
                      </button>
                      <div className="flex max-w-md flex-col gap-2 sm:flex-row sm:items-end">
                        <label className="block flex-1">
                          <span className={labelClass}>Nueva clave</span>
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(event) =>
                              onPasswordChange(event.target.value)
                            }
                            className={inputClass}
                            minLength={8}
                          />
                        </label>
                        <button
                          type="button"
                          className={`${btnSecondaryClass} w-full sm:w-auto`}
                          disabled={newPassword.length < 8}
                          onClick={() => onSavePassword(member._id)}
                        >
                          Actualizar clave
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <AdminPagination
            page={page}
            pageCount={pageCount}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </>
  );
}

export function TeamView({ readOnly = false }: { readOnly?: boolean }) {
  const admins = useQuery(api.users.listAdmins);
  const hrUsers = useQuery(api.users.listHrUsers);
  const updateDistricts = useMutation(api.users.updateAdminDistricts);
  const updateHrDistricts = useMutation(api.users.updateHrDistricts);
  const setPassword = useMutation(api.users.setAdminPassword);
  const setHrPassword = useMutation(api.users.setHrPassword);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<Id<"users"> | null>(null);
  const [editingRole, setEditingRole] = useState<"admin" | "hr" | null>(null);
  const [editingDistricts, setEditingDistricts] = useState<DistrictDraft[]>([]);
  const [newPassword, setNewPassword] = useState("");

  async function handleSaveDistricts(userId: Id<"users">) {
    setError(null);
    try {
      if (editingRole === "hr") {
        await updateHrDistricts({ userId, districts: editingDistricts });
      } else {
        await updateDistricts({ userId, districts: editingDistricts });
      }
      setEditingId(null);
      setEditingRole(null);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "No se pudieron guardar los distritos.",
      );
    }
  }

  async function handlePassword(userId: Id<"users">) {
    setError(null);
    try {
      if (editingRole === "hr") {
        await setHrPassword({ userId, password: newPassword });
      } else {
        await setPassword({ userId, password: newPassword });
      }
      setNewPassword("");
    } catch (passwordError) {
      setError(
        passwordError instanceof Error
          ? passwordError.message
          : "No se pudo cambiar la clave.",
      );
    }
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Equipo interno"
        description={
          readOnly
            ? "Solo consulta quién tiene acceso y qué zonas cubre cada cuenta."
            : "Crea admins con su clave y asígnales provincias o distritos. Sin distrito, el admin ve toda la provincia (choferes, solicitudes y servicios de esa zona)."
        }
      />

      {!readOnly ? (
        <AdminCard>
          <h3 className="text-base font-semibold text-zinc-900">Nuevo admin</h3>
          <div className="mt-4">
            <CreateAdminUserForm />
          </div>
        </AdminCard>
      ) : null}

      <AdminCard>
        <h3 className="text-base font-semibold text-zinc-900">Admins creados</h3>
        <StaffZoneList
          staff={admins}
          editingId={editingRole === "admin" ? editingId : null}
          editingDistricts={editingDistricts}
          newPassword={newPassword}
          error={editingRole === "admin" ? error : null}
          onStartEdit={(user) => {
            setEditingId(user._id);
            setEditingRole("admin");
            setEditingDistricts(user.districtScopes);
            setNewPassword("");
            setError(null);
          }}
          onCloseEdit={() => {
            setEditingId(null);
            setEditingRole(null);
          }}
          onDistrictsChange={setEditingDistricts}
          onSaveDistricts={(userId) => void handleSaveDistricts(userId)}
          onPasswordChange={setNewPassword}
          onSavePassword={(userId) => void handlePassword(userId)}
          readOnly={readOnly}
        />
      </AdminCard>

      <AdminCard>
        <h3 className="text-base font-semibold text-zinc-900">
          Recursos humanos
        </h3>
        {!readOnly ? (
          <div className="mt-4">
            <CreateHrUserForm />
          </div>
        ) : null}
        <StaffZoneList
          staff={hrUsers}
          editingId={editingRole === "hr" ? editingId : null}
          editingDistricts={editingDistricts}
          newPassword={newPassword}
          error={editingRole === "hr" ? error : null}
          onStartEdit={(user) => {
            setEditingId(user._id);
            setEditingRole("hr");
            setEditingDistricts(user.districtScopes);
            setNewPassword("");
            setError(null);
          }}
          onCloseEdit={() => {
            setEditingId(null);
            setEditingRole(null);
          }}
          onDistrictsChange={setEditingDistricts}
          onSaveDistricts={(userId) => void handleSaveDistricts(userId)}
          onPasswordChange={setNewPassword}
          onSavePassword={(userId) => void handlePassword(userId)}
          readOnly={readOnly}
        />
      </AdminCard>
    </AdminPage>
  );
}
