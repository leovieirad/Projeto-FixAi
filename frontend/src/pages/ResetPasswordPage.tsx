import { useState } from 'react'
import type { FormEvent } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
import { ApiError, confirmPasswordReset } from '../services/api'
import type { FieldErrors } from '../services/api'

type ResetPasswordPageProps = {
  uid: string
  token: string
  onNavigate: (path: string) => void
}

export function ResetPasswordPage({ uid, token, onNavigate }: ResetPasswordPageProps) {
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [doneMessage, setDoneMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const linkIncomplete = !uid || !token

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')

    if (newPassword !== newPasswordConfirmation) {
      setFieldErrors({
        new_password_confirmation: ['As senhas não conferem.'],
      })
      return
    }

    setSubmitting(true)
    try {
      const message = await confirmPasswordReset({
        uid,
        token,
        newPassword,
        newPasswordConfirmation,
      })
      setDoneMessage(message)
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
      title="Criar senha nova"
      subtitle="Escolha uma senha nova para voltar a entrar na sua conta."
    >
      {doneMessage ? (
        <>
          <p className="alert alert-success" role="status">
            {doneMessage}
          </p>
          <button
            className="button button-primary"
            type="button"
            onClick={() => onNavigate('/login')}
          >
            Ir para entrar
          </button>
        </>
      ) : linkIncomplete ? (
        <>
          <p className="alert alert-error" role="alert">
            Este link de recuperação está incompleto. Peça um novo link para
            continuar.
          </p>
          <button
            className="button button-primary"
            type="button"
            onClick={() => onNavigate('/esqueci-senha')}
          >
            Pedir novo link
          </button>
        </>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="alert alert-error" role="alert">
              {formError}
            </p>
          )}
          <PasswordField
            id="reset-password"
            label="Senha nova"
            value={newPassword}
            autoComplete="new-password"
            hint="Pelo menos 8 caracteres, sem ser uma senha comum nem só números."
            error={fieldErrors.new_password?.[0]}
            onChange={setNewPassword}
          />
          <PasswordField
            id="reset-password-confirmation"
            label="Confirmar senha nova"
            value={newPasswordConfirmation}
            autoComplete="new-password"
            error={fieldErrors.new_password_confirmation?.[0]}
            onChange={setNewPasswordConfirmation}
          />
          <button
            className="button button-primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Salvando...' : 'Salvar senha nova'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
