# 📌 FixAi

## 🌐 Sobre o Projeto (About the Project)
Esse é um projeto de **Assistente de Estudos com IA** desenvolvido utilizando: **React**, **TypeScript**, **Python** e **Django**. O objetivo é transformar o material de estudo do usuário em resumo, flashcards e quiz, para fixar o conteúdo de verdade em vez de só ler de novo. O projeto está em desenvolvimento, sendo construído em etapas.

> This is an **AI Study Assistant** project built using: **React**, **TypeScript**, **Python**, and **Django**. The goal is to turn the user's study material into summaries, flashcards, and quizzes, so the content truly sticks instead of just being read again. The project is under development, being built in stages.

---

## 📋 Funcionalidades (Features)

- **Cadastro e Login de Usuário**  
  Sistema de autenticação com cadastro, login, logout e recuperação de senha para acesso aos materiais pessoais.
  > **User Registration and Login**  
  > Authentication system with registration, login, logout, and password recovery for accessing personal materials.
  
- **Materiais de Estudo**  
  Painel com os materiais da conta: criar colando o texto, editar e apagar com confirmação, cada material guardado por usuário.
  > **Study Materials**  
  > Dashboard with the account's materials: create by pasting text, edit, and delete with confirmation, each material saved per user.

- **Resumo com IA**  
  Resumo gerado a partir do material enviado.
  > **AI Summary**  
  > Summary generated from the submitted material.

- **Flashcards**  
  Cartões de revisão criados a partir do conteúdo, com revisão espaçada.
  > **Flashcards**  
  > Review cards created from the content, with spaced repetition.

- **Quiz com Correção Explicada**  
  Perguntas geradas do material, com explicação de cada resposta.
  > **Quiz with Explained Answers**  
  > Questions generated from the material, with an explanation for each answer.

- **Perguntas sobre o Material**  
  Respostas com base no próprio conteúdo enviado pelo usuário.
  > **Questions About the Material**  
  > Answers based on the content submitted by the user.

- **Visual Responsivo**  
  Funciona bem em desktop e dispositivos móveis.
  > **Responsive Layout**  
  > Works well on desktop and mobile devices.

---

## 🛠️ Tecnologias Utilizadas (Technologies Used)

- **React**: interface do produto.
- **TypeScript**: tipagem e organização do front-end.
- **Python**: lógica principal do back-end.
- **Django**: usuários, materiais e regras do produto.
- **Django REST Framework**: API entre o front-end e o back-end.
- **PostgreSQL**: banco de dados.
- **Docker**: sobe front-end, back-end e banco juntos.

> **React**: product interface.
> **TypeScript**: typing and organization of the front-end.
> **Python**: main back-end logic.
> **Django**: users, materials, and product rules.
> **Django REST Framework**: API between the front-end and the back-end.
> **PostgreSQL**: database.
> **Docker**: runs the front-end, back-end, and database together.

---

## 🎨 Design do Projeto (Project Design)

A interface do FixAi segue um estilo calmo e limpo, pensado para estudo: telas com um foco por vez, leitura confortável e navegação simples, funcionando bem no celular e no desktop.

> The FixAi interface follows a calm and clean style, designed for studying: screens with one focus at a time, comfortable reading, and simple navigation, working well on mobile and desktop.

---

## 📥 Como Baixar e Executar o Projeto (How to Download and Run the Project)

### Português

#### Pré-requisitos
- **Git** instalado (para clonar o repositório)
- **Docker** instalado (para subir o projeto completo)

#### Passos para executar:

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/leovieirad/Projeto-FixAi.git
   cd Projeto-FixAi
   ```

2. **Crie o arquivo de configuração:**
   ```bash
   cp .env.example .env
   ```
   Troque os valores de exemplo pelos seus no arquivo `.env`.

3. **Suba o projeto:**
   ```bash
   docker compose up --build
   ```

4. **Acesse a aplicação:**
   Abra seu navegador e vá para `http://localhost:5173/`

Sem Docker, dá para rodar cada parte separada: no back-end, `pip install -r requirements.txt`, `python manage.py migrate` e `python manage.py runserver` dentro de `backend/`; no front-end, `npm install` e `npm run dev` dentro de `frontend/`. No desenvolvimento local, o e-mail de recuperação de senha é impresso no terminal do back-end, com o link para criar a senha nova.

---

### English

#### Prerequisites
- **Git** installed (to clone the repository)
- **Docker** installed (to run the complete project)

#### Steps to run:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/leovieirad/Projeto-FixAi.git
   cd Projeto-FixAi
   ```

2. **Create the configuration file:**
   ```bash
   cp .env.example .env
   ```
   Replace the example values with your own in the `.env` file.

3. **Start the project:**
   ```bash
   docker compose up --build
   ```

4. **Access the application:**
   Open your browser and go to `http://localhost:5173/`

Without Docker, each part can run separately: in the back-end, `pip install -r requirements.txt`, `python manage.py migrate`, and `python manage.py runserver` inside `backend/`; in the front-end, `npm install` and `npm run dev` inside `frontend/`. In local development, the password recovery email is printed in the back-end terminal, with the link to create a new password.
