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
- Pestaña Gastos: disponible por moneda (USD, CLP, ARS), botones "Cargar fondos" y "Agregar gasto", filtros (categoría, quién, moneda: #fil-cat, #fil-quien, #fil-moneda) y lista de gastos. Tocar un gasto lo abre para editarlo (mismo diálogo que "Agregar gasto", variable editandoId); botón ✕ lo borra. Los filtros solo afectan la lista, no el disponible ni el resumen. La fecha se muestra como dd-mm-aaaa en la lista (en Firestore se guarda aaaa-mm-dd).
- Pestaña Resumen: selector (Todo en USD / Todo en CLP / Todo en ARS / Solo gastos en USD / CLP / ARS); resumen por categoría (ordenado de mayor a menor gasto, sin array fijo de categorías) y por día con barras. "Todo en X" convierte con las cotizaciones actuales.
- Pestaña Cambio: cotizaciones (CLP por 1 USD y ARS por 1 USD, compartidas) y calculadora rápida (monto + moneda de origen). Muestra los equivalentes en este orden: ARS, USD, CLP (omitiendo la moneda de origen).
- Categorías (en este orden en el <select id="g-cat"> y en el filtro #fil-cat): Diario, Compras, Nafta, Viaje, Alojamiento
- "Quién": General, Diego, Lau, Juli

REGLAS DE "QUIÉN" Y COMPRAS
- Diario, Nafta, Viaje y Alojamiento: "Quién" queda fijo en General (select bloqueado). Lo maneja ajustarQuien(), que se llama al cambiar #g-cat, al abrir "Agregar gasto" y al abrir un gasto para editar.
- Compras: se elige Diego, Lau o Juli (la opción General queda deshabilitada).
- Compras NUEVA (actualizarReparto(), llamada desde ajustarQuien()): se ocultan el monto único (#g-monto) y #g-quien, y aparecen 3 campos de monto (#r-Diego, #r-Lau, #r-Juli dentro de #reparto). Al guardar se crea un gasto separado por cada persona con monto > 0 (misma descripción, moneda y fecha; creado = Date.now() + i). Si los 3 están vacíos, avisa con alert y no guarda.
- Editar un gasto de Compras: usa el monto único y el "Quién" de ese gasto (edita un solo documento).
- Ejemplo: compra de 100.000 en Ripley (Diego 20.000, Lau 50.000, Juli 30.000) = 3 gastos que descuentan 100.000 del disponible.

MODELO DE DATOS
- Tres monedas: USD, CLP y ARS, cada una con su propio fondo.
- Cada gasto se descuenta del saldo de la moneda en que se pagó.
- Disponible por moneda = fondos[moneda] - suma de gastos en esa moneda (puede quedar negativo, se muestra en rojo).
- Firestore:
  - documento `viaje/fondos` con USD, CLP, ARS (se cargan con increment()).
  - documento `viaje/cotizaciones` con CLP y ARS (unidades de cada moneda por 1 USD). Cualquier conversión pasa por USD: tasa(m) = 1 si USD, si no estado.cot[m].
  - colección `gastos` con: desc, monto, moneda, cat, quien, fecha (YYYY-MM-DD), creado (timestamp ms).
- En app.js: objeto `estado = { fondos, gastos, cot }`; render() llama a renderCotizacion(), renderCalc(), renderResumen(), renderResumenDia() y actualiza saldos y lista (aplicando los filtros); las listeners onSnapshot están en iniciarSync(); gastosResumen() arma los gastos (convertidos o no) según el selector del Resumen.

ESTRUCTURA DE ARCHIVOS
- index.html (3 pestañas, secciones tab-gastos / tab-resumen / tab-cambio, 3 <dialog>: fondos, gasto, login)
- css/style.css
- js/firebase.js (exporta db con persistentLocalCache y auth)
- js/app.js (type="module")
- sw.js (caché "vacaciones-vN", red primero con respaldo en caché; subir el número de versión cada vez que cambio archivos; última usada: v19, confirmar en mi sw.js)
- manifest.json
- icons/icon-192.png e icons/icon-512.png

FIREBASE
- Proyecto: vacaciones-4a79b
- Authentication con email/contraseña, 2 usuarios.
- Reglas de Firestore: solo pueden leer/escribir esos 2 emails.

PRÓXIMO PASO
Faltan definir nuevos retoques. Ideas que quedaron pendientes:
1. Exportar gastos a CSV
2. Alerta de saldo bajo
3. Total por persona en el Resumen (reutiliza gastosResumen())
4. Plantillas de gastos repetidos
5. Foto del ticket (requiere Firebase Storage, posible costo; dejar para el final)
6. Presupuesto diario