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

STACK
JS vanilla (módulos ES) + Firebase (Auth + Firestore, importado desde CDN gstatic, versión 10.14.1) + GitHub Pages. Sin bundler. Se prueba con Live Server (los módulos no andan con doble clic).

OBJETIVO
App para que mi esposa Lau y yo manejemos los gastos de las vacaciones en Chile, con datos compartidos en tiempo real entre los dos celulares.

ESTADO ACTUAL: TODO FUNCIONANDO Y PROBADO
- Publicada en GitHub Pages: https://diegali.github.io/vacaciones/ (repo diegali/vacaciones)
- Login con email/contraseña (2 usuarios: yo y Lau)
- Sincronización en tiempo real entre dispositivos
- PWA instalable (manifest + íconos 192/512 + service worker)
- Funciona offline: Firestore con caché persistente; lo cargado sin señal se sube solo al volver internet (por eso las escrituras addDoc/setDoc/deleteDoc van SIN await)
- La apiKey de Firebase en el código es pública por diseño (alerta de GitHub cerrada como falso positivo) y está restringida por referentes HTTP a diegali.github.io, vacaciones-4a79b.firebaseapp.com, localhost y 127.0.0.1

INTERFAZ
- Arriba: título, línea "Día X de N" (renderDiaViaje(), usa las fechas del presupuesto) y 3 pestañas (Gastos, Resumen, Cambio)
- Pestaña Gastos:
  - Disponible: tarjeta USD (total grande = digital + efectivo; debajo, chico y gris, "Digital" #saldo-USD y "Efectivo" #saldo-USDEF; el total es #saldo-USDTOT, clases .saldo-usd, .saldo-fila, .sub), tarjeta CLP y tarjeta ARS.
  - Debajo, línea #reservado: "Reservado para Diario y Compras: X USD" (ver PRESUPUESTO). Ya NO existe la línea "Libre".
  - Botones dentro de .acciones (grid de 2 columnas): "+ Cargar fondos" y "Editar fondos" lado a lado; "Cambiar dólares" (clase "ancho") a todo el ancho; "+ Agregar gasto" (clase "principal") a todo el ancho debajo.
  - Filtros (categoría, quién, moneda: #fil-cat, #fil-quien, #fil-moneda, con el título arriba de cada combo) y lista de gastos. Tocar un gasto lo abre para editarlo (mismo diálogo que "Agregar gasto", variable editandoId); botón ✕ lo borra. Los filtros solo afectan la lista, no el disponible ni el resumen. La fecha se muestra como dd-mm-aaaa (en Firestore se guarda aaaa-mm-dd).
  - Cada gasto en CLP o USD muestra debajo del monto su equivalente en ARS ("≈ $ X ARS", clase .equiv, función equivARS(g)); los gastos en ARS no muestran equivalente.
- Pestaña Resumen:
  - Selector de moneda #res-moneda (Todo en USD / CLP / ARS / Solo gastos en USD / CLP / ARS). "Todo en X" convierte con las cotizaciones.
  - Selector #res-agrupar: "Ver por categoría" / "Ver por quién". renderResumen() agrupa por g[campo] con barras, ordenado de mayor a menor.
  - Sección "Por día" con barras (no depende de #res-agrupar).
  - Sección "Presupuesto" (#presupuesto) y desplegable <details> "Definir presupuesto" (form #form-pres).
- Pestaña Cambio: cotizaciones (CLP por 1 USD y ARS por 1 USD, compartidas, labels en div.campo-cot), calculadora rápida (monto + moneda de origen, arranca en CLP; al abrir la pestaña el cursor queda en #calc-monto con el contenido seleccionado; equivalentes en orden ARS, USD, CLP omitiendo la moneda de origen) y, abajo, "Cambios de dólares" (#lista-cambios, renderCambios()): cada cambio muestra "USD → CLP", fecha y cotización real, con ✕ para borrar (pide confirm()).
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
- Disponible (funciones saldo(m) y saldoUSDEF()):
  - USD digital = fondos.USD − gastos en USD
  - USD efectivo = fondos.USDEF − suma de usd de los cambios
  - CLP = fondos.CLP + suma de clp de los cambios − gastos en CLP
  - ARS = fondos.ARS − gastos en ARS
  - USD total (mostrado) = USD digital + USD efectivo
- "+ Cargar fondos" (#dlg-fondos, #f-moneda con opciones USD digital / USD efectivo (value USDEF) / CLP / ARS): suma al fondo con increment().
- "Editar fondos" (#btn-editar-fondos, #dlg-editar-fondos, #form-editar-fondos, inputs #ef-USD, #ef-USDEF, #ef-CLP, #ef-ARS): muestra y corrige el DISPONIBLE de cada moneda (los mismos valores que ves en Disponible, redondeados a 2 decimales con redondear()). Al guardar, deshace el ajuste para guardar el fondo con setDoc merge: USD = valor + gastos USD; USDEF = valor + cambiado; CLP = valor + gastos CLP − recibido; ARS = valor + gastos ARS. Helpers: totalCambiadoUSD(), totalRecibidoCLP(), gastadoEn(m).
- "Cambiar dólares" (#btn-cambiar, #dlg-cambiar, #form-cambiar, inputs #c-usd, #c-clp, #c-fecha, texto #c-tasa): se cargan USD cambiados y CLP recibidos (la cotización real clp/usd se calcula y se muestra sola). Guarda un documento en la colección `cambios` con addDoc (usd, clp, tasa, fecha, creado). Resta los USD del efectivo y suma los CLP al saldo de CLP.

PRESUPUESTO
- Solo se define el presupuesto DIARIO en USD, más fecha de inicio y fin del viaje, en el <details> "Definir presupuesto" de Resumen (#p-Diario, #p-inicio, #p-fin; submit en #form-pres con setDoc merge). Los campos se rellenan con lo guardado solo si el desplegable está cerrado.
- El presupuesto de COMPRAS se calcula solo (función presupuestoDe(c)): Compras = max(fondos.USD + fondos.USDEF − presupuesto Diario − otrosGastosUSD(), 0). Usa el total de dólares cargados (digital + efectivo, sin restar gastos ni cambios). Hacer un cambio de dólares NO modifica Compras (es la misma plata en otra moneda).
  - otrosGastosUSD() = suma, convertida a USD con tasa(moneda), de los gastos cuya categoría NO es Diario ni Compras y cuya moneda NO es ARS (Alojamiento, Nafta y Viaje pagados en USD o CLP). Los de ARS no se descuentan porque salen de los pesos argentinos.
  - Si me paso del Diario, subo ese presupuesto a mano y Compras baja solo.
  - Limitaciones: los CLP cargados directo con "Cargar fondos" no entran en Compras; los gastos en CLP se convierten con la cotización fija de la pestaña Cambio, no con la real de los cambios.
- categoriasConPresupuesto(): devuelve ['Diario', 'Compras'] si el Diario > 0, si no [].
- renderPresupuesto() (desde render()): por cada categoría muestra una tarjeta (.pres-card) con "gastado de presupuesto" en USD, barra de progreso y línea "Quedan" (USD arriba y equivalente en CLP abajo en gris, .pres-lin y small). Si se pasa, barra y "Quedan" en rojo (#f87171). Lo gastado se convierte a USD con monto / tasa(moneda). Necesita las dos cotizaciones cargadas.
- En Diario, si hay inicio y fin: línea "Por día (N días)" = quedan / días restantes (desde hoy inclusive, o desde el inicio si el viaje no empezó; si ya terminó, no se muestra). Debajo, línea "Hoy: X USD de Y USD" (gastado hoy en Diario contra lo que toca por día), en rojo si se pasa.
- renderReservado() (desde render()): reservado = suma de max(presupuestoDe(c) − gastado, 0) de las categorías con presupuesto. Muestra solo "Reservado para Diario y Compras: X USD". Se sacó "Libre" porque era circular (Diario + Compras ya reparten todos los dólares) y daba siempre 0.

MODELO DE DATOS
- Monedas de los gastos: USD, CLP y ARS. Cada gasto se descuenta del saldo de la moneda en que se pagó.
- Firestore:
  - documento `viaje/fondos` con USD, USDEF, CLP, ARS (fondos cargados, sin restar gastos ni cambios).
  - documento `viaje/cotizaciones` con CLP y ARS (unidades por 1 USD). Toda conversión pasa por USD: tasa(m) = 1 si USD, si no estado.cot[m]. Se carga una vez al salir de viaje y se mantiene fija.
  - documento `viaje/presupuestos` con Diario (USD), inicio y fin (YYYY-MM-DD). (Puede quedar un campo Compras viejo: se ignora.)
  - colección `gastos` con: desc, monto, moneda, cat, quien, fecha (YYYY-MM-DD), creado (ms).
  - colección `cambios` con: usd, clp, tasa (clp/usd), fecha (YYYY-MM-DD), creado (ms).
- En app.js: objeto `estado = { fondos, gastos, cambios, cot, pres }`; render() llama a renderCotizacion(), renderCalc(), renderResumen(), renderResumenDia(), renderPresupuesto(), renderReservado(), renderDiaViaje(), renderCambios() y actualiza saldos y lista (aplicando los filtros); los onSnapshot (fondos, gastos, cotizaciones, presupuestos, cambios) están en iniciarSync(); detenerSync() resetea estado; gastosResumen() arma los gastos según #res-moneda.

ESTRUCTURA DE ARCHIVOS
- index.html (3 pestañas, secciones tab-gastos / tab-resumen / tab-cambio, 5 <dialog>: fondos, editar fondos, cambiar dólares, gasto, login)
- css/style.css
- js/firebase.js (exporta db con persistentLocalCache y auth)
- js/app.js (type="module")
- sw.js (caché "vacaciones-vN", red primero con respaldo en caché; subir el número de versión cada vez que cambio archivos; confirmar el número actual en mi sw.js)
- manifest.json
- icons/icon-192.png e icons/icon-512.png

FIREBASE
- Proyecto: vacaciones-4a79b
- Authentication con email/contraseña, 2 usuarios.
- Reglas de Firestore: solo pueden leer/escribir esos 2 emails (verificar que viaje/presupuestos y la colección cambios estén permitidos si las reglas listan documentos o colecciones uno por uno).

DESCARTADO
- Leer precios con la cámara (OCR): no detectaba bien los números y era más lento que tipear.
- Traer la cotización automática del día.
- Recordar la última moneda de origen en la calculadora.
- Medio de pago por gasto: no hace falta, los gastos en USD son siempre débito y el efectivo se mueve solo con "Cambiar dólares".
- Línea "Libre" en el reservado (cálculo circular).
- Por ahora no: exportar gastos a CSV, alerta de saldo bajo, plantillas de gastos repetidos, foto del ticket.

IDEAS SIN DEFINIR (no urgentes)
- Mostrar hace cuánto se actualizó la cotización
- Lista de compras deseadas con precio estimado en CLP y su equivalente en ARS
- Presupuesto para Alojamiento, Nafta y Viaje (para saber cuánto queda para esas categorías)

PRÓXIMO PASO
Faltan definir nuevos retoques.