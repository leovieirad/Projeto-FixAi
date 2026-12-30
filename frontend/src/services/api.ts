// Servico de conversa com a API do FixAi.
// Toda chamada ao back-end passa por aqui, num lugar so, para as
// telas nao precisarem saber o endereco nem o formato da resposta.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export type ApiHealth = {
  status: string
  service: string
}

export async function checkApiHealth(): Promise<ApiHealth> {
  const response = await fetch(`${API_URL}/api/health/`)
  if (!response.ok) {
    throw new Error(`API respondeu com erro ${response.status}`)
  }
  return (await response.json()) as ApiHealth
}
