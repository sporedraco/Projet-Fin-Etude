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
  const response = data as Record<string, unknown>
  if (response.twoFactorRequired === true && typeof response.sessionId === 'string' && response.sessionId.length > 0) {
    const rawEmailDelivery = response.emailDelivery
    const emailDelivery =
      rawEmailDelivery === 'smtp' || rawEmailDelivery === 'console' ? rawEmailDelivery : undefined
    const rawSmsDelivery = response.smsDelivery
    const smsDelivery = rawSmsDelivery === 'sms' || rawSmsDelivery === 'console' ? rawSmsDelivery : undefined
    const rawChannel = response.secondFactorChannel
    let secondFactorChannel: SecondFactorChannel | undefined
    if (rawChannel === 'sms' || rawChannel === 'email') secondFactorChannel = rawChannel
    else if (emailDelivery) secondFactorChannel = 'email'
    else if (smsDelivery) secondFactorChannel = 'sms'
    return {
      kind: 'twoFactor',
      sessionId: response.sessionId,
      devCode: typeof response.devCode === 'string' ? response.devCode : undefined,
      secondFactorChannel,
      emailDelivery,
      smsDelivery,
    }
  }
  if (typeof response.token === 'string' && response.user && typeof response.user === 'object') {
    return { kind: 'jwt' }
  }
  return { kind: 'error' }
}
