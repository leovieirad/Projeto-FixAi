import { useEffect, useState } from 'react'
import { Logo } from '../components/Logo'
import {
  ApiError,
  generateStudySet,
  getMaterial,
  getStudyState,
} from '../services/api'
import type { Material, StudyState } from '../services/api'

type StudyPageProps = {
  materialId: number
  onNavigate: (path: string) => void
}

type StudyTab = 'resumo' | 'flashcards' | 'quiz'

// Tela de estudo de um material: gera o conjunto com a IA e mostra
// resumo, flashcards e quiz em abas. O quiz jogavel entra no
// proximo processo; aqui as perguntas aparecem para leitura.
export function StudyPage({ materialId, onNavigate }: StudyPageProps) {
  const [material, setMaterial] = useState<Material | null>(null)
  const [study, setStudy] = useState<StudyState | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<StudyTab>('resumo')
  const [cardIndex, setCardIndex] = useState(0)
  const [cardFlipped, setCardFlipped] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getMaterial(materialId), getStudyState(materialId)])
      .then(([loadedMaterial, loadedStudy]) => {
        if (!active) return
        setMaterial(loadedMaterial)
        setStudy(loadedStudy)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(
          loadError instanceof ApiError && loadError.status === 404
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

  async function handleGenerate() {
    setGenerating(true)
    setError('')
    try {
      const nextStudy = await generateStudySet(materialId)
      setStudy(nextStudy)
      setTab('resumo')
      setCardIndex(0)
      setCardFlipped(false)
    } catch (generateError: unknown) {
      setError(
        generateError instanceof ApiError
          ? generateError.message
          : 'Algo deu errado ao gerar. Tente de novo em instantes.',
      )
    } finally {
      setGenerating(false)
    }
  }

  const studySet = study?.study_set ?? null
  const limitReached =
    study !== null && study.generations_today >= study.daily_limit
  const flashcards = studySet?.flashcards ?? []
  const currentCard = flashcards[cardIndex]

  function moveCard(nextIndex: number) {
    setCardIndex(nextIndex)
    setCardFlipped(false)
  }

  return (
    <main className="dashboard study-page">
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

      <section className="study-wrap">
        <p className="home-eyebrow">Estudar com IA</p>
        <h1>{material ? material.title : 'Seu material'}</h1>
        <p className="dashboard-text">
          Eu transformo esse material em resumo, flashcards e quiz para você
          revisar com método.
        </p>

        {loading ? (
          <p className="materials-loading" role="status">
            Carregando material...
          </p>
        ) : (
          <>
            {error && (
              <p className="alert alert-error" role="alert">
                {error}
              </p>
            )}

            {study && (
              <div className="study-generate">
                <div>
                  <p className="study-usage">
                    {study.generations_today} de {study.daily_limit} gerações
                    usadas hoje
                  </p>
                  <p className="study-privacy">
                    Ao gerar, o texto deste material é enviado ao Google
                    Gemini. No nível gratuito, o Google pode usar o conteúdo
                    para melhorar os produtos dele — evite material sensível.
                  </p>
                </div>
                <button
                  className="button button-new-material"
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating || limitReached || !material}
                >
                  {generating
                    ? 'Gerando seu conjunto...'
                    : studySet
                      ? 'Gerar de novo'
                      : 'Gerar resumo, flashcards e quiz'}
                </button>
              </div>
            )}

            {study?.is_outdated && studySet && (
              <p className="alert alert-warning" role="status">
                Você editou o material depois desta geração. Gere de novo para
                o conjunto acompanhar o conteúdo atualizado.
              </p>
            )}

            {studySet ? (
              <>
                {studySet.is_demo && (
                  <p className="study-demo-badge">
                    Modo demonstração: conteúdo fictício, gerado sem chamar a
                    IA porque nenhuma chave está configurada no servidor.
                  </p>
                )}

                <div className="study-tabs" role="tablist" aria-label="Conjunto de estudo">
                  <button
                    className={tab === 'resumo' ? 'study-tab is-active' : 'study-tab'}
                    type="button"
                    role="tab"
                    aria-selected={tab === 'resumo'}
                    onClick={() => setTab('resumo')}
                  >
                    Resumo
                  </button>
                  <button
                    className={
                      tab === 'flashcards' ? 'study-tab is-active' : 'study-tab'
                    }
                    type="button"
                    role="tab"
                    aria-selected={tab === 'flashcards'}
                    onClick={() => setTab('flashcards')}
                  >
                    Flashcards ({flashcards.length})
                  </button>
                  <button
                    className={tab === 'quiz' ? 'study-tab is-active' : 'study-tab'}
                    type="button"
                    role="tab"
                    aria-selected={tab === 'quiz'}
                    onClick={() => setTab('quiz')}
                  >
                    Quiz ({studySet.quiz.length})
                  </button>
                </div>

                {tab === 'resumo' && (
                  <article className="study-panel">
                    {studySet.summary.split(/\n{2,}/).map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </article>
                )}

                {tab === 'flashcards' && currentCard && (
                  <div className="study-panel">
                    <button
                      className="flashcard"
                      type="button"
                      onClick={() => setCardFlipped((flipped) => !flipped)}
                      aria-label={
                        cardFlipped
                          ? 'Flashcard mostrando a resposta. Toque para voltar à pergunta.'
                          : 'Flashcard mostrando a pergunta. Toque para ver a resposta.'
                      }
                    >
                      <span className="flashcard-side">
                        {cardFlipped ? 'Resposta' : 'Pergunta'}
                      </span>
                      <span className="flashcard-text">
                        {cardFlipped ? currentCard.back : currentCard.front}
                      </span>
                      <span className="flashcard-hint">
                        Toque para {cardFlipped ? 'voltar' : 'ver a resposta'}
                      </span>
                    </button>
                    <div className="flashcard-nav">
                      <button
                        className="button button-secondary"
                        type="button"
                        disabled={cardIndex === 0}
                        onClick={() => moveCard(cardIndex - 1)}
                      >
                        Anterior
                      </button>
                      <span>
                        {cardIndex + 1} de {flashcards.length}
                      </span>
                      <button
                        className="button button-secondary"
                        type="button"
                        disabled={cardIndex === flashcards.length - 1}
                        onClick={() => moveCard(cardIndex + 1)}
                      >
                        Próximo
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'quiz' && (
                  <div className="study-panel">
                    <ol className="quiz-list">
                      {studySet.quiz.map((question, index) => (
                        <li key={index} className="quiz-question">
                          <h3>{question.question}</h3>
                          <ul>
                            {question.options.map((option) => (
                              <li key={option}>{option}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            ) : (
              study && (
                <div className="materials-empty">
                  <h2>Nenhum conjunto gerado ainda</h2>
                  <p>
                    Gere o primeiro conjunto e eu organizo este material em
                    resumo para entender, flashcard para fixar e quiz para
                    comprovar.
                  </p>
                </div>
              )
            )}
          </>
        )}
      </section>
    </main>
  )
}
