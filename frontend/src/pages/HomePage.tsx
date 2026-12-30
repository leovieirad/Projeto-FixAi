import { useEffect, useState } from 'react'
import { checkApiHealth } from '../services/api'

type ApiState = 'checking' | 'online' | 'offline'

// Tela inicial minima desta etapa: prova que o front sobe, que ele e
// responsivo e que conversa com a API. As telas do produto (login,
// painel, estudo) entram nas proximas etapas.
export function HomePage() {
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
        <h1>FixAi</h1>
        <p className="home-text">
          Transformo material de estudo em resumo, flashcards e quiz para
          fixar o conteudo de verdade.
        </p>
        <p className={`api-status api-status-${apiState}`} role="status">
          {apiState === 'checking' && 'Verificando a API...'}
          {apiState === 'online' && 'API no ar'}
          {apiState === 'offline' && 'API fora do ar no momento'}
        </p>
      </section>
    </main>
  )
}
