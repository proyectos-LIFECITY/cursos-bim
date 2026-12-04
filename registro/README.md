# Registro BIM RIGHT – BIM NOW

`Code.gs` recibe el formulario de la landing (`bim-right-bim-now/`), guarda cada inscripción en una hoja de Google Sheets y envía el correo de confirmación desde la cuenta que lo despliega (proyectos@lifecity.com.co), con el enlace al calendario y al dashboard del curso.

## Despliegue (una sola vez, con la cuenta proyectos@lifecity.com.co)

1. Abre https://script.google.com y crea un proyecto nuevo llamado `Registro BIM RIGHT`.
2. Borra el contenido de `Código.gs` y pega todo `Code.gs`. Guarda.
3. En la barra de funciones elige `probar` y pulsa **Ejecutar**. Acepta los permisos (Sheets y envío de correo). Debe llegarte un correo de prueba a proyectos@lifecity.com.co y crearse en tu Drive la hoja `Inscritos · BIM RIGHT – BIM NOW`.
4. **Implementar → Nueva implementación →** tipo **Aplicación web**.
   - Ejecutar como: **Yo** (proyectos@lifecity.com.co)
   - Quién tiene acceso: **Cualquier usuario**
5. Copia la URL que termina en `/exec`.
6. Pégala en `bim-right-bim-now/index.html`, en la línea `const REGISTRO_URL = '';`, y publica.

Si cambias el código después, usa **Implementar → Gestionar implementaciones → Editar → Nueva versión** para mantener la misma URL.

## Límites

Una cuenta de Google Workspace puede enviar unos 1.500 correos al día con MailApp (una cuenta gmail.com gratuita, unos 100). Los correos repetidos no se duplican en la hoja, pero sí reciben el correo otra vez.

## Si el correo sale en «Enviados» pero no llega
lifecity.com.co tiene DMARC `p=quarantine` pero no tiene SPF ni DKIM publicados, así que Gmail/Workspace del
destinatario manda el correo a spam o cuarentena. Arreglo (una vez, en GoDaddy, que administra el DNS):

1. **SPF**: registro TXT en `@` → `v=spf1 include:_spf.google.com ~all`
2. **DKIM**: Google Admin → Aplicaciones → Google Workspace → Gmail → *Autenticar correo electrónico* → generar
   registro (2048 bits) → copiar el TXT `google._domainkey` a GoDaddy → volver a Admin y pulsar *Iniciar autenticación*.

## CRM de Life City
Cada inscrito queda como lead en el CRM (Firestore `lifecity-crm-inv`, colección `leadsBim`, origen
«Masterclass BIM RIGHT – BIM NOW»), con un documento por correo (`bimright_` + SHA-256 del correo), así que
nunca se duplica aunque la persona se inscriba dos veces. Lo escriben dos caminos con el mismo id:

1. **La landing**, desde el navegador, apenas se envía el formulario (activo ya, sin pasos extra).
2. **El Apps Script** (`guardarEnCRM_` en `doPost`), de respaldo si el navegador bloquea Firestore. Marca la
   columna **CRM** de la hoja. Para activarlo: pega el `Code.gs` nuevo y haz
   **Implementar → Gestionar implementaciones → Editar → Nueva versión** (la URL `/exec` no cambia).

**Inscritos anteriores**: tras pegar el código, elige `sincronizarCRM` y pulsa **Ejecutar** una vez (acepta el
permiso de «conectarse a un servicio externo»). Sube al CRM a quienes se inscribieron antes del 3 dic 19:00, que
es cuando la landing empezó a escribir al CRM, y marca el resto como «Sí (landing)».
