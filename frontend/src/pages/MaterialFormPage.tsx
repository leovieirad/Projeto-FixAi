import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Logo } from '../components/Logo'
import {
  ApiError,
  createMaterial,
  getMaterial,
  updateMaterial,
} from '../services/api'

type MaterialFormPageProps = {
  // Sem id, a tela cria um material novo. Com id, edita o existente.
  materialId: number | null
  onNavigate: (path: string) => void
}

const MAX_CONTENT_LENGTH = 50_000

// Tela de colar o material: titulo para reconhecer depois e o texto
// inteiro do estudo. A validacao de verdade mora no back-end; aqui
// mostro o erro no campo certo para corrigir sem perder o texto.
export function MaterialFormPage({
  materialId,
  onNavigate,
}: MaterialFormPageProps) {
  const editing = materialId !== null
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [generalError, setGeneralError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (materialId === null) return
    let active = true
    getMaterial(materialId)
      .then((material) => {
        if (!active) return
        setTitle(material.title)
        setContent(material.content)
      })
      .catch((error: unknown) => {
        if (!active) return
        setGeneralError(
          error instanceof ApiError && error.status === 404
            ? 'Esse material não foi encontrado na sua conta.'
            : 'Não consegui carregar esse material agora.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [materialId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setGeneralError('')
    setFieldErrors({})
    try {
      const input = { title: title.trim(), content: content.trim() }
      if (editing) {
        await updateMaterial(materialId, input)
      } else {
        await createMaterial(input)
      }
      onNavigate('/painel')
    } catch (error) {
      if (error instanceof ApiError) {
        const nextFieldErrors = {
          title: error.fieldErrors.title?.[0] ?? '',
          content: error.fieldErrors.content?.[0] ?? '',
        }
        setFieldErrors(nextFieldErrors)
        // Com erro marcado no campo, o aviso geral so repetiria.
        setGeneralError(
          nextFieldErrors.title || nextFieldErrors.content ? '' : error.message,
        )
      } else {
        setGeneralError('Algo deu errado. Tente de novo em instantes.')
      }
      setSaving(false)
    }
  }

  return (
    <main className="dashboard material-form-page">
      <header className="dashboard-header">
        <Logo />
        <button
          className="button button-ghost"
          type="button"
          onClick={() => onNavigate('/painel')}
        >
          Voltar ao painel
        </button>
      </header>

      <section className="material-form-wrap">
        <p className="home-eyebrow">
          {editing ? 'Editar material' : 'Novo material'}
        </p>
        <h1>{editing ? 'Ajuste seu material' : 'Cole seu material de estudo'}</h1>
        <p className="dashboard-text">
          {editing
            ? 'Mude o título ou o texto e salve. O resumo, os flashcards e o quiz vão nascer da versão mais recente.'
            : 'Pode ser o texto de uma aula, um capítulo ou suas anotações. Eu guardo na sua conta e transformo em resumo, flashcards e quiz.'}
        </p>

        {loading ? (
          <p className="materials-loading" role="status">
            Carregando material...
          </p>
        ) : (
          <form className="material-form" onSubmit={handleSubmit} noValidate>
            {generalError && (
              <p className="alert alert-error" role="alert">
                {generalError}
              </p>
            )}

            <div className="field">
              <label htmlFor="material-title">Título</label>
              <input
                id="material-title"
                type="text"
                value={title}
                maxLength={120}
                placeholder="Ex.: Biologia — Fotossíntese"
                autoComplete="off"
                required
                aria-invalid={fieldErrors.title ? true : undefined}
                aria-describedby={
                  fieldErrors.title ? 'material-title-error' : undefined
                }
                onChange={(event) => {
                  setTitle(event.target.value)
                  setFieldErrors((current) => ({ ...current, title: '' }))
                }}
              />
              {fieldErrors.title && (
                <p className="field-error" id="material-title-error" role="alert">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="material-content">Conteúdo</label>
              <textarea
                id="material-content"
                value={content}
                rows={14}
                placeholder="Cole aqui o texto que você quer estudar..."
                required
                aria-invalid={fieldErrors.content ? true : undefined}
                aria-describedby="material-content-hint"
                onChange={(event) => {
                  setContent(event.target.value)
                  setFieldErrors((current) => ({ ...current, content: '' }))
                }}
              />
              <p className="field-hint" id="material-content-hint">
                {content.trim().length.toLocaleString('pt-BR')} de{' '}
                {MAX_CONTENT_LENGTH.toLocaleString('pt-BR')} caracteres
              </p>
              {fieldErrors.content && (
                <p
                  className="field-error"
                  id="material-content-error"
                  role="alert"
                >
                  {fieldErrors.content}
                </p>
              )}
            </div>

            <div className="material-form-actions">
              <button
                className="button button-secondary"
                type="button"
                disabled={saving}
                onClick={() => onNavigate('/painel')}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? 'Salvando...'
                  : editing
                    ? 'Salvar alterações'
                    : 'Salvar material'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}
