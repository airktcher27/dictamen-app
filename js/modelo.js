// Datos de la app y su paso a registros para el módulo común de sincronización.
// Cada dictamen, publicación y caso previo es un registro aparte: si editas cosas distintas
// en el PC y en el celular, se conservan las dos.
import { hoyISO } from "./nucleo.js";

export const COLECCIONES = ["dictamenes", "publicaciones", "casos", "soportes"];

export const PERITO = () => ({
  nombre: "", documento: "", tarjeta: "", profesion: "Psicólogo", especialidad: "",
  direccion: "", ciudad: "", telefono: "", correo: "",
  formacion: "", experiencia: "", metodosHabituales: "",
  sinPublicaciones: false,
});

export const AJUSTES = (estilo = "sereno") => ({ estilo, discreto: false });

export function datosIniciales(estilo) {
  const d = { esquema: 1, ajustes: AJUSTES(estilo), perito: PERITO() };
  for (const c of COLECCIONES) d[c] = [];
  return d;
}

export function normalizarDatos(d, estilo) {
  if (!d || typeof d !== "object") return datosIniciales(estilo);
  d.ajustes = { ...AJUSTES(estilo), ...(d.ajustes || {}) };
  d.perito = { ...PERITO(), ...(d.perito || {}) };
  for (const c of COLECCIONES) if (!Array.isArray(d[c])) d[c] = [];
  d.dictamenes = d.dictamenes.map(normalizarDictamen);
  d.esquema = 1;
  return d;
}

// Tipos de proceso. "ley" decide qué requisitos bloquean la exportación.
export const PROCESOS = [
  { id: "familia", nombre: "Familia", ley: "cgp" },
  { id: "civil", nombre: "Civil", ley: "cgp" },
  { id: "laboral", nombre: "Laboral", ley: "cgp" },
  { id: "administrativo", nombre: "Contencioso administrativo", ley: "cgp" },
  { id: "penal", nombre: "Penal (Ley 906)", ley: "906" },
];
export const leyDe = (dic) => PROCESOS.find((p) => p.id === dic.proceso)?.ley || "cgp";

// Tipos de soporte de idoneidad (art. 226 num. 3 y Ley 906 art. 413).
export const TIPOS_SOPORTE = [
  { id: "titulo", nombre: "Título académico" },
  { id: "tarjeta", nombre: "Tarjeta profesional / registro" },
  { id: "experiencia", nombre: "Certificado de experiencia" },
  { id: "formacion", nombre: "Curso o formación complementaria" },
  { id: "otro", nombre: "Otro" },
];

export function nuevoDictamen(id, { hoy = hoyISO() } = {}) {
  return normalizarDictamen({ id, creado: hoy, fecha: hoy, titulo: "", estado: "borrador", proceso: "familia" });
}

export function normalizarDictamen(x) {
  const d = {
    id: x.id, titulo: "", estado: "borrador", creado: hoyISO(), fecha: hoyISO(), entrega: "",
    proceso: "familia", despacho: "", radicado: "", ciudad: "", partes: "", apoderados: "",
    solicitante: "", apoderadoSolicitante: "",
    evaluado: { nombre: "", documento: "", edad: "", escolaridad: "", ocupacion: "", otros: "" },
    preguntas: [], respuestas: {},
    participantes: [], soloYo: false,
    entrevistas: [], instrumentos: [], documentos: [],
    secciones: {}, conclusiones: "",
    consentimiento: { obtenido: false, fecha: "", forma: "" },
    decl: {
      designaciones: "", designacionesDetalle: "",
      art50: "", art50Detalle: "",
      metodosAnteriores: "", metodosAnterioresJust: "",
      metodosRegulares: "", metodosRegularesJust: "",
      juramento: false, honorarios: false, sinCasos: false,
    },
    penal: { baseOpinion: "", audiencia: "", descubrimiento: "", certificacion: false, prep: {} },
    tambien226: true,
    seudonimo: false,
    ...x,
  };
  d.evaluado = { nombre: "", documento: "", edad: "", escolaridad: "", ocupacion: "", otros: "", ...(x.evaluado || {}) };
  d.consentimiento = { obtenido: false, fecha: "", forma: "", ...(x.consentimiento || {}) };
  d.decl = { designaciones: "", designacionesDetalle: "", art50: "", art50Detalle: "", metodosAnteriores: "", metodosAnterioresJust: "", metodosRegulares: "", metodosRegularesJust: "", juramento: false, honorarios: false, sinCasos: false, ...(x.decl || {}) };
  d.penal = { baseOpinion: "", audiencia: "", descubrimiento: "", certificacion: false, prep: {}, ...(x.penal || {}) };
  for (const k of ["preguntas", "participantes", "entrevistas", "instrumentos", "documentos"]) if (!Array.isArray(d[k])) d[k] = [];
  if (!d.secciones || typeof d.secciones !== "object") d.secciones = {};
  if (!d.respuestas || typeof d.respuestas !== "object") d.respuestas = {};
  return d;
}

export function aRegistros(d) {
  const regs = [
    { col: "ajustes", id: "general", ...d.ajustes },
    { col: "perito", id: "principal", ...d.perito },
  ];
  for (const col of COLECCIONES) for (const x of d[col] || []) regs.push({ col, ...x });
  return regs;
}

export function desdeRegistros(regs) {
  const d = { esquema: 1, ajustes: {}, perito: {} };
  for (const col of COLECCIONES) d[col] = [];
  for (const r of regs) {
    const { col, updatedAt, dev, deleted, trash, ...resto } = r;
    if (deleted) continue;
    if (col === "ajustes" || col === "perito") {
      const { id, ...campos } = resto;
      d[col] = campos;
    } else if (d[col]) d[col].push(resto);
  }
  return d;
}
