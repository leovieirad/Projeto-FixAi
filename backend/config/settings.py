"""
Configuracoes do FixAi.

Regra de seguranca desta etapa: nenhum segredo mora neste arquivo.
Chave secreta, senha do banco e chave da IA vem de variaveis de
ambiente (arquivo .env local, fora do GitHub). O .env.example mostra
quais variaveis existem, so com valores ficticios.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Le o .env da raiz do projeto quando ele existe (desenvolvimento local).
# No Docker, as variaveis chegam pelo docker-compose.
load_dotenv(BASE_DIR.parent / ".env")


def env_bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


# Sem chave no ambiente, o Django nao sobe: melhor falhar cedo do que
# rodar com uma chave conhecida escrita no codigo.
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]

# DEBUG ligado so em desenvolvimento local. Em producao, False sempre,
# porque a pagina de erro do DEBUG mostra detalhes internos do sistema.
DEBUG = env_bool("DJANGO_DEBUG", default=False)

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if host.strip()
]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Bibliotecas do projeto
    "rest_framework",
    "corsheaders",
    # Apps do FixAi (cada um cuida de uma parte do produto)
    "apps.core",
    "apps.accounts",
    "apps.materials",
    "apps.study",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# Banco de dados: PostgreSQL quando as variaveis existem (Docker).
# Sem elas, cai para SQLite local, so para rodar sem Docker no estudo.
# O arquivo do SQLite fica fora do GitHub pelo .gitignore.
if env_bool("USE_POSTGRES", default=False):
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.environ["POSTGRES_DB"],
            "USER": os.getenv("POSTGRES_USER", ""),
            "PASSWORD": os.getenv("POSTGRES_PASSWORD", ""),
            "HOST": os.getenv("POSTGRES_HOST", "localhost"),
            "PORT": os.getenv("POSTGRES_PORT", "5432"),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# Validacao de senha do proprio Django: barra senha curta, comum ou
# parecida com os dados do usuario. Vale no cadastro e na recuperacao.
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "pt-br"
TIME_ZONE = "America/Sao_Paulo"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS: quais sites podem chamar a API pelo navegador.
# So o front local de desenvolvimento. Nunca liberar geral ("*"),
# porque isso deixaria qualquer site usar a API no navegador do usuario.
CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

# A sessao viaja em cookie, entao o navegador so manda o cookie nas
# chamadas do front se o CORS liberar credenciais para essa origem.
CORS_ALLOW_CREDENTIALS = True

# Origens aceitas no POST com CSRF. Sem isso, o Django recusa o login
# vindo do front em outra porta, mesmo sendo a mesma maquina.
CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CSRF_TRUSTED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

# Cookies de sessao e CSRF: httpOnly na sessao (JavaScript nao le),
# SameSite=Lax contra envio vindo de outro site e Secure fora do
# desenvolvimento, para o cookie so viajar em HTTPS.
SECURE_COOKIES = env_bool("DJANGO_SECURE_COOKIES", default=not DEBUG)
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = SECURE_COOKIES
SESSION_COOKIE_AGE = 60 * 60 * 24 * 14  # 14 dias logado
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = SECURE_COOKIES

REST_FRAMEWORK = {
    # Por padrao, a API exige usuario logado. Endpoint publico precisa
    # pedir isso de forma explicita, como o de saude em apps/core.
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Teto de tentativas nos endpoints publicos de conta (login,
    # cadastro e recuperacao), contra forca bruta e spam.
    "DEFAULT_THROTTLE_RATES": {
        "auth": "20/min",
        # Geracao com IA: teto de ritmo alem do limite diario.
        "study": "10/min",
    },
}

# Endereco do front, usado no link de recuperacao de senha.
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

# E-mail de recuperacao: em desenvolvimento, o backend de console
# imprime a mensagem (com o link) no terminal do servidor, sem
# precisar de servico de e-mail de verdade para testar o fluxo.
EMAIL_BACKEND = os.getenv(
    "EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend"
)
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "fixai@example.com")

# Link de recuperacao vale 1 hora, nao os 3 dias padrao do Django.
PASSWORD_RESET_TIMEOUT = 60 * 60

# IA de estudo (Google Gemini): a chave e lida do ambiente e usada
# so no back-end. Ela nunca vai para o front nem para o GitHub.
# Sem chave, a geracao roda em modo demonstracao, com conteudo
# ficticio marcado como demonstracao.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()

# Teto de geracoes por pessoa por dia, para proteger a cota
# gratuita do provedor de um uso descontrolado.
STUDY_DAILY_GENERATION_LIMIT = int(os.getenv("STUDY_DAILY_GENERATION_LIMIT", "10"))
