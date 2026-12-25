import nodemailer from 'nodemailer'
import type { Lugar, ReporteLugar } from '../../shared/lugar'

const MOTIVOS: Record<string, string> = {
  'datos-viejos': 'Los datos están viejos',
  'datos-incorrectos': 'La dirección u horario no coinciden',
  cerrado: 'El lugar está cerrado'
}

function mailConfig() {
  const config = useRuntimeConfig()
  const user = String(config.smtpUser || '').trim()
  const pass = String(config.smtpPass || '').trim()
  const from = String(config.smtpFrom || user).trim()
  const to = String(config.reportEmailTo || 'voleyfuego@gmail.com').trim()
  const host = String(config.smtpHost || 'smtp.gmail.com').trim()
  const port = Number(config.smtpPort || 465)
  return { user, pass, from, to, host, port }
}

export async function enviarCorreoReporte(lugar: Lugar, reporte: ReporteLugar) {
  const { user, pass, from, to, host, port } = mailConfig()
  if (!user || !pass) {
    console.warn(
      'Correo de reporte omitido: faltan NUXT_SMTP_USER y NUXT_SMTP_PASS. El reporte se guardó igual.'
    )
    return { enviado: false, motivo: 'sin-credenciales' as const }
  }
  if (!from.includes('@') || !to.includes('@')) {
    console.warn(
      'Correo de reporte omitido: NUXT_SMTP_FROM o NUXT_SMTP_USER debe ser un correo válido.'
    )
    return { enviado: false, motivo: 'remitente-invalido' as const }
  }

  const motivo = MOTIVOS[reporte.motivo] || reporte.motivo
  const detalle = reporte.detalle || '(sin detalle)'
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  })

  await transporter.sendMail({
    from,
    to,
    subject: `Reporte de ${lugar.nombre}`,
    text: [
      `Llegó un reporte de un lugar en voleicito.`,
      '',
      `Lugar: ${lugar.nombre}`,
      `Id: ${lugar.id}`,
      `Distrito: ${lugar.distrito}`,
      `Dirección: ${lugar.direccion}`,
      `Motivo: ${motivo}`,
      `Detalle: ${detalle}`,
      `Fecha: ${reporte.creadoEn}`
    ].join('\n')
  })

  return { enviado: true as const }
}
