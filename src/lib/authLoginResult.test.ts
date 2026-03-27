import { describe, it, expect } from 'vitest'
import { parseLoginResponse } from './authLoginResult'

describe('parseLoginResponse', () => {
  it('détecte la réponse JWT', () => {
    expect(
      parseLoginResponse({
        token: 'abc',
        user: { id: 1, email: 'a@b.com' },
      }),
    ).toEqual({ kind: 'jwt' })
  })

  it('détecte la 2FA avec sessionId', () => {
    expect(
      parseLoginResponse({
        twoFactorRequired: true,
        sessionId: 'sess-123',
        message: 'ok',
      }),
    ).toMatchObject({ kind: 'twoFactor', sessionId: 'sess-123' })
  })

  it('inclut devCode en dev', () => {
    expect(
      parseLoginResponse({
        twoFactorRequired: true,
        sessionId: 'x',
        devCode: '123456',
      }),
    ).toMatchObject({ kind: 'twoFactor', sessionId: 'x', devCode: '123456' })
  })

  it('inclut emailDelivery', () => {
    expect(
      parseLoginResponse({
        twoFactorRequired: true,
        sessionId: 's',
        emailDelivery: 'console',
      }),
    ).toMatchObject({ kind: 'twoFactor', sessionId: 's', emailDelivery: 'console', secondFactorChannel: 'email' })
  })

  it('détecte la 2FA SMS après e-mail + mot de passe', () => {
    expect(
      parseLoginResponse({
        twoFactorRequired: true,
        sessionId: 'sess-sms',
        secondFactorChannel: 'sms',
        smsDelivery: 'console',
      }),
    ).toMatchObject({
      kind: 'twoFactor',
      sessionId: 'sess-sms',
      secondFactorChannel: 'sms',
      smsDelivery: 'console',
    })
  })

  it('retourne error si données invalides', () => {
    expect(parseLoginResponse(null)).toEqual({ kind: 'error' })
    expect(parseLoginResponse({})).toEqual({ kind: 'error' })
    expect(parseLoginResponse({ twoFactorRequired: true })).toEqual({ kind: 'error' })
  })
})
