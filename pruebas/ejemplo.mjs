// Datos de ejemplo (ficticios) para las pruebas.
import { datosIniciales, nuevoDictamen } from "../js/modelo.js";

export function datosCompletos() {
  const d = datosIniciales("sereno");
  Object.assign(d.perito, { nombre: "Ana Pérez Gómez", documento: "C.C. 1.000.000.000", tarjeta: "123456", profesion: "Psicóloga", especialidad: "Especialista en psicología jurídica",
    direccion: "Calle 1 # 2-3", ciudad: "Bogotá", telefono: "300 000 0000", correo: "perita@example.com", formacion: "Psicóloga de la Universidad X.", experiencia: "Cinco años en evaluación forense." });
  d.soportes = [
    { id: "s1", tipo: "titulo", nombre: "Diploma de psicóloga" },
    { id: "s2", tipo: "tarjeta", nombre: "Tarjeta profesional Colpsic" },
    { id: "s3", tipo: "experiencia", nombre: "Certificado laboral" },
  ];
  d.publicaciones = [{ id: "p1", anio: "2022", referencia: "Pérez, A. (2022). Un artículo. Revista, 1(1), 1-10." }, { id: "p2", anio: "2010", referencia: "Pérez, A. (2010). Viejo." }];
  d.casos = [
    { id: "c1", fecha: "2025-03-10", despacho: "Juzgado 1 de Familia de Bogotá", radicado: "2025-001", partes: "A contra B", apoderados: "Dr. C", materia: "Custodia", designadoPor: "Dr. C" },
    { id: "c2", fecha: "2019-01-10", despacho: "Juzgado viejo", partes: "X", apoderados: "Y", materia: "Z", designadoPor: "" },
  ];
  const dic = nuevoDictamen("d1", { hoy: "2026-12-12" });
  Object.assign(dic, { titulo: "Custodia", proceso: "familia", despacho: "Juzgado 2 de Familia", radicado: "2026-123", partes: "M contra N", apoderados: "Dra. O", solicitante: "M", apoderadoSolicitante: "Dra. O", soloYo: true });
  dic.evaluado.nombre = "Laura Martínez Ruiz";
  dic.preguntas = [{ id: "q1", texto: "¿Cuál es el estado emocional de la niña?" }];
  dic.respuestas = { q1: "Presenta indicadores de ansiedad leve." };
  dic.secciones = { objeto: "Evaluar el estado emocional.", metodologia: "Entrevistas y pruebas.", resultados: "Resultados & más <bien>.", analisis: "Convergen las fuentes.", encuadre: "x", antecedentes: "x", examen: "x", limitaciones: "x" };
  dic.entrevistas = [{ id: "e1", fecha: "2026-12-01", persona: "Niña", modalidad: "Presencial", duracion: "60 min" }];
  dic.instrumentos = [{ id: "i1", nombre: "CDI", autor: "Kovacs", adaptacion: "Baremo colombiano", fecha: "2026-12-01", proposito: "Síntomas depresivos" }];
  dic.documentos = [{ id: "doc1", nombre: "Expediente", adjunto: true }];
  dic.consentimiento = { obtenido: true, fecha: "2026-12-01", forma: "por escrito" };
  Object.assign(dic.decl, { designaciones: "no", art50: "no", metodosAnteriores: "iguales", metodosRegulares: "iguales", juramento: true, honorarios: true });
  d.dictamenes = [dic];
  return { d, dic };
}
