import { useState } from 'react'
import type { User } from '../services/api'

type DashboardPageProps = {
  user: User
  onLogout: () => Promise<void>
}

// Painel inicial desta etapa: confirma quem esta logado e prepara o
// terreno. Os materiais de estudo entram na proxima etapa.
export function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const [loggingOut, setLoggingOut] = useState(false)
  const firstName = user.name.trim().split(' ')[0] || user.name

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await onLogout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <p className="brand-mark" aria-hidden="true">
          <span className="brand-mark-icon">F</span> FixAi
        </p>
        <div className="dashboard-account">
          <span className="dashboard-email">{user.email}</span>
          <button
            className="button button-ghost"
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
          >
            {loggingOut ? 'Saindo...' : 'Sair'}
          </button>
        </div>
      </header>

      <section className="dashboard-hero">
        <p className="home-eyebrow">Seu painel de estudos</p>
        <h1>Olá, {firstName}.</h1>
        <p className="dashboard-text">
          Sua conta está pronta. Na próxima etapa, você vai enviar seu material
          de estudo aqui e eu transformo em resumo, flashcards e quiz.
        </p>
      </section>

      <section className="dashboard-cards" aria-label="O que vem por aí">
        <article className="dashboard-card">
          <h2>Materiais</h2>
          <p>Envie textos e guarde cada material na sua conta.</p>
          <span className="dashboard-soon">Próxima etapa</span>
        </article>
        <article className="dashboard-card">
          <h2>Resumo e flashcards</h2>
          <p>Eu gero o resumo e os cartões de revisão a partir do material.</p>
          <span className="dashboard-soon">Em breve</span>
        </article>
        <article className="dashboard-card">
          <h2>Quiz</h2>
          <p>Perguntas do seu conteúdo, com a correção explicada.</p>
          <span className="dashboard-soon">Em breve</span>
        </article>
      </section>
    </main>
  )
}
