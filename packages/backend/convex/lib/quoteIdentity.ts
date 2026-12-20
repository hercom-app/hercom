/** Documento de quien pide cotización: RUC de empresa o DNI de persona. */

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function parseQuoteIdentity(args: {
  ruc?: string;
  dni?: string;
}): { ruc: string; dni: string } {
  let ruc = digitsOnly(args.ruc ?? "");
  let dni = digitsOnly(args.dni ?? "");

  // Formularios viejos mandaban el documento solo en `ruc`.
  if (dni === "" && ruc.length === 8) {
    dni = ruc;
    ruc = "";
  }

  if (ruc !== "" && ruc.length !== 11) {
    throw new Error("El RUC debe tener 11 dígitos.");
  }
  if (dni !== "" && dni.length !== 8) {
    throw new Error("El DNI debe tener 8 dígitos.");
  }
  if (ruc === "" && dni === "") {
    throw new Error("Ingresa el RUC de 11 dígitos o el DNI de 8 dígitos.");
  }
  return { ruc, dni };
}

export function quoteDocumentLabel(quote: {
  ruc?: string;
  dni?: string;
}): string {
  const dni = digitsOnly(quote.dni ?? "");
  if (dni.length === 8) return `DNI ${dni}`;
  const ruc = digitsOnly(quote.ruc ?? "");
  if (ruc.length === 11) return `RUC ${ruc}`;
  if (ruc.length === 8) return `DNI ${ruc}`;
  return "";
}
