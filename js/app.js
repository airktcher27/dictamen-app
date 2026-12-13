// Dictamen · asistente para dictámenes periciales psicológicos.
// Vistas: Dictámenes (lista y editor por pasos), Perito (tu perfil, soportes, publicaciones y casos) y Normas.
// No deja exportar a Word o PDF hasta cumplir el art. 226 del CGP (y, en penal, la Ley 906).
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { deriveKey, newSalt, encryptJson, decryptJson, ITERATIONS } from "./comun/crypto.js";
import { aRegistros, desdeRegistros, datosIniciales, normalizarDatos, nuevoDictamen, normalizarDictamen, PROCESOS, leyDe, TIPOS_SOPORTE } from "./modelo.js";
import { revisar, publicacionesVigentes, casosVigentes, coincidenciasDesignacion, casoCompleto } from "./validar.js";
import { armarInforme, armarInformeBase, nombreProceso } from "./informe.js";
import { crearDocx, aHTML } from "./docx.js";
import { ART_226_INCISOS, ART_226_NUMERALES, LEY_906, PREPARACION_417, SECCIONES, FUENTE } from "./normas.js";
import {
  VERSION, estado, $, $$, escapar, clonar, nuevoId, lleno, preferencia, guardarPreferencia,
  hoyISO, fechaValida, fechaCorta, fechaLarga, diasEntre, iniciales, nombreArchivo,
} from "./nucleo.js";

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"], letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"], letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"], letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"], letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"], letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
];
// Sobrio viene de la base común (js/apariencia.js); su fuente va dentro de la app, no en Google Fonts.
if (window.Apariencia?.ESTILO_SOBRIO) ESTILOS.push(window.Apariencia.ESTILO_SOBRIO);
const Mv = () => window.Movimiento || null;
function estiloCompartido() {
  try { const e = localStorage.getItem("apps:estilo"); if (ESTILOS.some((x) => x.id === e)) return e; } catch {}
  return "sereno";
}

// ---------- datos y sincronización ----------
const D = () => estado.datos;
let listo = false;
const sync = await crearDocumento({
  app: "dictamen",
  version: VERSION,
  inicial: () => datosIniciales(estiloCompartido()),
  aRegistros,
  desdeRegistros,
  pedirContrasena: ({ isNew }) => pedirContrasena({ isNew }),
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron && !escribiendo()) {
      estado.datos = normalizarDatos(clonar(sync.datos), estiloCompartido());
      aplicarApariencia();
      if (!document.querySelector("dialog[open]")) pintarTodo();
    }
    pintarEstadoSync(e, mensaje);
  },
});

let temporizadorGuardar = null;
let ultimaTecla = 0;
const escribiendo = () => Date.now() - ultimaTecla < 1500;
function guardar() {
  clearTimeout(temporizadorGuardar);
  temporizadorGuardar = null;
  sync.guardar(clonar(D()));
}
function guardarPronto() {
  ultimaTecla = Date.now();
  clearTimeout(temporizadorGuardar);
  temporizadorGuardar = setTimeout(guardar, 600);
}
window.addEventListener("pagehide", () => { if (temporizadorGuardar) guardar(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && temporizadorGuardar) guardar(); });

// ---------- apariencia ----------
const K_TEMA = "dictamen:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
function temaDispositivo() {
  try { const t = localStorage.getItem(K_TEMA); if (TEMAS.includes(t)) return t; } catch {}
  return "auto";
}
function aplicarApariencia() {
  if (!ESTILOS.some((x) => x.id === D().ajustes.estilo)) D().ajustes.estilo = estiloCompartido();
  const estilo = ESTILOS.find((x) => x.id === D().ajustes.estilo);
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  const enlace = $("#fuentes-estilo");
  if (enlace) {
    if (estilo.fuentes) {
      const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
      if (enlace.href !== href) enlace.href = href;
    } else enlace.removeAttribute("href");
  }
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("dictamen:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => D() && aplicarApariencia());

// ---------- navegación ----------
// #dictamenes · #perito · #normas · #d=<id> · #d=<id>/<paso>
const VISTAS = ["dictamenes", "perito", "normas"];
const PASOS = [
  { id: "caso", nombre: "Caso", ico: "📁" },
  { id: "metodo", nombre: "Método", ico: "🧪" },
  { id: "informe", nombre: "Informe", ico: "✍️" },
  { id: "documentos", nombre: "Documentos", ico: "📎" },
  { id: "declaraciones", nombre: "Declaraciones", ico: "🖋️" },
  { id: "penal", nombre: "Ley 906", ico: "⚖️", soloPenal: true },
  { id: "revisar", nombre: "Revisar y exportar", ico: "✅" },
];
let vista = "dictamenes";
let dicId = null;
let paso = "caso";

function leerHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("d=")) {
    const [id, p] = h.slice(2).split("/");
    if (D().dictamenes.some((x) => x.id === id)) {
      vista = "editor"; dicId = id; paso = PASOS.some((x) => x.id === p) ? p : "caso";
      return;
    }
  }
  vista = VISTAS.includes(h) ? h : "dictamenes";
  dicId = null;
}
function ir(hash) {
  if (temporizadorGuardar) guardar();
  if (location.hash !== `#${hash}`) location.hash = hash;
  else { leerHash(); pintarTodo(); }
}
// Orden para saber si un cambio de vista va hacia adelante o hacia atrás (efecto 4).
function posicionVista() {
  if (vista === "editor") return 10 + Math.max(0, PASOS.findIndex((p) => p.id === paso));
  return VISTAS.indexOf(vista);
}
window.addEventListener("hashchange", () => {
  if (temporizadorGuardar) guardar();
  const antes = posicionVista();
  const cambiar = () => { leerHash(); pintarTodo(); scrollTo({ top: 0 }); };
  const mv = Mv();
  if (!mv) { cambiar(); return; }
  // Se calcula la dirección leyendo el hash nuevo sin pintar todavía.
  const [vistaAntes, dicAntes, pasoAntes] = [vista, dicId, paso];
  leerHash();
  const despues = posicionVista();
  [vista, dicId, paso] = [vistaAntes, dicAntes, pasoAntes];
  mv.transicion(cambiar, despues < antes ? { direccion: "atras" } : undefined);
});
$("#pestanas").addEventListener("click", (e) => { const b = e.target.closest("[data-vista]"); if (b) ir(b.dataset.vista); });

const dicActual = () => D().dictamenes.find((x) => x.id === dicId) || null;
const pasosDe = (dic) => PASOS.filter((p) => !p.soloPenal || leyDe(dic) === "906");

let primeraPintura = true; // la entrada escalonada (efecto 1) solo al abrir la app
function pintarTodo() {
  document.body.dataset.vista = vista;
  for (const b of $$("#pestanas [data-vista]")) b.setAttribute("aria-current", String(b.dataset.vista === vista || (vista === "editor" && b.dataset.vista === "dictamenes")));
  const v = $("#vista");
  if (vista === "editor" && dicActual()) v.innerHTML = vistaEditor();
  else if (vista === "perito") v.innerHTML = vistaPerito();
  else if (vista === "normas") v.innerHTML = vistaNormas();
  else v.innerHTML = vistaLista();
  ajustarAreas();
  primeraPintura = false;
}

// ---------- rutas de datos: "dic.secciones.objeto", "perito.nombre", "datos.ajustes.discreto" ----------
function raizDe(nombre) {
  if (nombre === "dic") return dicActual();
  if (nombre === "perito") return D().perito;
  return D();
}
function leer(ruta) {
  const [r, ...resto] = ruta.split(".");
  return resto.reduce((o, k) => (o == null ? undefined : o[k]), raizDe(r));
}
function escribir(ruta, valor) {
  const [r, ...resto] = ruta.split(".");
  let o = raizDe(r);
  for (const k of resto.slice(0, -1)) { if (o[k] == null || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
  o[resto.at(-1)] = valor;
}

// ---------- piezas de formulario ----------
const val = (ruta) => escapar(leer(ruta) ?? "");
function campo(ruta, etiqueta, { tipo = "text", ayuda = "", filas = 0, ph = "", repintar = false, clase = "", lista = "" } = {}) {
  const attrs = `data-ruta="${ruta}"${repintar ? " data-repintar" : ""}${ph ? ` placeholder="${escapar(ph)}"` : ""}`;
  const control = filas
    ? `<textarea ${attrs} rows="${filas}" class="crece">${val(ruta)}</textarea>`
    : `<input type="${tipo}" ${attrs} value="${val(ruta)}"${tipo === "text" ? ' autocomplete="off"' : ""}${lista ? ` list="${lista}"` : ""}>`;
  return `<label class="campo ${clase}"><span>${etiqueta}</span>${control}${ayuda ? `<div class="ayuda">${ayuda}</div>` : ""}</label>`;
}
function selector(ruta, etiqueta, opciones, { repintar = true } = {}) {
  const v = leer(ruta);
  return `<label class="campo"><span>${etiqueta}</span><select data-ruta="${ruta}"${repintar ? " data-repintar" : ""}>${opciones.map((o) => `<option value="${escapar(o.v)}"${o.v === v ? " selected" : ""}>${escapar(o.t)}</option>`).join("")}</select></label>`;
}
function casilla(ruta, etiqueta, { repintar = true } = {}) {
  return `<label class="casilla"><input type="checkbox" data-ruta="${ruta}"${leer(ruta) ? " checked" : ""}${repintar ? " data-repintar" : ""}> <span>${etiqueta}</span></label>`;
}
function opcionesRadio(ruta, opciones) {
  const v = leer(ruta);
  return `<div class="radios" role="radiogroup">${opciones.map((o) => `<label class="radio${o.v === v ? " marcado" : ""}"><input type="radio" name="${ruta}" value="${o.v}" data-ruta="${ruta}" data-repintar${o.v === v ? " checked" : ""}> ${escapar(o.t)}</label>`).join("")}</div>`;
}
// Lista editable de objetos: cada fila es una tarjeta con sus campos.
function lista(ruta, campos, { agregar = "+ Agregar", vacio = "", resumen = null } = {}) {
  const items = leer(ruta) || [];
  const filas = items.map((it, i) => `<div class="fila-lista mv-aparece">
      <div class="fila-campos-lista">${campos.map((c) => {
        const v = it[c.c] ?? "";
        const attrs = `data-lista="${ruta}" data-i="${i}" data-c="${c.c}"`;
        if (c.tipo === "check") return `<label class="casilla"><input type="checkbox" ${attrs}${v ? " checked" : ""}> <span>${c.t}</span></label>`;
        if (c.tipo === "select") return `<label class="campo"><span>${c.t}</span><select ${attrs}>${c.opciones.map((o) => `<option value="${o.v}"${o.v === v ? " selected" : ""}>${escapar(o.t)}</option>`).join("")}</select></label>`;
        if (c.tipo === "area") return `<label class="campo ancho"><span>${c.t}</span><textarea ${attrs} rows="${c.filas || 2}" class="crece"${c.ph ? ` placeholder="${escapar(c.ph)}"` : ""}>${escapar(v)}</textarea></label>`;
        return `<label class="campo${c.ancho ? " ancho" : ""}"><span>${c.t}</span><input type="${c.tipo || "text"}" ${attrs} value="${escapar(v)}" autocomplete="off"${c.ph ? ` placeholder="${escapar(c.ph)}"` : ""}></label>`;
      }).join("")}</div>
      ${resumen ? `<div class="fila-resumen">${resumen(it)}</div>` : ""}
      <button type="button" class="quitar mv-presiona" data-quitar="${ruta}" data-i="${i}" title="Quitar" aria-label="Quitar">×</button>
    </div>`).join("");
  return `<div class="lista-editable">${filas || (vacio ? `<p class="vacio">${vacio}</p>` : "")}
    <button type="button" class="boton mv-presiona" data-agregar="${ruta}">${agregar}</button></div>`;
}
const bloque = (titulo, contenido, { id = "", ayuda = "", norma = "" } = {}) =>
  `<section class="tarjeta bloque mv-aparece"${id ? ` id="${id}"` : ""}><h2>${titulo}${norma ? ` <span class="pildora norma">${norma}</span>` : ""}</h2>${ayuda ? `<p class="ayuda">${ayuda}</p>` : ""}${contenido}</section>`;

// ---------- lista de dictámenes ----------
const ESTADOS_DIC = [{ v: "borrador", t: "En elaboración" }, { v: "entregado", t: "Entregado" }, { v: "archivado", t: "Archivado" }];
function nombreDic(dic) {
  if (lleno(dic.titulo)) return dic.titulo;
  if (lleno(dic.radicado)) return `Radicado ${dic.radicado}`;
  return "Dictamen sin título";
}
function vistaLista() {
  const discreto = D().ajustes.discreto;
  const dics = [...D().dictamenes].sort((a, b) => (a.estado === "archivado") - (b.estado === "archivado") || String(b.fecha).localeCompare(String(a.fecha)));
  const entra = (i) => (primeraPintura ? ` mv-entra" style="--i:${i}` : "");
  const tarjetas = dics.map((dic, i) => {
    const r = revisar(D(), dic);
    const bloq = r.requisitos.filter((x) => x.bloquea);
    const ok = bloq.filter((x) => x.ok).length;
    const evaluado = dic.evaluado?.nombre ? (discreto || dic.seudonimo ? iniciales(dic.evaluado.nombre) : dic.evaluado.nombre) : "";
    const entrega = fechaValida(dic.entrega) && dic.estado === "borrador" ? diasEntre(hoyISO(), dic.entrega) : null;
    return `<a class="tarjeta dic-tarjeta mv-vivo${dic.estado === "archivado" ? " archivado" : ""}${entra(i + 1)}" href="#d=${dic.id}">
      <div class="dic-cabeza"><span class="dic-titulo">${escapar(nombreDic(dic))}</span>
        <span class="pildora">${escapar(nombreProceso(dic))}</span>
        ${dic.estado !== "borrador" ? `<span class="pildora">${escapar(ESTADOS_DIC.find((x) => x.v === dic.estado)?.t || "")}</span>` : r.listo ? `<span class="pildora listo">Listo para exportar</span>` : ""}</div>
      <div class="dic-meta">${[evaluado && `Evaluado: ${escapar(evaluado)}`, lleno(dic.despacho) && escapar(dic.despacho), fechaCorta(dic.fecha)].filter(Boolean).join(" · ")}</div>
      <div class="progreso" aria-label="${ok} de ${bloq.length} requisitos"><i style="width:${bloq.length ? Math.round((ok / bloq.length) * 100) : 0}%"></i></div>
      <div class="dic-pie"><span>${ok} de ${bloq.length} requisitos</span>${entrega !== null ? `<span class="${entrega < 0 ? "alerta" : entrega <= 3 ? "cuidado" : ""}">${entrega < 0 ? `Entrega vencida hace ${-entrega} día${entrega === -1 ? "" : "s"}` : entrega === 0 ? "Se entrega hoy" : `Entrega en ${entrega} día${entrega === 1 ? "" : "s"}`}</span>` : ""}</div>
    </a>`;
  }).join("");
  const peritoVacio = !lleno(D().perito.nombre);
  return `<div class="vista-cabeza${entra(0)}"><h1>Dictámenes</h1><button class="boton mv-presiona primario" data-accion="nuevo">+ Nuevo dictamen</button></div>
    <p class="sub-vista">Una plantilla guiada que no deja exportar hasta cumplir el artículo 226 del Código General del Proceso${D().dictamenes.some((x) => leyDe(x) === "906") ? " y, en penal, la Ley 906" : ""}.</p>
    ${peritoVacio ? `<div class="aviso"><p>Empieza por tu perfil de perito: tus datos, soportes, publicaciones y casos se usan en todos los dictámenes.</p><button class="boton mv-presiona" data-vista-ir="perito">Ir a Perito</button></div>` : ""}
    ${tarjetas ? `<div class="dic-lista">${tarjetas}</div>` : `<div class="tarjeta vacio-grande${entra(1)}"><p>Aún no tienes dictámenes.</p><p class="ayuda">Cada dictamen tiene pasos: caso, método, informe, documentos y declaraciones. Al final revisas y exportas a Word o PDF.</p><button class="boton mv-presiona primario" data-accion="nuevo">Crear el primero</button></div>`}`;
}

// ---------- editor ----------
function estadoPasos(dic, r) {
  const porPaso = {};
  for (const req of r.requisitos) {
    if (!req.bloquea || req.ok) continue;
    porPaso[req.ir] = (porPaso[req.ir] || 0) + 1;
  }
  return porPaso;
}
function vistaEditor() {
  const dic = dicActual();
  const r = revisar(D(), dic);
  const pendientes = estadoPasos(dic, r);
  const pasos = pasosDe(dic);
  if (!pasos.some((p) => p.id === paso)) paso = "caso";
  const nav = pasos.map((p) => {
    const n = p.id === "revisar" ? r.requisitos.filter((x) => x.bloquea && !x.ok).length : pendientes[p.id] || 0;
    return `<button type="button" class="paso mv-presiona${p.id === paso ? " actual" : ""}" data-paso="${p.id}"><span class="ico">${p.ico}</span><span class="paso-nombre">${p.nombre}</span>
      <span class="paso-estado ${n ? "falta" : "ok"}" data-estado-paso="${p.id}">${n ? n : "✓"}</span></button>`;
  }).join("");
  const faltaPerito = pendientes.perito || 0;
  return `<div class="editor-cabeza">
      <a class="boton mv-presiona fantasma" href="#dictamenes">← Dictámenes</a>
      <h1 class="editor-titulo">${escapar(nombreDic(dic))}</h1>
      <button class="boton mv-presiona" data-accion="vista-previa">Vista previa</button>
    </div>
    <div class="editor">
      <nav class="editor-nav" aria-label="Pasos">${nav}
        <a class="paso${faltaPerito ? "" : " sutil-paso"}" href="#perito"><span class="ico">🪪</span><span class="paso-nombre">Tu perfil de perito</span><span class="paso-estado ${faltaPerito ? "falta" : "ok"}" data-estado-paso="perito">${faltaPerito || "✓"}</span></a>
      </nav>
      <div class="editor-cuerpo" id="cuerpo-paso">${cuerpoPaso(dic, r)}</div>
    </div>
    <div class="barra-requisitos" id="barra-requisitos">${barraRequisitos(r)}</div>`;
}
// Check que se dibuja (efecto 12) cuando el dictamen ya cumple los requisitos.
// Se dibuja solo al pasar de «faltan» a «cumple» (o al abrir un dictamen que ya cumple), no con cada repintado.
const checkSvg = (animar) => `<svg class="check-req" viewBox="0 0 24 24" aria-hidden="true"><path${animar ? ` class="mv-trazo" pathLength="1"` : ""} d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
let ultimaBarra = { dic: null, listo: false };
function barraRequisitos(r) {
  const faltan = r.requisitos.filter((x) => x.bloquea && !x.ok).length;
  const animar = !(ultimaBarra.dic === dicId && ultimaBarra.listo);
  ultimaBarra = { dic: dicId, listo: !faltan };
  return faltan
    ? `<span class="punto-req falta"></span><span>Faltan <b>${faltan}</b> requisito${faltan === 1 ? "" : "s"} para exportar</span><button class="boton mv-presiona boton-chico" data-paso="revisar">Ver</button>`
    : `${checkSvg(animar)}<span>Cumple los requisitos. Ya puedes exportar.</span><button class="boton mv-presiona boton-chico primario" data-paso="revisar">Exportar</button>`;
}
// Refresca contadores sin volver a pintar el formulario (para no perder el foco mientras escribes).
function refrescarEstado() {
  if (vista !== "editor" || !dicActual()) return;
  const dic = dicActual();
  const r = revisar(D(), dic);
  const pendientes = estadoPasos(dic, r);
  for (const el of $$("[data-estado-paso]")) {
    const id = el.dataset.estadoPaso;
    const n = id === "revisar" ? r.requisitos.filter((x) => x.bloquea && !x.ok).length : pendientes[id] || 0;
    el.textContent = n || "✓";
    el.className = `paso-estado ${n ? "falta" : "ok"}`;
  }
  const barra = $("#barra-requisitos");
  // Solo se repinta si cambió, para que el check no se vuelva a dibujar con cada tecla.
  const html = barraRequisitos(r);
  if (barra && barra.dataset.html !== html) { barra.innerHTML = html; barra.dataset.html = html; }
  const t = $(".editor-titulo");
  if (t) t.textContent = nombreDic(dic);
}

function cuerpoPaso(dic, r) {
  switch (paso) {
    case "metodo": return pasoMetodo(dic);
    case "informe": return pasoInforme(dic, r);
    case "documentos": return pasoDocumentos(dic);
    case "declaraciones": return pasoDeclaraciones(dic, r);
    case "penal": return pasoPenal(dic);
    case "revisar": return pasoRevisar(dic, r);
    default: return pasoCaso(dic);
  }
}
const siguiente = (dic) => {
  const pasos = pasosDe(dic);
  const i = pasos.findIndex((p) => p.id === paso);
  const s = pasos[i + 1];
  return s ? `<div class="pie-paso"><button class="boton mv-presiona primario" data-paso="${s.id}">Siguiente: ${s.nombre} →</button></div>` : "";
};
const ayudaSeccion = (id) => SECCIONES.find((x) => x.id === id)?.ayuda || "";
const tituloSeccion = (id) => SECCIONES.find((x) => x.id === id)?.titulo || id;

function pasoCaso(dic) {
  return bloque("Datos del proceso", `
      ${campo("dic.titulo", "Nombre corto para reconocerlo", { ph: "Ej.: Custodia, familia López" })}
      <div class="fila-campos">
        ${selector("dic.proceso", "Tipo de proceso", PROCESOS.map((p) => ({ v: p.id, t: p.nombre })))}
        ${selector("dic.estado", "Estado", ESTADOS_DIC, { repintar: false })}
      </div>
      <div class="fila-campos">${campo("dic.despacho", "Juzgado o despacho")}${campo("dic.radicado", "Radicado")}</div>
      <div class="fila-campos">${campo("dic.partes", "Partes", { ph: "Demandante contra demandado" })}${campo("dic.apoderados", "Apoderados de las partes")}</div>
      <div class="fila-campos">${campo("dic.solicitante", "Parte que solicita o aporta el dictamen")}${campo("dic.apoderadoSolicitante", "Su apoderado")}</div>
      <div class="fila-campos">${campo("dic.ciudad", "Ciudad", { ph: D().perito.ciudad || "" })}${campo("dic.fecha", "Fecha del dictamen", { tipo: "date", ayuda: "Cuenta los 10 años de publicaciones y los 4 de casos." })}</div>
      <div class="fila-campos">${campo("dic.entrega", "Fecha límite de entrega", { tipo: "date" })}<div></div></div>`)
    + bloque("Persona evaluada", `
      <div class="fila-campos">${campo("dic.evaluado.nombre", "Nombre")}${campo("dic.evaluado.documento", "Documento")}</div>
      <div class="fila-campos">${campo("dic.evaluado.edad", "Edad")}${campo("dic.evaluado.escolaridad", "Escolaridad")}</div>
      <div class="fila-campos">${campo("dic.evaluado.ocupacion", "Ocupación")}${campo("dic.evaluado.otros", "Otros datos", { ph: "Estado civil, lugar de residencia…" })}</div>
      ${casilla("dic.seudonimo", "En el documento exportado, usar solo iniciales y omitir el documento de identidad (útil con menores de edad)", { repintar: false })}`)
    + bloque("Quién elabora el dictamen", `
      <p class="info-sync">Lo rinde: <b>${escapar(D().perito.nombre || "falta tu nombre en Perito")}</b>. Si alguien más participó (practicante, coevaluador, supervisor), agrégalo con su profesión.</p>
      ${casilla("dic.soloYo", "Lo elaboré solo: nadie más participó")}
      ${dic.soloYo ? "" : lista("dic.participantes", [{ c: "nombre", t: "Nombre" }, { c: "profesion", t: "Profesión" }, { c: "rol", t: "Qué hizo", ph: "Aplicó pruebas, calificó…" }], { agregar: "+ Participante" })}`, { norma: "226 num. 1 y 3" })
    + bloque(tituloSeccion("objeto"), `
      ${campo("dic.secciones.objeto", "Objeto", { filas: 4, ayuda: ayudaSeccion("objeto") })}
      <h3 class="subtitulo">Preguntas del solicitante o del despacho</h3>
      ${lista("dic.preguntas", [{ c: "texto", t: "Pregunta", tipo: "area" }], { agregar: "+ Pregunta", vacio: "Copia las preguntas tal como vienen en el auto o la solicitud. Cada una tendrá su respuesta en Conclusiones." })}`, { norma: "226 inc. 1" })
    + siguiente(dic);
}

function pasoMetodo(dic) {
  return bloque(tituloSeccion("encuadre"), `
      ${casilla("dic.consentimiento.obtenido", "Obtuve el consentimiento informado")}
      ${dic.consentimiento.obtenido ? `<div class="fila-campos">${campo("dic.consentimiento.fecha", "Fecha", { tipo: "date" })}${campo("dic.consentimiento.forma", "Forma", { ph: "por escrito, firmado por la madre…" })}</div>` : ""}
      ${campo("dic.secciones.encuadre", "Encuadre", { filas: 3, ayuda: ayudaSeccion("encuadre") })}`)
    + bloque(tituloSeccion("metodologia"), campo("dic.secciones.metodologia", "Procedimiento", { filas: 5, ayuda: ayudaSeccion("metodologia") }), { norma: "226 inc. 5" })
    + bloque("Entrevistas y sesiones", lista("dic.entrevistas", [
      { c: "fecha", t: "Fecha", tipo: "date" }, { c: "persona", t: "Con quién", ph: "Evaluado, madre, docente…" },
      { c: "modalidad", t: "Modalidad y lugar", ph: "Presencial, consultorio" }, { c: "duracion", t: "Duración", ph: "60 min" },
    ], { agregar: "+ Entrevista o sesión" }))
    + bloque("Instrumentos", lista("dic.instrumentos", [
      { c: "nombre", t: "Instrumento", ph: "MMPI-2-RF" }, { c: "autor", t: "Autor o versión" },
      { c: "adaptacion", t: "Adaptación o baremo", ph: "Baremo colombiano, año" }, { c: "fecha", t: "Fecha de aplicación", tipo: "date" },
      { c: "proposito", t: "Para qué lo usaste", tipo: "area", ph: "Qué evalúa y por qué responde a las preguntas" },
    ], { agregar: "+ Instrumento", vacio: "Cada instrumento necesita su propósito: el art. 226 pide explicar los exámenes y métodos." }), { norma: "226 inc. 5" })
    + siguiente(dic);
}

function pasoInforme(dic, r) {
  const preguntas = dic.preguntas.filter((q) => lleno(q.texto));
  const terminos = r.avisos.find((a) => a.id === "derecho");
  return (terminos ? `<div class="aviso">${escapar(terminos.texto)} El perito aporta conocimiento psicológico; la calificación jurídica le corresponde al juez.</div>` : "")
    + ["antecedentes", "examen", "resultados", "analisis"].map((id) => bloque(tituloSeccion(id), campo(`dic.secciones.${id}`, tituloSeccion(id), { filas: 6, ayuda: ayudaSeccion(id) }), { norma: id === "analisis" || id === "resultados" ? "226 inc. 5" : "" })).join("")
    + bloque("Conclusiones", `
      ${preguntas.length ? preguntas.map((q, i) => `<label class="campo"><span><b>Pregunta ${i + 1}.</b> ${escapar(q.texto)}</span><textarea data-ruta="dic.respuestas.${q.id}" rows="4" class="crece">${escapar(dic.respuestas[q.id] || "")}</textarea></label>`).join("")
        : `<p class="vacio">Agrega las preguntas en el paso Caso para responderlas aquí una por una.</p>`}
      ${campo("dic.conclusiones", preguntas.length ? "Conclusión general (opcional)" : "Conclusiones", { filas: 4 })}`, { norma: "226 inc. 5" })
    + bloque(tituloSeccion("limitaciones"), campo("dic.secciones.limitaciones", "Limitaciones", { filas: 3, ayuda: ayudaSeccion("limitaciones") }))
    + bloque(tituloSeccion("recomendaciones"), campo("dic.secciones.recomendaciones", "Recomendaciones", { filas: 3, ayuda: ayudaSeccion("recomendaciones") }))
    + siguiente(dic);
}

function pasoDocumentos(dic) {
  return bloque("Documentos e información utilizados", `
      <p class="ayuda">Todo lo que leíste o usaste: expediente, historia clínica, informes escolares, dictámenes previos, grabaciones. El art. 226 pide relacionarlos y adjuntarlos.</p>
      ${lista("dic.documentos", [
        { c: "nombre", t: "Documento", ph: "Expediente digital, folios 1 a 120" }, { c: "origen", t: "De dónde salió", ph: "Aportado por el despacho" },
        { c: "descripcion", t: "Qué contiene o para qué lo usaste", tipo: "area" },
        { c: "adjunto", t: "Se adjunta al dictamen", tipo: "check" }, { c: "nota", t: "Si no se adjunta, por qué", ph: "Ya obra en el expediente" },
      ], { agregar: "+ Documento" })}`, { norma: "226 inc. 4 y num. 10" })
    + siguiente(dic);
}

function pasoDeclaraciones(dic, r) {
  const fecha = fechaValida(dic.fecha) ? dic.fecha : hoyISO();
  const casos = casosVigentes(D(), fecha, dic.id);
  const coinc = coincidenciasDesignacion(D(), dic);
  return bloque("Casos de los últimos 4 años", `
      <p class="info-sync">${casos.length ? `Tienes ${casos.length} caso${casos.length === 1 ? "" : "s"} desde el ${fechaCorta(fechaRestada(fecha))} en tu perfil de perito; salen en la tabla del numeral 5.${casos.some((c) => !casoCompleto(c)) ? " <b>Alguno está incompleto.</b>" : ""}` : "No hay casos de los últimos 4 años en tu perfil."} <a href="#perito" class="enlace">Editar casos</a></p>
      ${casos.length ? "" : casilla("dic.decl.sinCasos", "Declaro que en los últimos 4 años no he actuado como perito")}`, { norma: "226 num. 5" })
    + bloque("Designaciones anteriores por la misma parte o apoderado", `
      ${coinc.length ? `<div class="aviso"><p>Estos casos de tu perfil parecen de la misma parte o apoderado: ${coinc.map((c) => escapar([c.despacho, c.radicado].filter(lleno).join(" "))).join("; ")}.</p></div>` : ""}
      ${opcionesRadio("dic.decl.designaciones", [{ v: "no", t: "No me han designado antes" }, { v: "si", t: "Sí me han designado" }])}
      ${dic.decl.designaciones === "si" ? campo("dic.decl.designacionesDetalle", "En qué procesos y cuál fue el objeto del dictamen", { filas: 3 }) : ""}`, { norma: "226 num. 6" })
    + bloque("Causales del artículo 50 del CGP", `
      ${opcionesRadio("dic.decl.art50", [{ v: "no", t: "No estoy incurso" }, { v: "si", t: "Sí, en alguna" }])}
      ${dic.decl.art50 === "si" ? campo("dic.decl.art50Detalle", "Cuál causal y por qué", { filas: 2 }) : ""}
      <p class="ayuda">El art. 50 trata la exclusión de la lista de auxiliares de la justicia. Revísalo en el código antes de responder.</p>`, { norma: "226 num. 7" })
    + bloque("Métodos frente a peritajes anteriores sobre la misma materia", `
      ${opcionesRadio("dic.decl.metodosAnteriores", [{ v: "iguales", t: "Son los mismos" }, { v: "diferentes", t: "Son diferentes" }, { v: "primero", t: "Es mi primer peritaje en esta materia" }])}
      ${dic.decl.metodosAnteriores === "diferentes" ? campo("dic.decl.metodosAnterioresJust", "Justificación de la variación", { filas: 3 }) : ""}`, { norma: "226 num. 8" })
    + bloque("Métodos frente a tu ejercicio profesional regular", `
      ${opcionesRadio("dic.decl.metodosRegulares", [{ v: "iguales", t: "Son los mismos" }, { v: "diferentes", t: "Son diferentes" }])}
      ${dic.decl.metodosRegulares === "diferentes" ? campo("dic.decl.metodosRegularesJust", "Justificación de la variación", { filas: 3 }) : ""}`, { norma: "226 num. 9" })
    + bloque("Juramento e imparcialidad", `
      ${casilla("dic.decl.juramento", "Bajo juramento, que se entiende prestado con mi firma, mi opinión es independiente y corresponde a mi real convicción profesional")}
      ${casilla("dic.decl.honorarios", "Actué con imparcialidad y mis honorarios no dependen del resultado del proceso (art. 235 del CGP)")}
      <p class="ayuda">Marcar estas casillas solo agrega el texto al documento. La declaración la haces tú al firmarlo.</p>`, { norma: "226 inc. 4" })
    + siguiente(dic);
}
const fechaRestada = (fecha) => { const d = new Date(fecha + "T12:00"); d.setFullYear(d.getFullYear() - 4); return hoyISO(d); };

function pasoPenal(dic) {
  const p = dic.penal;
  const dias = fechaValida(p.audiencia) && fechaValida(p.descubrimiento) ? diasEntre(p.descubrimiento, p.audiencia) : null;
  return bloque("Informe base de la opinión pericial", `
      <details class="norma-texto"><summary>Ley 906, art. 415</summary><p>${escapar(LEY_906[415])}</p></details>
      ${campo("dic.penal.baseOpinion", "Informe resumido: base de la opinión pedida por la parte", { filas: 6, ayuda: "Qué se te preguntó, con qué métodos lo evaluaste y en qué se basa tu opinión. Se exporta como documento aparte." })}
      <div class="fila-campos">${campo("dic.penal.descubrimiento", "Fecha en que se pone en conocimiento de las partes", { tipo: "date", repintar: true })}${campo("dic.penal.audiencia", "Fecha de la audiencia", { tipo: "date", repintar: true })}</div>
      ${dias !== null ? `<p class="${dias < 5 ? "texto-alerta" : "info-sync"}">${dias < 5 ? `Solo hay ${dias} día${dias === 1 ? "" : "s"} de anticipación: el art. 415 pide al menos 5.` : `${dias} días de anticipación. Cumple los 5 del art. 415.`}</p>` : ""}`, { norma: "Ley 906, art. 415" })
    + bloque("Certificación de idoneidad", `
      <details class="norma-texto"><summary>Ley 906, arts. 408 y 413</summary><p>${escapar(LEY_906[408])}</p><p>${escapar(LEY_906[413])}</p></details>
      ${casilla("dic.penal.certificacion", "Acompaño certificación que acredita mi idoneidad")}`, { norma: "Ley 906, art. 413" })
    + bloque("Preparación del interrogatorio", `
      <details class="norma-texto"><summary>Ley 906, arts. 417 y 420</summary><p>${escapar(LEY_906[417])}</p><p>${escapar(LEY_906[420])}</p></details>
      <p class="ayuda">No va en el informe: son tus notas para responder en juicio. No bloquea la exportación.</p>
      ${PREPARACION_417.map((x, i) => campo(`dic.penal.prep.${x.id}`, `${i + 1}. ${x.texto}`, { filas: 2 })).join("")}`, { norma: "Ley 906, art. 417" })
    + bloque("Art. 226 del CGP en penal", casilla("dic.tambien226", "Exigir también los requisitos del art. 226 del CGP como estándar de calidad (recomendado)"))
    + siguiente(dic);
}

const NOMBRE_IR = { caso: "Caso", metodo: "Método", informe: "Informe", documentos: "Documentos", declaraciones: "Declaraciones", penal: "Ley 906", perito: "Perito" };
function textoNorma(req) {
  const m = req.id.match(/^n(\d+)$/);
  if (m) return ART_226_NUMERALES[Number(m[1]) - 1];
  const inc = req.id.match(/^inc(\d)/);
  if (inc) return ART_226_INCISOS[Number(inc[1]) - 1];
  return LEY_906[req.id] || "";
}
function pasoRevisar(dic, r) {
  const grupos = [["226", "Artículo 226 del Código General del Proceso"], ["906", "Ley 906 de 2004 (penal)"]];
  const listaReq = grupos.map(([g, titulo]) => {
    const reqs = r.requisitos.filter((x) => x.grupo === g);
    if (!reqs.length) return "";
    const ok = reqs.filter((x) => x.ok).length;
    return `<section class="tarjeta bloque"><h2>${titulo} <span class="pildora${ok === reqs.length ? " listo" : ""}">${ok} de ${reqs.length}</span></h2>
      <ul class="requisitos">${reqs.map((x) => `<li class="mv-aparece ${x.ok ? "ok" : x.bloquea ? "falta" : "opcional"}">
        <span class="marca-req" aria-hidden="true">${x.ok ? "✓" : x.bloquea ? "!" : "·"}</span>
        <div class="req-cuerpo"><div class="req-titulo">${escapar(x.titulo)} <span class="sutil">· ${escapar(x.norma)}</span></div>
          ${x.ok ? "" : `<div class="req-falta">${escapar(x.falta)}${x.bloquea ? "" : " (no bloquea)"}</div>`}
          ${textoNorma(x) ? `<details class="norma-texto"><summary>Texto de la norma</summary><p>${escapar(textoNorma(x))}</p></details>` : ""}</div>
        ${x.ok ? "" : `<button class="boton mv-presiona boton-chico" data-ir="${x.ir}">${NOMBRE_IR[x.ir] || "Ir"}</button>`}</li>`).join("")}</ul></section>`;
  }).join("");
  const avisos = r.avisos.length ? `<section class="tarjeta bloque"><h2>Para revisar <span class="sutil">(no bloquean)</span></h2><ul class="requisitos">${r.avisos.map((a) => `<li class="opcional"><span class="marca-req">·</span><div class="req-cuerpo">${escapar(a.texto)}</div><button class="boton mv-presiona boton-chico" data-ir="${a.ir}">${NOMBRE_IR[a.ir] || "Ir"}</button></li>`).join("")}</ul></section>` : "";
  const penal = r.ley === "906";
  const faltan = r.requisitos.filter((x) => x.bloquea && !x.ok).length;
  const exportar = `<section class="tarjeta bloque exportar${r.listo ? " listo" : ""}"><h2>Exportar</h2>
      ${r.listo ? `<p class="info-sync">Cumple todos los requisitos. El archivo sale sin cifrar: guárdalo en un lugar seguro y fírmalo antes de radicarlo.</p>`
        : `<p class="texto-alerta">Faltan ${faltan} requisito${faltan === 1 ? "" : "s"}. La exportación se habilita cuando estén todos.</p>`}
      <div class="botones-fila">
        <button class="boton mv-presiona primario" data-accion="word"${r.listo ? "" : " disabled"}>Descargar Word (.docx)</button>
        <button class="boton mv-presiona" data-accion="pdf"${r.listo ? "" : " disabled"}>Guardar como PDF</button>
        <button class="boton mv-presiona fantasma" data-accion="vista-previa">Vista previa</button>
      </div>
      ${penal ? `<h3 class="subtitulo">Informe base (art. 415)</h3><div class="botones-fila">
        <button class="boton mv-presiona" data-accion="base-word"${r.listo ? "" : " disabled"}>Informe base en Word</button>
        <button class="boton mv-presiona" data-accion="base-pdf"${r.listo ? "" : " disabled"}>Informe base en PDF</button></div>` : ""}
      <h3 class="subtitulo">Después de entregarlo</h3>
      <div class="botones-fila">
        <button class="boton mv-presiona" data-accion="a-casos">${D().casos.some((c) => c.id === dic.id) ? "Actualizar en mis casos" : "Agregar a mis casos"}</button>
        <button class="boton mv-presiona" data-accion="duplicar">Duplicar como plantilla</button>
        <button class="boton mv-presiona peligro" data-accion="borrar">Borrar dictamen</button>
      </div>
      <p class="ayuda">«Agregar a mis casos» lo suma a tu lista del numeral 5 para los próximos dictámenes.</p></section>`;
  return exportar + listaReq + avisos;
}

// ---------- perito ----------
function vistaPerito() {
  const hoy = hoyISO();
  const pubs = publicacionesVigentes(D(), hoy).length;
  const casos = casosVigentes(D(), hoy).length;
  return `<div class="vista-cabeza"><h1>Perito</h1></div>
    <p class="sub-vista">Tus datos van en todos los dictámenes (art. 226, numerales 1 a 5). Se guardan cifrados como el resto.</p>`
    + bloque("Identificación y localización", `
      <div class="fila-campos">${campo("perito.nombre", "Nombre completo")}${campo("perito.documento", "Número de identificación", { ph: "C.C. …" })}</div>
      <div class="fila-campos">${campo("perito.direccion", "Dirección")}${campo("perito.ciudad", "Ciudad")}</div>
      <div class="fila-campos">${campo("perito.telefono", "Teléfono", { tipo: "tel" })}${campo("perito.correo", "Correo", { tipo: "email" })}</div>`, { norma: "226 num. 1 y 2" })
    + bloque("Profesión y experiencia", `
      <div class="fila-campos">${campo("perito.profesion", "Profesión")}${campo("perito.tarjeta", "Tarjeta profesional")}</div>
      ${campo("perito.especialidad", "Posgrado o especialidad", { ph: "Especialización en psicología jurídica…" })}
      ${campo("perito.formacion", "Formación (párrafo para el dictamen)", { filas: 3 })}
      ${campo("perito.experiencia", "Experiencia (párrafo para el dictamen)", { filas: 3 })}
      ${campo("perito.metodosHabituales", "Métodos que usas en tu ejercicio regular (opcional)", { filas: 2, ayuda: "Ayuda a sustentar el numeral 9." })}`, { norma: "226 num. 3" })
    + bloque("Soportes que se anexan", `
      <p class="ayuda">El numeral 3 pide anexar los documentos que te habilitan: tarjeta profesional, títulos y certificados de experiencia. En penal, el art. 413 pide la certificación de idoneidad.</p>
      ${lista("datos.soportes", [
        { c: "tipo", t: "Tipo", tipo: "select", opciones: TIPOS_SOPORTE.map((t) => ({ v: t.id, t: t.nombre })) },
        { c: "nombre", t: "Documento", ph: "Diploma de pregrado, Universidad Nacional" }, { c: "detalle", t: "Detalle", ph: "Año, número" },
      ], { agregar: "+ Soporte" })}`, { norma: "226 num. 3" })
    + bloque("Publicaciones", `
      <p class="info-sync">${pubs} de los últimos 10 años. Las más viejas se guardan pero no salen en el dictamen.</p>
      ${lista("datos.publicaciones", [{ c: "anio", t: "Año", tipo: "number" }, { c: "referencia", t: "Referencia (APA)", tipo: "area" }], { agregar: "+ Publicación" })}
      ${casilla("perito.sinPublicaciones", "No tengo publicaciones relacionadas con la materia en los últimos 10 años")}`, { norma: "226 num. 4" })
    + bloque("Casos como perito", `
      <p class="info-sync">${casos} de los últimos 4 años (salen en el numeral 5). Cada uno necesita despacho, partes, apoderados y materia.</p>
      ${lista("datos.casos", [
        { c: "fecha", t: "Fecha del dictamen", tipo: "date" }, { c: "despacho", t: "Juzgado o despacho" }, { c: "radicado", t: "Radicado" },
        { c: "partes", t: "Partes" }, { c: "apoderados", t: "Apoderados" }, { c: "materia", t: "Materia" },
        { c: "designadoPor", t: "Quién te designó o aportó", ph: "Parte o apoderado (para el numeral 6)" },
      ], { agregar: "+ Caso", resumen: (c) => (fechaValida(c.fecha) && !casoCompleto(c) && c.fecha >= fechaRestada(hoy) ? `<span class="texto-alerta">Incompleto: el numeral 5 lo exige completo.</span>` : "") })}`, { norma: "226 num. 5" });
}

// ---------- normas ----------
function vistaNormas() {
  return `<div class="vista-cabeza"><h1>Normas</h1></div>
    <p class="sub-vista">Los textos con los que la app revisa cada dictamen.</p>
    <section class="tarjeta bloque normas"><h2>Código General del Proceso, art. 226. Procedencia</h2>
      ${ART_226_INCISOS.map((t) => `<p>${escapar(t)}</p>`).join("")}
      <ol>${ART_226_NUMERALES.map((t) => `<li>${escapar(t)}</li>`).join("")}</ol>
      <p class="ayuda">${escapar(FUENTE.cgp)}</p></section>
    <section class="tarjeta bloque normas"><h2>Ley 906 de 2004 (procedimiento penal)</h2>
      ${Object.entries(LEY_906).map(([n, t]) => `<h3>Art. ${n}</h3><p>${escapar(t)}</p>`).join("")}
      <p class="ayuda">${escapar(FUENTE.cpp)}</p></section>
    <p class="ayuda">Esta herramienta ayuda a cumplir requisitos formales. No reemplaza tu criterio profesional, la supervisión ni la asesoría jurídica, y conviene revisar los textos si la ley cambia.</p>`;
}

// ---------- eventos del contenido ----------
const v = $("#vista");
function alEditar(e) {
  const t = e.target;
  if (t.dataset.ruta) {
    let valor = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "radio") { if (!t.checked) return; valor = t.value; }
    escribir(t.dataset.ruta, valor);
  } else if (t.dataset.lista) {
    const arr = leer(t.dataset.lista);
    const item = arr?.[Number(t.dataset.i)];
    if (!item) return;
    item[t.dataset.c] = t.type === "checkbox" ? t.checked : t.value;
  } else return;
  if (t.tagName === "TEXTAREA") ajustarArea(t);
  guardarPronto();
  if (e.type === "change" && t.hasAttribute("data-repintar")) {
    const y = scrollY;
    pintarTodo();
    scrollTo({ top: y });
  } else refrescarEstado();
}
v.addEventListener("input", alEditar);
v.addEventListener("change", (e) => { if (e.target.matches("select, input[type=checkbox], input[type=radio], input[type=date]")) alEditar(e); });

v.addEventListener("click", (e) => {
  const b = e.target.closest("button, [data-vista-ir]");
  if (!b) return;
  if (b.dataset.vistaIr) { ir(b.dataset.vistaIr); return; }
  if (b.dataset.paso) { ir(`d=${dicId}/${b.dataset.paso}`); return; }
  if (b.dataset.ir) { ir(b.dataset.ir === "perito" ? "perito" : `d=${dicId}/${b.dataset.ir}`); return; }
  if (b.dataset.agregar) {
    const arr = leer(b.dataset.agregar);
    const nuevo = { id: nuevoId() };
    if (b.dataset.agregar === "datos.soportes") nuevo.tipo = D().soportes.some((s) => s.tipo === "tarjeta") ? "titulo" : "tarjeta";
    if (b.dataset.agregar === "dic.documentos") nuevo.adjunto = true;
    arr.push(nuevo);
    guardar();
    const y = scrollY;
    pintarTodo();
    scrollTo({ top: y });
    const filas = $$(`[data-lista="${b.dataset.agregar}"][data-i="${arr.length - 1}"]`);
    (filas.find((x) => x.matches("input[type=text], textarea, input:not([type])")) || filas[0])?.focus();
    return;
  }
  if (b.dataset.quitar) {
    const arr = leer(b.dataset.quitar);
    const i = Number(b.dataset.i);
    const [quitado] = arr.splice(i, 1);
    guardar();
    const y = scrollY;
    pintarTodo();
    scrollTo({ top: y });
    mostrarToast("Quitado", { deshacer: () => { leer(b.dataset.quitar).splice(i, 0, quitado); guardar(); pintarTodo(); } });
    return;
  }
  const accion = b.dataset.accion;
  if (accion) acciones[accion]?.(b);
});

const acciones = {
  nuevo() {
    const dic = nuevoDictamen(nuevoId());
    if (!lleno(dic.ciudad)) dic.ciudad = D().perito.ciudad || "";
    D().dictamenes.push(dic);
    guardar();
    ir(`d=${dic.id}/caso`);
  },
  duplicar() {
    const base = clonar(dicActual());
    const dic = normalizarDictamen({
      ...base, id: nuevoId(), titulo: `${nombreDic(base)} (copia)`, estado: "borrador", creado: hoyISO(), fecha: hoyISO(), entrega: "",
      radicado: "", partes: "", apoderados: "", solicitante: "", apoderadoSolicitante: "", despacho: base.despacho,
      evaluado: {}, respuestas: {}, entrevistas: [], documentos: [], conclusiones: "",
      instrumentos: base.instrumentos.map((i) => ({ ...i, id: nuevoId(), fecha: "" })),
      preguntas: base.preguntas.map((q) => ({ ...q, id: nuevoId() })),
      secciones: { metodologia: base.secciones.metodologia || "", encuadre: base.secciones.encuadre || "", limitaciones: base.secciones.limitaciones || "" },
      consentimiento: {}, penal: { prep: base.penal.prep || {} },
    });
    D().dictamenes.push(dic);
    guardar();
    mostrarToast("Copia creada con la metodología, los instrumentos y las preguntas. Sin datos del caso.");
    ir(`d=${dic.id}/caso`);
  },
  borrar() {
    const dic = dicActual();
    if (!confirm(`¿Borrar «${nombreDic(dic)}»? Se borra también en tus otros dispositivos.`)) return;
    const i = D().dictamenes.indexOf(dic);
    D().dictamenes.splice(i, 1);
    guardar();
    ir("dictamenes");
    mostrarToast("Dictamen borrado", { deshacer: () => { D().dictamenes.splice(i, 0, dic); guardar(); pintarTodo(); } });
  },
  "a-casos"() {
    const dic = dicActual();
    const caso = {
      id: dic.id, fecha: fechaValida(dic.fecha) ? dic.fecha : hoyISO(), despacho: dic.despacho, radicado: dic.radicado,
      partes: dic.partes, apoderados: dic.apoderados, materia: dic.titulo || (dic.secciones.objeto || "").slice(0, 80),
      designadoPor: [dic.solicitante, dic.apoderadoSolicitante].filter(lleno).join(" / "),
    };
    const i = D().casos.findIndex((c) => c.id === dic.id);
    if (i >= 0) D().casos[i] = { ...D().casos[i], ...caso }; else D().casos.push(caso);
    if (dic.estado === "borrador") dic.estado = "entregado";
    guardar();
    pintarTodo();
    mostrarToast(i >= 0 ? "Caso actualizado en tu perfil" : "Agregado a tus casos y marcado como entregado");
  },
  "vista-previa"() {
    $("#cuerpo-vista-previa").innerHTML = `<div class="marca-agua">Vista previa · no es el documento final</div>${aHTML(armarInforme(D(), dicActual()))}`;
    $("#dialogo-vista-previa").showModal();
  },
  word() { exportar("word", false); },
  pdf() { exportar("pdf", false); },
  "base-word"() { exportar("word", true); },
  "base-pdf"() { exportar("pdf", true); },
};

function exportar(formato, base) {
  const dic = dicActual();
  const r = revisar(D(), dic);
  if (!r.listo) { mostrarToast("Aún faltan requisitos."); return; }
  if (temporizadorGuardar) guardar();
  const bloques = base ? armarInformeBase(D(), dic) : armarInforme(D(), dic);
  const nombre = `${base ? "informe-base" : "dictamen"}-${nombreArchivo(dic.radicado || nombreDic(dic))}-${dic.fecha || hoyISO()}`;
  if (formato === "word") {
    const bytes = crearDocx(bloques, { titulo: base ? "Informe base de opinión pericial" : "Dictamen pericial psicológico", autor: D().perito.nombre });
    descargar(`${nombre}.docx`, bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    mostrarToast("Word descargado. Revísalo y fírmalo antes de radicarlo.");
  } else {
    const imp = $("#impresion");
    imp.innerHTML = aHTML(bloques);
    const tituloAntes = document.title;
    document.title = nombre;
    document.body.classList.add("imprimiendo");
    const terminar = () => { document.body.classList.remove("imprimiendo"); imp.innerHTML = ""; document.title = tituloAntes; };
    window.addEventListener("afterprint", terminar, { once: true });
    setTimeout(() => { window.print(); setTimeout(() => { if (document.body.classList.contains("imprimiendo")) terminar(); }, 1500); }, 50);
    mostrarToast("En la ventana de impresión elige «Guardar como PDF».");
  }
}

function descargar(nombre, contenido, tipo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

// Las áreas de texto crecen con lo que escribes.
function ajustarArea(t) { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight + 2, 900)}px`; }
function ajustarAreas() { for (const t of $$("textarea.crece", v)) if (t.value) ajustarArea(t); }

// ---------- estado de la sincronización ----------
const TEXTO_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar",
  [ESTADOS.BLOQUEADO]: "Falta contraseña",
  [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Guardando…",
  [ESTADOS.SINCRONIZANDO]: "Sincronizando…",
  [ESTADOS.ERROR]: "Error",
  [ESTADOS.SIN_CONEXION]: "Sin conexión",
};
const CHECK_SYNC = `<svg viewBox="0 0 24 24"><path class="mv-trazo" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
function pintarEstadoSync(e, mensaje) {
  const b = $("#boton-sync");
  // Check que se dibuja (efecto 12) cada vez que termina de sincronizar.
  if (e === ESTADOS.SINCRONIZADO && b.dataset.estado !== e) $(".check-sync", b).innerHTML = CHECK_SYNC;
  b.dataset.estado = e;
  $(".texto", b).textContent = TEXTO_SYNC[e] || e;
  b.title = mensaje || TEXTO_SYNC[e] || "";
  let html = "";
  if (e === ESTADOS.ERROR) {
    html = `<div class="aviso alerta mv-aviso"><p><b>No se pudo sincronizar.</b> ${escapar(mensaje)} Todo sigue guardado en este dispositivo.</p>
      <button class="boton mv-presiona" data-accion-app="reintentar">Reintentar</button></div>`;
  } else if (e === ESTADOS.BLOQUEADO) {
    html = `<div class="aviso alerta mv-aviso"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar en este dispositivo.")}</p>
      <button class="boton mv-presiona primario" data-accion-app="desbloquear">Escribir contraseña</button></div>`;
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false) && D()?.dictamenes.length) {
    html = `<div class="aviso mv-aviso"><p>Tus dictámenes están solo en este dispositivo. Conecta tu repo privado de GitHub para tenerlos cifrados también en el PC o el celular.</p>
      <button class="boton mv-presiona primario" data-accion-app="conectar">Conectar</button>
      <button class="boton mv-presiona fantasma" data-accion-app="ocultar-aviso-sync">Después</button></div>`;
  }
  // Solo se repinta si cambió, para que el aviso no vuelva a entrar con cada cambio de estado (efecto 6).
  const avisos = $("#avisos");
  if (avisos.dataset.html !== html) {
    avisos.dataset.html = html;
    const viejo = avisos.firstElementChild;
    if (!html && viejo && Mv()) Mv().quitar(viejo);
    else avisos.innerHTML = html;
  }
  if ($("#dialogo-ajustes").open) pintarAjustesSync();
}
function pintarRed() { $("#sin-red").classList.toggle("oculto", navigator.onLine); }
window.addEventListener("online", pintarRed);
window.addEventListener("offline", pintarRed);

// ---------- toast ----------
let temporizadorToast;
const quitarToast = (t) => { if (Mv()) Mv().quitar(t); else t.remove(); };
function mostrarToast(texto, { deshacer = null } = {}) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast mv-aviso";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? `<button>Deshacer</button>` : ""}`;
  if (deshacer) $("button", t).onclick = () => { deshacer(); quitarToast(t); };
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => quitarToast(t), deshacer ? 6000 : 4500);
}

// ---------- acciones generales ----------
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-accion-app]");
  if (b) {
    switch (b.dataset.accionApp) {
      case "conectar": abrirConectar(); break;
      case "desbloquear": case "reintentar": case "sincronizar-ya": sync.sincronizar({ interactivo: true }); break;
      case "olvidar-clave":
        if (confirm("¿Olvidar la contraseña en este dispositivo? Se pedirá otra vez al sincronizar.")) sync.olvidarContrasena();
        break;
      case "ocultar-aviso-sync": {
        guardarPreferencia("aviso-sync-oculto", true);
        const avisos = $("#avisos"), el = avisos.firstElementChild;
        avisos.dataset.html = "";
        if (el && Mv()) Mv().quitar(el); else avisos.innerHTML = "";
        break;
      }
      case "desconectar":
        if (confirm("¿Desconectar este dispositivo de GitHub? Todo sigue aquí y en GitHub; solo deja de sincronizar.")) sync.desconectar();
        break;
    }
  }
  if (e.target.matches("[data-cerrar]")) e.target.closest("dialog").close();
});
document.querySelectorAll("dialog").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }));

// ---------- ajustes ----------
$("#boton-ajustes").addEventListener("click", () => {
  $("#version").textContent = VERSION;
  pintarAjustesApariencia();
  pintarAjustesSync();
  $("#casilla-discreto").checked = !!D().ajustes.discreto;
  $("#dialogo-ajustes").showModal();
});
$("#boton-sync").addEventListener("click", () => {
  if (sync.estado === ESTADOS.SIN_CONFIGURAR) abrirConectar();
  else sync.sincronizar({ interactivo: true });
});
$("#casilla-discreto").addEventListener("change", (e) => { D().ajustes.discreto = e.target.checked; guardar(); pintarTodo(); });
function pintarAjustesApariencia() {
  const a = D().ajustes;
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion mv-vivo" data-estilo="${x.id}" aria-pressed="${x.id === a.estilo}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
  // Tono (solo con Sobrio) y Movimiento: vienen de la base común (js/apariencia.js).
  const ap = window.Apariencia;
  $("#fila-tono").classList.toggle("oculto", !ap || a.estilo !== "sobrio");
  if (ap) {
    ap.pintarTonos($("#opciones-tono"), () => setTimeout(aplicarApariencia, 120)); // tras el círculo: lee el fondo nuevo
    ap.pintarMovimiento($("#opciones-movimiento"));
  }
}
// Cambio de estilo o modo con el círculo que se abre desde el botón (efecto 11).
function cambiarConCirculo(e, cambio) { if (Mv()) Mv().cambiarTema(e, cambio); else cambio(); }
$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  cambiarConCirculo(e, aplicarApariencia);
  pintarAjustesApariencia();
});
$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  D().ajustes.estilo = b.dataset.estilo;
  cambiarConCirculo(e, aplicarApariencia);
  pintarAjustesApariencia();
  $(`#opciones-estilo [data-estilo="${b.dataset.estilo}"]`)?.focus();
  guardar();
});

function pintarAjustesSync() {
  const c = sync.config;
  const info = $("#info-sync");
  const botones = $("#botones-sync");
  if (!c) {
    info.textContent = "No está conectada. Tus dictámenes viven solo en este dispositivo.";
    botones.innerHTML = `<button class="boton mv-presiona primario" data-accion-app="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuandoSync = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuandoSync)}`;
  botones.innerHTML = `
    <button class="boton mv-presiona" data-accion-app="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton mv-presiona" data-accion-app="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton mv-presiona" data-accion-app="conectar">Cambiar conexión</button>
    <button class="boton mv-presiona" data-accion-app="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton mv-presiona peligro" data-accion-app="desconectar">Desconectar</button>`;
}

function abrirConectar() {
  const f = $("#form-conectar");
  const c = sync.config;
  if (c) { f.usuario.value = c.usuario; f.repo.value = c.repo; }
  else if (!f.usuario.value) f.usuario.value = "airktcher27";
  $("#error-conectar").textContent = "";
  $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
  $("#dialogo-conectar").showModal();
}
$("#form-conectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const boton = $("#boton-conectar-ok");
  boton.disabled = true;
  boton.textContent = "Probando…";
  $("#error-conectar").textContent = "";
  try {
    $("#dialogo-conectar").close();
    await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value });
    f.token.value = "";
    if (sync.estado === ESTADOS.SINCRONIZADO) mostrarToast("Conectado con GitHub");
  } catch (err) {
    $("#error-conectar").textContent = err.message || String(err);
    $("#dialogo-conectar").showModal();
  } finally {
    boton.disabled = false;
    boton.textContent = "Conectar";
  }
});

function pedirContrasena({ isNew, titulo = null, texto = null, nota = null }) {
  return new Promise((resolver) => {
    const dlg = $("#dialogo-desbloquear");
    const f = $("#form-desbloquear");
    f.reset();
    $("#titulo-contrasena").textContent = titulo || (isNew ? "Crea una contraseña de cifrado" : "Escribe tu contraseña de cifrado");
    $("#texto-contrasena").textContent = texto || (isNew
      ? "Cifra tus dictámenes antes de subirlos a GitHub. Usa la misma en el PC y en el celular. Si la pierdes, no se pueden recuperar."
      : "Es la contraseña con la que cifraste Dictamen en tu otro dispositivo.");
    $("#nota-contrasena").textContent = nota ?? "Queda guardada de forma protegida en este dispositivo: no se vuelve a pedir.";
    $("#repetir-contrasena").classList.toggle("oculto", !isNew);
    f.repetir.required = !!isNew;
    $("#error-desbloquear").textContent = "";
    const terminar = (valor) => {
      f.removeEventListener("submit", enviar);
      dlg.removeEventListener("close", cerrar);
      if (dlg.open) dlg.close();
      resolver(valor);
    };
    const enviar = (e) => {
      e.preventDefault();
      if (isNew && f.contrasena.value.length < 8) { $("#error-desbloquear").textContent = "Usa al menos 8 caracteres."; return; }
      if (isNew && f.contrasena.value !== f.repetir.value) { $("#error-desbloquear").textContent = "Las contraseñas no coinciden."; return; }
      terminar(f.contrasena.value);
    };
    const cerrar = () => terminar(null);
    f.addEventListener("submit", enviar);
    dlg.addEventListener("close", cerrar);
    dlg.showModal();
    f.contrasena.focus();
  });
}

// ---------- respaldo cifrado ----------
$("#boton-exportar").addEventListener("click", async () => {
  $("#dialogo-ajustes").close();
  const clave = await pedirContrasena({ isNew: true, titulo: "Contraseña del respaldo", texto: "El archivo se cifra con esta contraseña. Puede ser la misma de la sincronización. Sin ella no se puede abrir.", nota: "" });
  if (!clave) return;
  const sal = newSalt();
  const llave = await deriveKey(clave, sal, ITERATIONS);
  const archivo = await encryptJson(llave, sal, ITERATIONS, { app: "dictamen", version: VERSION, exportado: new Date().toISOString(), datos: D() }, { compress: true });
  descargar(`dictamen-respaldo-${hoyISO()}.json`, JSON.stringify({ app: "dictamen", cifrado: archivo }), "application/json");
  mostrarToast("Respaldo cifrado descargado");
});
$("#archivo-importar").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  e.target.value = "";
  if (!archivo) return;
  try {
    const json = JSON.parse(await archivo.text());
    if (json.app !== "dictamen" || !json.cifrado?.salt) throw new Error("formato");
    $("#dialogo-ajustes").close();
    const clave = await pedirContrasena({ isNew: false, titulo: "Contraseña del respaldo", texto: "La que elegiste al descargarlo.", nota: "" });
    if (!clave) return;
    const llave = await deriveKey(clave, json.cifrado.salt, json.cifrado.iter || ITERATIONS);
    const contenido = await decryptJson(llave, json.cifrado);
    if (!contenido?.datos?.dictamenes) throw new Error("formato");
    if (!confirm("Esto reemplaza todos los datos por los del respaldo. ¿Seguir?")) return;
    const antes = clonar(D());
    estado.datos = normalizarDatos(contenido.datos, estiloCompartido());
    guardar(); aplicarApariencia(); ir("dictamenes");
    mostrarToast("Respaldo restaurado", { deshacer: () => { estado.datos = antes; guardar(); pintarTodo(); } });
  } catch (err) {
    mostrarToast(err?.code === "WRONG_KEY" ? "Contraseña incorrecta." : "Ese archivo no es un respaldo de Dictamen.");
  }
});

// ---------- arranque ----------
estado.datos = normalizarDatos(clonar(sync.datos), estiloCompartido());
aplicarApariencia();
leerHash();
listo = true;
pintarRed();
pintarTodo();
pintarEstadoSync(sync.estado, sync.mensaje);
sync.iniciar();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
