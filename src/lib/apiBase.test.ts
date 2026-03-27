import { describe, expect, it } from 'vitest'
import { normalizeApiBaseUrl } from './apiBase'

describe('normalizeApiBaseUrl', () => {
  it('ajoute /api si URL absolue sans segment api', () => {
    expect(normalizeApiBaseUrl('http://localhost:8001')).toBe('http://localhost:8001/api')
  })

  it('ne duplique pas si déjà …/api', () => {
    expect(normalizeApiBaseUrl('http://localhost:8001/api')).toBe('http://localhost:8001/api')
  })

  it('garde le chemin relatif /api', () => {
    expect(normalizeApiBaseUrl('/api')).toBe('/api')
  })

  it('supprime les slashs finaux', () => {
    expect(normalizeApiBaseUrl('http://localhost:8001/api/')).toBe('http://localhost:8001/api')
  })
})
