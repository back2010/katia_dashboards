# CICLO (antes Activo 360 y CICLA) · Nota de traspaso

La carpeta sigue llamándose `activo-360/` y la rama `feat/cicla-bazar` para no romper el actualizador de Apps Script.

## Resumen para retomar (11 dic 2026) · leer esto primero

Lo que sigue en este archivo es el detalle; si algo de abajo contradice este resumen, manda el resumen.

**Qué es.** CICLO = Control Integral de Cómputo y Logística Operativa. Es una **plataforma** que lleva cada equipo de cómputo de la alerta a su salida. **Objetivo principal: bajar el rezago** (de hasta 1 año a unos 15 días); recuperar dinero es un plus. Proyecto LAI de Katia; es demo con datos inventados.

**Nombre y logo.** Se descartaron RUTA (sonaba a Uber) y ACTIVA (ya existe un proyecto con ese nombre). Logo elegido: opción **B**, monitor con 3 flechas (verde #0B5E3A, turquesa #1A9A8A, dorado #E3A21A) y "CIC" verde, "L" turquesa, "O" dorada, fuente Montserrat 800. En modo oscuro el logo lleva fondo claro redondeado. Archivo: `src/assets/logo.png` (vertical, 960×636).

**Flujo y tiempos (acordados con Katia).**
- Alerta 30 días antes → diagnóstico del ingeniero (reutilizar, vender o destruir si no enciende) → precio: CICLO lo calcula con el tabulador y **Activo Fijo lo autoriza** (en un clic desde el correo).
- Bazar dentro de CICLO, **stock en tiempo real** (lo apartado desaparece al instante) y **subasta desde el día 1** (Activo Fijo elige "Publicar en subasta"; dura la semana de venta).
- Venta **7 días a precio fijo (el precio nunca baja)**; si no se vende, pasa **sola a subasta 3 días** desde la opción B del tabulador (0.625 × precio colaborador: $775 → $484). Si la subasta cierra sin ofertas, Activo Fijo decide: **donar** si funciona y hay institución donataria; si no, **destrucción**. Máximo 10 días desde que se publica (regla A, 21 dic 2026; `cfg.ver=4` migra configuraciones guardadas).
- Frase clave: "Desde que el equipo se publica en el Bazar de CICLO, el proceso tiene una duración estimada de 15 días."
- **Humand** ya no está en el mapa: solo da el link/acceso a CICLO (usuario y contraseña). Diferencia a recalcar: el Bazar de Humand no tiene stock en tiempo real ni subasta.

**Números de la presentación.** Viven solo en la presentación y en la skill de Claude, no en el repo. En el código, la calculadora de retorno (`roiCfg`) usa supuestos editables.

**Entregables (fuera del repo, Katia los tiene).** Presentación de 6 láminas (estructura de Coach Claudia: portada con pregunta, 7 integrantes + mentor con espacios para foto; storytelling; propuesta de valor; viaje del usuario dentro de CICLO con pantallas reales y rombos "¿Existen compradores?" / "¿Existen instituciones donatarias?"; proyecto de inversión; video), video de 56 s sin voz + guion para ElevenLabs, y logos. Tema visual: videojuego retro con personajes pixel.

**Demo en vivo.** Administrador › Mis pendientes › "Preparar equipo del demo" (`prepDemo`): deja un equipo de la clínica del primer ingeniero por diagnosticar, borra su venta y pone la cuenta de prueba en su ciudad. Se sigue con una pestaña por perfil; `S.demoEq` (ID del activo) se comparte.

**Pendientes.**
1. Video estilo **tráiler** (referencia que Katia va a mandar): ElevenLabs con voz y letras en pantalla; quizá también una versión tráiler del viaje del usuario.
2. Katia: pasar `feat/cicla-bazar` a `main` (o poner `RAMA:'feat/cicla-bazar'` en `Actualizar.gs`), correr `actualizarDesdeGitHub` y dar el permiso `script.send_mail`.
3. Confirmar el salario mínimo 2026.

**Claves internas que NO se renombran** (si cambian, se pierde lo guardado y las contraseñas): `cicla-v1`, `cicla-sesion`, `cicla-viendo`, sal `cicla|`, cachés `cicla_*`, propiedad `CICLA_EST_V`. Cuenta de prueba: `prueba@ciclo.mx` / `ciclo2026`.

## Regla A de precio (21 dic 2026)
- `startAuction(e,min,dias,auto)` arranca la subasta sola en el cierre diario; `aucMin(e)` da el precio de salida; `enVenta(e)` dice si sigue en el Bazar.
- Se quitó "Bajar precio" del formulario "Equipo sin venta"; el manejador `pct`/`amt` de `runAct` queda sin uso.
- Config: `rondas:1`, `subastaMin:.625`, `plazo.sinVenta:7`, `plazo.subasta:3`.

## Reportes (20 dic 2026)

Pantalla `VIEWS.reportes` (menú de Administrador, Activo Fijo y Dirección), en `/* REPORTES (formato de Activo Fijo) */` de `app.js`.
- **Lo que dicen los reportes de Activo Fijo:** constante `HIST` con totales reales agregados de equipo de cómputo (CPU, laptop, monitor), sin nombres, series ni números de activo. 2026: 162 vendidos ($108,012) y 317 destruidos (154 CPU, 3 laptops, 160 monitores). 2025: 134 vendidos ($87,289) y 449 destruidos. 72 bajas de destrucción pendientes desde feb–mar 2025 (20 son CPU o monitor). Katia autorizó publicar estos totales.
- **¿Cuánto se pudo recuperar con CICLO?** destruidos × % que servía × % que se vende × precio. Editable en `C().hist` (`histCfg`): 50 %, 70 %, CPU $775 (precio de colaborador), monitor $580 y laptop $3,447 (promedios reales). 2026 ≈ $77,900; 2025 ≈ $110,400. El 50 % es supuesto: ningún reporte registra si el equipo encendía.
- **Descargas con datos del demo:** `exportVentas` (25 columnas del reporte de Activo Fijo + hojas por año, mes, tipo, comprador y clínica) y `exportBajas` (formato BAJAS AF, BAJAS PENDIENTES con días esperando, Indicadores). Fechas dd/mm/aaaa; NO. DIARIO y asiento quedan vacíos para Contabilidad; números de activo de prueba `EQCOMP000…`.
- Para la presentación: la fila "venta de 200 equipos al año $108,500" casi coincide con lo ya vendido en 2026 sin CICLO; conviene presentarla como validación, no como ganancia nueva.

## Cambio a CICLO (dic 2026)

CICLO = **Control Integral de Cómputo y Logística Operativa**. Problema que resuelve: *¿cómo evitar la acumulación de equipo de cómputo de retiro inmediato y asegurar su disposición final oportuna (donación, venta o destrucción)?*

- **Sin integración con Humand.** Humand solo tendrá el ícono que abre CICLO entre sus aplicativos. Se quitaron las pantallas que imitaban a Humand, los modos "Hoy / Con integración", el anexo de integración y la publicación manual de Activo Fijo.
- **Bazar dentro de CICLO** (`VIEWS.bazar`): el comprador crea su cuenta (nombre, correo, contraseña, ciudad, centro de trabajo; número de empleado opcional), confirma su correo y solo ve los equipos de **su ciudad**. Al apartar, el equipo deja de mostrarse en el Bazar. En el detalle de cada equipo se ve cuántas personas lo están viendo.
- **Compra:** sin firma del jefe. El comprador acepta el formato SGC-N4-60 con una casilla, transfiere y sube su comprobante en **1 día hábil**. Factura **siempre a público en general**. Máximo **2 equipos por persona al año**. Se quitó la regla de devoluciones pendientes.
- **Perfiles:** Administrador, Ingeniero (solo sus clínicas), Activo Fijo, Ingresos, Facturación, Fiscal, Dirección y Comprador. Se quitó "Sistemas corporativo". El administrador asigna clínicas a cada ingeniero en Reglas › Clínicas por ingeniero.
- **Correos con botón:** cada paso avisa por correo a quien sigue (`mailTo`, `mailReq`), con botones que abren CICLO en el pendiente (`?abrir=SOL-…`) o autorizan directo (`&ok=1`, precio sugerido y visto bueno). En el archivo local son simulados (bandeja "Correos"); publicado en Apps Script salen de verdad (`enviarCorreo` en `Code.gs`) solo a correos registrados en CICLO. Correos de las áreas en Reglas › Correos de notificación.
- **Alerta preventiva al ingeniero** por correo (`avisoPreventivo`) con lo que lee del inventario de Sistemas (AppSheet).
- **Estado compartido en tiempo real:** publicado, el proceso se guarda en la pestaña "Estado" de la hoja (`getEstado` / `setEstado` con versión y candado) y cada navegador revisa cambios cada 5 s. Las fotos van en la pestaña "Fotos". En el archivo local se sincroniza entre pestañas del mismo navegador.
- **Viaje del usuario** nuevo (`VIEWS.viaje`), sin Humand. Reemplaza la pantalla "Escenarios".
- **Fechas del inventario siempre día/mes/año** (`isMDY` devuelve falso).
- Clave de `localStorage`: `cicla-v1`. El archivo único ahora es `dist/CICLO.html`.


## Qué es

Demo funcional del proyecto LAI (Líderes de Alto Impacto) de Salud Digna. Su objetivo es reducir el rezago de equipo de cómputo sustituido en clínicas vendiéndolo localmente a colaboradores, en lugar de destruirlo. También cubre destrucción certificada y donación. Tiene un segundo módulo de inventario de Sistemas por colaborador con carta responsiva (SGC-N4-347).

- **Es un demo**, no un sistema productivo. Sirve para presentarlo a dirección y mentores, y para mostrarle a Humand cómo debería funcionar la integración.
- Si dirección lo aprueba, el desarrollo real se hace internamente. La autora original (Katia) no lo mantiene después del diplomado.
- Todos los datos son inventados. El inventario demo se genera con semilla fija y usa el formato real de la vista de equipos de AppSheet de Sistemas.

## Qué hace hoy (v9.1)

| Área | Qué hay |
|---|---|
| Datos | Inventario en formato AppSheet: 29 columnas, mismo orden. Demo: 50 clínicas, 883 registros (667 vigentes y 216 históricos). |
| Carga | Arrastrar el CSV o XLSX exportado de AppSheet, o leer un archivo de Drive desde Apps Script, con revisión cada 5 min y al volver a la pestaña. La actualización conserva el proceso de venta en curso. |
| Exportar | XLSX en formato AppSheet, con ESTATUS actualizado según la etapa (vendido → VENDIDO, etc.) y las columnas ESTATUS ACTIVO 360, PRECIO AUTORIZADO y FOLIO VENTA. |
| Flujo | Diagnóstico del ingeniero → precio (tabulador) → Bazar en Humand → compra, firma, depósito, factura y entrega. Si no se vende en 15 días: baja de precio, subasta, destrucción o donación. |
| Recorrido | Vista "Recorrido de un equipo": diagrama por bloques (Detección → Diagnóstico → Precio → Bazar → Compra y firmas → Pago → Ingresos → Facturación → Entrega, y ramal sin venta: subasta, destrucción, donación). Modo ejemplo con escenarios para presentar; botón "Ver recorrido" en cada equipo muestra su etapa real. No modifica el inventario. |
| Traza | Solo en Apps Script: cada evento de la bitácora se agrega como fila en la pestaña "Traza" del mismo Sheets del inventario (`appendTraza` / `getTraza` en `Code.gs`). En Recorrido: "Generar venta de ejemplo en la hoja", "Volcar ventas simuladas del demo" y, por equipo, "Ver traza de este equipo". Restablecer el demo no escribe filas. Con Sheets, el aviso de cambios del inventario usa una huella de su pestaña, así que escribir la traza no lo recarga. |
| Perfiles | Selector "Ver como": Administrador, accesos de Sistemas por clínica (pocos escenarios por defecto: 1 clínica con pendientes, 1 con ventas, 2 de la misma ciudad y una zona) y las áreas que actúan dentro de Activo 360: Facturación y Fiscal. El acceso se define por clínicas; el ingeniero a cargo puede cambiar ("Accesos por clínica"). Activo Fijo, Ingresos, colaborador y jefe actúan en Humand. |
| Hoja de pruebas | Si el script está ligado a un Sheets y `FILE_ID` queda vacío, lee ese mismo Sheets. Acepta la vista de AppSheet o la plantilla anterior de Activo 360 (`ID_ACTIVO`, `CLINICA`, `COSTO_ADQUISICION`…), como la pestaña INVENTARIO de "Activo 360 data". |
| Fuente única | El inventario se lee solo de la hoja de Google Sheets (sin carga manual, plantilla ni exportación en la vista Inventario; queda "Actualizar ahora"). En la interfaz no se menciona AppSheet: se usa "inventario" y "hoja de inventario". |
| Estructura (15 nov) | Menú de 5 entradas por rol: Mis pendientes, Equipos, Salidas sin venta, Panel y Reglas. 8 perfiles en "Estás viendo como": Administrador, ingeniero de clínica, Activo Fijo, Ingresos, Facturación, Fiscal, Sistemas corporativo y Dirección. "Mis pendientes" es la pantalla de inicio: una tarjeta por equipo con un solo botón. Las maquetas de Humand, el recorrido y los anexos quedan bajo "Modo presentación" (solo administrador). El módulo Inventario de Sistemas (activos por colaborador y carta responsiva) está apartado: el código sigue en `app.js`, sin entrada en el menú. Plan completo: auditoría por etapas del 15 nov 2026 (documento "Activo 360 · Auditoría etapa 1"). |
| Formularios (15 nov) | Diagnóstico en pasos (Destino, Estado, Evidencia) con una foto obligatoria y borrador automático; el ingeniero ya no ve el precio. Primero se pregunta si la clínica necesita el equipo: reutilizar va antes que vender. Activo Fijo define el precio (captura el valor del equipo, el tabulador propone, precio en pesos cerrados con IVA incluido), puede regresar el equipo al ingeniero con una pregunta o decidir no venderlo. "Equipo sin venta" con cuatro opciones, motivo obligatorio y máximo dos rondas. Reutilización y destrucción requieren visto bueno de Activo Fijo (solicitud `VB`). Cierres con documento: acta de reasignación, factura de donataria más acta de recepción, certificado de destrucción. Ingresos registra cuenta o motivo. Entrega con accesorios del diagnóstico y foto. Todo en `/* FORMULARIOS */` de `app.js` (`openReq`, `fPrecio`, `fDecision`, `fVB`, `fDeposito`, `fDonFact`, `fReuso`, `fDonEnt`, `fRecoleccion`, `fCert`). |
| Escenarios y Humand (15 nov) | La pantalla `recorrido` ahora es "Escenarios": lista `SCN` con 11 casos (3 para la presentación, 8 para explorar), selector desplegable y ventana `openSc()` con los pasos en orden, quién actúa, dónde, plazo y documento. `recSteps(e,R)` arma los pasos. Dos modos de Humand en `S.hm` (`hmMode()`, `hmSeg()`): "Hoy" (Activo Fijo publica con el texto de `fPublicar`, pendiente "Publicaciones por subir a Humand" cuando `e.posted===false`) y "Con integración". El colaborador puede cancelar su compra y el jefe puede no autorizar; en ambos casos el equipo se libera con `release()`. |
| Pulido (15 nov) | Expediente en tres bloques dentro de `openEq`: Avance, Documentos (`docsOf(e)` marca lo que falta según la salida) y Bitácora; el ingeniero no ve precios. Panel: cuatro números y dos gráficas arriba, y el resto completo dentro de "Más indicadores" (`#panmore`, estado en `S.panMore`). "Congelado" pasó a "Apartado". La vida útil cumplida es aviso, no urgencia. Formularios y ventana de pasos ajustados a celular. |
| Alertas | Vista propia, campana con contador y recuadro en el panel. Urgentes, por atender y avisos. |
| Interfaz | Estilo cristal, modo claro y oscuro, menú lateral izquierdo con logo sin fondo, saludo al abrir con nombre y hora. |
| Simulación | Fecha demo fija `T0 = 2026-10-13` y botón de cierre del día. Con datos reales, la fecha es la de hoy. |

## Reglas de negocio que no deben cambiarse sin consultarlo

- **Vida útil (dic 2026):** computadoras, **5 años desde el lanzamiento del procesador** (`launchYear`: generación Intel, serie Ryzen, Core Ultra, AMD A); si no se reconoce el procesador, `INSTALACION + 5 años`. Monitores y accesorios siguen por instalación.
- **Plan anual de renovación** (`VIEWS.plan`, admin y Dirección): equipos que cumplen en el año, repartidos en 3 a 6 fases equilibradas, clínicas completas por fase, primero las que tienen equipo almacenado. Al guardarlo (`S.plan`, compartido), cada ingeniero recibe sus fases por correo y la alerta preventiva sale 30 días antes de su fase. Los equipos ya vencidos siempre alertan.
- **Estatus del inventario (`stInv`):** operativo o activo entra al ciclo; mantenimiento o espera de garantía no alerta; almacenado o resguardo es prioridad; destrucción, venta, donación y transferencia son historial.
- **Auditoría de tester y tiburón (dic 2026):** el diagnóstico pide marcar el borrado seguro del disco para vender (sin folio: se hace y listo); quien diagnostica una clínica no puede comprar su equipo; en Reglas › Correos de notificación se puede exigir dominio institucional y apagar el modo demostración (el administrador entra con `?perfil=admin`); el Panel tiene la calculadora "¿En cuánto tiempo se paga CICLO?" con supuestos editables (`roiCfg`, `roiCard`); el ingeniero no ve montos en bitácora ni alertas (`sinPrecio`); la subasta la gana la oferta más alta de quien todavía puede comprar.
- **Tiempos (dic 2026): máximo una semana** del diagnóstico a la entrega. Diagnóstico y precio el día 1; Bazar días 1 a 3 (1 día de prioridad para la clínica); transferencia 1 día hábil; Ingresos, Facturación y entrega 1 día cada uno. Si no se vende en 7 días: hasta 2 rondas de 3 días (baja de precio o subasta, `plazo.ronda`, `e.rounds`). Después: si funciona y hay donataria autorizada, se dona; si no funciona o no hay donataria, va a reciclaje (no cuesta). Donar o destruir solo se habilita al terminar las rondas; Activo Fijo ya no tiene "No vender" al definir el precio. Unos 15 días desde que se publica en el Bazar. Activo Fijo también puede publicar en subasta desde el día 1 (dura la semana de venta; si nadie oferta, siguen las rondas). El Bazar muestra el stock en tiempo real. `migCfg` (ver 3) actualiza estados guardados.
- **Tabulador de precios (equipo de cómputo, v10):** el diagnóstico da el % de vida útil (100 menos puntos por cada falla, editables). Opción A ≥50% (30% de descuento, 20% adicional al colaborador), B 30–49% (50% y 30%), C ≤29% (70% y 40%). Precio con dcto. = valor en libros × (1 − %); precio colaborador = ese precio × (1 − % colaborador). El Bazar muestra ambos y se cobra el de colaborador. Valor en libros: columna `VALOR_LIBROS` si existe; si no, `COSTO_ADQUISICION` depreciado en línea recta (mínimo 10%); si tampoco hay costo, valor de referencia ($1,384). Accesorios siguen con su precio máximo. La clave de `localStorage` es `cicla-v1`.
- **Estatus de AppSheet al cargar:**
  - ACTIVO y RESGUARDO entran al ciclo normal.
  - PLAN DE RENOVACION / ENVIADO A CSI entra como "Por diagnosticar" (CONFIRMADO).
  - VENDIDO, DESTRUIDO y TRANSFERIDO quedan como históricos.
- **Ingeniero responsable:** la columna `USUARIO`. Si viene vacía, se usa el más frecuente de la clínica.
- **Compra:**
  - Compra quien tiene cuenta con correo confirmado; solo ve los equipos de su ciudad, con 1 día de prioridad para el personal de la clínica.
  - Al apartar acepta el formato SGC-N4-60 (sin firma del jefe) y el equipo deja de mostrarse en el Bazar.
  - Tiene 1 día hábil para transferir y subir el comprobante, o el equipo se libera.
  - Factura siempre a público en general. Máximo 2 equipos por persona al año.
- **Ingresos** se llama así (no Cobranza). Tiene 4 cuentas y siempre pide comprobante.
- **Facturación** recibe un correo y adjunta la factura. **Fiscal** pertenece a Jurídico.
- **Avisos:** todos por correo, con botón que abre el pendiente. Humand solo tiene el acceso a CICLO.
- **Montos de recuperación:** se muestran conservadores, sin sumas espectaculares.

## Pendientes conocidos

0. **Apps Script ya probado (13 nov 2026):** el proyecto ligado a "Activo 360 data" guarda los 15 archivos y la URL de prueba (`/dev`) carga completa leyendo la pestaña INVENTARIO. Hubo que cargar Xlsx1-5 y App1-3 como `<script type="text/plain">` (ver `CLAUDE.md`). Falta crear una versión nueva de la implementación para la URL pública.
1. **No se pudo guardar el proyecto en el editor de Apps Script** ("no se puede guardar, intente más tarde"). Falló desde el primer archivo, así que no es por tamaño: el proyecto pesa unos 2.2 MB y el límite práctico ronda 10 MB. Causa probable: varias cuentas de Google abiertas en el navegador, o la red corporativa. Prueba sugerida: ventana de incógnito con una sola cuenta y proyecto creado desde Drive. **Sin confirmar.**
2. **Decisiones posteriores que esta versión todavía no implementa:**
   - El inventario vive en un Google Sheets de la cuenta corporativa de Salud Digna y el Apps Script va ligado a esa hoja, con lectura y escritura (no solo lectura de un archivo).
   - Sin exportaciones XLSX.
   - Acceso para cualquier cuenta de Salud Digna.
   - Pantalla de inicio con dos tarjetas: equipo de cómputo e inventario.
   - Inventario por colaborador con datos inventados: laptops Lenovo y HP, diademas, monitores.
3. Si se elimina la exportación XLSX, se puede quitar `vendor/xlsx.full.min.js` (1.2 MB) y Apps Script queda en 6 archivos. Revisar antes que la carga de archivos tampoco lo necesite.
4. **Fechas:** siempre día/mes/año (decisión de dic 2026). El inventario tecnológico lee sus CSV sin `asText`, así que ahí SheetJS interpreta las fechas antes que `normDate`.
5. **Guardado del avance:** local en `localStorage` (`cicla-v1`) y, publicado, en la pestaña "Estado". Si cambia la estructura de `S`, hay que subir la versión de la clave. Si dos personas guardan al mismo tiempo, gana la primera y a la segunda se le avisa que se cargó lo más reciente.
6. **Seguridad del demo:** el selector "Estás viendo como" sigue abierto a todos y las contraseñas se guardan con hash en el estado compartido. Para producción: acceso por cuenta institucional validado en el servidor.
7. **Documentos:** de comprobantes, facturas, actas y certificados solo se guarda el nombre del archivo.

## Estructura

```
activo-360/
├─ CLAUDE.md                   instrucciones para Claude Code
├─ HANDOFF.md                  este documento
├─ src/
│  ├─ shell.html               HTML base con marcadores {{STYLES}} {{LOGO}} {{SCRIPTS}}
│  ├─ styles.css               estilos (bloque cristal al final)
│  ├─ app.js                   toda la lógica (1,320 líneas, por secciones)
│  ├─ assets/logo.png          logo sin fondo
│  └─ data/
│     ├─ clinicas.json         directorio de 265 clínicas (nombre, división, zona, estado, servicios, apertura)
│     └─ appsheet_demo.json    inventario demo {cols, rows} en formato AppSheet
├─ vendor/xlsx.full.min.js     SheetJS (no editar)
├─ appscript/Code.gs           servidor de Apps Script (doGet, include, lectura del archivo en Drive)
├─ tools/
│  ├─ build.py                 src → dist/CICLO.html + dist/appscript/ (15 archivos)
│  ├─ validate.py              abre ambas versiones en Chromium y recorre todas las vistas
│  └─ gen_demo_data.py         regenera appsheet_demo.json (semilla fija)
└─ dist/                       generado; no editar a mano
```

## Cómo se publica en Apps Script

**Con el actualizador (recomendado):** el proyecto tiene `Actualizar.gs` (copia en `appscript/Actualizar.gs`). Ejecuta `actualizarDesdeGitHub`: descarga los 15 archivos de `activo-360/dist/appscript/` de la rama `main`, conserva el bloque `CONFIG` y el manifiesto. Luego Implementar › Administrar implementaciones › Editar › Nueva versión. Requisitos: API de Apps Script activada, proyecto de Google Cloud propio y en `appsscript.json` los permisos `spreadsheets`, `drive`, `script.external_request`, `script.projects`, `userinfo.email` y, para los correos reales, `script.send_mail`. El archivo principal debe llamarse `Code` (no `Código`).

**A mano:**

1. Ejecuta `python3 tools/build.py`.
2. Crea en Apps Script los 15 archivos de `dist/appscript/` con el mismo nombre: `Code` es de tipo Script y el resto HTML.
3. En `Code.gs`, pon en `FILE_ID` el ID del archivo de AppSheet en Drive. Vacío, usa los datos demo.
4. Ve a Implementar > Aplicación web.

Si un archivo quedó cortado al pegarlo, la página muestra un aviso rojo con su nombre.

## Correos tipo solicitud y respaldo de pestañas (14 dic 2026)
- Las solicitudes llegan como tarjeta (logo, renglones de datos, estado "Pendiente", caja "Responde la solicitud"). Se aprueba desde el correo: precio (PRECIO), visto bueno (VB) y depósito (DEPOSITO, elige la cuenta con un clic). Enlace `?abrir=SOL-…&r=ap`; "Rechazar" abre la solicitud en CICLO. Las demás (factura, agenda, decisión, donación) traen "Atender en CICLO".
- `probarCorreo()` en Code.gs: se ejecuta una vez desde el editor para autorizar el envío y mandar un correo de prueba a ti y a los correos registrados.
- Botones de perfil del demo: además de `?como=`, dejan el perfil en localStorage (`ciclo-como`, 15 s) por si la URL pierde el parámetro.

## Venta con váucher, factura a Activo Fijo y 3 correos al comprador (14 dic 2026)
- El váucher y la factura se guardan como archivo: en Apps Script van a Drive (`CICLO · Ventas/<folio>`, `guardarArchivo`/`getArchivo`, descripción "CICLO") y viajan adjuntos en el correo del área (`tarjeta.adjuntos`). En el archivo local quedan en el navegador (`ciclo-arch-*`).
- Ingresos ve el váucher dentro de "Validar depósito" (y en el correo, adjunto).
- Nueva etapa `SALIDA` (solicitud SALIDA, área AF): Facturación adjunta el CFDI → se envía a Activo Fijo → AF revisa la factura y autoriza la salida (botón en CICLO o "Autorizar salida" desde el correo) → AGENDA al ingeniero.
- Correos al comprador de su compra: solo 3 (apartaste/deposita en 1 día con cuenta y concepto; recibimos tu pago; ya puedes recoger con fecha, hora e ingeniero + gracias). Se quitó el de factura y el de entrega registrada. Se conserva el aviso de apartado liberado.
- Reglas › Correos: correo de Sistemas (respaldo) y casilla para mandar todos los avisos de ingenieros ahí (demo); cuenta para depósitos editable (banco, titular, CLABE).
- Botones de ejemplo: "Usar comprobante de ejemplo" (comprador) y "Usar factura de ejemplo" (Facturación) generan una imagen con los datos de la venta.
- Solicitud de factura: al confirmar Ingresos el depósito, CICLO llena el "Formato solicitud de factura" (mismos campos que el Excel de Facturación: empresa, forma 03, PUE, S01, público en general, régimen 616, RFC genérico, CP, clínica, concepto con NS, clave SAT por tipo, # activo, precio sin IVA, IVA, total y observaciones), lo guarda como .xlsx y lo manda adjunto en el correo a Facturación. Empresa y CP se configuran en Reglas › Correos de notificación. El ejemplo real que mandó Katia NO está en el repo (trae datos personales).

## Alerta preventiva al ingeniero y "Emitir CFDI" (dic 2026)
- Causa del correo que no llegaba: la alerta preventiva solo se generaba en "Cierre del día", que corre en silencio (quedaba como "Simulado"), y los ingenieros del demo tienen correos @demo, que nunca se envían.
- Ahora: si el correo del ingeniero es de ejemplo o falta, se usa el correo de respaldo de Sistemas (Reglas › Correos de notificación). Vale para la alerta y para "Agendar entrega".
- "Ejecutar cierre del día" sí envía la alerta preventiva real. Nuevo botón en Administración: "Enviar alertas preventivas ahora" (reenvía las que solo quedaron simuladas).
- El correo de alerta lista los equipos (activo, modelo, clínica), hasta 15.
- Textos: la solicitud de Facturación se llama "Emitir CFDI" y el botón del correo "Adjuntar el CFDI".

## Revisión fiscal desde el correo (dic 2026)
- Jurídico (Fiscal) responde la revisión de la factura de donación desde el correo: "Sin observaciones" la cierra con un clic (`mailAct`, tipo REVFIS); "Tengo observaciones" abre CICLO.
- La pantalla de confirmación tras aprobar desde el correo (`doneBox`) pregunta "¿Quieres ver el detalle de esta solicitud?" con el botón "Entrar a CICLO".

## Demo para recorrer las áreas (dic 2026)
- **Ingenieros de ejemplo por región:** `engList` (v3) reparte las 50 clínicas por división y zona, de 4 a 6 por ingeniero (10 ingenieros). Solo se regenera si los ingenieros guardados son los de ejemplo (`engsAuto`: ids `ACC-n` y correo `@demo.`); los que vienen de la pestaña Ingenieros de la hoja no se tocan.
- **Clínica del demo** (`S.demoClin`, compartido): selector en Mis pendientes › Demo en vivo. "Preparar equipo del demo" toma el equipo de esa clínica y a su ingeniero.
- **Modo presentación** (`S.presenta`, compartido): la campana y los pendientes solo muestran el equipo del demo y la alerta de su clínica (`presenta()`, filtro en `alerts` y `tasksFor`). El panel no cambia.
- **Equipos de ejemplo en el Bazar** (`bazarEjemplos`): hasta 6 publicados por ciudad en las 8 ciudades con más clínicas (uno con precio rebajado y, en 3 ciudades, uno en subasta). Sin correos; no toca la clínica del demo.

## Alerta preventiva a un mes (dic 2026)
- `ALERTA_DIAS=30` (antes 90): `baseSt`, `soon` y la alerta preventiva por correo usan un mes antes de que el equipo cumpla 5 años. Un solo correo por ingeniero con todos sus equipos.
- Textos de KPIs, banner y correo dicen "un mes"; la exportación usa la columna `ALERTA_1M`.
- El módulo de inventario TI (asignaciones a colaboradores, `tiSoon`) sigue en 90 días: es otro proceso.
