import { useCallback, useEffect, useState } from 'react'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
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
  const effectivePath = checkingSession
    ? path
    : path === '/painel' && !user
      ? '/login'
      : (path === '/login' || path === '/cadastro') && user
        ? '/painel'
        : path

  useEffect(() => {
    document.title = TITLES[effectivePath] ?? TITLES['/']
    if (effectivePath !== path) {
      window.history.replaceState(null, '', effectivePath)
    }
  }, [path, effectivePath])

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
    return <DashboardPage user={user} onLogout={handleLogout} />
  }

  return <HomePage user={user} onNavigate={navigate} />
}
