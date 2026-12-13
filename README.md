# Dictamen

Asistente para escribir dictámenes periciales psicológicos. Te guía por pasos (caso, método, informe, documentos y declaraciones) y **no deja exportar a Word o PDF hasta que el dictamen cumple el artículo 226 del Código General del Proceso**. En procesos penales revisa además la Ley 906 de 2004 (arts. 405, 408, 413, 415, 417 y 420) y genera el informe base de la opinión pericial.

Es parte de las "Apps de Mateo": HTML sin compilación, publicada en GitHub Pages, con los estilos Sereno, Daylight, Panel, Gatitos, Tinta y Sobrio (12 tonos) en claro, oscuro y negro, efectos de movimiento (Ajustes → Movimiento: según el sistema, completo, suave o apagado) y datos cifrados en un repo privado. El tema Sobrio y el movimiento vienen de la base común `diseno-apps` (`css/temas.css`, `css/movimiento.css`, `css/fuentes-sobrio.css`, `js/apariencia.js`, `js/movimiento.js` y `fuentes/`): no se editan aquí.

## Qué hace

- **Dictámenes:** lista con el avance de requisitos y la fecha de entrega de cada uno.
- **Editor por pasos:** cada paso muestra cuántos requisitos le faltan; la barra de abajo dice cuántos faltan en total.
  - Caso: proceso, despacho, partes, apoderados, persona evaluada, quién participó, objeto y preguntas.
  - Método: consentimiento, encuadre, procedimiento, entrevistas e instrumentos (con propósito de cada uno).
  - Informe: antecedentes, examen mental, resultados, análisis, una respuesta por pregunta, limitaciones y recomendaciones. Avisa si usas términos que califican jurídicamente (por ejemplo «culpable» o «inimputable»).
  - Documentos: todo lo que usaste, si se adjunta o por qué no.
  - Declaraciones: numerales 5 a 9 del art. 226 y el juramento.
  - Ley 906 (solo penal): informe base, regla de los 5 días del art. 415, certificación de idoneidad y una guía para preparar el interrogatorio (art. 417), que no va en el informe.
  - Revisar y exportar: lista de requisitos con el texto de cada norma y un botón para ir a corregir.
- **Perito:** tus datos, soportes, publicaciones (salen las de los últimos 10 años) y casos (salen los de los últimos 4 años, en la tabla del numeral 5). «Agregar a mis casos» suma un dictamen entregado a esa lista.
- **Normas:** el texto del art. 226 y de los artículos de la Ley 906 que usa la revisión.
- **Exportar:** Word (.docx, carta, Arial 11, números de página) o PDF desde la ventana de impresión. El archivo exportado sale sin cifrar.
- **Duplicar como plantilla:** copia metodología, instrumentos y preguntas sin los datos del caso.
- **Modo discreto:** en la lista solo se ven iniciales. La opción «solo iniciales» del caso también quita el documento del evaluado en el archivo exportado.

## Publicarla (pasos tuyos)

1. Crea el repo **público** `dictamen-app` y sube estos archivos (o descomprime el zip y haz `git push`).
2. En el repo: Settings → Pages → Deploy from a branch → `main` / raíz.
3. Crea el repo **privado** `dictamen-datos` (vacío, con un README basta).
4. Crea un token *fine-grained* con acceso solo a `dictamen-datos` y permiso **Contents: Read and write**.
5. Abre la app → Ajustes → Conectar con GitHub. Escribe usuario, repo y token, y luego una contraseña de cifrado (la misma en todos tus dispositivos).
6. Si quieres marcar la versión: `git tag v0.1.0 && git push --tags`.

## Sincronización y privacidad

Usa el módulo común de las apps (`js/comun/`): los datos se guardan en el navegador (IndexedDB) y, si conectas GitHub, se suben cifrados con AES-GCM 256 (llave derivada con PBKDF2-SHA256, 310 000 iteraciones) a `dictamen-datos`. Sin la contraseña nadie puede leerlos, ni siquiera GitHub. La copia local del navegador no está cifrada: la protege el bloqueo de tu equipo o celular. En Ajustes puedes descargar un respaldo cifrado con su propia contraseña.

Son datos sensibles de terceros (Ley 1581 de 2012 y Ley 1090 de 2006): no compartas los archivos exportados por canales abiertos.

## Fuentes de las normas

- Código General del Proceso (Ley 1564 de 2012), art. 226.
- Ley 906 de 2004, arts. 405, 408, 413, 415, 417 y 420.

Los textos se cotejaron el 12 de diciembre de 2026 con las versiones oficiales en línea (normogramas de la Secretaría del Senado y de la Cancillería).

Si la ley cambia, los textos están en `js/normas.js` y las reglas de revisión en `js/validar.js`.

## Límites

- Revisa requisitos formales. No juzga la calidad técnica del peritaje ni reemplaza la supervisión o la asesoría jurídica.
- Las causales del art. 50 del CGP se responden con sí o no; la app no trae su texto.
- La firma y el juramento los haces tú al firmar el documento.

## Pruebas

```
npm run probar
```

Corre las pruebas de la revisión de requisitos y del Word generado (Node 20 o más reciente).
