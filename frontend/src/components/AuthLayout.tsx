import type { ReactNode } from 'react'

type AuthLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
}

// Moldura das telas de acesso: de um lado a identidade do FixAi, do
// outro o formulario. No celular, a identidade vira um topo curto e
// o formulario ocupa a tela, sem rolagem horizontal.
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth">
      <section className="auth-brand" aria-label="Sobre o FixAi">
        <p className="brand-mark" aria-hidden="true">
          <span className="brand-mark-icon">F</span> FixAi
        </p>
        <h2>Estude a partir do seu próprio material.</h2>
        <p className="auth-brand-text">
          Transformo o conteúdo que você enviar em resumo, flashcards e quiz,
          para fixar de verdade em vez de só reler.
        </p>
        <ul className="auth-brand-list">
          <li>Resumo direto do seu material</li>
          <li>Flashcards com revisão espaçada</li>
          <li>Quiz com correção explicada</li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  )
}
