import { useState } from 'react'
import type { FormEvent } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { ApiError, login } from '../services/api'
import type { FieldErrors, User } from '../services/api'

type LoginPageProps = {
  onNavigate: (path: string) => void
  onAuthenticated: (user: User) => void
}

export function LoginPage({ onNavigate, onAuthenticated }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')
    setSubmitting(true)
    try {
      const user = await login({ email: email.trim(), password })
      onAuthenticated(user)
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors)
        setFormError(error.message)
      } else {
        setFormError('Algo deu errado. Tente de novo em instantes.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Entrar no FixAi"
      subtitle="Que bom te ver de novo. Continue de onde parou."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="alert alert-error" role="alert">
            {formError}
          </p>
        )}
        <TextField
          id="login-email"
          label="E-mail"
          type="email"
          value={email}
          autoComplete="email"
          placeholder="voce@exemplo.com"
          error={fieldErrors.email?.[0]}
          onChange={setEmail}
        />
        <PasswordField
          id="login-password"
          label="Senha"
          value={password}
          autoComplete="current-password"
          error={fieldErrors.password?.[0]}
          onChange={setPassword}
        />
        <p className="auth-forgot">
          <a
            href="/esqueci-senha"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/esqueci-senha')
            }}
          >
            Esqueci minha senha
          </a>
        </p>
        <button className="button button-primary" type="submit" disabled={submitting}>
          {submitting ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
      <p className="auth-switch">
        Ainda não tem conta?{' '}
        <a
          href="/cadastro"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('/cadastro')
          }}
        >
          Criar conta
        </a>
      </p>
    </AuthLayout>
  )
}
