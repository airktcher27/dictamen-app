import { test } from "node:test";
import assert from "node:assert/strict";
import { revisar, publicacionesVigentes, casosVigentes, terminosDeDerecho, coincidenciasDesignacion } from "../js/validar.js";
import { datosCompletos } from "./ejemplo.mjs";

test("un dictamen completo queda listo para exportar", () => {
  const { d, dic } = datosCompletos();
  const r = revisar(d, dic);
  const faltan = r.requisitos.filter((x) => !x.ok && x.bloquea);
  assert.deepEqual(faltan.map((x) => x.id), []);
  assert.equal(r.listo, true);
  assert.equal(r.requisitos.filter((x) => x.grupo === "226").length, 17);
});

test("cada numeral del 226 bloquea por separado", () => {
  const casos = {
    n2: (d) => { d.perito.telefono = ""; },
    n3: (d) => { d.soportes = d.soportes.filter((s) => s.tipo !== "tarjeta"); },
    n4: (d) => { d.publicaciones = []; },
    n5: (d) => { d.casos = []; },
    n6: (d, dic) => { dic.decl.designaciones = ""; },
    n7: (d, dic) => { dic.decl.art50 = "si"; },
    n8: (d, dic) => { dic.decl.metodosAnteriores = "diferentes"; },
    n9: (d, dic) => { dic.decl.metodosRegulares = ""; },
    n10: (d, dic) => { dic.documentos = []; },
    "inc4-jur": (d, dic) => { dic.decl.juramento = false; },
    "inc5-fund": (d, dic) => { dic.respuestas = {}; },
  };
  for (const [id, romper] of Object.entries(casos)) {
    const { d, dic } = datosCompletos();
    romper(d, dic);
    const r = revisar(d, dic);
    const req = r.requisitos.find((x) => x.id === id);
    assert.equal(req.ok, false, id);
    assert.equal(r.listo, false, id);
  }
});

test("declarar que no hay publicaciones ni casos también cumple", () => {
  const { d, dic } = datosCompletos();
  d.publicaciones = []; d.casos = []; d.perito.sinPublicaciones = true; dic.decl.sinCasos = true;
  assert.equal(revisar(d, dic).listo, true);
});

test("ventanas de 10 y 4 años", () => {
  const { d } = datosCompletos();
  assert.deepEqual(publicacionesVigentes(d, "2026-12-12").map((p) => p.id), ["p1"]);
  assert.deepEqual(casosVigentes(d, "2026-12-12").map((c) => c.id), ["c1"]);
  assert.deepEqual(casosVigentes(d, "2029-03-11").map((c) => c.id), []);
});

test("un caso reciente incompleto bloquea el num. 5", () => {
  const { d, dic } = datosCompletos();
  d.casos[0].apoderados = "";
  assert.equal(revisar(d, dic).requisitos.find((x) => x.id === "n5").ok, false);
});

test("penal: el informe base y los 5 días del art. 415", () => {
  const { d, dic } = datosCompletos();
  dic.proceso = "penal";
  let r = revisar(d, dic);
  assert.equal(r.listo, false);
  assert.equal(r.requisitos.find((x) => x.id === "415").ok, false);
  dic.penal.baseOpinion = "Base de la opinión.";
  dic.penal.certificacion = true;
  dic.penal.audiencia = "2026-12-20"; dic.penal.descubrimiento = "2026-12-17";
  r = revisar(d, dic);
  assert.equal(r.requisitos.find((x) => x.id === "415").ok, false);
  dic.penal.descubrimiento = "2026-12-15";
  r = revisar(d, dic);
  assert.equal(r.listo, true);
  assert.equal(r.requisitos.find((x) => x.id === "417").bloquea, false);
});

test("alerta de puntos de derecho sin falsos positivos por subcadenas", () => {
  assert.deepEqual(terminosDeDerecho("El evaluado es inimputable."), ["inimputable"]);
  assert.deepEqual(terminosDeDerecho("Se observa doloroso recuerdo."), []);
});

test("coincidencias de designación por apoderado", () => {
  const { d, dic } = datosCompletos();
  dic.apoderadoSolicitante = "Dr. C";
  assert.equal(coincidenciasDesignacion(d, dic).length, 1);
  dic.decl.designaciones = "no";
  assert.ok(revisar(d, dic).avisos.some((a) => a.id === "coincide"));
});
