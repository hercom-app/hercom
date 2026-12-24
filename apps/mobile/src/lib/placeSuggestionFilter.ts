import {
  PERU_DEPARTMENTS,
  PERU_PROVINCES,
} from "@proyecto/backend/peruLocations";

/** Aviso único de De y A cuando la búsqueda es por texto. */
export const NO_TEXT_SUGGESTION_MESSAGE =
  "No hay sugerencia en la provincia de Lima.";

/**
 * Nombres que no se recomiendan al buscar por texto.
 * Se omiten los que también son distritos de Lima o Callao
 * (San Martín de Porres, Santa Anita, Bellavista).
 */
const OUTSIDE_SUGGESTION_SKIP = new Set([
  "lima",
  "callao",
  "san martin",
  "santa",
  "bellavista",
]);

const OUTSIDE_SUGGESTION_ALIASES = [
  "cuzco",
  "trujillo",
  "chiclayo",
  "iquitos",
  "huancayo",
  "chimbote",
  "huaraz",
  "pucallpa",
  "tarapoto",
  "huacho",
  "canete",
];

function foldPlaceText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const OUTSIDE_SUGGESTION_TOKENS = [
  ...PERU_DEPARTMENTS,
  ...PERU_PROVINCES.Lima,
  ...OUTSIDE_SUGGESTION_ALIASES,
]
  .map((name) => foldPlaceText(name))
  .filter((name) => name !== "" && !OUTSIDE_SUGGESTION_SKIP.has(name));

const OUTSIDE_SUGGESTION = new RegExp(
  `\\b(${OUTSIDE_SUGGESTION_TOKENS.map(escapeRegExp).join("|")})\\b`,
  "i",
);

/** La búsqueda por texto no recomienda un lugar fuera de Lima y el Callao. */
export function suggestionLooksOutsideOperation(text: string): boolean {
  return OUTSIDE_SUGGESTION.test(foldPlaceText(text));
}
