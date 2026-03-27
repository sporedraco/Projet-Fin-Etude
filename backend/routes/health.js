import { LOGIN_SECOND_FACTOR } from '../config.js'

export function mountHealth(app) {
  app.get('/api/health', (_req, res) =>
    res.json({
      ok: true,
      servers: true,
      /** Indique que l’API inclut la 2FA (POST /api/login/resend) */
      authLoginResend: true,
      /** Deuxième facteur après e-mail + mot de passe : sms | email | none */
      loginSecondFactor: LOGIN_SECOND_FACTOR,
    }),
  )
}
