import { useState } from 'react'
import type { FormEvent } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { ApiError, register } from '../services/api'
import type { FieldErrors, User } from '../services/api'

type RegisterPageProps = {
  onNavigate: (path: string) => void
  onAuthenticated: (user: User) => void
}

export function RegisterPage({ onNavigate, onAuthenticated }: RegisterPageProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')

    // Conferencia rapida na tela; o back-end confere tudo de novo.
    if (password !== passwordConfirmation) {
      setFieldErrors({ password_confirmation: ['As senhas não conferem.'] })
      return
    }

    setSubmitting(true)
    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        passwordConfirmation,
      })
      onAuthenticated(user)
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors)
        // Erro de campo ja aparece no campo; a caixa geral so entra
        // quando nao ha campo para mostrar.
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
      title="Criar sua conta"
      subtitle="Leva menos de um minuto. Depois é só enviar seu material."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="alert alert-error" role="alert">
            {formError}
          </p>
        )}
        <TextField
          id="register-name"
          label="Nome"
          type="text"
          value={name}
          autoComplete="name"
          placeholder="Como posso te chamar?"
          error={fieldErrors.name?.[0]}
          onChange={setName}
        />
        <TextField
          id="register-email"
          label="E-mail"
          type="email"
          value={email}
          autoComplete="email"
          placeholder="voce@exemplo.com"
          error={fieldErrors.email?.[0]}
          onChange={setEmail}
        />
        <PasswordField
          id="register-password"
          label="Senha"
          value={password}
          autoComplete="new-password"
          hint="Pelo menos 8 caracteres, sem ser uma senha comum nem só números."
          error={fieldErrors.password?.[0]}
          onChange={setPassword}
        />
        <PasswordField
          id="register-password-confirmation"
          label="Confirmar senha"
          value={passwordConfirmation}
          autoComplete="new-password"
          error={fieldErrors.password_confirmation?.[0]}
          onChange={setPasswordConfirmation}
        />
        <button className="button button-primary" type="submit" disabled={submitting}>
          {submitting ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>
      <p className="auth-switch">
        Já tem conta?{' '}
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
    </AuthLayout>
  )
}
