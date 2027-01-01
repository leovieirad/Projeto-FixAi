import { useCallback, useEffect, useState } from 'react'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MaterialFormPage } from './pages/MaterialFormPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { StudyPage } from './pages/StudyPage'
import { fetchCurrentUser, logout } from './services/api'
import type { User } from './services/api'

// Navegacao simples pelo endereco, sem biblioteca de rotas nesta
// etapa: cada tela tem sua URL e o botao voltar do navegador funciona.
const TITLES: Record<string, string> = {
  '/': 'FixAi — Assistente de estudos com IA',
  '/login': 'Entrar — FixAi',
  '/cadastro': 'Criar conta — FixAi',
  '/esqueci-senha': 'Recuperar senha — FixAi',
  '/redefinir-senha': 'Criar senha nova — FixAi',
  '/painel': 'Meu painel — FixAi',
  '/materiais/novo': 'Novo material — FixAi',
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [user, setUser] = useState<User | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const navigate = useCallback((nextPath: string) => {
    window.history.pushState(null, '', nextPath)
    setPath(nextPath)
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Ao abrir, pergunto ao back-end quem esta logado nesta sessao.
  useEffect(() => {
    let active = true
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Painel exige conta; tela de acesso com conta ativa vai ao painel.
  // A rota efetiva e derivada na renderizacao e o efeito so sincroniza
  // o endereco do navegador com ela.
  const editMatch = path.match(/^\/materiais\/(\d+)\/editar$/)
  const editId = editMatch ? Number(editMatch[1]) : null
  const studyMatch = path.match(/^\/materiais\/(\d+)\/estudar$/)
  const studyId = studyMatch ? Number(studyMatch[1]) : null
  const isMaterialForm = path === '/materiais/novo' || editId !== null
  const isProtectedPage = isMaterialForm || studyId !== null
  const effectivePath = checkingSession
    ? path
    : (path === '/painel' || isProtectedPage) && !user
      ? '/login'
      : (path === '/login' || path === '/cadastro') && user
        ? '/painel'
        : path

  useEffect(() => {
    document.title =
      TITLES[effectivePath] ??
      (editId !== null
        ? 'Editar material — FixAi'
        : studyId !== null
          ? 'Estudar com IA — FixAi'
          : TITLES['/'])
    if (effectivePath !== path) {
      window.history.replaceState(null, '', effectivePath)
    }
  }, [path, effectivePath, editId, studyId])

  function handleAuthenticated(authenticatedUser: User) {
    setUser(authenticatedUser)
    navigate('/painel')
  }

  async function handleLogout() {
    try {
      await logout()
    } finally {
      // Mesmo se a chamada falhar, a tela volta para o inicio; a
      // sessao do servidor vence sozinha se nao foi encerrada.
      setUser(null)
      navigate('/')
    }
  }

  if (effectivePath === '/login') {
    return <LoginPage onNavigate={navigate} onAuthenticated={handleAuthenticated} />
  }
  if (effectivePath === '/cadastro') {
    return (
      <RegisterPage onNavigate={navigate} onAuthenticated={handleAuthenticated} />
    )
  }
  if (effectivePath === '/esqueci-senha') {
    return <ForgotPasswordPage onNavigate={navigate} />
  }
  if (effectivePath === '/redefinir-senha') {
    const params = new URLSearchParams(window.location.search)
    return (
      <ResetPasswordPage
        uid={params.get('uid') ?? ''}
        token={params.get('token') ?? ''}
        onNavigate={navigate}
      />
    )
  }
  if (effectivePath === '/painel') {
    if (checkingSession || !user) {
      return (
        <main className="home">
          <p className="api-status" role="status">
            Carregando seu painel...
          </p>
        </main>
      )
    }
    return (
      <DashboardPage user={user} onLogout={handleLogout} onNavigate={navigate} />
    )
  }
  if (isMaterialForm) {
    if (checkingSession || !user) {
      return (
        <main className="home">
          <p className="api-status" role="status">
            Carregando...
          </p>
        </main>
      )
    }
    return (
      <MaterialFormPage
        materialId={editId}
        onNavigate={navigate}
      />
    )
  }

  if (studyId !== null) {
    if (checkingSession || !user) {
      return (
        <main className="home">
          <p className="api-status" role="status">
            Carregando...
          </p>
        </main>
      )
    }
    return <StudyPage materialId={studyId} onNavigate={navigate} />
  }

  return <HomePage user={user} onNavigate={navigate} />
}
