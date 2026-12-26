import type { H3Event } from 'h3'
import { configServidor, enProduccion } from './config'

export async function exigirTurnstile(event: H3Event, token: string) {
  const secreto = configServidor().turnstileSecret
  if (!secreto) {
    if (enProduccion()) {
      throw createError({ statusCode: 503, statusMessage: 'Falta la clave secreta de Turnstile' })
    }
    return
  }
  if (!token) {
    throw createError({ statusCode: 400, statusMessage: 'Completa la verificación antes de registrar' })
  }
  const cuerpo = new URLSearchParams()
  cuerpo.set('secret', secreto)
  cuerpo.set('response', token)
  const ip = getRequestHeader(event, 'cf-connecting-ip') || getRequestHeader(event, 'x-forwarded-for')
  const ipCliente = ip?.split(',')[0]?.trim()
  if (ipCliente) cuerpo.set('remoteip', ipCliente)
  const respuesta = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: cuerpo
  })
  const resultado = (await respuesta.json()) as { success?: boolean }
  if (!resultado.success) {
    throw createError({ statusCode: 400, statusMessage: 'La verificación no es válida. Intenta de nuevo.' })
  }
}
