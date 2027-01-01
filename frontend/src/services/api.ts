// Servico de conversa com a API do FixAi.
// Toda chamada ao back-end passa por aqui, num lugar so, para as
// telas nao precisarem saber o endereco nem o formato da resposta.
//
// A sessao mora num cookie httpOnly do back-end: o front nao guarda
// token nenhum. Ele so manda credentials: 'include' para o navegador
// enviar o cookie, e o token CSRF no cabecalho dos POSTs.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export type ApiHealth = {
  status: string
  service: string
}

export type User = {
  id: number
  name: string
  email: string
}

export type FieldErrors = Record<string, string[]>

// Erro ja traduzido para a tela: mensagem geral + erro por campo.
export class ApiError extends Error {
  status: number
  fieldErrors: FieldErrors

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

let csrfToken: string | null = null

async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(`${API_URL}/api/auth/csrf/`, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new ApiError(response.status, 'Não consegui falar com o servidor.')
  }
  const data = (await response.json()) as { csrfToken: string }
  csrfToken = data.csrfToken
  return csrfToken
}

function parseError(status: number, data: unknown): ApiError {
  const fieldErrors: FieldErrors = {}
  let message = 'Algo deu errado. Tente de novo em instantes.'

  if (data && typeof data === 'object') {
    for (const [field, value] of Object.entries(data)) {
      if (field === 'detail' && typeof value === 'string') {
        message = value
      } else if (Array.isArray(value)) {
        const messages = value.filter(
          (item): item is string => typeof item === 'string',
        )
        if (field === 'non_field_errors') {
          if (messages[0]) message = messages[0]
        } else {
          fieldErrors[field] = messages
        }
      } else if (typeof value === 'string') {
        fieldErrors[field] = [value]
      }
    }
  }

  // O 429 generico so entra se o servidor nao mandou a propria
  // explicacao, como o limite diario de geracoes.
  if (status === 429 && message === 'Algo deu errado. Tente de novo em instantes.') {
    message = 'Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.'
  }
  return new ApiError(status, message, fieldErrors)
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; retryCsrf?: boolean } = {},
): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    headers['X-CSRFToken'] = csrfToken ?? (await fetchCsrfToken())
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(
      0,
      'Não consegui falar com o servidor. Confira se o back-end está no ar.',
    )
  }

  // O token CSRF muda quando a sessao muda (login/logout). Se o
  // back-end recusar por CSRF, busco um token novo e tento uma vez.
  if (response.status === 403 && method !== 'GET' && options.retryCsrf !== false) {
    const text = await response.clone().text()
    if (text.toLowerCase().includes('csrf')) {
      csrfToken = null
      await fetchCsrfToken()
      return request<T>(path, { ...options, retryCsrf: false })
    }
  }

  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) throw parseError(response.status, data)
  return data as T
}

export async function checkApiHealth(): Promise<ApiHealth> {
  return request<ApiHealth>('/api/health/')
}

// Depois de login, cadastro e logout, o token CSRF antigo nao vale
// mais. Limpo o cache para a proxima chamada buscar um novo.
function resetCsrf() {
  csrfToken = null
}

export async function register(input: {
  name: string
  email: string
  password: string
  passwordConfirmation: string
}): Promise<User> {
  const user = await request<User>('/api/auth/register/', {
    method: 'POST',
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
    },
  })
  resetCsrf()
  return user
}

export async function login(input: {
  email: string
  password: string
}): Promise<User> {
  const user = await request<User>('/api/auth/login/', {
    method: 'POST',
    body: input,
  })
  resetCsrf()
  return user
}

export async function logout(): Promise<void> {
  await request<void>('/api/auth/logout/', { method: 'POST', body: {} })
  resetCsrf()
}

export async function fetchCurrentUser(): Promise<User> {
  return request<User>('/api/auth/me/')
}

export async function requestPasswordReset(email: string): Promise<string> {
  const data = await request<{ detail: string }>('/api/auth/password-reset/', {
    method: 'POST',
    body: { email },
  })
  return data.detail
}

export async function confirmPasswordReset(input: {
  uid: string
  token: string
  newPassword: string
  newPasswordConfirmation: string
}): Promise<string> {
  const data = await request<{ detail: string }>(
    '/api/auth/password-reset/confirm/',
    {
      method: 'POST',
      body: {
        uid: input.uid,
        token: input.token,
        new_password: input.newPassword,
        new_password_confirmation: input.newPasswordConfirmation,
      },
    },
  )
  resetCsrf()
  return data.detail
}

// ---------- Materiais de estudo ----------

export type Material = {
  id: number
  title: string
  content: string
  excerpt: string
  character_count: number
  created_at: string
  updated_at: string
}

export type MaterialInput = {
  title: string
  content: string
}

export async function listMaterials(): Promise<Material[]> {
  return request<Material[]>('/api/materials/')
}

export async function getMaterial(id: number): Promise<Material> {
  return request<Material>(`/api/materials/${id}/`)
}

export async function createMaterial(input: MaterialInput): Promise<Material> {
  return request<Material>('/api/materials/', { method: 'POST', body: input })
}

export async function updateMaterial(
  id: number,
  input: MaterialInput,
): Promise<Material> {
  return request<Material>(`/api/materials/${id}/`, {
    method: 'PUT',
    body: input,
  })
}

export async function deleteMaterial(id: number): Promise<void> {
  return request<void>(`/api/materials/${id}/`, { method: 'DELETE' })
}

// ---------- Conjunto de estudo gerado pela IA ----------

export type Flashcard = {
  front: string
  back: string
}

export type QuizQuestion = {
  question: string
  options: string[]
  correct_index: number
  explanation: string
}

export type StudySet = {
  id: number
  material: number
  summary: string
  flashcards: Flashcard[]
  quiz: QuizQuestion[]
  model_name: string
  is_demo: boolean
  material_updated_at: string
  created_at: string
  updated_at: string
}

export type StudyState = {
  study_set: StudySet | null
  is_outdated: boolean
  generations_today: number
  daily_limit: number
}

export async function getStudyState(materialId: number): Promise<StudyState> {
  return request<StudyState>(`/api/materials/${materialId}/study/`)
}

export async function generateStudySet(materialId: number): Promise<StudyState> {
  return request<StudyState>(`/api/materials/${materialId}/study/`, {
    method: 'POST',
    body: {},
  })
}
