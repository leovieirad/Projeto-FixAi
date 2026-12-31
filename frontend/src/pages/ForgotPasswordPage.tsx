import { useState } from 'react'
import type { FormEvent } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { TextField } from '../components/TextField'
import { ApiError, requestPasswordReset } from '../services/api'
import type { FieldErrors } from '../services/api'

type ForgotPasswordPageProps = {
  onNavigate: (path: string) => void
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [sentMessage, setSentMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')
    setSubmitting(true)
    try {
      const message = await requestPasswordReset(email.trim())
      setSentMessage(message)
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors)
        if (Object.keys(error.fieldErrors).length === 0) {
          setFormError(error.message)
        }
      } else {
        setFormError('Algo deu errado. Tente de novo em instantes.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      subtitle="Informe o e-mail da conta e eu envio um link para criar uma senha nova."
    >
      {sentMessage ? (
        <>
          <p className="alert alert-success" role="status">
            {sentMessage} Confira sua caixa de entrada.
          </p>
          <p className="auth-switch">
            <a
              href="/login"
              onClick={(event) => {
                event.preventDefault()
                onNavigate('/login')
              }}
            >
              Voltar para entrar
            </a>
          </p>
        </>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="alert alert-error" role="alert">
              {formError}
            </p>
          )}
          <TextField
            id="forgot-email"
            label="E-mail"
            type="email"
            value={email}
            autoComplete="email"
            placeholder="voce@exemplo.com"
            error={fieldErrors.email?.[0]}
            onChange={setEmail}
          />
          <button
            className="button button-primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Enviando...' : 'Enviar link de recuperação'}
          </button>
          <p className="auth-switch">
            Lembrou a senha?{' '}
            <a
              href="/login"
              onClick={(event) => {
                event.preventDefault()
                onNavigate('/login')
              }}
            >
              Entrar
            </a>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}
