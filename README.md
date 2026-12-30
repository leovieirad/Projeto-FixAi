# FixAi

PT/EN

Assistente de estudos com IA feito com React, TypeScript e Django.

Estou construindo o FixAi como um produto completo: cadastro e login, materiais de estudo guardados por usuário e, a partir deles, resumo, flashcards, quiz e perguntas respondidas com base no próprio material. A ideia é fixar o conteúdo de verdade, não só ler de novo.

## O que tem hoje

- Base do projeto com front-end e back-end separados
- Tela inicial responsiva mostrando o estado da API
- Endpoint de saúde da API em `/api/health/`
- Configuração por variáveis de ambiente, sem segredo no código

## Estrutura

```text
frontend/   Interface em React + TypeScript (Vite)
  src/pages/       Telas do produto
  src/components/  Componentes reutilizáveis
  src/services/    Conversa com a API
  src/styles/      Estilos globais
backend/    API em Django + Django REST Framework
  config/          Configurações e rotas principais
  apps/            Cada app cuida de uma parte do produto
docker-compose.yml  Sobe front, back e PostgreSQL juntos
```

## Como rodar com Docker

```bash
cp .env.example .env
docker compose up --build
```

Front em `http://localhost:5173` e API em `http://localhost:8000`.

## Como rodar sem Docker

Back-end (usa SQLite local quando não há variáveis do PostgreSQL):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example ../.env
python manage.py migrate
python manage.py runserver
```

Front-end, em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

## Segurança

Nenhum segredo fica no código: chave do Django, senha do banco e chave da IA vêm do arquivo `.env`, que fica fora do GitHub pelo `.gitignore`. O `.env.example` mostra só os nomes das variáveis, com valores fictícios.

> ## FixAi
>
> AI study assistant built with React, TypeScript and Django.
>
> I am building FixAi as a complete product: sign-up and login, study materials saved per user and, from them, summaries, flashcards, quizzes and questions answered from the material itself. The point is to truly retain the content, not just read it again.
>
> Run it with Docker (`docker compose up --build`) or locally with the commands above. No secrets live in the code: everything sensitive comes from a local `.env` file kept out of GitHub.
