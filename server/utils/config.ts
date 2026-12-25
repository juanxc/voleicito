export function textoConfig(valor: unknown) {
  return String(valor || '').trim()
}

export function configServidor() {
  const config = useRuntimeConfig()
  return {
    adminPassword: textoConfig(config.adminPassword),
    databaseUrl: textoConfig(config.databaseUrl),
    photosEndpoint: textoConfig(config.photosEndpoint),
    photosAccessKeyId: textoConfig(config.photosAccessKeyId),
    photosSecretAccessKey: textoConfig(config.photosSecretAccessKey),
    photosBucket: textoConfig(config.photosBucket),
    photosRegion: textoConfig(config.photosRegion) || 'us-east-2',
    turnstileSecret: textoConfig(config.turnstileSecret)
  }
}

export function usaNeon() {
  return configServidor().databaseUrl.length > 0
}

export function fotosRemotasListas() {
  const config = configServidor()
  return Boolean(
    config.photosEndpoint &&
      config.photosAccessKeyId &&
      config.photosSecretAccessKey &&
      config.photosBucket
  )
}

export function enProduccion() {
  return process.env.NODE_ENV === 'production'
}
