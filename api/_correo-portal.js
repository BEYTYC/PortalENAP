/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/* Diseño único de los correos del Portal (el de Generación de Promedios Académicos): encabezado azul con escudo,
   etiqueta del módulo, título, cuerpo, botón redondeado y pie gris. Todos los envíos del Portal usan esta función. */
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const P = (t) => `<p style="font-size:14.5px;color:#334155;margin:0 0 10px">${t}</p>`;

/* Botón «a prueba de Outlook»: Outlook de escritorio (motor de Word) ignora el borde redondeado y el relleno de un enlace; para él se dibuja un rectángulo redondeado (VML) y los demás clientes usan el enlace normal. */
function botonCorreo(url, texto) {
  const txt = esc(texto || 'Abrir el Portal'), ancho = Math.max(150, Math.round(String(txt).replace(/&[a-z#0-9]+;/g, 'x').length * 7.8 + 56));
  return `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(url)}" style="height:40px;v-text-anchor:middle;width:${ancho}px" arcsize="50%" stroke="f" fillcolor="#0b3d66"><w:anchorlock/><v:textbox inset="0,0,0,0"><center style="color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:600;line-height:36px;mso-line-height-rule:exactly;mso-height-rule:exactly;height:36px">${txt}</center></v:textbox></v:roundrect><![endif]-->
<!--[if !mso]><!-->
<a href="${esc(url)}" target="_blank" style="display:inline-block;background:#0b3d66;color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:600;line-height:36px;height:36px;padding:0 26px;border-radius:18px;text-decoration:none"><font color="#ffffff"><span style="color:#ffffff;text-decoration:none">${txt}</span></font></a>
<!--<![endif]-->`;
}

/* o: { modulo (etiqueta en mayúsculas), titulo, cuerpo (HTML), lista (texto[]),
        boton: { texto, url } | false, pie (texto), pre (texto oculto de vista previa) } */
function correoPortal(o) {
  o = o || {};
  const base = (process.env.PORTAL_URL ? new URL(process.env.PORTAL_URL).origin : 'https://enap.vercel.app') + '/';
  const logo = base + 'assets/escudo.png';
  const url = (o.boton && o.boton.url) || base;
  const pre = o.pre ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${esc(o.pre)}</div>` : '';
  const li = (o.lista || []).length ? `<ul style="font-size:14.5px;color:#334155;margin:0 0 14px;padding-left:22px">${o.lista.map((x) => `<li style="margin:2px 0">${esc(x)}</li>`).join('')}</ul>` : '';
  const boton = o.boton === false ? '' : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td>
${botonCorreo(url, o.boton && o.boton.texto)}
</td></tr></table>`;
  return `${pre}<div style="background:#f4f6f8;padding:24px 0;font-family:'Aptos Display',Aptos,'Segoe UI',Arial,sans-serif;color:#212529">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #d9e2ec;border-radius:14px;overflow:hidden">
<tr><td style="background:#0b3d66;border-bottom:3px solid #c9a227;padding:16px 24px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:14px"><img src="${esc(logo)}" alt="" height="42" style="display:block;height:42px"></td><td style="color:#ffffff"><div style="font-size:16px;font-weight:600;line-height:1.25">Portal de Servicios Digitales - Oficina de Estadística</div><div style="font-size:12px;opacity:.85">Escuela Naval de Cadetes “Almirante Padilla”</div></td></tr></table></td></tr>
<tr><td style="padding:26px 28px 8px">
<div style="font-size:12px;letter-spacing:.2em;color:#8a6d0b;font-weight:700">${esc(String(o.modulo || 'OFICINA DE ESTADÍSTICA').toUpperCase())}</div>
<h2 style="margin:8px 0 14px;font-size:21px;color:#062a4a;font-weight:600">${esc(o.titulo || '')}</h2>
${o.cuerpo || ''}
${li}${o.extra || ''}
${boton}
</td></tr>
<tr><td style="background:#f8fafc;border-top:1px solid #e3eaf1;padding:14px 28px;font-size:12px;color:#7b8794;line-height:1.5">${o.pie ? esc(o.pie) + ' ' : ''}Este mensaje fue enviado automáticamente desde el Portal de Servicios Digitales - Oficina de Estadística de la Escuela Naval de Cadetes “Almirante Padilla”. Por favor no responda a este correo.</td></tr>
</table></div>`;
}
module.exports = { correoPortal, P, esc, botonCorreo };
