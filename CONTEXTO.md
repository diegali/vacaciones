CONTEXTO DEL PROYECTO: App "Vacaciones Chile" (gastos del viaje)

QUIÉN SOY
Diego, de Córdoba, Argentina. Me defino como desarrollador principiante.

CÓMO QUIERO QUE TRABAJES
- En español
- Paso a paso, un solo cambio por vez
- Bloques de código listos para copiar y pegar
- Explicación mínima
- Confirmar conmigo antes de pasar al siguiente paso
- Si necesitás ver mi código, pedime la función o el bloque exacto
- Para reordenar o limpiar un archivo entero, te lo pego y me lo devolvés completo (pedime siempre la versión real y actual, no una vieja)

STACK
JS vanilla (módulos ES) + Firebase (Auth + Firestore, importado desde CDN gstatic, versión 10.14.1) + GitHub Pages. Sin bundler. Se prueba con Live Server (los módulos no andan con doble clic). Commits con GitHub Desktop (si se queda en blanco: cerrar proceso, borrar Cache/Code Cache/GPUCache en %AppData%\GitHub Desktop, o commitear desde VS Code).

OBJETIVO
App para que mi esposa Lau y yo manejemos los gastos de las vacaciones en Chile, con datos compartidos en tiempo real entre los dos celulares.

ESTADO ACTUAL: base publicada funcional; mejoras recientes aún en el clon local
- Publicada en GitHub Pages: https://diegali.github.io/vacaciones/ (repo diegali/vacaciones)
- Login con email/contraseña (2 usuarios: yo y Lau)
- Sincronización en tiempo real entre dispositivos
- PWA instalable (manifest + íconos 192/512 + service worker)
- Funciona offline: Firestore con caché persistente; lo cargado sin señal se sube solo al volver internet (por eso las escrituras addDoc/setDoc/deleteDoc van SIN await)
- La apiKey de Firebase en el código es pública por diseño (alerta de GitHub cerrada como falso positivo) y está restringida por referentes HTTP a diegali.github.io, vacaciones-4a79b.firebaseapp.com, localhost y 127.0.0.1
- El clon de trabajo de esta sesión contiene el rediseño visual y los puntos 1–3 implementados el 10-12-2026. Siguen sin commit ni publicación; verificar antes de copiarlos al proyecto local o publicarlos en GitHub Pages.

INTERFAZ
- Arriba: título, línea "Día X de N" (renderDiaViaje(), usa las fechas del presupuesto; antes de salir dice "Faltan N días para salir", al terminar "Viaje terminado") y 3 pestañas (Gastos, Resumen, Cambio)
- Pestaña Gastos:
  - Disponible: tarjeta USD (total grande = digital + efectivo; debajo, chico y gris, "Digital" #saldo-USD y "Efectivo" #saldo-USDEF; el total es #saldo-USDTOT, clases .saldo-usd, .saldo-fila, .sub), tarjeta CLP y tarjeta ARS. Los negativos se ven en rojo (clase .neg, vale para cualquier número, incluidos Digital y Efectivo).
  - Debajo, línea #reservado: "Reservado para Diario y Compras: X USD". No existe la línea "Libre".
  - Botones dentro de .acciones (grid de 2 columnas): "+ Cargar fondos" y "Editar fondos" lado a lado; "Cambiar dólares" (clase "ancho") a todo el ancho; "+ Agregar gasto" (clase "principal") a todo el ancho debajo.
  - Filtros categoría, quién y moneda (#fil-cat, #fil-quien, #fil-moneda), con el título arriba de cada combo. Los chips Hoy/Ayer (#fil-hoy, #fil-ayer) alternan con un toque y se combinan con esos filtros. Los filtros afectan solo la lista, no el disponible, resumen ni presupuesto.
  - #lista-gastos agrupa por fecha y muestra subtotales diarios separados por CLP, USD y ARS, solo para las monedas presentes entre los gastos visibles. La fecha se muestra como dd-mm-aaaa con fmtFecha() (en Firestore se guarda aaaa-mm-dd).
  - Tocar un gasto lo abre para editarlo (mismo diálogo que "Agregar gasto", variable editandoId); botón ✕ abre el modal compartido #dlg-confirmar-borrar antes de eliminar.
  - En #dlg-gasto, #g-cat aparece antes de #g-desc y #g-monto. Al agregar un gasto nuevo hay seis chips en tres columnas: Comida, Súper, Nafta, Estac. (descripción Estacionamiento), Varios y Compras. Completan categoría y llaman a ajustarQuien(); todos completan descripción excepto Compras, que no la modifica y enfoca #g-desc. Comida, Súper, Estacionamiento y Varios eligen Diario; Nafta elige Nafta; Compras elige Compras. Los otros chips enfocan #g-monto. Varios sirve para gastos generales, por ejemplo kioscos. Los chips se ocultan al editar.
  - Cada gasto en CLP o USD muestra debajo del monto su equivalente en ARS ("≈ $ X ARS", clase .equiv, función equivARS(g)); los gastos en ARS no muestran equivalente.
- Pestaña Resumen:
  - Selector de moneda #res-moneda (Todo en USD / CLP / ARS / Solo gastos en USD / CLP / ARS). "Todo en X" convierte con las cotizaciones.
  - Selector #res-agrupar: "Ver por categoría" / "Ver por quién". renderResumen() agrupa por g[campo] con barras, ordenado de mayor a menor.
  - Sección "Por día" con barras, fechas como dd/mm (sin año, a propósito; no depende de #res-agrupar).
  - Sección "Presupuesto" (#presupuesto) y desplegable <details> "Definir presupuesto" (form #form-pres). En pantallas de hasta 360 px, la fila de presupuesto de Compras apila el nombre y el importe.
- Pestaña Cambio (de arriba hacia abajo): calculadora rápida (monto + moneda de origen, arranca en CLP; al abrir la pestaña el cursor queda en #calc-monto con el contenido seleccionado; equivalentes en orden ARS, USD, CLP omitiendo la moneda de origen; está arriba para que el teclado no tape el resultado), cotizaciones (CLP por 1 USD y ARS por 1 USD, compartidas, labels en div.campo-cot) y "Cambios de dólares" (#lista-cambios, renderCambios()): cada cambio muestra "USD → CLP", fecha y cotización real; botón ✕ abre #dlg-confirmar-borrar. El modal adapta título/mensaje/botón según borre gasto o cambio y solo cierra con Cancelar o Borrar (no cierra al tocar fuera ni con Escape).
- En móviles (hasta 600 px), los diálogos de formularios se anclan arriba, tienen altura máxima según el viewport visible y scroll interno; app.js escucha visualViewport para mantener visible el campo enfocado al aparecer el teclado. Los chips rápidos de gasto se muestran en tres columnas. Falta probar el comportamiento real en Samsung A35 y Nubia Focus 5G.
- Categorías (en este orden en <select id="g-cat"> y en #fil-cat): Diario, Compras, Nafta, Viaje, Alojamiento
- "Quién": General, Diego, Lau, Juli

REGLAS DE "QUIÉN" Y COMPRAS
- Diario, Nafta, Viaje y Alojamiento: "Quién" queda fijo en General (select bloqueado). Lo maneja ajustarQuien(), que se llama al cambiar #g-cat, al abrir "Agregar gasto" y al abrir un gasto para editar.
- Compras: se elige Diego, Lau o Juli (la opción General queda deshabilitada).
- Compras NUEVA (actualizarReparto(), llamada desde ajustarQuien()): se ocultan #g-monto y #g-quien, y aparecen 3 campos de monto (#r-Diego, #r-Lau, #r-Juli dentro de #reparto). Al guardar se crea un gasto separado por cada persona con monto > 0 (misma descripción, moneda y fecha; creado = Date.now() + i). Si los 3 están vacíos, avisa con alert y no guarda.
- Editar un gasto de Compras: usa el monto único y el "Quién" de ese gasto (edita un solo documento).

SALDOS, FONDOS Y CAMBIO DE DÓLARES
- Cuatro saldos: USD digital, USD efectivo, CLP y ARS. USDEF NO está en MONEDAS (esa lista se usa en selectores y bucles que no lo incluyen).
- Los gastos en USD son siempre con débito: descuentan el USD digital. Se cargan en USD directamente (el monto que se ve en los movimientos de la cuenta). No hay "medio de pago" por gasto. El USD efectivo solo se mueve con "Cambiar dólares".
- Disponible (funciones saldo(m) y saldoUSDEF(), que usan los helpers gastadoEn(m), totalCambiadoUSD() y totalRecibidoCLP()):
  - USD digital = fondos.USD − gastos en USD
  - USD efectivo = fondos.USDEF − suma de usd de los cambios
  - CLP = fondos.CLP + suma de clp de los cambios − gastos en CLP
  - ARS = fondos.ARS − gastos en ARS
  - USD total (mostrado) = USD digital + USD efectivo
- "+ Cargar fondos" (#dlg-fondos, #f-moneda con opciones USD digital / USD efectivo (value USDEF) / CLP / ARS): suma al fondo con increment().
- "Editar fondos" (#btn-editar-fondos, #dlg-editar-fondos, #form-editar-fondos, inputs #ef-USD, #ef-USDEF, #ef-CLP, #ef-ARS): muestra y corrige el DISPONIBLE de cada moneda (los mismos valores que ves en Disponible, redondeados a 2 decimales con redondear()). Al guardar, deshace el ajuste para guardar el fondo con setDoc merge: USD = valor + gastos USD; USDEF = valor + cambiado; CLP = valor + gastos CLP − recibido; ARS = valor + gastos ARS.
- "Cambiar dólares" (#btn-cambiar, #dlg-cambiar, #form-cambiar, inputs #c-usd, #c-clp, #c-fecha, texto #c-tasa): se cargan USD cambiados y CLP recibidos (la cotización real clp/usd se calcula y se muestra sola). Guarda un documento en la colección `cambios` con addDoc (usd, clp, tasa, fecha, creado). Resta los USD del efectivo y suma los CLP al saldo de CLP.

PRESUPUESTO
- Solo se define el presupuesto DIARIO en USD, más fecha de inicio y fin del viaje, en el <details> "Definir presupuesto" de Resumen (#p-Diario, #p-inicio, #p-fin; submit en #form-pres con setDoc merge). Los campos se rellenan con lo guardado solo si el desplegable está cerrado.
- El presupuesto de COMPRAS se calcula solo (presupuestoDe(c)): Compras = max(fondos.USD + fondos.USDEF + fondos.CLP convertido a USD (con tasa('CLP')) − presupuesto Diario − otrosGastosUSD(), 0). Usa los fondos cargados (sin restar gastos ni cambios). Hacer un cambio de dólares NO modifica Compras (es la misma plata en otra moneda; los CLP de los cambios no se suman). Los ARS no entran a propósito.
  - otrosGastosUSD() = gastos cuya categoría NO es Diario ni Compras y cuya moneda NO es ARS (Alojamiento, Nafta y Viaje pagados en USD o CLP), convertidos a USD con tasa(moneda). Los de ARS no se descuentan porque salen de los pesos argentinos.
  - Si me paso del Diario, subo ese presupuesto a mano y Compras baja solo.
  - Limitaciones: "Editar fondos" sobre CLP también mueve Compras (modifica fondos.CLP); los gastos en CLP se convierten con la cotización fija de la pestaña Cambio, no con la real de los cambios.
- categoriasConPresupuesto(): devuelve ['Diario', 'Compras'] si el Diario > 0, si no [].
- renderPresupuesto(): por cada categoría muestra una tarjeta (.pres-card) con "gastado de presupuesto" en USD, barra de progreso y línea "Quedan" (USD arriba y equivalente en CLP abajo en gris, .pres-lin y small). Si se pasa, barra y "Quedan" en rojo (#f87171). Lo gastado sale de gastadoUSD(filtro). Necesita las dos cotizaciones cargadas (hayCotizaciones()).
- En Diario, si hay inicio y fin: línea "Por día (N días)" = quedan / días restantes (desde hoy inclusive, o desde el inicio si el viaje no empezó; si ya terminó, no se muestra). Debajo, línea "Hoy: X USD de Y USD" (gastado hoy en Diario contra lo que toca por día), en rojo si se pasa.
- renderReservado(): reservado = suma de max(presupuestoDe(c) − gastado, 0) de las categorías con presupuesto. Muestra solo "Reservado para Diario y Compras: X USD". Se sacó "Libre" porque era circular y daba siempre 0.

MODELO DE DATOS
- Monedas de los gastos: USD, CLP y ARS. Cada gasto se descuenta del saldo de la moneda en que se pagó.
- Firestore:
  - documento `viaje/fondos` con USD, USDEF, CLP, ARS (fondos cargados, sin restar gastos ni cambios).
  - documento `viaje/cotizaciones` con CLP y ARS (unidades por 1 USD). Toda conversión pasa por USD: tasa(m) = 1 si USD, si no estado.cot[m]. Se carga una vez al salir de viaje y se mantiene fija.
  - documento `viaje/presupuestos` con Diario (USD), inicio y fin (YYYY-MM-DD). (Puede quedar un campo Compras viejo en Firestore: se ignora.)
  - colección `gastos` con: desc, monto, moneda, cat, quien, fecha (YYYY-MM-DD), creado (ms).
  - colección `cambios` con: usd, clp, tasa (clp/usd), fecha (YYYY-MM-DD), creado (ms).

ESTRUCTURA DE ARCHIVOS
- index.html (3 pestañas, secciones tab-gastos / tab-resumen / tab-cambio, 6 <dialog>: fondos, editar fondos, cambiar dólares, gasto, confirmar borrado, login)
- css/style.css: ordenado en 8 secciones (variables y base, controles, pestañas, saldos y acciones, filtros y lista, diálogos, Resumen, Cambio); incluye reglas responsive para formularios móviles y presupuesto Compras en pantallas angostas. Colores en variables de :root (--fondo, --tarjeta, --borde, --texto, --apagado, --tenue, --acento, --rojo).
- js/firebase.js (exporta db con persistentLocalCache y auth)
- js/app.js (type="module"), ordenado en 8 secciones con encabezado:
  1. Imports
  2. Constantes y utilidades: MONEDAS, $, hoy, fechaAyer, esc, fmt, fmtFecha, redondear, diasEntre
  3. Estado: estadoInicial(), estado = { fondos, gastos, cambios, cot, pres }, desuscribir, editandoId, pendienteBorrado y filtroRapidoFecha
  4. Cálculos: tasa, hayCotizaciones, gastadoUSD, gastadoEn, totalCambiadoUSD, totalRecibidoCLP, saldo, saldoUSDEF, gastosResumen, otrosGastosUSD, presupuestoDe, categoriasConPresupuesto, equivARS
  5. Render: renderResumen, renderResumenDia, renderCotizacion, renderCalc, renderPresupuesto, renderReservado, renderDiaViaje, renderCambios, renderSaldos, renderGastos; render() llama a todas
  6. Sincronización: iniciarSync() (onSnapshot de fondos, gastos, cotizaciones, presupuestos, cambios) y detenerSync()
  7. Eventos: pestañas, diálogos, fondos, editar fondos, cambiar dólares, gastos, atajos de gasto, filtros rápidos y selectores, Resumen, presupuesto, cotización y calculadora, login
  8. Arranque: onAuthStateChanged, render(), registro del service worker
- sw.js (caché actual: "vacaciones-v28"; red primero con respaldo en caché; subir el número al cambiar archivos y confirmar el valor en el proyecto local)
- manifest.json
- icons/icon-192.png e icons/icon-512.png

FIREBASE
- Proyecto: vacaciones-4a79b
- Authentication con email/contraseña, 2 usuarios.
- Reglas de Firestore revisadas: `/{document=**}` permite leer/escribir cualquier documento si el usuario inició sesión y su email es `die.galindo@gmail.com` o `alau2102@gmail.com`. No hacen falta reglas separadas para `viaje`, `gastos` o `cambios`; tener presente que el permiso cubre toda la base.

DECISIONES Y RETOQUES REVISADOS (2026-12-07)
- Entrada decimal: Diego probó en su celular que el campo `type="number"` conserva la coma decimal. No cambiar los campos de monto.
- El borrado de gastos y cambios usa el modal personalizado compartido; Cancelar conserva el documento y Borrar lo elimina. En cambios, el texto aclara que se recalculan USD efectivo y CLP. El modal no se cierra tocando afuera ni con Escape.
- Los formularios se posicionan arriba en móvil y el presupuesto de Compras apila nombre/importe a 360 px o menos; el ajuste se probó con Chromium y viewport simulado, falta confirmarlo en los dos celulares reales.
- No se modificó el formato de #reservado aunque puede partirse en pantallas angostas. Se decidió mantener la fila de gastos sin apilar porque las descripciones serán cortas. Los filtros siguen en 13.6 px; el zoom automático observado sería relevante principalmente para Safari/iPhone, no para los Android previstos.
- Se decidió dejar por ahora la validación de documentos incompletos de Firestore como está. Un gasto sin fecha puede impedir renderizar la lista de gastos; un cambio sin fecha puede interrumpir el render antes de actualizar saldos. Los formularios normales requieren fecha.
- Se revisó el manejo de errores de escrituras y se dejó sin cambios: mantener `addDoc`/`setDoc`/`deleteDoc` sin `await` es necesario para el flujo offline. Los errores de autenticación siguen mostrando un mensaje genérico; no se modificaron.
- "Editar fondos" mantiene el comportamiento actual: un campo vacío se interpreta como cero.

CAMBIOS IMPLEMENTADOS EN EL CLON LOCAL (2026-12-10)
- Los subtotales diarios y los filtros Hoy/Ayer usan los gastos ya cargados en memoria. No cambian saldos, presupuesto ni datos guardados.
- Para estos tres puntos no se modificaron Firestore, iniciarSync(), sw.js ni las escrituras offline sin await.
- Se verificaron con pruebas de funciones la suma por moneda/fecha, los filtros y el cruce de mes/año, los atajos, el foco en #g-monto o #g-desc para Compras y el ocultamiento de chips al editar. También pasaron node --check y git diff --check.
- Falta probar visualmente y de punta a punta en los dos teléfonos. Los cambios siguen sin commit ni publicación.

DESCARTADO
- Leer precios con la cámara (OCR): no detectaba bien los números y era más lento que tipear.
- Traer la cotización automática del día.
- Recordar la última moneda de origen en la calculadora.
- Medio de pago por gasto: no hace falta, los gastos en USD son siempre débito y el efectivo se mueve solo con "Cambiar dólares".
- Línea "Libre" en el reservado (cálculo circular).
- Constantes CATEGORIAS y PERSONAS en el JS: se decidió dejar las categorías y personas escritas a mano.
- Mostrar el año en "Por día" del Resumen.
- Por ahora no: exportar gastos a CSV, alerta de saldo bajo, plantillas de gastos repetidos, foto del ticket.

IDEAS SIN DEFINIR (no urgentes)
- Mostrar hace cuánto se actualizó la cotización
- Lista de compras deseadas con precio estimado en CLP y su equivalente en ARS
- Presupuesto para Alojamiento, Nafta y Viaje (para saber cuánto queda para esas categorías)

PRÓXIMO PASO
Probar el clon con Live Server y en Samsung A35 y Nubia Focus 5G, en especial los filtros Hoy/Ayer, los atajos y el teclado al enfocar #g-monto. Antes del viaje, después de validar y decidirlo, hacer commit/tag y probar todo de punta a punta en los dos celulares.
