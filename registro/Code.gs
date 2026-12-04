/**
 * Registro BIM RIGHT – BIM NOW · Life City BIM Management Hub
 *
 * Recibe el formulario de la landing (nombre, correo), guarda la inscripción
 * en una hoja de Google Sheets y envía el correo de confirmación con el
 * enlace al calendario y al dashboard del curso.
 *
 * Despliegue: ver registro/README.md
 */

const CONFIG = {
  evento: 'BIM RIGHT – BIM NOW',
  fechaTexto: 'viernes 4 de diciembre de 2026, 12:00 m. (hora Colombia)',
  calendario: 'https://calendar.google.com/calendar/event?action=TEMPLATE&tmeid=MWNkZHJuN3RiMzBpczZ2NnA3NDZjdm11amogcHJveWVjdG9zQGxpZmVjaXR5LmNvbS5jbw&tmsrc=proyectos%40lifecity.com.co',
  dashboard: 'https://proyectos-lifecity.github.io/cursos-bim/#descargas',
  meet: 'https://meet.google.com/fmj-mkkr-may',
  whatsapp: 'https://chat.whatsapp.com/FXsFkLFmAFcAwAmFYeg9pR',
  landing: 'https://proyectos-lifecity.github.io/cursos-bim/bim-right-bim-now/',
  remitente: 'Life City BIM Management Hub',
  responderA: 'proyectos@lifecity.com.co',
  hoja: 'Inscritos'
};

/* CRM de Life City (Firestore del proyecto lifecity-crm-inv, colección leadsBim).
   Mismo id que usa la landing (bimright_ + SHA-256 del correo), así nunca se duplica un inscrito. */
const CRM = {
  proyecto: 'lifecity-crm-inv',
  apiKey: 'AIzaSyCJrvlMujfkXNXzFACUd9RVbJOYpA-gHqI', // clave pública web (la seguridad está en firestore.rules)
  coleccion: 'leadsBim',
  // La landing empezó a escribir al CRM por su cuenta el 3 dic 2026 ~19:00 (con ids aleatorios).
  // sincronizarCRM() solo sube los inscritos anteriores a esa hora, para no duplicarlos.
  landingDesde: new Date('2026-12-03T19:00:00-05:00')
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = (e && e.parameter) || {};
    const nombre = String(p.nombre || '').trim().slice(0, 120);
    const correo = String(p.correo || '').trim().toLowerCase().slice(0, 160);
    if (p.empresa) return json_({ ok: true }); // campo trampa anti-bots
    if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
      return json_({ ok: false, error: 'Nombre o correo no válido' });
    }

    const sh = hoja_();
    const correos = sh.getLastRow() > 1
      ? sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]))
      : [];
    const yaInscrito = correos.indexOf(correo) !== -1;
    if (!yaInscrito) {
      sh.appendRow([new Date(), nombre, correo, String(p.origen || 'landing')]);
      try {
        guardarEnCRM_(nombre, correo, String(p.pagina || CONFIG.landing), String(p.utm || ''));
        sh.getRange(sh.getLastRow(), 5).setValue('Sí');
      } catch (errCrm) {
        sh.getRange(sh.getLastRow(), 5).setValue('Error: ' + String(errCrm).slice(0, 200));
      }
    }

    enviarCorreo_(nombre, correo);
    return json_({ ok: true, duplicado: yaInscrito });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, servicio: 'registro ' + CONFIG.evento });
}

function hoja_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Inscritos · ' + CONFIG.evento);
    props.setProperty('SHEET_ID', ss.getId());
  }
  let sh = ss.getSheetByName(CONFIG.hoja);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(CONFIG.hoja);
    sh.appendRow(['Fecha de inscripción', 'Nombre', 'Correo', 'Origen', 'CRM']);
    sh.setFrozenRows(1);
  }
  if (sh.getRange(1, 5).getValue() !== 'CRM') sh.getRange(1, 5).setValue('CRM');
  return sh;
}

function enviarCorreo_(nombre, correo) {
  const n = escapar_(nombre.split(' ')[0]);
  const asunto = 'Inscripción confirmada · Masterclass ' + CONFIG.evento;
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0e1714">
    <div style="border:2px solid #0e1714">
      <div style="background:#0b6b45;color:#ffffff;padding:20px 24px">
        <div style="font-size:13px">Life City BIM Management Hub</div>
        <div style="font-size:28px;font-weight:800;line-height:1.1;margin-top:6px">BIM RIGHT – BIM NOW</div>
      </div>
      <div style="padding:22px 24px;font-size:15px;line-height:1.55">
        <p style="margin:0 0 12px">Hola ${n}, tu inscripción a la masterclass quedó confirmada.</p>
        <table style="border-collapse:collapse;width:100%;font-size:15px;margin:6px 0 18px">
          <tr><td style="border-top:1px solid #0e1714;padding:8px 0;color:#4d5a55;width:110px">Fecha</td><td style="border-top:1px solid #0e1714;padding:8px 0"><b>${CONFIG.fechaTexto}</b></td></tr>
          <tr><td style="border-top:1px solid #0e1714;padding:8px 0;color:#4d5a55">Modalidad</td><td style="border-top:1px solid #0e1714;padding:8px 0">Virtual y gratuita</td></tr>
          <tr><td style="border-top:1px solid #0e1714;border-bottom:1px solid #0e1714;padding:8px 0;color:#4d5a55">Temario</td><td style="border-top:1px solid #0e1714;border-bottom:1px solid #0e1714;padding:8px 0">Coordinación en Revit · BIMvision e IFC · Plugins propios en Revit · Revit + Claude vía MCP</td></tr>
        </table>
        <p style="margin:0 0 10px"><b>1.</b> Guarda el evento en tu calendario. Trae el enlace de conexión: <a href="${CONFIG.meet}" style="color:#0b6b45;font-weight:bold">${CONFIG.meet}</a></p>
        <p style="margin:0 0 18px"><a target="_blank" href="${CONFIG.calendario}"><img border="0" src="https://calendar.google.com/calendar/images/ext/gc_button1_es-419.gif" alt="Google Calendar"></a></p>
        <p style="margin:0 0 10px"><b>2.</b> Únete al grupo de WhatsApp de la masterclass: avisos, enlace y material.</p>
        <p style="margin:0 0 18px"><a href="${CONFIG.whatsapp}" style="display:inline-block;background:#0b6b45;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 18px">Unirme al grupo de WhatsApp</a></p>
        <p style="margin:0 0 10px"><b>3.</b> Guarda en tus favoritos la página del curso BIM: videos de Revit, MEP, coordinación y Navisworks, y las descargas del Clash Resolver: el dashboard 3D de cruces críticos de Calma Haven y las skills de Claude.</p>
        <p style="margin:0 0 18px"><a href="${CONFIG.dashboard}" style="display:inline-block;border:2px solid #0b6b45;color:#0b6b45;text-decoration:none;font-weight:bold;padding:10px 18px">Abrir la página del curso</a></p>
        <p style="margin:0;color:#4d5a55;font-size:13px">Conéctate 5 minutos antes. Si tienes preguntas, responde a este correo.<br>Juan David Barona · Life City BIM Management Hub · Cali, Colombia</p>
      </div>
    </div>
  </div>`;
  const texto = `Hola ${nombre.split(' ')[0]}, tu inscripción a la masterclass ${CONFIG.evento} quedó confirmada.\n\n` +
    `Fecha: ${CONFIG.fechaTexto}\nModalidad: virtual y gratuita\n\n` +
    `Agrega el evento a tu calendario: ${CONFIG.calendario}\nEnlace de conexión (Google Meet): ${CONFIG.meet}\n\n` +
    `Grupo de WhatsApp de la masterclass: ${CONFIG.whatsapp}\n\n` +
    `Página del curso BIM (guárdala en favoritos) y descargas del Clash Resolver (cruces críticos de Calma Haven y skills de Claude): ${CONFIG.dashboard}\n\n` +
    `Juan David Barona · Life City BIM Management Hub`;
  MailApp.sendEmail({
    to: correo,
    subject: asunto,
    body: texto,
    htmlBody: html,
    name: CONFIG.remitente,
    replyTo: CONFIG.responderA
  });
}

/** Crea el lead en el CRM. Si ese correo ya está (mismo id), no hace nada. */
function guardarEnCRM_(nombre, correo, pagina, utm) {
  const hex = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, correo.toLowerCase(), Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
  const base = 'projects/' + CRM.proyecto + '/databases/(default)/documents';
  const t = v => ({ stringValue: String(v || '') });
  const fields = {
    empresa: t(''), contacto: t(nombre.slice(0, 120)), cargo: t(''), celular: t(''), correo: t(correo.toLowerCase().slice(0, 160)), ciudad: t(''),
    servicio: t('Otro'), proyecto: t(''), tipo: t('Masterclass BIM RIGHT'), area: { integerValue: '0' }, disciplinas: t(''), mensaje: t(''),
    origen: t('Masterclass BIM RIGHT – BIM NOW'), pagina: t(pagina.slice(0, 300)), utm: t(utm.slice(0, 300)), etapa: t('nuevo')
  };
  const res = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/' + base + ':commit?key=' + CRM.apiKey, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ writes: [{
      update: { name: base + '/' + CRM.coleccion + '/bimright_' + hex.slice(0, 24), fields: fields },
      currentDocument: { exists: false },
      updateTransforms: [{ fieldPath: 'creado', setToServerValue: 'REQUEST_TIME' }]
    }] })
  });
  const code = res.getResponseCode(), txt = res.getContentText();
  if (code === 200) return 'creado';
  // Ya existía (la landing lo creó primero): Firestore responde precondición fallida, o 403
  // porque las reglas no dejan sobrescribir un lead. Ninguno de los dos es un error del registro.
  if (/ALREADY_EXISTS|FAILED_PRECONDITION/.test(txt)) return 'existía';
  if (code === 403) return 'existía o sin permiso';
  throw new Error('CRM ' + code + ': ' + txt.slice(0, 300));
}

/**
 * Ejecútala UNA vez desde el editor (no necesita nueva implementación):
 * sube al CRM los inscritos de la hoja que aún no están, y marca la columna CRM.
 */
function sincronizarCRM() {
  const sh = hoja_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return Logger.log('No hay inscritos.');
  const filas = sh.getRange(2, 1, n, 5).getValues();
  let subidos = 0, omitidos = 0;
  filas.forEach((r, i) => {
    const [fecha, nombre, correo, , crm] = r;
    if (crm) return;
    const celda = sh.getRange(i + 2, 5);
    if (fecha instanceof Date && fecha >= CRM.landingDesde) { celda.setValue('Sí (landing)'); omitidos++; return; }
    try { celda.setValue('Sí (' + guardarEnCRM_(String(nombre), String(correo), CONFIG.landing, '') + ')'); subidos++; }
    catch (e) { celda.setValue('Error: ' + String(e).slice(0, 200)); }
  });
  Logger.log('Subidos al CRM: ' + subidos + ' · ya cargados por la landing: ' + omitidos);
}

function escapar_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Ejecuta esta función una vez desde el editor para autorizar permisos y probar el correo. */
function probar() {
  hoja_();
  enviarCorreo_('Prueba', CONFIG.responderA);
}
