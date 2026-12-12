// Textos legales que usa el asistente.
// Verificados palabra por palabra contra el normograma de la Cancillería (copias de diciembre de 2026):
//   Ley 1564 de 2012 (CGP), art. 226 · Ley 906 de 2004 (CPP), arts. 405, 408, 413, 415, 417 y 420.
// Ninguno mostraba notas de modificación o de inexequibilidad. Revísalos si cambia la ley.

export const FUENTE = {
  cgp: "Ley 1564 de 2012, Código General del Proceso, art. 226 (texto del normograma oficial de la Cancillería, consultado en diciembre de 2026).",
  cpp: "Ley 906 de 2004, Código de Procedimiento Penal, arts. 405 a 420 (texto del normograma oficial de la Cancillería, consultado en diciembre de 2026).",
};

export const ART_226_INCISOS = [
  "La prueba pericial es procedente para verificar hechos que interesen al proceso y requieran especiales conocimientos científicos, técnicos o artísticos.",
  "Sobre un mismo hecho o materia cada sujeto procesal solo podrá presentar un dictamen pericial. Todo dictamen se rendirá por un perito.",
  "No serán admisibles los dictámenes periciales que versen sobre puntos de derecho, sin perjuicio de lo dispuesto en los artículos 177 y 179 para la prueba de la ley y de la costumbre extranjera. Sin embargo, las partes podrán asesorarse de abogados, cuyos conceptos serán tenidos en cuenta por el juez como alegaciones de ellas.",
  "El perito deberá manifestar bajo juramento que se entiende prestado por la firma del dictamen que su opinión es independiente y corresponde a su real convicción profesional. El dictamen deberá acompañarse de los documentos que le sirven de fundamento y de aquellos que acrediten la idoneidad y la experiencia del perito.",
  "Todo dictamen debe ser claro, preciso, exhaustivo y detallado; en él se explicarán los exámenes, métodos, experimentos e investigaciones efectuadas, lo mismo que los fundamentos técnicos, científicos o artísticos de sus conclusiones.",
  "El dictamen suscrito por el perito deberá contener, como mínimo, las siguientes declaraciones e informaciones:",
];

export const ART_226_NUMERALES = [
  "La identidad de quien rinde el dictamen y de quien participó en su elaboración.",
  "La dirección, el número de teléfono, número de identificación y los demás datos que faciliten la localización del perito.",
  "La profesión, oficio, arte o actividad especial ejercida por quien rinde el dictamen y de quien participó en su elaboración. Deberán anexarse los documentos idóneos que lo habilitan para su ejercicio, los títulos académicos y los documentos que certifiquen la respectiva experiencia profesional, técnica o artística.",
  "La lista de publicaciones, relacionadas con la materia del peritaje, que el perito haya realizado en los últimos diez (10) años, si las tuviere.",
  "La lista de casos en los que haya sido designado como perito o en los que haya participado en la elaboración de un dictamen pericial en los últimos cuatro (4) años. Dicha lista deberá incluir el juzgado o despacho en donde se presentó, el nombre de las partes, de los apoderados de las partes y la materia sobre la cual versó el dictamen.",
  "Si ha sido designado en procesos anteriores o en curso por la misma parte o por el mismo apoderado de la parte, indicando el objeto del dictamen.",
  "Si se encuentra incurso en las causales contenidas en el artículo 50, en lo pertinente.",
  "Declarar si los exámenes, métodos, experimentos e investigaciones efectuados son diferentes respecto de los que ha utilizado en peritajes rendidos en anteriores procesos que versen sobre las mismas materias. En caso de que sea diferente, deberá explicar la justificación de la variación.",
  "Declarar si los exámenes, métodos, experimentos e investigaciones efectuados son diferentes respecto de aquellos que utiliza en el ejercicio regular de su profesión u oficio. En caso de que sea diferente, deberá explicar la justificación de la variación.",
  "Relacionar y adjuntar los documentos e información utilizados para la elaboración del dictamen.",
];

export const LEY_906 = {
  405: "La prueba pericial es procedente cuando sea necesario efectuar valoraciones que requieran conocimientos científicos, técnicos, artísticos o especializados.",
  408: "Podrán ser peritos, los siguientes: 1. Las personas con título legalmente reconocido en la respectiva ciencia, técnica o arte. 2. En circunstancias diferentes, podrán ser nombradas las personas de reconocido entendimiento en la respectiva ciencia, técnica, arte, oficio o afición aunque se carezca de título.",
  413: "Las partes podrán presentar informes de peritos de su confianza y solicitar que éstos sean citados a interrogatorio en el juicio oral y público, acompañando certificación que acredite la idoneidad del perito.",
  415: "Toda declaración de perito deberá estar precedida de un informe resumido en donde se exprese la base de la opinión pedida por la parte que propuso la práctica de la prueba. Dicho informe deberá ser puesto en conocimiento de las demás partes al menos con cinco (5) días de anticipación a la celebración de la audiencia pública en donde se recepcionará la peritación, sin perjuicio de lo establecido en este código sobre el descubrimiento de la prueba. En ningún caso, el informe de que trata este artículo será admisible como evidencia, si el perito no declara oralmente en el juicio.",
  417: "El perito deberá ser interrogado en relación con los siguientes aspectos: 1. Sobre los antecedentes que acrediten su conocimiento teórico sobre la ciencia, técnica o arte en que es experto. 2. Sobre los antecedentes que acrediten su conocimiento en el uso de instrumentos o medios en los cuales es experto. 3. Sobre los antecedentes que acrediten su conocimiento práctico en la ciencia, técnica, arte, oficio o afición aplicables. 4. Sobre los principios científicos, técnicos o artísticos en los que fundamenta sus verificaciones o análisis y grado de aceptación. 5. Sobre los métodos empleados en las investigaciones y análisis relativos al caso. 6. Sobre si en sus exámenes o verificaciones utilizó técnicas de orientación, de probabilidad o de certeza. 7. La corroboración o ratificación de la opinión pericial por otros expertos que declaran también en el mismo juicio, y 8. Sobre temas similares a los anteriores. El perito responderá de forma clara y precisa las preguntas que le formulen las partes. El perito tiene, en todo caso, derecho de consultar documentos, notas escritas y publicaciones con la finalidad de fundamentar y aclarar su respuesta.",
  420: "Para apreciar la prueba pericial, en el juicio oral y público, se tendrá en cuenta la idoneidad técnico científica y moral del perito, la claridad y exactitud de sus respuestas, su comportamiento al responder, el grado de aceptación de los principios científicos, técnicos o artísticos en que se apoya el perito, los instrumentos utilizados y la consistencia del conjunto de respuestas.",
};

// Los 8 aspectos del art. 417, para preparar el interrogatorio en juicio.
export const PREPARACION_417 = [
  { id: "teoria", texto: "Antecedentes que acreditan tu conocimiento teórico (formación, posgrados, cursos)." },
  { id: "instrumentos", texto: "Antecedentes en el uso de los instrumentos o medios que aplicaste (formación y experiencia con cada prueba)." },
  { id: "practica", texto: "Antecedentes de tu conocimiento práctico (años y tipo de casos)." },
  { id: "principios", texto: "Principios científicos en que se basa tu análisis y su grado de aceptación (literatura, validez, confiabilidad)." },
  { id: "metodos", texto: "Métodos empleados en este caso y por qué." },
  { id: "certeza", texto: "Si tus técnicas son de orientación, de probabilidad o de certeza (y qué tanto puedes afirmar)." },
  { id: "corroboracion", texto: "Corroboración por otros expertos que declaran en el mismo juicio, si la hay." },
  { id: "otros", texto: "Temas similares que te pueden preguntar (limitaciones, hipótesis alternativas, honorarios)." },
];

// Secciones usuales de un informe pericial psicológico. "ayuda" orienta lo que va en cada una.
export const SECCIONES = [
  { id: "objeto", titulo: "Objeto de la pericia", ayuda: "Quién solicita el dictamen, para qué proceso y qué hechos se busca verificar. Las preguntas concretas van aparte, abajo." },
  { id: "encuadre", titulo: "Consentimiento informado y encuadre", ayuda: "Cómo informaste al evaluado del propósito pericial, los límites de la confidencialidad y que el informe va al despacho. Fecha y forma del consentimiento." },
  { id: "metodologia", titulo: "Metodología", ayuda: "Explica el procedimiento: técnicas, por qué las elegiste y cómo se combinan (entrevistas, pruebas, observación, revisión documental, fuentes colaterales). Las tablas de entrevistas e instrumentos se agregan solas." },
  { id: "antecedentes", titulo: "Antecedentes relevantes", ayuda: "Historia personal, familiar, escolar, laboral, de salud y legal que importa para las preguntas. Indica la fuente de cada dato." },
  { id: "examen", titulo: "Examen mental y observación de conducta", ayuda: "Presentación, actitud, orientación, atención, memoria, lenguaje, pensamiento, afecto, juicio e introspección durante las sesiones." },
  { id: "resultados", titulo: "Resultados", ayuda: "Resultados por instrumento y por área, con puntajes y su interpretación según el baremo usado. Incluye indicadores de validez o de simulación si aplican." },
  { id: "analisis", titulo: "Análisis e integración", ayuda: "Integra las fuentes: qué converge, qué no y por qué. Considera hipótesis alternativas. Aquí van los fundamentos científicos de tus conclusiones." },
  { id: "limitaciones", titulo: "Limitaciones", ayuda: "Lo que no se pudo evaluar, fuentes no disponibles, alcance temporal de las conclusiones y advertencias sobre el uso del informe." },
  { id: "recomendaciones", titulo: "Recomendaciones", ayuda: "Solo si se pidieron o si son pertinentes para el despacho. Opcional." },
];

// Palabras que suelen indicar conclusiones de derecho (art. 226, inciso 3). Solo alertan, no bloquean.
export const TERMINOS_DERECHO = [
  "culpable", "inocente", "inimputable", "imputable", "responsable penalmente", "responsabilidad penal",
  "es responsable", "dolo", "dolosa", "doloso", "culpa grave", "debe ser condenado", "debe ser absuelto",
  "custodia debe", "se le debe otorgar la custodia", "miente", "está mintiendo", "dice la verdad", "es verdad que",
  "abuso sexual ocurrió", "sí ocurrió el abuso", "es víctima de", "delito", "la conducta es típica",
];
