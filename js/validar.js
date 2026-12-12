// Revisión del dictamen contra el art. 226 del CGP y, en penal, contra la Ley 906 de 2004.
// Módulo puro (sin DOM): lo usan la app y las pruebas.
import { lleno, fechaValida, restarAnios, diasEntre, normalizar } from "./nucleo.js";
import { leyDe } from "./modelo.js";
import { TERMINOS_DERECHO, PREPARACION_417 } from "./normas.js";

export function publicacionesVigentes(datos, fecha) {
  const desde = restarAnios(fecha, 10);
  return (datos.publicaciones || []).filter((p) => {
    const anio = Number(p.anio);
    return Number.isFinite(anio) && anio >= Number(desde.slice(0, 4)) && anio <= Number(fecha.slice(0, 4));
  });
}

export function casosVigentes(datos, fecha, excluirId = null) {
  const desde = restarAnios(fecha, 4);
  return (datos.casos || []).filter((c) => fechaValida(c.fecha) && c.fecha >= desde && c.fecha <= fecha && c.id !== excluirId);
}

export const casoCompleto = (c) => lleno(c.despacho) && lleno(c.partes) && lleno(c.apoderados) && lleno(c.materia);

// Casos previos en que te designó la misma parte o el mismo apoderado (pista para el num. 6).
export function coincidenciasDesignacion(datos, dic) {
  const claves = [normalizar(dic.solicitante), normalizar(dic.apoderadoSolicitante)].filter((x) => x.length > 3);
  if (!claves.length) return [];
  return (datos.casos || []).filter((c) => {
    if (c.id === dic.id) return false;
    const texto = `${normalizar(c.designadoPor)} | ${normalizar(c.apoderados)}`;
    return claves.some((k) => texto.includes(k));
  });
}

const tieneSoporte = (datos, tipo) => (datos.soportes || []).some((s) => s.tipo === tipo && lleno(s.nombre));

export function textosDelInforme(dic) {
  const partes = [...Object.values(dic.secciones || {}), dic.conclusiones, ...Object.values(dic.respuestas || {}), dic.penal?.baseOpinion];
  return partes.filter(lleno).join("\n");
}

export function terminosDeDerecho(texto) {
  const t = ` ${normalizar(texto)} `;
  const halla = new Set();
  for (const termino of TERMINOS_DERECHO) {
    const n = normalizar(termino);
    const re = new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
    if (re.test(t)) halla.add(termino);
  }
  return [...halla];
}

export function preguntasSinRespuesta(dic) {
  return (dic.preguntas || []).filter((p) => lleno(p.texto) && !lleno(dic.respuestas?.[p.id]));
}

/**
 * Devuelve { requisitos, avisos, listo, ley }.
 * requisito: { id, grupo, norma, titulo, ok, falta, bloquea, ir }
 * "ir" dice a qué parte de la app saltar para arreglarlo: caso, perito, metodo, informe, declaraciones, documentos, penal.
 */
export function revisar(datos, dic) {
  const ley = leyDe(dic);
  const p = datos.perito || {};
  const s = dic.secciones || {};
  const decl = dic.decl || {};
  const fecha = fechaValida(dic.fecha) ? dic.fecha : new Date().toISOString().slice(0, 10);
  const req = [];
  const exige226 = ley === "cgp" || dic.tambien226 !== false;
  const add = (grupo, id, norma, titulo, faltas, ir, bloquea = true) => {
    const lista = faltas.filter(Boolean);
    req.push({ id, grupo, norma, titulo, ok: lista.length === 0, falta: lista.join(" "), bloquea, ir });
  };

  const preguntas = (dic.preguntas || []).filter((q) => lleno(q.texto));
  const procedencia = [
    !lleno(s.objeto) && "Escribe el objeto de la pericia.",
    !preguntas.length && "Agrega al menos una pregunta del solicitante.",
  ];

  if (exige226) {
    const g = "226";
    const b = ley === "cgp" || dic.tambien226 !== false;
    add(g, "inc1", "Art. 226, inciso 1", "Hechos que requieren conocimiento especializado", procedencia, "caso", b);
    add(g, "inc2", "Art. 226, inciso 2", "Un solo perito rinde el dictamen", [!lleno(p.nombre) && "Escribe tu nombre en Perito."], "perito", b);
    add(g, "inc4-jur", "Art. 226, inciso 4", "Juramento de independencia", [!decl.juramento && "Marca la declaración bajo juramento."], "declaraciones", b);
    add(g, "inc4-fund", "Art. 226, inciso 4", "Documentos que fundamentan el dictamen", [!(dic.documentos || []).some((x) => lleno(x.nombre)) && "Relaciona los documentos usados."], "documentos", b);
    add(g, "inc4-idon", "Art. 226, inciso 4", "Documentos de idoneidad y experiencia", [!(datos.soportes || []).some((x) => lleno(x.nombre)) && "Agrega tus soportes en Perito."], "perito", b);
    const instrIncompletos = (dic.instrumentos || []).filter((i) => !lleno(i.nombre) || !lleno(i.proposito));
    add(g, "inc5-met", "Art. 226, inciso 5", "Exámenes y métodos explicados", [
      !lleno(s.metodologia) && "Escribe la metodología.",
      !(dic.entrevistas || []).length && !(dic.instrumentos || []).length && "Registra las entrevistas o instrumentos aplicados.",
      instrIncompletos.length && `Faltan nombre o propósito en ${instrIncompletos.length} instrumento(s).`,
    ], "metodo", b);
    const sinResp = preguntasSinRespuesta(dic);
    add(g, "inc5-fund", "Art. 226, inciso 5", "Fundamentos y conclusiones", [
      !lleno(s.analisis) && "Escribe el análisis e integración (fundamentos).",
      !lleno(s.resultados) && "Escribe los resultados.",
      sinResp.length && `Responde ${sinResp.length === 1 ? "la pregunta pendiente" : `las ${sinResp.length} preguntas pendientes`} en Conclusiones.`,
    ], "informe", b);
    const partIncompletos = (dic.participantes || []).filter((x) => !lleno(x.nombre) || !lleno(x.profesion));
    add(g, "n1", "Art. 226, num. 1", "Identidad del perito y de quien participó", [
      !lleno(p.nombre) && "Falta tu nombre.",
      !dic.soloYo && !(dic.participantes || []).length && "Agrega a quien participó o marca que lo elaboraste solo.",
      partIncompletos.length && "Completa nombre y profesión de cada participante.",
    ], "caso", b);
    add(g, "n2", "Art. 226, num. 2", "Datos para localizar al perito", [
      !lleno(p.direccion) && "Falta la dirección.",
      !lleno(p.telefono) && "Falta el teléfono.",
      !lleno(p.documento) && "Falta el número de identificación.",
    ], "perito", b);
    add(g, "n3", "Art. 226, num. 3", "Profesión y documentos que te habilitan", [
      !lleno(p.profesion) && "Falta la profesión.",
      !tieneSoporte(datos, "tarjeta") && "Anexa la tarjeta profesional.",
      !tieneSoporte(datos, "titulo") && "Anexa los títulos académicos.",
      !tieneSoporte(datos, "experiencia") && "Anexa un certificado de experiencia.",
    ], "perito", b);
    const pubs = publicacionesVigentes(datos, fecha);
    add(g, "n4", "Art. 226, num. 4", "Publicaciones de los últimos 10 años", [
      !pubs.length && !p.sinPublicaciones && "Agrega tus publicaciones o marca que no tienes.",
    ], "perito", b);
    const casos = casosVigentes(datos, fecha, dic.id);
    const incompletos = casos.filter((c) => !casoCompleto(c));
    add(g, "n5", "Art. 226, num. 5", "Casos como perito en los últimos 4 años", [
      !casos.length && !decl.sinCasos && "Agrega tus casos o marca que no has tenido.",
      incompletos.length && `Completa despacho, partes, apoderados y materia en ${incompletos.length} caso(s).`,
    ], "perito", b);
    add(g, "n6", "Art. 226, num. 6", "Designaciones previas por la misma parte o apoderado", [
      !["si", "no"].includes(decl.designaciones) && "Responde sí o no.",
      decl.designaciones === "si" && !lleno(decl.designacionesDetalle) && "Indica en qué procesos y el objeto del dictamen.",
    ], "declaraciones", b);
    add(g, "n7", "Art. 226, num. 7", "Causales del artículo 50", [
      !["si", "no"].includes(decl.art50) && "Responde si estás incurso.",
      decl.art50 === "si" && !lleno(decl.art50Detalle) && "Explica cuál causal.",
    ], "declaraciones", b);
    add(g, "n8", "Art. 226, num. 8", "Métodos frente a peritajes anteriores", [
      !["iguales", "diferentes", "primero"].includes(decl.metodosAnteriores) && "Declara si son iguales o diferentes.",
      decl.metodosAnteriores === "diferentes" && !lleno(decl.metodosAnterioresJust) && "Justifica la variación.",
    ], "declaraciones", b);
    add(g, "n9", "Art. 226, num. 9", "Métodos frente a tu ejercicio regular", [
      !["iguales", "diferentes"].includes(decl.metodosRegulares) && "Declara si son iguales o diferentes.",
      decl.metodosRegulares === "diferentes" && !lleno(decl.metodosRegularesJust) && "Justifica la variación.",
    ], "declaraciones", b);
    add(g, "n10", "Art. 226, num. 10", "Documentos e información utilizados", [
      !(dic.documentos || []).some((x) => lleno(x.nombre)) && "Relaciona al menos un documento.",
    ], "documentos", b);
  }

  if (ley === "906") {
    const g = "906";
    const pen = dic.penal || {};
    add(g, "405", "Ley 906, art. 405", "Procedencia de la prueba pericial", procedencia, "caso");
    add(g, "408", "Ley 906, art. 408", "Quién puede ser perito", [
      !lleno(p.profesion) && "Falta la profesión.",
      !tieneSoporte(datos, "titulo") && "Anexa tu título.",
    ], "perito");
    add(g, "413", "Ley 906, art. 413", "Certificación de idoneidad", [
      !pen.certificacion && "Marca que acompañas la certificación de idoneidad.",
      !(datos.soportes || []).some((x) => lleno(x.nombre)) && "Agrega el soporte en Perito.",
    ], "penal");
    const faltas415 = [!lleno(pen.baseOpinion) && "Escribe el informe resumido con la base de la opinión."];
    if (fechaValida(pen.audiencia) && fechaValida(pen.descubrimiento) && diasEntre(pen.descubrimiento, pen.audiencia) < 5) {
      faltas415.push(`Entre el descubrimiento y la audiencia hay ${diasEntre(pen.descubrimiento, pen.audiencia)} día(s); deben ser al menos 5.`);
    }
    add(g, "415", "Ley 906, art. 415", "Informe base de la opinión pericial", faltas415, "penal");
    const prep = PREPARACION_417.filter((x) => lleno(pen.prep?.[x.id])).length;
    add(g, "417", "Ley 906, art. 417", "Preparación del interrogatorio", [prep < PREPARACION_417.length && `Llevas ${prep} de ${PREPARACION_417.length} temas preparados.`], "penal", false);
  }

  // ---- avisos (no bloquean) ----
  const avisos = [];
  const terminos = terminosDeDerecho(textosDelInforme(dic));
  if (terminos.length) avisos.push({ id: "derecho", texto: `Revisa si concluyes sobre puntos de derecho (art. 226, inciso 3): ${terminos.map((t) => `«${t}»`).join(", ")}.`, ir: "informe" });
  if (!lleno(dic.evaluado?.nombre)) avisos.push({ id: "evaluado", texto: "Falta el nombre de la persona evaluada.", ir: "caso" });
  if (!dic.consentimiento?.obtenido) avisos.push({ id: "consentimiento", texto: "No has marcado el consentimiento informado.", ir: "metodo" });
  const sinBaremo = (dic.instrumentos || []).filter((i) => lleno(i.nombre) && !lleno(i.adaptacion));
  if (sinBaremo.length) avisos.push({ id: "baremo", texto: `Indica la adaptación o baremo de ${sinBaremo.map((i) => i.nombre).join(", ")}.`, ir: "metodo" });
  const sinFecha = (dic.entrevistas || []).filter((e) => !fechaValida(e.fecha));
  if (sinFecha.length) avisos.push({ id: "fechas", texto: `${sinFecha.length} entrevista(s) sin fecha.`, ir: "metodo" });
  if (!decl.honorarios) avisos.push({ id: "honorarios", texto: "Confirma que tus honorarios no dependen del resultado del proceso (art. 235 del CGP).", ir: "declaraciones" });
  const coinc = coincidenciasDesignacion(datos, dic);
  if (decl.designaciones === "no" && coinc.length) avisos.push({ id: "coincide", texto: `Respondiste que no te han designado antes, pero ${coinc.length} caso(s) previos parecen de la misma parte o apoderado.`, ir: "declaraciones" });
  const noAdjuntos = (dic.documentos || []).filter((x) => lleno(x.nombre) && !x.adjunto);
  if (noAdjuntos.length) avisos.push({ id: "adjuntos", texto: `El num. 10 pide adjuntar los documentos: ${noAdjuntos.length} no están marcados como adjuntos.`, ir: "documentos" });
  if (ley === "906" && fechaValida(dic.penal?.audiencia) && !fechaValida(dic.penal?.descubrimiento)) avisos.push({ id: "descubrimiento", texto: "Anota cuándo se descubre el informe base: debe ser al menos 5 días antes de la audiencia.", ir: "penal" });
  for (const id of ["encuadre", "antecedentes", "examen", "limitaciones"]) {
    if (!lleno(s[id])) { avisos.push({ id: `vacia-${id}`, texto: `La sección «${{ encuadre: "Consentimiento y encuadre", antecedentes: "Antecedentes", examen: "Examen mental", limitaciones: "Limitaciones" }[id]}» está vacía.`, ir: "informe" }); }
  }

  const listo = req.every((r) => r.ok || !r.bloquea);
  return { requisitos: req, avisos, listo, ley };
}
