CONTEXTO DEL PROYECTO: App "Vacaciones Chile" (gastos del viaje)

QUIÉN SOY
Diego, de Córdoba, Argentina. Me defino como desarrollador principiante.

CÓMO QUIERO QUE TRABAJES
- En español
- Paso a paso, un solo cambio por vez
- Bloques de código listos para copiar y pegar
- Explicación mínima
- Confirmar conmigo antes de pasar al siguiente paso

STACK
JS vanilla (módulos ES) + Firebase (Auth + Firestore, importado desde CDN gstatic, versión 10.14.1) + GitHub Pages. Sin bundler. Se prueba con Live Server (los módulos no andan con doble clic).

OBJETIVO
App para que mi esposa Lau y yo manejemos los gastos de las vacaciones en Chile, con datos compartidos en tiempo real entre los dos celulares.

MODELO DE DATOS
- Tres monedas: USD, CLP y ARS, cada una con su propio fondo (sin conversión entre ellas).
- Cada gasto se descuenta del saldo de la moneda en que se pagó.
- Disponible por moneda = fondos[moneda] - suma de gastos en esa moneda (puede quedar negativo, se muestra en rojo).
- Firestore:
  - documento `viaje/fondos` con los campos USD, CLP, ARS (se cargan con increment()).
  - colección `gastos` con: desc, monto, moneda, cat, quien (Diego/Lau), fecha (YYYY-MM-DD), creado (timestamp ms).

ESTRUCTURA DE ARCHIVOS
- index.html (saldos, botones, lista de gastos y 3 <dialog>: fondos, gasto, login)
- css/style.css
- js/firebase.js (initializeApp, exporta db y auth)
- js/app.js (type="module": login con email/contraseña, onSnapshot en tiempo real, formularios, borrar gasto)

FIREBASE
- Proyecto: vacaciones-4a79b
- Authentication con email/contraseña, 2 usuarios creados (el mío y el de Lau).
- Reglas de Firestore: solo pueden leer/escribir esos 2 emails.

PROGRESO
- Paso 1: estructura base HTML/CSS (hecho)
- Paso 2: formularios y lógica de descuento con localStorage (hecho, funcionaba)
- Paso 3.1: proyecto Firebase creado (hecho)
- Paso 3.2: conexión con Firebase (hecho)
- Paso 3.3: Authentication + reglas de Firestore (hecho)
- Paso 3.4: pantalla de login (hecho)
- Paso 3.5: reemplazo de app.js para guardar en Firestore con sincronización en tiempo real (aplicado, pendiente de probar la sincronización entre dos dispositivos)

PRÓXIMOS PASOS
- 3.6: subir a GitHub Pages (y agregar el dominio de Pages en Authentication > Configuración > Dominios autorizados)
- Convertirla en PWA (manifest + service worker) para instalarla en el celular
- Resumen de gastos por categoría y por día