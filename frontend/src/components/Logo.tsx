type LogoProps = {
  className?: string
}

// Logo do FixAi: livro aberto com linhas de texto nas paginas e uma
// lampada acesa em cima dele, a ideia que o estudo acende. O "Ai" e
// colorido, inclusive na versao de fundo escuro. Em SVG para ficar
// nitida em qualquer tamanho, do favicon ao titulo da home.
export function Logo({ className = '' }: LogoProps) {
  return (
    <span className={`logo ${className}`} role="img" aria-label="FixAi">
      <svg
        className="logo-icon"
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false"
      >
        {/* Raios da lampada acesa */}
        <g stroke="#0b7c7b" strokeWidth="3" strokeLinecap="round">
          <path d="M32 2v4" />
          <path d="M17 7l2.8 2.8" />
          <path d="M47 7l-2.8 2.8" />
        </g>
        {/* Bulbo */}
        <path
          d="M32 10a8 8 0 0 1 4.6 14.5c-.9.8-1.5 1.7-1.6 2.6h-6c-.1-.9-.7-1.8-1.6-2.6A8 8 0 0 1 32 10Z"
          fill="#f7c948"
          stroke="#c98a12"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Livro aberto */}
        <path
          d="M32 36c-5.5-4.4-13-6-21-4.4V53c8-1.6 15.5 0 21 4.4C37.5 53 45 51.4 53 53V31.6C45 30 37.5 31.6 32 36Z"
          fill="#0b7c7b"
        />
        {/* Linhas de texto nas paginas */}
        <g stroke="#bfe6e3" strokeWidth="2.6" strokeLinecap="round">
          <path d="M16 38.5c4-.6 8 0 11.5 2" />
          <path d="M16 45c4-.6 8 0 11.5 2" />
          <path d="M48 38.5c-4-.6-8 0-11.5 2" />
          <path d="M48 45c-4-.6-8 0-11.5 2" />
        </g>
      </svg>
      <span aria-hidden="true">
        Fix<span className="logo-ai">Ai</span>
      </span>
    </span>
  )
}
