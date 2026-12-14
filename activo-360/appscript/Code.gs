/**
 * CICLO · Control Integral de Cómputo y Logística Operativa · Apps Script
 * Archivos del proyecto: Code.gs, Index.html, Estilos.html, Xlsx1-5.html, Datos1-3.html, Logo.html, App1-3.html
 *
 * Inventario: CICLO lee la hoja con el formato de la vista de equipos de AppSheet (FILE_ID o la hoja ligada).
 * Estado compartido: el proceso (diagnósticos, precios, apartados, pagos, cuentas de compradores, correos) se guarda
 * en la pestaña "Estado" de la misma hoja; así todos ven lo mismo y el Bazar se actualiza solo. Las fotos van en "Fotos".
 * Correos reales: necesitan el permiso https://www.googleapis.com/auth/script.send_mail en appsscript.json.
 * Publicar: Implementar > Administrar implementaciones > Editar > Nueva versión.
 */
const CONFIG = {
  FILE_ID: '',      // ID del archivo en Drive; vacío = la hoja a la que está ligado este script
  SHEET_NAME: '',   // pestaña a leer; vacío = la primera (en la hoja del demo es INVENTARIO)
  POLL_MIN: 5,      // cada cuántos minutos revisa si el archivo cambió
  SIMULAR_VENTAS: true  // demo: al cargar la hoja, agrega ventas de ejemplo sobre esos equipos para que el panel muestre números
};

/** Archivo del inventario: FILE_ID o, si está vacío, el Sheets que contiene este script. */
function feedId_() {
  if (CONFIG.FILE_ID) return CONFIG.FILE_ID;
  try { const ss = SpreadsheetApp.getActiveSpreadsheet(); return ss ? ss.getId() : ''; } catch (e) { return ''; }
}

function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  const prm = (e && e.parameter) || {};
  // Solo los parámetros de los enlaces de los correos, como texto
  t.params = ['abrir', 'ok', 'confirmar', 'compras', 'vista', 'perfil', 'como', 'r'].filter(k => prm[k]).map(k => k + '=' + encodeURIComponent(String(prm[k]).slice(0, 80))).join('&');
  t.appUrl = urlApp_();
  t.feedOn = !!feedId_();
  t.pollMin = CONFIG.POLL_MIN;
  t.simOn = !!CONFIG.SIMULAR_VENTAS;
  t.userName = nombreUsuario_();
  return t.evaluate()
    .setTitle('CICLO · Salud Digna')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

/** Nombre para el saludo, a partir del correo (katia.barraza@... -> Katia). */
function nombreUsuario_() {
  try {
    const mail = Session.getActiveUser().getEmail() || '';
    const n = mail.split('@')[0].split(/[._-]/)[0];
    return n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : '';
  } catch (e) { return ''; }
}

/** Datos del archivo para saber si cambió (se consulta cada POLL_MIN minutos). */
function getFeedInfo() {
  if (!feedId_()) return { ok: false, msg: 'Configura FILE_ID en Code.gs con el ID de la hoja de inventario' };
  const f = DriveApp.getFileById(feedId_());
  const mime = f.getMimeType();
  if (mime === MimeType.GOOGLE_SHEETS) {
    // Huella solo de la pestaña del inventario: escribir en "Traza" no debe recargar el inventario.
    const ss = SpreadsheetApp.openById(feedId_());
    const sh = CONFIG.SHEET_NAME ? ss.getSheetByName(CONFIG.SHEET_NAME) : ss.getSheets()[0];
    const dig = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(sh ? sh.getDataRange().getValues() : []));
    return { ok: true, name: f.getName(), mime: mime, updated: Utilities.base64Encode(dig) };
  }
  return { ok: true, name: f.getName(), mime: mime, updated: f.getLastUpdated().getTime() };
}

/** Contenido del archivo: Google Sheets -> filas; Excel/CSV -> archivo en base64 (lo lee el navegador). */
function getFeedData() {
  const f = DriveApp.getFileById(feedId_());
  const mime = f.getMimeType();
  if (mime === MimeType.GOOGLE_SHEETS) {
    const ss = SpreadsheetApp.openById(feedId_());
    const sh = CONFIG.SHEET_NAME ? ss.getSheetByName(CONFIG.SHEET_NAME) : ss.getSheets()[0];
    if (!sh) throw new Error('No existe la pestaña "' + CONFIG.SHEET_NAME + '"');
    const tz = ss.getSpreadsheetTimeZone();
    const vals = sh.getDataRange().getValues();
    const head = vals.shift().map(h => String(h).trim());
    const rows = vals.filter(r => r.some(v => v !== '' && v !== null)).map(r => {
      const o = {};
      head.forEach((h, i) => {
        if (!h) return;
        const v = r[i];
        o[h] = v instanceof Date ? Utilities.formatDate(v, tz, /MODIFICADO/i.test(h) ? 'dd/MM/yyyy HH:mm:ss' : 'dd/MM/yyyy') : String(v);
      });
      return o;
    });
    return { rows: rows, name: f.getName(), mime: mime };
  }
  return { b64: Utilities.base64Encode(f.getBlob().getBytes()), name: f.getName(), mime: mime, sheet: CONFIG.SHEET_NAME };
}

/* ================= Traza en Google Sheets =================
 * Cada evento del proceso (diagnóstico, precio, compra, firmas, depósito, factura, entrega...) se agrega
 * como una fila en la pestaña "Traza". Solo para el demo: los datos son inventados.
 * La pestaña "Traza" se crea dentro del mismo Sheets del inventario; la pestaña del inventario no se toca.
 * Archivo que se usa, en este orden:
 *   1. TRAZA_ID, si lo llenas (ID de otro Google Sheets).
 *   2. La hoja a la que está ligado este script (Extensiones > Apps Script desde la hoja del inventario).
 *   3. CONFIG.FILE_ID, si es un Google Sheets.
 *   4. Si no hay ninguno, se crea "CICLO · Traza (demo)" en tu Drive y se recuerda su ID.
 */
const TRAZA = {
  TRAZA_ID: '',     // opcional
  PESTANA: 'Traza',
  COLS: ['Registrado', 'Fecha del demo', 'Folio', 'ID activo', 'Equipo', 'Clínica', 'Etapa', 'Responsable', 'Dónde', 'Evento', 'Origen']
};

function trazaHoja_() {
  let ss = null;
  if (TRAZA.TRAZA_ID) ss = SpreadsheetApp.openById(TRAZA.TRAZA_ID);
  if (!ss) { try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; } }
  if (!ss && CONFIG.FILE_ID) {
    try { if (DriveApp.getFileById(CONFIG.FILE_ID).getMimeType() === MimeType.GOOGLE_SHEETS) ss = SpreadsheetApp.openById(CONFIG.FILE_ID); } catch (e) { ss = null; }
  }
  if (!ss) {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty('TRAZA_ID');
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
    if (!ss) { ss = SpreadsheetApp.create('CICLO · Traza (demo)'); props.setProperty('TRAZA_ID', ss.getId()); }
  }
  let sh = ss.getSheetByName(TRAZA.PESTANA);
  if (!sh) {
    sh = ss.insertSheet(TRAZA.PESTANA, ss.getNumSheets()); // al final: la primera pestaña sigue siendo el inventario
    sh.getRange(1, 1, 1, TRAZA.COLS.length).setValues([TRAZA.COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return { ss: ss, sh: sh };
}

/** Agrega filas a la traza. rows: arreglo de arreglos de texto, sin la columna "Registrado". */
function appendTraza(rows) {
  if (!rows || !rows.length) return { ok: true, n: 0 };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const t = trazaHoja_();
    const now = Utilities.formatDate(new Date(), t.ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm:ss');
    const n = TRAZA.COLS.length;
    const vals = rows.map(r => [now].concat(r.slice(0, n - 1).map(v => String(v == null ? '' : v))).concat(Array(Math.max(0, n - 1 - r.length)).fill('')));
    t.sh.getRange(t.sh.getLastRow() + 1, 1, vals.length, n).setValues(vals);
    return { ok: true, n: vals.length, url: t.ss.getUrl() + '#gid=' + t.sh.getSheetId() };
  } finally { lock.releaseLock(); }
}

/** Traza de un equipo (por ID activo) o de un folio. Devuelve solo texto. */
function getTraza(id) {
  const t = trazaHoja_();
  const url = t.ss.getUrl() + '#gid=' + t.sh.getSheetId();
  const last = t.sh.getLastRow();
  if (last < 2) return { ok: true, url: url, rows: [] };
  const tz = t.ss.getSpreadsheetTimeZone();
  const vals = t.sh.getRange(2, 1, last - 1, TRAZA.COLS.length).getValues();
  const key = String(id || '').trim();
  const rows = vals.filter(r => !key || String(r[3]) === key || String(r[2]) === key)
    .map(r => r.map(v => v instanceof Date ? Utilities.formatDate(v, tz, 'dd/MM/yyyy HH:mm:ss') : String(v)));
  return { ok: true, url: url, rows: rows };
}

/* ================= Ingenieros y clínicas =================
 * Pestaña "Ingenieros" del mismo Sheets: ID | Nombre | Correo | Clínicas (separadas por " | ").
 * Si el correo de quien entra coincide con un ingeniero, la herramienta abre en su perfil (solo sus clínicas).
 */
const ING_COLS = ['ID', 'Nombre', 'Correo', 'Clínicas'];
function ingHoja_() {
  const ss = trazaHoja_().ss;
  let sh = ss.getSheetByName('Ingenieros');
  if (!sh) {
    sh = ss.insertSheet('Ingenieros', ss.getNumSheets());
    sh.getRange(1, 1, 1, ING_COLS.length).setValues([ING_COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function getIngenieros() {
  let email = '';
  try { email = Session.getActiveUser().getEmail() || ''; } catch (e) {}
  const sh = ingHoja_(), last = sh.getLastRow();
  const rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, ING_COLS.length).getValues().filter(r => r[0] && r[1]).map(r => r.map(String));
  return { rows: rows, email: email };
}
function saveIngenieros(rows) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ingHoja_(), last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, ING_COLS.length).clearContent();
    if (rows && rows.length) sh.getRange(2, 1, rows.length, ING_COLS.length).setValues(rows.map(r => ING_COLS.map((_, i) => String(r[i] == null ? '' : r[i]))));
    return { ok: true, n: rows ? rows.length : 0 };
  } finally { lock.releaseLock(); }
}

/* ================= Estado compartido ================= */
const EST = { PESTANA: 'Estado', TROZO: 45000, PROP: 'CICLA_EST_V' };
function estHoja_() {
  const ss = trazaHoja_().ss;
  let sh = ss.getSheetByName(EST.PESTANA);
  if (!sh) { sh = ss.insertSheet(EST.PESTANA, ss.getNumSheets()); sh.getRange(1, 1).setValue('No editar: estado compartido de CICLO'); }
  return sh;
}
function estVersion_() { return +(PropertiesService.getScriptProperties().getProperty(EST.PROP) || 0); }
/** Devuelve el estado si cambió desde la versión v (v = -1 lo trae siempre). */
function getEstado(v) {
  const cur = estVersion_();
  if (+v === cur && cur > 0) return { v: cur, same: true };
  if (!cur) return { v: 0, json: '' };
  const sh = estHoja_(), n = sh.getLastRow() - 1;
  const json = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])).join('') : '';
  return { v: cur, json: json };
}
/** Guarda el estado solo si nadie lo cambió desde la versión base; si sí, devuelve el más reciente. */
function setEstado(base, json) {
  if (typeof json !== 'string' || json.length > 8000000) return { ok: false, v: estVersion_(), msg: 'Estado no válido' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const cur = estVersion_();
    if (+base !== cur) { const r = getEstado(-1); r.ok = false; return r; }
    const sh = estHoja_(), rows = [];
    for (let i = 0; i < json.length; i += EST.TROZO) rows.push([json.slice(i, i + EST.TROZO)]);
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 1).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
    const v = cur + 1;
    PropertiesService.getScriptProperties().setProperty(EST.PROP, String(v));
    CacheService.getScriptCache().remove('cicla_dest');
    return { ok: true, v: v };
  } finally { lock.releaseLock(); }
}

/* ================= Fotos ================= */
function fotosHoja_() {
  const ss = trazaHoja_().ss;
  let sh = ss.getSheetByName('Fotos');
  if (!sh) { sh = ss.insertSheet('Fotos', ss.getNumSheets()); sh.getRange(1, 1, 1, 2).setValues([['ID', 'Foto']]).setFontWeight('bold'); }
  return sh;
}
function guardarFoto(id, data) {
  id = String(id || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  if (!id || typeof data !== 'string' || !/^data:image\/(jpeg|png);base64,/.test(data) || data.length > 49000) return { ok: false };
  const sh = fotosHoja_();
  if (sh.createTextFinder(id).matchEntireCell(true).findNext()) return { ok: true };
  sh.appendRow([id, data]);
  return { ok: true };
}
function getFoto(id) {
  const c = fotosHoja_().createTextFinder(String(id || '')).matchEntireCell(true).findNext();
  return c ? String(c.offset(0, 1).getValue()) : '';
}

/* ================= Quién está viendo un artículo del Bazar ================= */
function verArticulo(id, sesion) {
  const cache = CacheService.getScriptCache(), k = 'cicla_ver_' + String(id).replace(/[^\w-]/g, '').slice(0, 60);
  const now = Date.now();
  let m = {};
  try { m = JSON.parse(cache.get(k) || '{}'); } catch (e) { m = {}; }
  m[String(sesion).slice(0, 20)] = now;
  Object.keys(m).forEach(s => { if (now - m[s] > 15000) delete m[s]; });
  cache.put(k, JSON.stringify(m), 60);
  return Object.keys(m).length;
}

/* ================= Correos reales ================= */
function urlApp_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
/** Solo a correos que CICLO conoce: áreas configuradas, ingenieros y cuentas de compradores. */
function destinatarios_() {
  const cache = CacheService.getScriptCache(), c = cache.get('cicla_dest');
  if (c) return JSON.parse(c);
  const out = [];
  try {
    const s = JSON.parse(getEstado(-1).json || '{}');
    Object.values((s.cfg && s.cfg.correos) || {}).forEach(x => out.push(x));
    (s.cuentas || []).forEach(u => out.push(u.email));
    (s.engs || []).forEach(g => out.push(g.correo));
  } catch (e) {}
  try { getIngenieros().rows.forEach(r => out.push(r[2])); } catch (e) {}
  const L = out.map(x => String(x || '').trim().toLowerCase()).filter(Boolean);
  cache.put('cicla_dest', JSON.stringify(L), 60);
  return L;
}
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
/* ================= Archivos de la venta (váucher y factura) =================
   Se guardan en Drive, en "CICLO · Ventas/<folio>", y viajan adjuntos en el correo del área.
   Solo se leen o adjuntan archivos que CICLO creó (descripción "CICLO"). */
function carpetaVentas_(folio) {
  const it = DriveApp.getFoldersByName('CICLO · Ventas');
  const raiz = it.hasNext() ? it.next() : DriveApp.createFolder('CICLO · Ventas');
  const n = String(folio || '').replace(/[^\w.-]/g, '').slice(0, 40) || 'sin-folio';
  const sub = raiz.getFoldersByName(n);
  return sub.hasNext() ? sub.next() : raiz.createFolder(n);
}
function guardarArchivo(folio, nombre, data) {
  const m = /^data:(application\/pdf|image\/png|image\/jpeg|text\/xml|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet);base64,([A-Za-z0-9+\/=]+)$/.exec(String(data || ''));
  if (!m) return { ok: false, msg: 'solo se aceptan PDF, XML, PNG, JPG o Excel' };
  const bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 8 * 1024 * 1024) return { ok: false, msg: 'el archivo pesa más de 8 MB' };
  const nom = String(nombre || 'archivo').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  const f = carpetaVentas_(folio).createFile(Utilities.newBlob(bytes, m[1], nom));
  f.setDescription('CICLO');
  return { ok: true, id: f.getId() };
}
function archivoCiclo_(id) {
  try { const f = DriveApp.getFileById(String(id || '')); return f.getDescription() === 'CICLO' ? f : null; } catch (e) { return null; }
}
function getArchivo(id) {
  const f = archivoCiclo_(id);
  if (!f) return null;
  const b = f.getBlob(), t = b.getContentType();
  return { name: f.getName(), mime: t, data: 'data:' + t + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
/* Correo tipo "solicitud": datos en renglones, estado y botones para responder sin entrar a CICLO. */
function tarjetaHtml_(t, url) {
  const F = 'font-family:Segoe UI,Arial,sans-serif;';
  const link = a => url ? esc_(url + '?' + String(a || '').replace(/[^\w=&.-]/g, '')) : '#';
  const logo = '<span style="font-size:26px;font-weight:800;letter-spacing:1px"><span style="color:#0B5E3A">CIC</span><span style="color:#1A9A8A">L</span><span style="color:#E3A21A">O</span></span>';
  const fila = (k, v) => '<tr><td style="padding:4px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f3;border-radius:10px"><tr><td style="' + F + 'padding:12px 16px;font-size:13px;color:#5d6e65;width:42%">' + esc_(k) + '</td><td style="' + F + 'padding:12px 16px;font-size:14px;color:#16231c;font-weight:600;text-align:right">' + v + '</td></tr></table></td></tr>';
  const estado = t.estado ? fila('Estado', '<span style="display:inline-block;padding:3px 12px;border-radius:999px;background:#fdf0d3;color:#8a5a00;font-size:12px;font-weight:700">' + esc_(t.estado) + '</span>') : '';
  const datos = (t.datos || []).slice(0, 22).map(d => fila(d[0], esc_(d[1]))).join('') + estado;
  const acc = (t.acciones || []).slice(0, 3).map(b => '<a href="' + link(b.a) + '" style="' + F + 'display:inline-block;margin:6px 6px 0;padding:11px 26px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;' + (b.k === 'no' ? 'border:1.5px solid #c9d3ce;color:#16231c;background:#ffffff' : 'background:#0b7a48;color:#ffffff;border:1.5px solid #0b7a48') + '">' + esc_(b.t) + '</a>').join('');
  const caja = acc ? '<tr><td style="padding:18px 0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e1e7e4;border-radius:12px"><tr><td style="' + F + 'padding:16px;text-align:center"><div style="font-size:15px;font-weight:700;color:#16231c;margin-bottom:6px">' + esc_(t.caja || 'Responde la solicitud') + '</div>' + (t.nota ? '<div style="font-size:12px;color:#5d6e65;margin-bottom:4px">' + esc_(t.nota) + '</div>' : '') + acc + '</td></tr></table></td></tr>' : '';
  const ver = t.ver ? '<tr><td style="' + F + 'padding:18px 0 0;font-size:13px;color:#5d6e65;text-align:center">También puedes entrar a CICLO y ver la solicitud en detalle. <a href="' + link(t.ver) + '" style="color:#0b7a48;font-weight:700;text-decoration:none">Ir a CICLO →</a></td></tr>' : '';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f6"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">' +
    '<tr><td style="background:#eef6f1;padding:22px;text-align:center">' + logo + '</td></tr>' +
    '<tr><td style="padding:24px 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    '<tr><td style="' + F + 'font-size:22px;font-weight:800;color:#16231c;text-align:center;padding-bottom:14px">' + esc_(t.titulo || 'Solicitud') + '</td></tr>' +
    (t.hola ? '<tr><td style="' + F + 'font-size:14px;color:#16231c;padding-bottom:14px;line-height:1.5">' + esc_(t.hola) + '</td></tr>' : '') +
    datos + caja + ver + '</table></td></tr>' +
    '<tr><td style="' + F + 'padding:14px;font-size:11px;color:#8a9a91;text-align:center;border-top:1px solid #eef1ef">Correo automático de CICLO · Salud Digna. No respondas a este mensaje.</td></tr>' +
    '</table></td></tr></table>';
}
/* Ejecútala una vez desde el editor: pide el permiso de enviar correos y te manda uno de prueba
   a ti y a los correos registrados en Reglas › Correos de notificación. Revisa también Spam. */
function probarCorreo() {
  const yo = Session.getEffectiveUser().getEmail();
  const lista = [yo].concat(destinatarios_()).filter((c, i, a) => c && a.indexOf(c) === i).slice(0, 15);
  const t = { titulo: 'Correo de prueba', hola: 'Si te llegó este correo, CICLO ya puede enviar avisos a esta dirección.', datos: [['Enviado a', ''], ['Fecha', new Date().toLocaleString('es-MX')]], estado: 'Prueba', ver: 'perfil=admin' };
  const res = lista.map(c => { t.datos[0][1] = c; try { MailApp.sendEmail({ to: c, subject: '[CICLO] Correo de prueba', htmlBody: tarjetaHtml_(t, urlApp_()), name: 'CICLO · Salud Digna' }); return 'Enviado: ' + c; } catch (err) { return 'Falló ' + c + ': ' + err.message; } });
  Logger.log(res.join('\n') + '\nCorreos que quedan hoy: ' + MailApp.getRemainingDailyQuota());
  return res;
}
function enviarCorreo(to, asunto, lineas, botones, tarjeta) {
  to = String(to || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { ok: false, msg: 'correo no válido' };
  if (destinatarios_().indexOf(to) < 0) return { ok: false, msg: 'el correo no está registrado en CICLO' };
  if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, msg: 'se acabó la cuota diaria de correos' };
  const url = urlApp_();
  const L = (lineas || []).slice(0, 12).map(l => '<p style="margin:0 0 10px">' + esc_(l) + '</p>').join('');
  const B = (botones || []).slice(0, 3).map((b, i) => url ? '<a href="' + esc_(url + '?' + String(b.a || '').replace(/[^\w=&.-]/g, '')) + '" style="display:inline-block;margin:6px 8px 0 0;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;' + (i ? 'border:1px solid #0b7a48;color:#0b7a48' : 'background:#0b7a48;color:#ffffff') + '">' + esc_(b.t) + '</a>' : '').join('');
  const html = tarjeta ? tarjetaHtml_(tarjeta, url) : '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;color:#16231c"><div style="font-size:22px;font-weight:800;color:#0b7a48">CICLO</div><div style="font-size:12px;color:#5d6e65;margin-bottom:16px">Control Integral de Cómputo y Logística Operativa · Salud Digna</div>' + L + '<div style="margin-top:8px">' + B + '</div><p style="margin-top:22px;font-size:11px;color:#5d6e65">Correo automático de CICLO. No respondas a este mensaje.</p></div>';
  const adj = ((tarjeta && tarjeta.adjuntos) || []).slice(0, 3).map(archivoCiclo_).filter(Boolean).map(f => f.getBlob());
  MailApp.sendEmail({ to: to, subject: String(asunto || 'CICLO').slice(0, 180), htmlBody: html, name: 'CICLO · Salud Digna', attachments: adj });
  return { ok: true };
}
