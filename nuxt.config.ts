const building = process.argv.includes('build')

export default defineNuxtConfig({
  compatibilityDate: '2026-12-24',
  css: ['~/assets/css/main.css', 'leaflet/dist/leaflet.css'],
  routeRules: {
    '/lugares/cancha-municipal': { redirect: { to: '/lugares/el-inti', statusCode: 301 } }
  },
  runtimeConfig: {
    adminPassword: '',
    databaseUrl: '',
    photosEndpoint: '',
    photosAccessKeyId: '',
    photosSecretAccessKey: '',
    photosBucket: '',
    photosRegion: 'us-east-2',
    turnstileSecret: '',
    public: {
      turnstileSiteKey: ''
    }
  },
  nitro: {
    preset: building ? 'cloudflare_module' : undefined,
    cloudflare: {
      deployConfig: true,
      nodeCompat: true
    }
  },
  app: {
    head: {
      title: 'voleicito',
      htmlAttrs: { lang: 'es' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Encuentra donde jugar voley'
        }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'shortcut icon', href: '/favicon.ico' }
      ]
    }
  }
})
