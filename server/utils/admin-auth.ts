import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

const COOKIE = 'voleicito_edicion'

function secretoAdmin() {
  return String(useRuntimeConfig().adminPassword || '').trim()
}

function iguales(a: string, b: string) {
  const left = createHash('sha256').update(a).digest()
  const right = createHash('sha256').update(b).digest()
  return timingSafeEqual(left, right)
}

function tokenEdicion(secreto: string) {
  return createHmac('sha256', secreto).update('voleicito-edicion').digest('hex')
}

export function edicionConfigurada() {
  return secretoAdmin().length > 0
}

export function passwordAdminValida(password: string) {
  const secreto = secretoAdmin()
  if (!secreto) return false
  return iguales(password, secreto)
}

export function abrirSesionEdicion(event: H3Event) {
  const secreto = secretoAdmin()
  if (!secreto) {
    throw createError({ statusCode: 403, statusMessage: 'La edición está cerrada' })
  }
  const protocolo = getRequestHeader(event, 'x-forwarded-proto') || getRequestURL(event).protocol
  setCookie(event, COOKIE, tokenEdicion(secreto), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: protocolo === 'https' || protocolo === 'https:'
  })
}

export function edicionActiva(event: H3Event) {
  const secreto = secretoAdmin()
  if (!secreto) return false
  const cookie = getCookie(event, COOKIE) || ''
  return Boolean(cookie) && iguales(cookie, tokenEdicion(secreto))
}

export function exigirEdicion(event: H3Event) {
  const secreto = secretoAdmin()
  if (!secreto) {
    throw createError({ statusCode: 403, statusMessage: 'La edición está cerrada' })
  }
  const cookie = getCookie(event, COOKIE) || ''
  const esperado = tokenEdicion(secreto)
  if (!cookie || !iguales(cookie, esperado)) {
    throw createError({ statusCode: 401, statusMessage: 'Necesitas la contraseña de edición' })
  }
}

export function cerrarSesionEdicion(event: H3Event) {
  deleteCookie(event, COOKIE, { path: '/' })
}
