/**
 * Client HTTP générique (GET/POST/PUT/DELETE) pour le backend Node (Express).
 * Base URL : `VITE_API_URL` (ex. http://localhost:3000/api). Voir aussi `config/api.ts` pour `API_BASE`.
 */

const baseUrl = () => import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '/api'

function headers(token: string | null): HeadersInit {
  const h: HeadersInit = { 'Content-Type': 'application/json' }
  if (token) (h as Record<string, string>)['Authorization'] = `Bearer ${token}`
  return h
}

export const api = {
  async get<T>(path: string, token: string | null): Promise<T> {
    const res = await fetch(`${baseUrl()}${path}`, { headers: headers(token) })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  async post<T>(path: string, body: unknown, token: string | null): Promise<T> {
    const res = await fetch(`${baseUrl()}${path}`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  async put<T>(path: string, body: unknown, token: string | null): Promise<T> {
    const res = await fetch(`${baseUrl()}${path}`, {
      method: 'PUT',
      headers: headers(token),
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  async delete(path: string, token: string | null): Promise<void> {
    const res = await fetch(`${baseUrl()}${path}`, {
      method: 'DELETE',
      headers: headers(token),
    })
    if (!res.ok) throw new Error(await res.text())
  },
}
