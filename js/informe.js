// Arma el informe como una lista de bloques. Lo usan la exportación a Word (docx.js) y la vista de impresión (PDF).
// Bloques: { t: "titulo"|"subtitulo"|"h1"|"h2"|"p"|"lista"|"tabla"|"campos"|"firma"|"salto", ... }
import { lleno, fechaLarga, fechaCorta, iniciales, fechaValida } from "./nucleo.js";
import { PROCESOS, leyDe, TIPOS_SOPORTE } from "./modelo.js";
import { SECCIONES } from "./normas.js";
import { publicacionesVigentes, casosVigentes } from "./validar.js";

const parrafos = (texto) => String(texto || "").split(/\n\s*\n|\r?\n/).map((x) => x.trim()).filter(Boolean).map((texto) => ({ t: "p", texto }));
const seccion = (dic, id) => dic.secciones?.[id] || "";
const titulo = (id) => SECCIONES.find((x) => x.id === id)?.titulo || id;
const nombreEvaluado = (dic) => (dic.seudonimo ? iniciales(dic.evaluado?.nombre) || "La persona evaluada" : dic.evaluado?.nombre || "");
const tipoSoporte = (id) => TIPOS_SOPORTE.find((x) => x.id === id)?.nombre || "Soporte";

export function nombreProceso(dic) {
  return PROCESOS.find((p) => p.id === dic.proceso)?.nombre || "";
}

export function armarInforme(datos, dic) {
  const p = datos.perito || {};
  const decl = dic.decl || {};
  const ley = leyDe(dic);
  const fecha = fechaValida(dic.fecha) ? dic.fecha : new Date().toISOString().slice(0, 10);
  const b = [];
  let n = 0;
  const h1 = (texto) => b.push({ t: "h1", texto: `${++n}. ${texto}` });

  b.push({ t: "titulo", texto: "Dictamen pericial psicológico" });
  const sub = [nombreProceso(dic), dic.radicado && `Radicado ${dic.radicado}`, dic.despacho].filter(lleno).join(" · ");
  if (sub) b.push({ t: "subtitulo", texto: sub });

  h1("Identificación");
  b.push({ t: "campos", pares: [
    ["Despacho", dic.despacho], ["Radicado", dic.radicado], ["Proceso", nombreProceso(dic)], ["Ciudad", dic.ciudad || p.ciudad],
    ["Partes", dic.partes], ["Apoderados", dic.apoderados], ["Solicitante del dictamen", dic.solicitante],
    ["Persona evaluada", nombreEvaluado(dic)],
    ["Documento", dic.seudonimo ? "" : dic.evaluado?.documento], ["Edad", dic.evaluado?.edad],
    ["Escolaridad", dic.evaluado?.escolaridad], ["Ocupación", dic.evaluado?.ocupacion], ["Otros datos", dic.evaluado?.otros],
    ["Perito", [p.nombre, p.profesion].filter(lleno).join(", ")], ["Tarjeta profesional", p.tarjeta],
    ["Fecha del dictamen", fechaLarga(fecha)],
  ].filter(([, v]) => lleno(v)) });

  h1(titulo("objeto"));
  b.push(...parrafos(seccion(dic, "objeto")));
  const preguntas = (dic.preguntas || []).filter((q) => lleno(q.texto));
  if (preguntas.length) {
    b.push({ t: "h2", texto: "Preguntas formuladas" });
    b.push({ t: "lista", numerada: true, items: preguntas.map((q) => q.texto) });
  }

  h1(titulo("encuadre"));
  b.push(...parrafos(seccion(dic, "encuadre")));
  const c = dic.consentimiento || {};
  if (c.obtenido) b.push({ t: "p", texto: `Se obtuvo el consentimiento informado${fechaValida(c.fecha) ? ` el ${fechaLarga(c.fecha)}` : ""}${lleno(c.forma) ? `, ${c.forma.trim().replace(/\.$/, "")}` : ""}.` });

  h1(titulo("metodologia"));
  b.push(...parrafos(seccion(dic, "metodologia")));
  if ((dic.entrevistas || []).length) {
    b.push({ t: "h2", texto: "Entrevistas y sesiones" });
    b.push({ t: "tabla", encabezados: ["Fecha", "Con quién", "Modalidad y lugar", "Duración"],
      filas: dic.entrevistas.map((e) => [fechaCorta(e.fecha) || e.fecha || "", e.persona || "", e.modalidad || "", e.duracion || ""]) });
  }
  if ((dic.instrumentos || []).length) {
    b.push({ t: "h2", texto: "Instrumentos aplicados" });
    b.push({ t: "tabla", encabezados: ["Instrumento", "Autor o versión", "Adaptación o baremo", "Fecha", "Propósito"],
      filas: dic.instrumentos.map((i) => [i.nombre || "", i.autor || "", i.adaptacion || "", fechaCorta(i.fecha) || "", i.proposito || ""]) });
  }
  const docs = (dic.documentos || []).filter((x) => lleno(x.nombre));
  if (docs.length) {
    b.push({ t: "h2", texto: "Revisión documental" });
    b.push({ t: "lista", items: docs.map((x) => [x.nombre, x.descripcion].filter(lleno).join(": ")) });
  }

  for (const id of ["antecedentes", "examen", "resultados", "analisis"]) {
    h1(titulo(id));
    b.push(...parrafos(seccion(dic, id)));
  }

  h1("Conclusiones");
  preguntas.forEach((q, i) => {
    b.push({ t: "h2", texto: `Pregunta ${i + 1}. ${q.texto}` });
    b.push(...parrafos(dic.respuestas?.[q.id]));
  });
  if (lleno(dic.conclusiones)) {
    if (preguntas.length) b.push({ t: "h2", texto: "Conclusión general" });
    b.push(...parrafos(dic.conclusiones));
  }

  h1(titulo("limitaciones"));
  b.push(...parrafos(seccion(dic, "limitaciones")));
  if (lleno(seccion(dic, "recomendaciones"))) {
    h1(titulo("recomendaciones"));
    b.push(...parrafos(seccion(dic, "recomendaciones")));
  }

  // ---- Declaraciones del art. 226 ----
  h1(ley === "906" ? "Idoneidad y declaraciones del perito (art. 226 del CGP como estándar; arts. 408 y 413 de la Ley 906 de 2004)" : "Declaraciones e informaciones del artículo 226 del Código General del Proceso");
  const part = (dic.participantes || []).filter((x) => lleno(x.nombre));
  b.push({ t: "h2", texto: "1. Identidad de quien rinde el dictamen y de quien participó" });
  b.push({ t: "p", texto: `Rinde el dictamen ${p.nombre || "[nombre]"}${lleno(p.documento) ? `, con número de identificación ${p.documento}` : ""}.` });
  b.push({ t: "p", texto: part.length ? `Participaron en su elaboración: ${part.map((x) => [x.nombre, x.profesion, x.rol].filter(lleno).join(", ")).join("; ")}.` : "Nadie más participó en su elaboración." });

  b.push({ t: "h2", texto: "2. Datos de localización" });
  b.push({ t: "campos", pares: [["Dirección", [p.direccion, p.ciudad].filter(lleno).join(", ")], ["Teléfono", p.telefono], ["Correo electrónico", p.correo], ["Número de identificación", p.documento]].filter(([, v]) => lleno(v)) });

  b.push({ t: "h2", texto: "3. Profesión y documentos que me habilitan" });
  b.push({ t: "p", texto: [p.profesion, p.especialidad].filter(lleno).join(", ") + (lleno(p.tarjeta) ? `. Tarjeta profesional ${p.tarjeta}.` : ".") });
  b.push(...parrafos(p.formacion));
  b.push(...parrafos(p.experiencia));
  if (part.length) b.push({ t: "p", texto: `Profesión de quienes participaron: ${part.map((x) => `${x.nombre}, ${x.profesion || "[profesión]"}`).join("; ")}.` });
  const soportes = (datos.soportes || []).filter((x) => lleno(x.nombre));
  if (soportes.length) b.push({ t: "lista", items: soportes.map((x) => `${tipoSoporte(x.tipo)}: ${x.nombre}${lleno(x.detalle) ? ` (${x.detalle})` : ""}. Anexo.`) });

  b.push({ t: "h2", texto: "4. Publicaciones de los últimos diez años relacionadas con la materia" });
  const pubs = publicacionesVigentes(datos, fecha).sort((a, z) => Number(z.anio) - Number(a.anio));
  if (pubs.length) b.push({ t: "lista", items: pubs.map((x) => x.referencia || x.titulo || "") });
  else b.push({ t: "p", texto: "No tengo publicaciones relacionadas con la materia del peritaje en los últimos diez años." });

  b.push({ t: "h2", texto: "5. Casos en los que he actuado como perito en los últimos cuatro años" });
  const casos = casosVigentes(datos, fecha, dic.id).sort((a, z) => z.fecha.localeCompare(a.fecha));
  if (casos.length) {
    b.push({ t: "tabla", encabezados: ["Fecha", "Juzgado o despacho", "Partes", "Apoderados", "Materia"],
      filas: casos.map((x) => [fechaCorta(x.fecha), [x.despacho, x.radicado && `Rad. ${x.radicado}`].filter(lleno).join(" · "), x.partes || "", x.apoderados || "", x.materia || ""]) });
  } else b.push({ t: "p", texto: "En los últimos cuatro años no he actuado como perito ni he participado en la elaboración de otro dictamen pericial." });

  b.push({ t: "h2", texto: "6. Designaciones anteriores por la misma parte o el mismo apoderado" });
  b.push({ t: "p", texto: decl.designaciones === "si"
    ? `Sí he recibido designaciones de la misma parte o del mismo apoderado: ${String(decl.designacionesDetalle || "").trim()}`
    : "No he recibido designaciones en procesos anteriores ni en curso de la misma parte ni del mismo apoderado." });

  b.push({ t: "h2", texto: "7. Causales del artículo 50 del Código General del Proceso" });
  b.push({ t: "p", texto: decl.art50 === "si" ? `Concurre en mí la siguiente causal: ${String(decl.art50Detalle || "").trim()}` : "No concurre en mí ninguna de las causales contenidas en el artículo 50 del Código General del Proceso." });

  b.push({ t: "h2", texto: "8. Métodos frente a peritajes anteriores sobre la misma materia" });
  b.push({ t: "p", texto: decl.metodosAnteriores === "diferentes"
    ? `Los exámenes, métodos e investigaciones efectuados son diferentes de los que he utilizado en peritajes anteriores sobre la misma materia. Justificación: ${String(decl.metodosAnterioresJust || "").trim()}`
    : decl.metodosAnteriores === "primero"
      ? "No he rendido peritajes anteriores sobre la misma materia, por lo que no hay métodos previos con los cuales comparar."
      : "Los exámenes, métodos e investigaciones efectuados no son diferentes de los que he utilizado en peritajes rendidos en anteriores procesos sobre la misma materia." });

  b.push({ t: "h2", texto: "9. Métodos frente a mi ejercicio profesional regular" });
  b.push({ t: "p", texto: decl.metodosRegulares === "diferentes"
    ? `Los exámenes, métodos e investigaciones efectuados son diferentes de los que utilizo en el ejercicio regular de mi profesión. Justificación: ${String(decl.metodosRegularesJust || "").trim()}`
    : "Los exámenes, métodos e investigaciones efectuados no son diferentes de los que utilizo en el ejercicio regular de mi profesión." });
  if (lleno(p.metodosHabituales)) b.push(...parrafos(p.metodosHabituales));

  b.push({ t: "h2", texto: "10. Documentos e información utilizados" });
  if (docs.length) b.push({ t: "lista", numerada: true, items: docs.map((x) => `${x.nombre}${lleno(x.descripcion) ? `: ${x.descripcion}` : ""}${lleno(x.origen) ? ` (fuente: ${x.origen})` : ""}${x.adjunto ? ". Se adjunta." : lleno(x.nota) ? `. ${x.nota}` : ""}`) });

  if (decl.honorarios) {
    b.push({ t: "h2", texto: "Imparcialidad" });
    b.push({ t: "p", texto: "He actuado con objetividad e imparcialidad, tomando en consideración tanto lo que pueda favorecer como lo que pueda perjudicar a cualquiera de las partes. Mis honorarios no están condicionados al resultado del proceso." });
  }

  h1("Juramento");
  b.push({ t: "p", texto: "Bajo la gravedad del juramento, que se entiende prestado con la firma de este dictamen, manifiesto que mi opinión es independiente y corresponde a mi real convicción profesional." });
  b.push({ t: "firma", nombre: p.nombre, lineas: [p.profesion, lleno(p.documento) && `Identificación: ${p.documento}`, lleno(p.tarjeta) && `Tarjeta profesional: ${p.tarjeta}`].filter(lleno),
    lugarFecha: [dic.ciudad || p.ciudad, fechaLarga(fecha)].filter(lleno).join(", ") });

  const anexos = [...soportes.map((x) => `${tipoSoporte(x.tipo)}: ${x.nombre}`), ...docs.filter((x) => x.adjunto).map((x) => x.nombre)];
  if (anexos.length) {
    b.push({ t: "h1", texto: "Anexos" });
    b.push({ t: "lista", numerada: true, items: anexos });
  }
  return b;
}

// Informe resumido con la base de la opinión (Ley 906, art. 415).
export function armarInformeBase(datos, dic) {
  const p = datos.perito || {};
  const b = [];
  b.push({ t: "titulo", texto: "Informe base de opinión pericial" });
  b.push({ t: "subtitulo", texto: "Ley 906 de 2004, artículo 415" });
  b.push({ t: "campos", pares: [["Despacho", dic.despacho], ["Radicado", dic.radicado], ["Parte que propuso la prueba", dic.solicitante],
    ["Perito", [p.nombre, p.profesion].filter(lleno).join(", ")], ["Tarjeta profesional", p.tarjeta],
    ["Audiencia", fechaLarga(dic.penal?.audiencia)], ["Fecha de este informe", fechaLarga(dic.fecha)]].filter(([, v]) => lleno(v)) });
  b.push({ t: "h1", texto: "Base de la opinión pericial" });
  b.push(...parrafos(dic.penal?.baseOpinion));
  const preguntas = (dic.preguntas || []).filter((q) => lleno(q.texto));
  if (preguntas.length) { b.push({ t: "h1", texto: "Preguntas" }); b.push({ t: "lista", numerada: true, items: preguntas.map((q) => q.texto) }); }
  if ((dic.instrumentos || []).length) {
    b.push({ t: "h1", texto: "Métodos e instrumentos" });
    b.push({ t: "lista", items: dic.instrumentos.map((i) => [i.nombre, i.proposito].filter(lleno).join(": ")) });
  }
  b.push({ t: "p", texto: "Este informe precede la declaración del perito en juicio oral y no es admisible como evidencia si el perito no declara oralmente (art. 415)." });
  b.push({ t: "firma", nombre: p.nombre, lineas: [p.profesion, lleno(p.tarjeta) && `Tarjeta profesional: ${p.tarjeta}`].filter(lleno), lugarFecha: [dic.ciudad || p.ciudad, fechaLarga(dic.fecha)].filter(lleno).join(", ") });
  return b;
}
