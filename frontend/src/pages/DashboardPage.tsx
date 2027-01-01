import { useCallback, useEffect, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { deleteMaterial, listMaterials } from '../services/api'
import type { Material, User } from '../services/api'

type DashboardPageProps = {
  user: User
  onLogout: () => Promise<void>
  onNavigate: (path: string) => void
}

// Frases que alternam abaixo da saudacao. A primeira e a frase
// unica de quem usa "reduzir movimento": ela fica parada.
const GREETING_PHRASES = [
  'Seu conteúdo organizado para revisão: entenda, pratique e acompanhe o que já fixou.',
  'Cada material vira um ciclo de revisão: resumo para entender, flashcard para fixar, quiz para comprovar.',
  'Menos tempo organizando o material. Mais tempo aprendendo de verdade.',
  'Do seu conteúdo, eu extraio o essencial e transformo em revisão ativa.',
  'Transformo os seus materiais em resumos, flashcards e quizes para você revisar com método.',
]

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

// Painel: lista os materiais de estudo da pessoa logada, do mais
// recente para o mais antigo, com caminho para criar e editar.
export function DashboardPage({ user, onLogout, onNavigate }: DashboardPageProps) {
  const [loggingOut, setLoggingOut] = useState(false)
  const [materials, setMaterials] = useState<Material[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [materialToDelete, setMaterialToDelete] = useState<Material | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [notice, setNotice] = useState('')
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [reducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const firstName = user.name.trim().split(' ')[0] || user.name

  // Alterna a frase da saudacao a cada 4 segundos. Para quem usa
  // "reduzir movimento" no sistema, fica uma frase so, parada.
  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setPhraseIndex((current) => (current + 1) % GREETING_PHRASES.length)
      }
    }, 4000)
    return () => window.clearInterval(timer)
  }, [reducedMotion])

  const loadMaterials = useCallback(async () => {
    setLoadError('')
    setMaterials(null)
    try {
      setMaterials(await listMaterials())
    } catch {
      setLoadError('Não consegui carregar seus materiais agora.')
    }
  }, [])

  // Busca inicial ao abrir o painel.
  useEffect(() => {
    let active = true
    listMaterials()
      .then((loaded) => {
        if (active) setMaterials(loaded)
      })
      .catch(() => {
        if (active) setLoadError('Não consegui carregar seus materiais agora.')
      })
    return () => {
      active = false
    }
  }, [])

  // Ao abrir a confirmacao, o foco vai para Cancelar: apagar nunca
  // e a acao padrao de quem so apertou Enter sem querer.
  useEffect(() => {
    if (materialToDelete) cancelDeleteRef.current?.focus()
  }, [materialToDelete])

  useEffect(() => {
    if (!materialToDelete) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) setMaterialToDelete(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [materialToDelete, deleting])

  async function handleDelete() {
    if (!materialToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteMaterial(materialToDelete.id)
      setMaterials((current) =>
        current?.filter((material) => material.id !== materialToDelete.id) ??
        current,
      )
      setNotice(`Material "${materialToDelete.title}" apagado.`)
      setMaterialToDelete(null)
    } catch {
      setDeleteError('Não consegui apagar agora. Tente de novo em instantes.')
    } finally {
      setDeleting(false)
    }
  }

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
        <Logo />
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
        <p className="dashboard-text dashboard-phrase" aria-live="off">
          <span key={phraseIndex} className="dashboard-phrase-text">
            {GREETING_PHRASES[phraseIndex]}
          </span>
        </p>
      </section>

      <section className="materials" aria-label="Meus materiais">
        <div className="materials-head">
          <h2>Meus materiais</h2>
          <div className="materials-head-actions">
            {materials && materials.length > 0 && (
              <span className="materials-count">
                {materials.length}{' '}
                {materials.length === 1 ? 'material' : 'materiais'}
              </span>
            )}
            <button
              className="button button-new-material"
              type="button"
              onClick={() => onNavigate('/materiais/novo')}
            >
              <span className="button-new-material-plus" aria-hidden="true">
                +
              </span>
              Novo material
            </button>
          </div>
        </div>

        {notice && (
          <p className="alert alert-success" role="status">
            {notice}
          </p>
        )}

        {loadError ? (
          <div className="materials-empty" role="alert">
            <p>{loadError}</p>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => void loadMaterials()}
            >
              Tentar de novo
            </button>
          </div>
        ) : materials === null ? (
          <p className="materials-loading" role="status">
            Carregando seus materiais...
          </p>
        ) : materials.length === 0 ? (
          <div className="materials-empty">
            <h3>Nenhum material ainda</h3>
            <p>
              Cole o texto de uma aula, um capítulo ou suas anotações e eu
              cuido do resto: resumo, flashcards e quiz a partir dele.
            </p>
            <button
              className="button button-new-material"
              type="button"
              onClick={() => onNavigate('/materiais/novo')}
            >
              <span className="button-new-material-plus" aria-hidden="true">
                +
              </span>
              Criar meu primeiro material
            </button>
          </div>
        ) : (
          <div className="materials-grid">
            {materials.map((material) => (
              <article className="material-card" key={material.id}>
                <h3>{material.title}</h3>
                <p className="material-excerpt">{material.excerpt}</p>
                <p className="material-meta">
                  Atualizado em {formatDate(material.updated_at)} ·{' '}
                  {material.character_count.toLocaleString('pt-BR')} caracteres
                </p>
                <div className="material-actions">
                  <button
                    className="button button-new-material"
                    type="button"
                    onClick={() =>
                      onNavigate(`/materiais/${material.id}/estudar`)
                    }
                  >
                    Estudar com IA
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() =>
                      onNavigate(`/materiais/${material.id}/editar`)
                    }
                  >
                    Abrir e editar
                  </button>
                  <button
                    className="button button-danger-ghost"
                    type="button"
                    onClick={() => {
                      setNotice('')
                      setDeleteError('')
                      setMaterialToDelete(material)
                    }}
                  >
                    Apagar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-cards" aria-label="O que vem por aí">
        <article className="dashboard-card">
          <h2>Resumo e flashcards</h2>
          <p>Eu gero o resumo e os cartões de revisão a partir de qualquer material seu.</p>
          <span className="dashboard-soon">Disponível</span>
        </article>
        <article className="dashboard-card">
          <h2>Quiz</h2>
          <p>Perguntas do seu conteúdo, com a correção explicada.</p>
          <span className="dashboard-soon">Disponível</span>
        </article>
      </section>

      {materialToDelete && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!deleting) setMaterialToDelete(null)
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-material-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-material-title">Apagar este material?</h2>
            <p>
              "{materialToDelete.title}" sai da sua conta e não dá para
              desfazer. Resumo, flashcards e quiz dele também somem quando
              existirem.
            </p>
            {deleteError && (
              <p className="alert alert-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="modal-actions">
              <button
                ref={cancelDeleteRef}
                className="button button-secondary"
                type="button"
                disabled={deleting}
                onClick={() => setMaterialToDelete(null)}
              >
                Cancelar
              </button>
              <button
                className="button button-danger"
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
              >
                {deleting ? 'Apagando...' : 'Apagar material'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
