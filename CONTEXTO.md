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
- Arriba: título y 3 pestañas (Gastos, Resumen, Cambio)
- Pestaña Gastos:
  - Disponible por moneda (USD, CLP, ARS).
  - Debajo, línea #reservado: "Reservado para presupuesto: X USD / Libre: Y USD" (ver PRESUPUESTO).
  - Botones dentro de .acciones (grid de 2 columnas): "+ Cargar fondos" y "Editar fondos" lado a lado; "+ Agregar gasto" (clase "principal") ocupa todo el ancho debajo.
  - Filtros (categoría, quién, moneda: #fil-cat, #fil-quien, #fil-moneda, con el título arriba de cada combo) y lista de gastos. Tocar un gasto lo abre para editarlo (mismo diálogo que "Agregar gasto", variable editandoId); botón ✕ lo borra. Los filtros solo afectan la lista, no el disponible ni el resumen. La fecha se muestra como dd-mm-aaaa en la lista (en Firestore se guarda aaaa-mm-dd).
  - Cada gasto en CLP o USD muestra debajo del monto su equivalente en ARS ("≈ $ X ARS", clase .equiv, función equivARS(g)); los gastos en ARS no muestran equivalente. Usa las cotizaciones.
- Pestaña Resumen:
  - Selector de moneda #res-moneda (Todo en USD / CLP / ARS / Solo gastos en USD / CLP / ARS). "Todo en X" convierte con las cotizaciones actuales.
  - Selector #res-agrupar: "Ver por categoría" / "Ver por quién". renderResumen() agrupa por g[campo] con barras, ordenado de mayor a menor (sin array fijo de categorías). CSS: #res-agrupar { margin-bottom: 16px }.
  - Sección "Por día" con barras (no depende de #res-agrupar).
  - Sección "Presupuesto" (#presupuesto) y desplegable <details> "Definir presupuesto" (form #form-pres).
- Pestaña Cambio: cotizaciones (CLP por 1 USD y ARS por 1 USD, compartidas, con labels en div.campo-cot) y calculadora rápida (monto + moneda de origen, arranca en CLP porque es la primera opción). Al abrir la pestaña Cambio el cursor queda en el monto (#calc-monto) y se selecciona su contenido. Muestra los equivalentes en este orden: ARS, USD, CLP (omitiendo la moneda de origen).
- Categorías (en este orden en <select id="g-cat"> y en #fil-cat): Diario, Compras, Nafta, Viaje, Alojamiento
- "Quién": General, Diego, Lau, Juli

REGLAS DE "QUIÉN" Y COMPRAS
- Diario, Nafta, Viaje y Alojamiento: "Quién" queda fijo en General (select bloqueado). Lo maneja ajustarQuien(), que se llama al cambiar #g-cat, al abrir "Agregar gasto" y al abrir un gasto para editar.
- Compras: se elige Diego, Lau o Juli (la opción General queda deshabilitada).
- Compras NUEVA (actualizarReparto(), llamada desde ajustarQuien()): se ocultan el monto único (#g-monto) y #g-quien, y aparecen 3 campos de monto (#r-Diego, #r-Lau, #r-Juli dentro de #reparto). Al guardar se crea un gasto separado por cada persona con monto > 0 (misma descripción, moneda y fecha; creado = Date.now() + i). Si los 3 están vacíos, avisa con alert y no guarda.
- Editar un gasto de Compras: usa el monto único y el "Quién" de ese gasto (edita un solo documento).
- Ejemplo: compra de 100.000 en Ripley (Diego 20.000, Lau 50.000, Juli 30.000) = 3 gastos que descuentan 100.000 del disponible.

PRESUPUESTO
- Solo se define el presupuesto DIARIO en USD, más fecha de inicio y fin del viaje, en el <details> "Definir presupuesto" de Resumen (#p-Diario, #p-inicio, #p-fin; submit en #form-pres con setDoc merge). El campo #p-Compras ya no existe. Los campos se rellenan con lo guardado solo si el desplegable está cerrado.
- El presupuesto de COMPRAS se calcula solo (función presupuestoDe(c)): Compras = max(fondos.USD − presupuesto Diario − otrosGastosUSD(), 0).
  - fondos.USD es el total de dólares cargados (sin restar gastos), no el disponible.
  - otrosGastosUSD() = suma, convertida a USD con tasa(moneda), de los gastos cuya categoría NO es Diario ni Compras y cuya moneda NO es ARS (o sea, Alojamiento, Nafta y Viaje pagados en USD o CLP). Los de ARS no se descuentan porque salen de los pesos argentinos. Diario y Compras no se descuentan acá porque ya tienen su propio presupuesto.
  - Si me paso del Diario, subo ese presupuesto a mano y Compras baja solo.
- categoriasConPresupuesto(): devuelve ['Diario', 'Compras'] si el Diario > 0, si no [].
- renderPresupuesto() (llamada desde render()): por cada categoría de categoriasConPresupuesto() muestra una tarjeta (.pres-card) con "gastado de presupuesto" en USD, barra de progreso y línea "Quedan" (USD arriba y equivalente en CLP abajo en gris, clases .pres-lin y small). Si se pasa, barra y "Quedan" en rojo (#f87171). Lo gastado en la categoría se convierte a USD con la cotización actual (monto / tasa(moneda)). Necesita las dos cotizaciones cargadas.
- En Diario, si hay inicio y fin: línea "Por día (N días)" = quedan / días restantes (cuenta desde hoy inclusive, o desde el inicio si el viaje no empezó; si ya terminó, no se muestra).
- renderReservado() (llamada desde render()): reservado = suma de max(presupuestoDe(c) − gastado, 0) de las categorías con presupuesto. Libre = saldo('USD') − reservado (rojo si es negativo). Es una referencia contable, NO un saldo exacto: los gastos de Diario/Compras pagados en CLP o ARS bajan el presupuesto pero no bajan los dólares reales. El disponible USD grande queda siempre con el saldo real.

FONDOS
- "+ Cargar fondos" (#dlg-fondos): suma al fondo existente con increment().
- "Editar fondos" (#btn-editar-fondos, #dlg-editar-fondos, form #form-editar-fondos, inputs #ef-USD, #ef-CLP, #ef-ARS): muestra el fondo TOTAL cargado de cada moneda (no el disponible) y al guardar reemplaza los valores con setDoc merge.

MODELO DE DATOS
- Tres monedas: USD, CLP y ARS, cada una con su propio fondo.
- Cada gasto se descuenta del saldo de la moneda en que se pagó.
- Disponible por moneda = fondos[moneda] - suma de gastos en esa moneda (puede quedar negativo, se muestra en rojo).
- Firestore:
  - documento `viaje/fondos` con USD, CLP, ARS.
  - documento `viaje/cotizaciones` con CLP y ARS (unidades de cada moneda por 1 USD). Cualquier conversión pasa por USD: tasa(m) = 1 si USD, si no estado.cot[m]. La cotización se carga una vez al salir de viaje y se mantiene fija durante el viaje.
  - documento `viaje/presupuestos` con Diario (USD), inicio y fin (YYYY-MM-DD). (Puede quedar un campo Compras viejo en Firestore: se ignora.)
  - colección `gastos` con: desc, monto, moneda, cat, quien, fecha (YYYY-MM-DD), creado (timestamp ms).
- En app.js: objeto `estado = { fondos, gastos, cot, pres }` (pres = { Diario, inicio, fin }); render() llama a renderCotizacion(), renderCalc(), renderResumen(), renderResumenDia(), renderPresupuesto(), renderReservado() y actualiza saldos y lista (aplicando los filtros); las listeners onSnapshot (fondos, gastos, cotizaciones, presupuestos) están en iniciarSync(); detenerSync() resetea estado; gastosResumen() arma los gastos (convertidos o no) según #res-moneda.

ESTRUCTURA DE ARCHIVOS
- index.html (3 pestañas, secciones tab-gastos / tab-resumen / tab-cambio, 4 <dialog>: fondos, editar fondos, gasto, login)
- css/style.css
- js/firebase.js (exporta db con persistentLocalCache y auth)
- js/app.js (type="module")
- sw.js (caché "vacaciones-vN", red primero con respaldo en caché; subir el número de versión cada vez que cambio archivos; última usada: v10)
- manifest.json
- icons/icon-192.png e icons/icon-512.png

FIREBASE
- Proyecto: vacaciones-4a79b
- Authentication con email/contraseña, 2 usuarios.
- Reglas de Firestore: solo pueden leer/escribir esos 2 emails (verificar que viaje/presupuestos esté permitido si las reglas listan documentos uno por uno).

DESCARTADO
- Leer precios con la cámara (OCR): probado, no detectaba bien los números y era más lento que tipear el precio.
- Traer la cotización automática del día.
- Recordar la última moneda de origen en la calculadora (casi siempre es CLP).
- Por ahora no: exportar gastos a CSV, alerta de saldo bajo, plantillas de gastos repetidos, foto del ticket.

IDEAS SIN DEFINIR (no urgentes)
- Medio de pago por gasto (efectivo, tarjeta, débito) con filtro y resumen
- Mostrar hace cuánto se actualizó la cotización
- Lista de compras deseadas con precio estimado en CLP y su equivalente en ARS
- Contador "Día X de N" del viaje usando las fechas del presupuesto

PRÓXIMO PASO
Faltan definir nuevos retoques.