import { useState } from "react";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import {
  getAdminServiceStatusLabel,
  getRequestChannelLabel,
  getServiceTypeMeta,
} from "../lib/serviceLabels";
import {
  AdminCard,
  AdminEmpty,
  AdminLoading,
  AdminTableWrap,
} from "./AdminLayout";
import { AdminPagination, usePagedItems } from "./AdminPagination";
import {
  rowClass,
  tableClass,
  tableHeadClass,
  tdClass,
  thClass,
} from "../lib/adminUi";
import { formatDateTime, formatServiceRequestedAt } from "../lib/formatDateTime";
import { ServiceRouteDetailModal } from "./ServiceRouteDetailModal";
import { TruncatedAddressCell } from "./TruncatedAddressCell";

type ServicesBoardProps = {
  services: Doc<"services">[] | undefined;
  title?: string;
  selectedId?: Id<"services"> | null;
  onSelect?: (serviceId: Id<"services">) => void;
  resetKey?: string;
};

export function ServicesBoard({
  services,
  title = "Servicios",
  selectedId,
  onSelect,
  resetKey,
}: ServicesBoardProps) {
  const [routeDetailService, setRouteDetailService] =
    useState<Doc<"services"> | null>(null);

  const { page, setPage, pageCount, total, paged } = usePagedItems(
    services,
    resetKey ?? String(services?.length ?? "loading"),
  );

  if (services === undefined || paged === undefined) {
    return (
      <AdminCard>
        <AdminLoading message="Cargando servicios…" />
      </AdminCard>
    );
  }

  return (
    <AdminCard>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        <span className="text-xs font-medium text-slate-500">
          {total} {total === 1 ? "registro" : "registros"}
        </span>
      </div>

      {total === 0 ? (
        <AdminEmpty message="No hay servicios con estos filtros." />
      ) : (
        <>
        <AdminTableWrap>
          <table className={tableClass}>
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Fecha y hora</th>
                <th
                  className={thClass}
                  title="services.scheduledPickupAt y services.nightRateApplied"
                >
                  Inicio del servicio
                </th>
                <th className={thClass} title="services.serviceType">
                  Producto
                </th>
                <th className={thClass} title="Origen: department · province · district">
                  Región recojo
                </th>
                <th className={thClass} title="services.origin.address">
                  Origen (De)
                </th>
                <th className={thClass} title="services.destination.address">
                  Destino (A)
                </th>
                <th className={thClass} title="services.discountKind / promotionName">
                  Descuento
                </th>
                <th className={thClass} title="Oferta del chofer y lo que paga el cliente">
                  Tarifa
                </th>
                <th className={thClass} title="services.driverCommission">
                  Comisión
                </th>
                <th className={thClass}>Anticipo</th>
                <th className={thClass}>Estado</th>
                <th
                  className={thClass}
                  title="securityCode — PIN para iniciar viaje (tras asignar chofer / aceptar oferta)"
                >
                  Cód. inicio
                </th>
                {onSelect !== undefined && <th className={thClass}>Detalle</th>}
              </tr>
            </thead>
            <tbody>
              {paged.map((service) => {
                const offer =
                  service.offeredPrice ?? service.catalogBasePrice ?? service.basePrice;
                const discounted =
                  (service.discountRate ?? 0) > 0 &&
                  offer !== undefined &&
                  service.totalPrice + 0.009 < offer;
                const discountLabel =
                  service.discountKind === "first_trips"
                    ? "Primeros viajes"
                    : service.discountKind === "campaign"
                      ? (service.promotionName ?? "Campaña")
                      : (service.promotionName ?? "—");
                const advanceAmount =
                  service.advanceAmount ??
                  (service.offeredPrice !== undefined
                    ? Math.round(service.offeredPrice * 0.25 * 100) / 100
                    : null);
                const typeMeta = getServiceTypeMeta(service);
                const regionParts = [
                  service.origin.department,
                  service.origin.province,
                  service.origin.district,
                ].filter(Boolean);
                return (
                  <tr
                    key={service._id}
                    className={`${rowClass} ${
                      selectedId === service._id ? "bg-sky-50/80" : ""
                    }`}
                  >
                    <td
                      className={`${tdClass} whitespace-nowrap text-xs font-semibold text-slate-900`}
                    >
                      {formatServiceRequestedAt(service)}
                    </td>
                    <td className={`${tdClass} whitespace-nowrap text-xs`}>
                      {service.scheduledPickupAt !== undefined ? (
                        <span className="font-semibold text-slate-900">
                          {formatDateTime(service.scheduledPickupAt)}
                        </span>
                      ) : (
                        "—"
                      )}
                      {service.nightRateApplied === true && (
                        <span className="mt-1 block w-fit rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                          Nocturna
                          {service.hourlyRateSnapshot !== undefined
                            ? ` S/${service.hourlyRateSnapshot}/h`
                            : ""}
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.label}
                      </span>
                      <p
                        className="mt-1 text-[11px] leading-snug text-slate-500"
                        title="services.requestChannel"
                      >
                        Canal: {getRequestChannelLabel(service)}
                      </p>
                    </td>
                    <td className={`${tdClass} max-w-[9rem] text-xs`}>
                      <span
                        className="block truncate"
                        title={regionParts.join(" · ")}
                      >
                        {regionParts.length > 0 ? regionParts.join(" · ") : "—"}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <TruncatedAddressCell
                        address={service.origin.address}
                        ariaLabel="Ver origen y ruta completa"
                        onPress={() =>
                          onSelect !== undefined
                            ? onSelect(service._id)
                            : setRouteDetailService(service)
                        }
                      />
                    </td>
                    <td className={tdClass}>
                      <TruncatedAddressCell
                        address={service.destination.address}
                        ariaLabel="Ver destino y ruta completa"
                        onPress={() =>
                          onSelect !== undefined
                            ? onSelect(service._id)
                            : setRouteDetailService(service)
                        }
                      />
                    </td>
                    <td className={`${tdClass} text-xs`}>
                      {discountLabel}
                    </td>
                    <td className={`${tdClass} text-slate-900`}>
                      {discounted && offer !== undefined ? (
                        <>
                          <span className="block text-xs text-slate-400 line-through">
                            Oferta S/{offer.toFixed(2)}
                          </span>
                          <span className="font-semibold">
                            Paga S/{service.totalPrice.toFixed(2)}
                          </span>
                        </>
                      ) : (
                        <span className="font-semibold">
                          S/{service.totalPrice.toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>
                      S/{service.driverCommission.toFixed(2)}
                    </td>
                    <td className={tdClass}>
                      {advanceAmount !== null ? (
                        <>
                          S/{advanceAmount.toFixed(2)}
                          {service.advanceConfirmedAt !== undefined ? " ✓" : ""}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={tdClass}>
                      <span className="text-xs font-medium">
                        {getAdminServiceStatusLabel(service)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {service.securityCode ?? "—"}
                    </td>
                    {onSelect !== undefined && (
                      <td className={tdClass}>
                        <button
                          type="button"
                          onClick={() => onSelect(service._id)}
                          className="text-xs font-semibold text-hercom-dark hover:underline"
                        >
                          Detalles del servicio
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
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

      {routeDetailService !== null && (
        <ServiceRouteDetailModal
          service={routeDetailService}
          onClose={() => setRouteDetailService(null)}
        />
      )}
    </AdminCard>
  );
}
