import { test } from "node:test";
import assert from "node:assert/strict";
import { armarInforme, armarInformeBase } from "../js/informe.js";
import { crearDocx, aHTML } from "../js/docx.js";
import { crc32 } from "../js/zip.js";
import { datosCompletos } from "./ejemplo.mjs";

test("crc32 conocido", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("el informe incluye los 10 numerales y solo lo vigente", () => {
  const { d, dic } = datosCompletos();
  const b = armarInforme(d, dic);
  const textos = JSON.stringify(b);
  for (let i = 1; i <= 10; i++) assert.ok(b.some((x) => x.t === "h2" && x.texto.startsWith(`${i}. `)), `numeral ${i}`);
  assert.ok(textos.includes("Un artículo"));
  assert.ok(!textos.includes("Viejo"));
  assert.ok(textos.includes("Juzgado 1 de Familia"));
  assert.ok(!textos.includes("Juzgado viejo"));
  assert.ok(textos.includes("Bajo la gravedad del juramento"));
});

test("seudónimo: solo iniciales y sin documento", () => {
  const { d, dic } = datosCompletos();
  dic.seudonimo = true; dic.evaluado.documento = "999";
  const t = JSON.stringify(armarInforme(d, dic));
  assert.ok(t.includes("L. M. R."));
  assert.ok(!t.includes("Laura"));
  assert.ok(!t.includes("999"));
});

test("el .docx es un zip con las partes de Word", () => {
  const { d, dic } = datosCompletos();
  const bytes = crearDocx(armarInforme(d, dic));
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b);
  const texto = new TextDecoder().decode(bytes);
  assert.ok(texto.includes("word/document.xml"));
  assert.ok(texto.includes("Resultados &amp; más &lt;bien&gt;."));
});

test("informe base y HTML de impresión", () => {
  const { d, dic } = datosCompletos();
  dic.penal.baseOpinion = "Base.";
  assert.ok(JSON.stringify(armarInformeBase(d, dic)).includes("artículo 415"));
  assert.ok(aHTML(armarInforme(d, dic)).includes("<table"));
});

test("la firma no muestra «false» si falta el documento o la tarjeta", () => {
  for (const armar of [armarInforme, armarInformeBase]) {
    const { d, dic } = datosCompletos();
    d.perito.documento = ""; d.perito.tarjeta = "";
    const firma = armar(d, dic).find((x) => x.t === "firma");
    assert.ok(firma, "hay bloque de firma");
    assert.ok(!firma.lineas.some((l) => l === false || String(l) === "false"), JSON.stringify(firma.lineas));
    assert.ok(!aHTML(armar(d, dic)).includes(">false<"));
  }
});
