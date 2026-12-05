import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { AdminRegionFilters } from "../components/AdminRegionFilters";
import { AdminCard, AdminEmpty, AdminLoading, AdminPage, AdminPageHeader } from "../components/AdminLayout";
import { AdminPagination, usePagedItems } from "../components/AdminPagination";
import { RegionFields, inputClass } from "../components/RegionFields";
import { btnPrimaryClass } from "../lib/adminUi";
import {
  EMPTY_REGION_FILTER,
  matchesPromotionRegion,
  matchesTextSearch,
  selectClass,
  type RegionFilter,
} from "../lib/adminFilters";

function formatDateInput(timestamp: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

function formatRegion(promotion: {
  countryCode?: string;
  department: string;
  province?: string;
  district?: string;
}): string {
  const parts: string[] = [];
  if (promotion.countryCode !== undefined && promotion.countryCode !== "") {
    parts.push(promotion.countryCode);
  }
  parts.push(promotion.department);
  if (promotion.province !== undefined) {
    parts.push(promotion.province);
  }
  if (promotion.district !== undefined) {
    parts.push(promotion.district);
  }
  return parts.join(" · ");
}

type ActiveFilter = "" | "active" | "inactive";

export function PromotionsView({ readOnly = false }: { readOnly?: boolean }) {
  const promotions = useQuery(api.promotions.listForAdmin, {});
  const createPromotion = useMutation(api.promotions.create);
  const setActive = useMutation(api.promotions.setActive);
  const removePromotion = useMutation(api.promotions.remove);

  const [listRegion, setListRegion] = useState<RegionFilter>(EMPTY_REGION_FILTER);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("");
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [festivityLabel, setFestivityLabel] = useState("");
  const [countryCode, setCountryCode] = useState(EMPTY_REGION_FILTER.countryCode);
  const [department, setDepartment] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const discountRate = Number(discountPercent) / 100;
  const pricingPreview = useQuery(
    api.promotions.previewPricing,
    !readOnly && Number.isFinite(discountRate) && discountRate > 0
      ? { listPrice: 80, discountRate, countryCode }
      : "skip",
  );

  const filteredPromotions = useMemo(() => {
    if (promotions === undefined) {
      return undefined;
    }
    return promotions.filter((promotion) => {
      if (activeFilter === "active" && !promotion.active) {
        return false;
      }
      if (activeFilter === "inactive" && promotion.active) {
        return false;
      }
      if (
        listRegion.department !== "" &&
        !matchesPromotionRegion(promotion, listRegion)
      ) {
        return false;
      }
      return matchesTextSearch(search, [
        promotion.name,
        promotion.festivityLabel,
        formatRegion(promotion),
      ]);
    });
  }, [promotions, listRegion, activeFilter, search]);

  const { page, setPage, pageCount, total, paged } = usePagedItems(
    filteredPromotions,
    `${listRegion.department}|${activeFilter}|${search}`,
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      await createPromotion({
        name: name.trim(),
        countryCode,
        ...(festivityLabel.trim() !== ""
          ? { festivityLabel: festivityLabel.trim() }
          : {}),
        department,
        ...(province !== "" ? { province } : {}),
        ...(district !== "" ? { district } : {}),
        discountRate: Number(discountPercent) / 100,
        startDate,
        endDate,
        active: true,
      });
      setMessage("Promoción creada y activada.");
      setName("");
      setFestivityLabel("");
      setCountryCode(EMPTY_REGION_FILTER.countryCode);
      setDepartment("");
      setProvince("");
      setDistrict("");
      setStartDate("");
      setEndDate("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo crear la promoción.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Promociones"
        description={
          readOnly
            ? "Solo consulta. Crear, activar o eliminar campañas es tarea de gerencia."
            : "Campaña de fechas. No se acumula con los primeros 3 viajes. Tope 25%."
        }
      />

      <AdminRegionFilters
        value={listRegion}
        onChange={setListRegion}
        onClear={() => {
          setActiveFilter("");
          setSearch("");
        }}
      >
        <select
          value={activeFilter}
          onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
          className={selectClass}
        >
          <option value="">Estado: todas</option>
          <option value="active">Solo activas</option>
          <option value="inactive">Solo inactivas</option>
        </select>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar nombre o festividad"
          className={inputClass}
        />
      </AdminRegionFilters>

      {!readOnly ? (
      <AdminCard>
        <h2 className="mb-4 font-display text-lg font-bold tracking-tight text-slate-900">
          Nueva promoción
        </h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre interno de la promoción"
            className={inputClass}
          />
          <input
            value={festivityLabel}
            onChange={(event) => setFestivityLabel(event.target.value)}
            placeholder="Etiqueta de festividad (ej. Fiestas Patrias)"
            className={inputClass}
          />
          <RegionFields
            countryCode={countryCode}
            onCountryCodeChange={setCountryCode}
            department={department}
            province={province}
            district={district}
            onDepartmentChange={setDepartment}
            onProvinceChange={setProvince}
            onDistrictChange={setDistrict}
          />
          <div className="grid gap-3 md:grid-cols-3">
            <input
              type="number"
              min="1"
              max="25"
              step="1"
              required
              value={discountPercent}
              onChange={(event) => setDiscountPercent(event.target.value)}
              placeholder="Descuento % (máx. 25)"
              className={inputClass}
            />
            <input
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={inputClass}
            />
            <input
              type="date"
              required
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className={inputClass}
            />
          </div>
          {pricingPreview !== undefined && pricingPreview !== null && (
            <p className="rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-800">
              Vista previa {pricingPreview.currencySymbol}80: cliente{" "}
              {pricingPreview.currencySymbol}
              {pricingPreview.clientPrice.toFixed(2)} · chofer{" "}
              {pricingPreview.currencySymbol}
              {pricingPreview.driverNet.toFixed(2)} · Hercom{" "}
              {pricingPreview.currencySymbol}
              {pricingPreview.platformCommission.toFixed(2)}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || department === ""}
            className={`${btnPrimaryClass} w-full sm:w-auto`}
          >
            {submitting ? "Guardando…" : "Activar promoción"}
          </button>
          {message !== null && <p className="text-sm text-emerald-700">{message}</p>}
          {error !== null && <p className="text-sm text-red-600">{error}</p>}
        </form>
      </AdminCard>
      ) : null}

      <AdminCard>
        <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-slate-900">
          Promociones registradas
        </h2>
        {filteredPromotions === undefined ? (
          <AdminLoading message="Cargando promociones…" />
        ) : filteredPromotions.length === 0 ? (
          <AdminEmpty message="No hay promociones con estos filtros." />
        ) : (
          <>
          <div className="space-y-2">
            {(paged ?? []).map((promotion) => (
              <div
                key={promotion._id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {promotion.name}
                    {promotion.festivityLabel !== undefined && (
                      <span className="ml-2 text-xs font-normal text-violet-700">
                        {promotion.festivityLabel}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">
                    {formatRegion(promotion)} · {(promotion.discountRate * 100).toFixed(0)}%
                    {" · "}
                    {formatDateInput(promotion.startsAt)} →{" "}
                    {formatDateInput(promotion.endsAt)}
                  </p>
                </div>
                {readOnly ? (
                  <span
                    className={`inline-flex min-h-11 items-center rounded-full px-3 py-2 text-xs font-semibold ${
                      promotion.active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {promotion.active ? "Activa" : "Inactiva"}
                  </span>
                ) : (
                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() =>
                        void setActive({
                          promotionId: promotion._id,
                          active: !promotion.active,
                        })
                      }
                      className={`min-h-11 rounded-full px-3 py-2 text-xs font-semibold ${
                        promotion.active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {promotion.active ? "Activa" : "Inactiva"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void removePromotion({ promotionId: promotion._id })
                      }
                      className="min-h-11 text-xs font-semibold text-red-600 hover:text-red-700"
                    >
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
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
