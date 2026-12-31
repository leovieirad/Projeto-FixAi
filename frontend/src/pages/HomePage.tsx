import { useEffect, useState } from 'react'
import { Logo } from '../components/Logo'
import { checkApiHealth } from '../services/api'
import type { User } from '../services/api'

type ApiState = 'checking' | 'online' | 'offline'

type HomePageProps = {
  user: User | null
  onNavigate: (path: string) => void
}

// Tela inicial do produto: apresenta o FixAi e leva para a conta.
// O selo da API continua aqui para conferir a conexao no estudo.
export function HomePage({ user, onNavigate }: HomePageProps) {
  const [apiState, setApiState] = useState<ApiState>('checking')

  useEffect(() => {
    let active = true
    checkApiHealth()
      .then(() => {
        if (active) setApiState('online')
      })
      .catch(() => {
        if (active) setApiState('offline')
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <main className="home">
      <section className="home-card">
        <p className="home-eyebrow">Assistente de estudos com IA</p>
        <h1><Logo className="logo-large" /></h1>
        <p className="home-text">
          Transformo material de estudo em resumo, flashcards e quiz para
          fixar o conteúdo de verdade.
        </p>

        {user ? (
          <div className="home-actions">
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/painel')}
            >
              Ir para meu painel
            </button>
          </div>
        ) : (
          <div className="home-actions">
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/cadastro')}
            >
              Criar conta
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => onNavigate('/login')}
            >
              Entrar
            </button>
          </div>
        )}

        <p className={`api-status api-status-${apiState}`} role="status">
          {apiState === 'checking' && 'Verificando a API...'}
          {apiState === 'online' && 'API no ar'}
          {apiState === 'offline' && 'API fora do ar no momento'}
        </p>
      </section>
    </main>
  )
}
