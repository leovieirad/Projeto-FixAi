type TextFieldProps = {
  id: string
  label: string
  type: 'text' | 'email'
  value: string
  autoComplete: string
  placeholder?: string
  error?: string
  onChange: (value: string) => void
}

export function TextField({
  id,
  label,
  type,
  value,
  autoComplete,
  placeholder,
  error,
  onChange,
}: TextFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
