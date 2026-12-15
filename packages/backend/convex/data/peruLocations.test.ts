import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  matchDepartment,
  matchDistrict,
  matchProvince,
  resolvePeruRegionFromGoogleComponents,
} from "./peruLocations.ts";

describe("nombres de Lima que manda Google", () => {
  it("no confunde Lima con Ica", () => {
    assert.equal(matchDepartment("Lima"), "Lima");
    assert.equal(matchDepartment("Provincia de Lima"), "Lima");
    assert.equal(matchDepartment("Municipalidad Metropolitana de Lima"), "Lima");
    assert.equal(matchDepartment("Ica"), "Ica");
  });

  it("toma la provincia de Lima aunque el nivel 2 sea el distrito", () => {
    const region = resolvePeruRegionFromGoogleComponents({
      department: "Lima",
      province: "Miraflores",
      districtCandidates: ["Miraflores"],
    });
    assert.deepEqual(region, {
      department: "Lima",
      province: "Lima",
      district: "Miraflores",
    });
  });

  it("acepta Provincia de Lima y el distrito real", () => {
    const region = resolvePeruRegionFromGoogleComponents({
      department: "Provincia de Lima",
      province: "Lima",
      districtCandidates: ["San Isidro"],
    });
    assert.deepEqual(region, {
      department: "Lima",
      province: "Lima",
      district: "San Isidro",
    });
    assert.equal(matchProvince("Lima", "Provincia de Lima"), "Lima");
  });

  it("entiende los nombres cortos de distrito", () => {
    assert.equal(matchDistrict("Lima", "Lima", "Surco"), "Santiago de Surco");
    assert.equal(matchDistrict("Lima", "Lima", "Chosica"), "Lurigancho-Chosica");
    assert.equal(matchDistrict("Lima", "Lima", "Lima"), "Cercado de Lima");
    assert.equal(matchDistrict("Lima", "Lima", "San Juan"), undefined);
  });
});
