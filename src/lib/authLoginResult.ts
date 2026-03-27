/**
 * Interprétation des réponses API login (JWT direct ou étape 2FA).
 * Testée unitairement (Vitest).
 */

export type EmailDelivery = 'smtp' | 'console'
export type SecondFactorChannel = 'email' | 'sms'

export type ParsedLoginResponse =
  | { kind: 'jwt' }
  | {
      kind: 'twoFactor'
      sessionId: string
      devCode?: string
      secondFactorChannel?: SecondFactorChannel
      emailDelivery?: EmailDelivery
      smsDelivery?: 'sms' | 'console'
    }
  | { kind: 'error' }

export function parseLoginResponse(data: unknown): ParsedLoginResponse {
  if (!data || typeof data !== 'object') return { kind: 'error' }
  const d = data as Record<string, unknown>
  if (d.twoFactorRequired === true && typeof d.sessionId === 'string' && d.sessionId.length > 0) {
    const ed = d.emailDelivery
    const emailDelivery =
      ed === 'smtp' || ed === 'console' ? ed : undefined
    const sd = d.smsDelivery
    const smsDelivery = sd === 'sms' || sd === 'console' ? sd : undefined
    const ch = d.secondFactorChannel
    let secondFactorChannel: SecondFactorChannel | undefined
    if (ch === 'sms' || ch === 'email') secondFactorChannel = ch
    else if (emailDelivery) secondFactorChannel = 'email'
    else if (smsDelivery) secondFactorChannel = 'sms'
    return {
      kind: 'twoFactor',
      sessionId: d.sessionId,
      devCode: typeof d.devCode === 'string' ? d.devCode : undefined,
      secondFactorChannel,
      emailDelivery,
      smsDelivery,
    }
  }
  if (typeof d.token === 'string' && d.user && typeof d.user === 'object') {
    return { kind: 'jwt' }
  }
  return { kind: 'error' }
}
