// Núcleo compartido: versión, estado y utilidades pequeñas.

export const VERSION = "0.2.1";
export const ESQUEMA = 1;

export const estado = { datos: null };

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const lleno = (t) => t !== false && String(t ?? "").trim().length > 0;

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`dictamen:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(`dictamen:${clave}`, JSON.stringify(valor)); } catch {}
}

// ---------- fechas (hora local, formato AAAA-MM-DD) ----------
export function hoyISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function deISO(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export const fechaValida = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) && !isNaN(deISO(iso));
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return hoyISO(d);
}
export function restarAnios(iso, n) {
  const d = deISO(iso);
  d.setFullYear(d.getFullYear() - n);
  return hoyISO(d);
}
export const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / 864e5);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function fechaLarga(iso) {
  if (!fechaValida(iso)) return "";
  const d = deISO(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}
export function fechaCorta(iso) {
  if (!fechaValida(iso)) return "";
  const d = deISO(iso);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}
export function iniciales(nombre) {
  return String(nombre || "").trim().split(/\s+/).filter(Boolean).map((p) => p[0].toUpperCase() + ".").join(" ");
}
export const nombreArchivo = (s) =>
  String(s || "dictamen").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "dictamen";
