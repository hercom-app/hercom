import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseQuoteIdentity, quoteDocumentLabel } from "./quoteIdentity.ts";

describe("parseQuoteIdentity", () => {
  it("acepta RUC de 11 dígitos", () => {
    assert.deepEqual(parseQuoteIdentity({ ruc: "20123456789" }), {
      ruc: "20123456789",
      dni: "",
    });
  });

  it("acepta DNI de 8 dígitos", () => {
    assert.deepEqual(parseQuoteIdentity({ dni: "12345678" }), {
      ruc: "",
      dni: "12345678",
    });
  });

  it("lee un DNI enviado en el campo ruc", () => {
    assert.deepEqual(parseQuoteIdentity({ ruc: "12345678" }), {
      ruc: "",
      dni: "12345678",
    });
  });

  it("pide RUC o DNI", () => {
    assert.throws(
      () => parseQuoteIdentity({}),
      /RUC de 11 dígitos o el DNI de 8 dígitos/,
    );
  });
});

describe("quoteDocumentLabel", () => {
  it("etiqueta DNI y RUC", () => {
    assert.equal(quoteDocumentLabel({ dni: "12345678" }), "DNI 12345678");
    assert.equal(quoteDocumentLabel({ ruc: "20123456789" }), "RUC 20123456789");
  });
});
