/**
 * Activo 360 · Actualizador desde GitHub
 * Copia los 15 archivos de activo-360/dist/appscript/ (rama main) a este proyecto.
 * Conserva este archivo, el manifiesto appsscript.json y el bloque CONFIG de Code.gs.
 *
 * Uso: elige la función actualizarDesdeGitHub y da Ejecutar.
 * Después: Implementar > Administrar implementaciones > Editar (lápiz) > Versión: Nueva versión > Implementar.
 */
const ACT = {
  REPO: 'back2010/katia_dashboards',
  RAMA: 'main',
  RUTA: 'activo-360/dist/appscript/',
  ARCHIVOS: ['Code.gs', 'Index.html', 'Estilos.html', 'Xlsx1.html', 'Xlsx2.html', 'Xlsx3.html', 'Xlsx4.html', 'Xlsx5.html',
             'Datos1.html', 'Datos2.html', 'Datos3.html', 'Logo.html', 'App1.html', 'App2.html', 'App3.html']
};

function actualizarDesdeGitHub() {
  const api = 'https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + '/content';
  const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };

  // 1. Contenido actual del proyecto
  const cur = UrlFetchApp.fetch(api, { headers: auth, muteHttpExceptions: true });
  if (cur.getResponseCode() !== 200) throw new Error('No se pudo leer el proyecto (' + cur.getResponseCode() + '). ¿Activaste la API de Apps Script en script.google.com/home/usersettings? ' + cur.getContentText().slice(0, 300));
  const files = JSON.parse(cur.getContentText()).files || [];
  const byName = {};
  files.forEach(f => byName[f.name] = f);

  // 2. Descargar del repo (?t= evita la caché de GitHub)
  const t = Date.now();
  const reqs = ACT.ARCHIVOS.map(a => ({ url: 'https://raw.githubusercontent.com/' + ACT.REPO + '/' + ACT.RAMA + '/' + ACT.RUTA + a + '?t=' + t, muteHttpExceptions: true }));
  const res = UrlFetchApp.fetchAll(reqs);
  const nuevos = {};
  res.forEach((r, i) => {
    const a = ACT.ARCHIVOS[i];
    if (r.getResponseCode() !== 200) throw new Error('No se pudo descargar ' + a + ' (' + r.getResponseCode() + '). No se cambió nada.');
    const src = r.getContentText('UTF-8');
    if (!src.trim()) throw new Error(a + ' llegó vacío. No se cambió nada.');
    nuevos[a] = src;
  });

  // 3. Conservar el bloque CONFIG que ya tienes en Code.gs (FILE_ID, SHEET_NAME, POLL_MIN, SIMULAR_VENTAS)
  const reCfg = /const CONFIG = \{[\s\S]*?\n\};/;
  const cfgActual = byName.Code && byName.Code.source.match(reCfg);
  if (cfgActual && reCfg.test(nuevos['Code.gs'])) nuevos['Code.gs'] = nuevos['Code.gs'].replace(reCfg, () => cfgActual[0]);

  // 4. Reemplazar o agregar; lo demás (este archivo, appsscript.json) se queda igual
  Object.keys(nuevos).forEach(a => {
    const name = a.replace(/\.(gs|html)$/, ''), type = /\.gs$/.test(a) ? 'SERVER_JS' : 'HTML';
    byName[name] = { name: name, type: type, source: nuevos[a] };
  });
  const out = Object.keys(byName).map(k => ({ name: byName[k].name, type: byName[k].type, source: byName[k].source }));

  const up = UrlFetchApp.fetch(api, { method: 'put', contentType: 'application/json', headers: auth, payload: JSON.stringify({ files: out }), muteHttpExceptions: true });
  if (up.getResponseCode() !== 200) throw new Error('No se pudo guardar (' + up.getResponseCode() + '): ' + up.getContentText().slice(0, 300));
  Logger.log('Listo: ' + ACT.ARCHIVOS.length + ' archivos actualizados desde GitHub (' + ACT.RAMA + '). CONFIG conservado: ' + (cfgActual ? 'sí' : 'no') + '. Recarga el editor y crea una nueva versión de la implementación.');
}
