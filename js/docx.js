// Bloques del informe → documento de Word (.docx), hoja carta, Arial 11, número de página al pie.
import { crearZip } from "./zip.js";

const x = (t) => String(t ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function run(texto, { negrita = false, cursiva = false, tam = null } = {}) {
  const props = [negrita && "<w:b/>", cursiva && "<w:i/>", tam && `<w:sz w:val="${tam}"/><w:szCs w:val="${tam}"/>`].filter(Boolean).join("");
  const lineas = String(texto ?? "").split("\n");
  return lineas.map((l, i) => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${x(l)}</w:t></w:r>`).join("");
}
function parrafo(contenido, { estilo = null, alinear = null, sangria = null, antes = null, despues = null, mantener = false } = {}) {
  const pr = [estilo && `<w:pStyle w:val="${estilo}"/>`, mantener && "<w:keepNext/>",
    (antes != null || despues != null) && `<w:spacing${antes != null ? ` w:before="${antes}"` : ""}${despues != null ? ` w:after="${despues}"` : ""}/>`,
    sangria && `<w:ind w:left="${sangria.izq}" w:hanging="${sangria.colgante}"/>`, alinear && `<w:jc w:val="${alinear}"/>`].filter(Boolean).join("");
  return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ""}${contenido}</w:p>`;
}
function celda(contenido, { ancho, sombra = false, negrita = false } = {}) {
  return `<w:tc><w:tcPr><w:tcW w:w="${ancho}" w:type="dxa"/>${sombra ? '<w:shd w:val="clear" w:color="auto" w:fill="EDEDED"/>' : ""}</w:tcPr>${
    String(contenido ?? "").split(/\n/).map((l) => parrafo(run(l, { negrita, tam: 20 }), { despues: 0 })).join("") || parrafo("")}</w:tc>`;
}
const ANCHO = 9360; // 6.5 pulgadas en twips (carta con márgenes de 2,54 cm)
function tabla(encabezados, filas, anchos) {
  const cols = anchos || encabezados.map(() => Math.floor(ANCHO / encabezados.length));
  const grid = cols.map((w) => `<w:gridCol w:w="${w}"/>`).join("");
  const cab = encabezados.length ? `<w:tr><w:trPr><w:tblHeader/></w:trPr>${encabezados.map((h, i) => celda(h, { ancho: cols[i], sombra: true, negrita: true })).join("")}</w:tr>` : "";
  const cuerpo = filas.map((f) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${f.map((c, i) => celda(c, { ancho: cols[i] })).join("")}</w:tr>`).join("");
  return `<w:tbl><w:tblPr><w:tblStyle w:val="Tabla"/><w:tblW w:w="${ANCHO}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${cab}${cuerpo}</w:tbl>${parrafo("", { despues: 120 })}`;
}
function camposTabla(pares) {
  const cols = [2800, ANCHO - 2800];
  const filas = pares.map(([k, v]) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${celda(k, { ancho: cols[0], sombra: true, negrita: true })}${celda(v, { ancho: cols[1] })}</w:tr>`).join("");
  return `<w:tbl><w:tblPr><w:tblStyle w:val="Tabla"/><w:tblW w:w="${ANCHO}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${filas}</w:tbl>${parrafo("", { despues: 120 })}`;
}

export function cuerpoXML(bloques) {
  const out = [];
  for (const b of bloques) {
    switch (b.t) {
      case "titulo": out.push(parrafo(run(b.texto), { estilo: "Title", alinear: "center" })); break;
      case "subtitulo": out.push(parrafo(run(b.texto), { estilo: "Subtitle", alinear: "center" })); break;
      case "h1": out.push(parrafo(run(b.texto), { estilo: "Heading1", mantener: true })); break;
      case "h2": out.push(parrafo(run(b.texto), { estilo: "Heading2", mantener: true })); break;
      case "p": out.push(parrafo(run(b.texto), { alinear: "both" })); break;
      case "lista":
        b.items.forEach((it, i) => out.push(parrafo(run(`${b.numerada ? `${i + 1}.` : "•"}\t${it}`), { sangria: { izq: 567, colgante: 360 }, despues: 60, alinear: "both" })));
        out.push(parrafo("", { despues: 60 }));
        break;
      case "tabla": out.push(tabla(b.encabezados, b.filas)); break;
      case "campos": if (b.pares.length) out.push(camposTabla(b.pares)); break;
      case "firma":
        out.push(parrafo(run(b.lugarFecha || ""), { antes: 240 }));
        out.push(parrafo("", { antes: 720 }), parrafo(run("_________________________________"), { despues: 0 }));
        out.push(parrafo(run(b.nombre || "", { negrita: true }), { despues: 0 }));
        for (const l of b.lineas || []) out.push(parrafo(run(l), { despues: 0 }));
        break;
      case "salto": out.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'); break;
    }
  }
  return out.join("");
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="es-CO"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:b/><w:caps/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="360"/></w:pPr><w:rPr><w:color w:val="555555"/><w:sz w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:caps/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr><w:rPr><w:sz w:val="18"/><w:color w:val="666666"/></w:rPr></w:style>
<w:style w:type="table" w:styleId="Tabla"><w:name w:val="Tabla del dictamen"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:left w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:right w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="999999"/></w:tblBorders><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

const PIE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr ${NS}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:t xml:space="preserve">Página </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r><w:r><w:t xml:space="preserve"> de </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;

/** bloques → Uint8Array del .docx */
export function crearDocx(bloques, { titulo = "Dictamen pericial", autor = "" } = {}) {
  const ahora = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const documento = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${NS}><w:body>${cuerpoXML(bloques)}<w:sectPr><w:footerReference w:type="default" r:id="rIdPie"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return crearZip([
    { nombre: "[Content_Types].xml", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { nombre: "_rels/.rels", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { nombre: "docProps/core.xml", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(titulo)}</dc:title><dc:creator>${x(autor)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${ahora}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${ahora}</dcterms:modified></cp:coreProperties>` },
    { nombre: "word/_rels/document.xml.rels", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdEstilos" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdPie" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>` },
    { nombre: "word/document.xml", datos: documento },
    { nombre: "word/styles.xml", datos: ESTILOS },
    { nombre: "word/footer1.xml", datos: PIE },
  ]);
}

// Bloques → HTML para la vista de impresión (Guardar como PDF).
const h = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function aHTML(bloques) {
  return bloques.map((b) => {
    switch (b.t) {
      case "titulo": return `<h1 class="inf-titulo">${h(b.texto)}</h1>`;
      case "subtitulo": return `<p class="inf-subtitulo">${h(b.texto)}</p>`;
      case "h1": return `<h2>${h(b.texto)}</h2>`;
      case "h2": return `<h3>${h(b.texto)}</h3>`;
      case "p": return `<p>${h(b.texto)}</p>`;
      case "lista": return `<${b.numerada ? "ol" : "ul"}>${b.items.map((i) => `<li>${h(i)}</li>`).join("")}</${b.numerada ? "ol" : "ul"}>`;
      case "tabla": return `<table><thead><tr>${b.encabezados.map((c) => `<th>${h(c)}</th>`).join("")}</tr></thead><tbody>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${h(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      case "campos": return b.pares.length ? `<table class="inf-campos"><tbody>${b.pares.map(([k, v]) => `<tr><th>${h(k)}</th><td>${h(v)}</td></tr>`).join("")}</tbody></table>` : "";
      case "firma": return `<div class="inf-firma"><p>${h(b.lugarFecha)}</p><div class="inf-linea"></div><p><b>${h(b.nombre)}</b>${(b.lineas || []).map((l) => `<br>${h(l)}`).join("")}</p></div>`;
      case "salto": return `<div class="inf-salto"></div>`;
      default: return "";
    }
  }).join("\n");
}
