import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import {
  adminZonesForRegion,
  findAdminZone,
  type AdminZoneKey,
} from "@proyecto/backend/limaZones";
import { clearedRegionFilter, type RegionFilter } from "../lib/adminFilters";
import { btnPrimaryClass, btnSecondaryClass, selectClass } from "../lib/adminUi";

export type DistrictScopeOption = {
  countryCode: string;
  department: string;
  province: string;
  district: string;
};

type AdminRegionFiltersProps = {
  value: RegionFilter;
  onChange: (value: RegionFilter) => void;
  children?: ReactNode;
  allowedScopes?: DistrictScopeOption[] | undefined;
  onClear?: () => void;
};

function unique(values: string[]): string[] {
  return [...new Set(values.filter((value) => value !== ""))];
}

const geoCell = "col-span-1 min-w-0 md:col-span-3 xl:col-span-3";

const xlSpanClass: Record<number, string> = {
  1: "xl:col-span-1",
  2: "xl:col-span-2",
  3: "xl:col-span-3",
  4: "xl:col-span-4",
  5: "xl:col-span-5",
  6: "xl:col-span-6",
  7: "xl:col-span-7",
  8: "xl:col-span-8",
  9: "xl:col-span-9",
};

const mdSpanClass: Record<number, string> = {
  1: "md:col-span-1",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
};

/** Seis columnas para los campos extra: distrito ocupa 3 y los botones las últimas 3. */
function spansFor(count: number): number[] {
  const budget = 6;
  if (count <= 0) {
    return [];
  }
  if (count === 1) {
    return [6];
  }
  if (count === 2) {
    return [3, 3];
  }
  if (count === 3) {
    return [2, 2, 2];
  }
  if (count === 4) {
    return [2, 2, 1, 1];
  }
  const base = Math.floor(budget / count);
  const extra = budget - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < extra ? 1 : 0));
}

function fieldCell(index: number, count: number): string {
  const span = spansFor(count)[index] ?? 3;
  const md = mdSpanClass[Math.min(span, 6)] ?? "md:col-span-3";
  const xl = xlSpanClass[Math.min(span, 9)] ?? "xl:col-span-3";
  return `col-span-1 min-w-0 ${md} ${xl}`;
}

function withCellClass(child: ReactNode, className: string): ReactNode {
  if (!isValidElement(child)) {
    return child;
  }
  const element = child as ReactElement<{ className?: string }>;
  const previous = element.props.className ?? "";
  return cloneElement(element, {
    className: `${previous} ${className}`.trim(),
  });
}

export function AdminRegionFilters({
  value,
  onChange,
  children,
  allowedScopes,
  onClear,
}: AdminRegionFiltersProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<RegionFilter>(value);

  useEffect(() => {
    const root = rootRef.current;
    if (root === null) {
      return;
    }
    function markActive() {
      if (root === null) {
        return;
      }
      root.querySelectorAll<HTMLSelectElement>("select").forEach((field) => {
        if (field.dataset.neutral === "true") {
          field.dataset.active = "false";
          return;
        }
        const current = field.value;
        field.dataset.active =
          current !== "" && current !== "all" ? "true" : "false";
      });
      root.querySelectorAll<HTMLInputElement>("input").forEach((field) => {
        field.dataset.active = field.value.trim() !== "" ? "true" : "false";
      });
    }
    markActive();
    root.addEventListener("input", markActive);
    root.addEventListener("change", markActive);
    return () => {
      root.removeEventListener("input", markActive);
      root.removeEventListener("change", markActive);
    };
  }, [draft.countryCode, draft.department, draft.province, draft.zoneKey, draft.district, children]);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const scoped = allowedScopes !== undefined && allowedScopes.length > 0;
  const countries = useQuery(api.geo.listCountries, {});
  const geoConfig = useQuery(api.geo.getCountryConfig, {
    countryCode: draft.countryCode,
  });
  const level1 = useQuery(
    api.geo.listLevel1,
    scoped ? "skip" : { countryCode: draft.countryCode },
  );
  const level2 = useQuery(
    api.geo.listLevel2,
    scoped || draft.department === ""
      ? "skip"
      : { countryCode: draft.countryCode, level1: draft.department },
  );
  const countryOptions = scoped
    ? unique(allowedScopes.map((scope) => scope.countryCode))
    : (countries ?? []).map((country) => country.code);
  const countryNames = new Map(
    (countries ?? []).map((country) => [country.code, country.name]),
  );

  const level1Options = scoped
    ? unique(
        allowedScopes
          .filter((scope) => scope.countryCode === draft.countryCode)
          .map((scope) => scope.department),
      )
    : (level1 ?? []);
  const level2Options = scoped
    ? unique(
        allowedScopes
          .filter(
            (scope) =>
              scope.countryCode === draft.countryCode &&
              scope.department === draft.department,
          )
          .map((scope) => scope.province),
      )
    : (level2 ?? []);

  const zoneOptions =
    draft.department !== "" && draft.province !== ""
      ? adminZonesForRegion(draft.department, draft.province).filter((zone) => {
          if (!scoped) {
            return true;
          }
          return zone.districts.some((district) =>
            allowedScopes.some(
              (scope) =>
                scope.department === zone.department &&
                scope.province === zone.province &&
                (scope.district === "" || scope.district === district),
            ),
          );
        })
      : [];
  const selectedZone = findAdminZone(
    (draft.zoneKey || "") as AdminZoneKey,
  );
  const zoneDistricts =
    selectedZone !== undefined &&
    selectedZone.department === draft.department &&
    selectedZone.province === draft.province
      ? selectedZone.districts.filter((district) => {
          if (!scoped) {
            return true;
          }
          return allowedScopes.some(
            (scope) =>
              scope.department === draft.department &&
              scope.province === draft.province &&
              (scope.district === "" || scope.district === district),
          );
        })
      : [];

  const level1Label = geoConfig?.level1Label ?? "Nivel 1";
  const level2Label = geoConfig?.level2Label ?? "Nivel 2";
  const level3Label = geoConfig?.level3Label ?? "Nivel 3";

  const rowSelect = selectClass;

  const childList = Children.toArray(children);
  const placedChildren = childList.map((child, index) =>
    withCellClass(child, fieldCell(index, childList.length)),
  );

  function handleClear() {
    const cleared = clearedRegionFilter();
    onClear?.();
    setDraft(cleared);
    onChange(cleared);
    queueMicrotask(() => {
      rootRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  function handleApply() {
    onChange(draft);
    queueMicrotask(() => {
      rootRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  const actionCell =
    "relative z-10 col-span-1 flex items-center justify-end gap-2.5 md:col-span-6 xl:col-span-3 xl:col-start-10";

  return (
    <div ref={rootRef} className="rounded-2xl border border-[#ECEEF2] bg-white p-5 shadow-card sm:p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6 xl:grid-cols-12">
        <select
          data-neutral="true"
          value={draft.countryCode}
          onChange={(event) =>
            setDraft({
              countryCode: event.target.value,
              department: "",
              province: "",
              zoneKey: "",
              district: "",
            })
          }
          className={`${rowSelect} ${geoCell}`}
        >
          {countryOptions.map((code) => (
            <option key={code} value={code}>
              {countryNames.get(code) ?? code}
            </option>
          ))}
        </select>
          <select
            id="filter-department"
            aria-label={level1Label}
            value={draft.department}
            onChange={(event) =>
              setDraft({
                ...draft,
                department: event.target.value,
                province: "",
                zoneKey: "",
                district: "",
              })
            }
            className={`${rowSelect} ${geoCell}`}
          >
            <option value="">Todos los {level1Label.toLowerCase()}s</option>
            {level1Options.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        <select
          aria-label={level2Label}
          value={draft.province}
          onChange={(event) =>
            setDraft({
              ...draft,
              province: event.target.value,
              zoneKey: "",
              district: "",
            })
          }
          className={`${rowSelect} ${geoCell}`}
          disabled={draft.department === ""}
        >
          <option value="">Todas las {level2Label.toLowerCase()}s</option>
          {level2Options.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          aria-label="Zona"
          value={draft.zoneKey}
          onChange={(event) =>
            setDraft({
              ...draft,
              zoneKey: event.target.value as RegionFilter["zoneKey"],
              district: "",
            })
          }
          className={`${rowSelect} ${geoCell}`}
          disabled={
            draft.department === "" ||
            draft.province === "" ||
            zoneOptions.length === 0
          }
        >
          <option value="">Todas las zonas</option>
          {zoneOptions.map((zone) => (
            <option key={zone.key} value={zone.key}>
              {zone.label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-6 xl:grid-cols-12">
        <select
          value={draft.district}
          onChange={(event) =>
            setDraft({ ...draft, district: event.target.value })
          }
          className={`${rowSelect} ${geoCell}`}
          disabled={draft.zoneKey === ""}
        >
          <option value="">Todos los {level3Label.toLowerCase()}s</option>
          {zoneDistricts.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {placedChildren}
        <div className={actionCell}>
          <button
            type="button"
            className={`${btnSecondaryClass} min-w-0 flex-1`}
            onClick={handleClear}
          >
            Limpiar
          </button>
          <button
            type="button"
            className={`${btnPrimaryClass} min-w-0 flex-1`}
            onClick={handleApply}
          >
            Filtrar
          </button>
        </div>
      </div>
    </div>
  );
}
