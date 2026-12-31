"""Testes de conta: cadastro, login, sessao, isolamento e recuperacao.

Todos os dados aqui sao ficticios, so para teste.
"""

import re

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import Client, TestCase
from django.urls import reverse

User = get_user_model()

STRONG_PASSWORD = "caderno-azul-42-estuda"
NEW_PASSWORD = "mochila-verde-77-revisa"


class AccountFlowTests(TestCase):
    def setUp(self):
        # O limite de tentativas usa cache; limpo entre testes para um
        # teste nao derrubar o outro com 429.
        cache.clear()

    def register(self, email="ana@example.com", name="Ana Exemplo",
                 password=STRONG_PASSWORD):
        return self.client.post(
            reverse("auth-register"),
            {
                "name": name,
                "email": email,
                "password": password,
                "password_confirmation": password,
            },
            content_type="application/json",
        )

    def test_cadastro_cria_conta_com_hash_e_ja_loga(self):
        response = self.register(email="Ana@Example.com")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["email"], "ana@example.com")
        self.assertEqual(response.json()["name"], "Ana Exemplo")
        self.assertNotIn("password", response.json())

        user = User.objects.get(email="ana@example.com")
        self.assertNotEqual(user.password, STRONG_PASSWORD)
        self.assertTrue(user.check_password(STRONG_PASSWORD))

        # Cadastro ja deixa a sessao logada.
        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["email"], "ana@example.com")

    def test_cadastro_recusa_email_duplicado_sem_diferenciar_caixa(self):
        self.register()
        self.client.post(reverse("auth-logout"))

        response = self.register(email="ANA@example.com", name="Outra Ana")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())
        self.assertEqual(User.objects.count(), 1)

    def test_cadastro_recusa_senha_fraca_e_confirmacao_diferente(self):
        weak = self.client.post(
            reverse("auth-register"),
            {
                "name": "Ana Exemplo",
                "email": "ana@example.com",
                "password": "12345678",
                "password_confirmation": "12345678",
            },
            content_type="application/json",
        )
        self.assertEqual(weak.status_code, 400)
        self.assertIn("password", weak.json())

        mismatch = self.client.post(
            reverse("auth-register"),
            {
                "name": "Ana Exemplo",
                "email": "ana@example.com",
                "password": STRONG_PASSWORD,
                "password_confirmation": NEW_PASSWORD,
            },
            content_type="application/json",
        )
        self.assertEqual(mismatch.status_code, 400)
        self.assertIn("password_confirmation", mismatch.json())
        self.assertEqual(User.objects.count(), 0)

    def test_login_logout_e_sessao(self):
        self.register()
        self.client.post(reverse("auth-logout"))

        # Sem sessao, /me/ nao entrega nada.
        self.assertIn(self.client.get(reverse("auth-me")).status_code, (401, 403))

        wrong = self.client.post(
            reverse("auth-login"),
            {"email": "ana@example.com", "password": NEW_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(wrong.status_code, 400)

        # E-mail inexistente recebe a mesma mensagem generica.
        unknown = self.client.post(
            reverse("auth-login"),
            {"email": "ninguem@example.com", "password": STRONG_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(unknown.status_code, 400)
        self.assertEqual(wrong.json(), unknown.json())

        ok = self.client.post(
            reverse("auth-login"),
            {"email": "ANA@example.com", "password": STRONG_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(
            self.client.get(reverse("auth-me")).json()["email"],
            "ana@example.com",
        )

        self.assertEqual(
            self.client.post(reverse("auth-logout")).status_code, 204
        )
        self.assertIn(self.client.get(reverse("auth-me")).status_code, (401, 403))

    def test_sessoes_de_usuarios_diferentes_nao_se_misturam(self):
        self.register(email="ana@example.com", name="Ana Exemplo")
        ana_client = self.client

        other = Client()
        other.post(
            reverse("auth-register"),
            {
                "name": "Bruno Exemplo",
                "email": "bruno@example.com",
                "password": STRONG_PASSWORD,
                "password_confirmation": STRONG_PASSWORD,
            },
            content_type="application/json",
        )

        self.assertEqual(
            ana_client.get(reverse("auth-me")).json()["email"],
            "ana@example.com",
        )
        self.assertEqual(
            other.get(reverse("auth-me")).json()["email"],
            "bruno@example.com",
        )

    def test_recuperacao_nao_revela_email_e_link_so_serve_uma_vez(self):
        self.register()
        self.client.post(reverse("auth-logout"))

        unknown = self.client.post(
            reverse("auth-password-reset"),
            {"email": "ninguem@example.com"},
            content_type="application/json",
        )
        self.assertEqual(unknown.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)

        known = self.client.post(
            reverse("auth-password-reset"),
            {"email": "ana@example.com"},
            content_type="application/json",
        )
        self.assertEqual(known.status_code, 200)
        # Mesma resposta nos dois casos; so muda o e-mail de verdade.
        self.assertEqual(known.json(), unknown.json())
        self.assertEqual(len(mail.outbox), 1)

        match = re.search(r"uid=([^&\s]+)&token=([^\s]+)", mail.outbox[0].body)
        self.assertIsNotNone(match)
        uid, token = match.groups()

        confirm = self.client.post(
            reverse("auth-password-reset-confirm"),
            {
                "uid": uid,
                "token": token,
                "new_password": NEW_PASSWORD,
                "new_password_confirmation": NEW_PASSWORD,
            },
            content_type="application/json",
        )
        self.assertEqual(confirm.status_code, 200)

        # O mesmo link nao funciona de novo depois da troca.
        reuse = self.client.post(
            reverse("auth-password-reset-confirm"),
            {
                "uid": uid,
                "token": token,
                "new_password": STRONG_PASSWORD,
                "new_password_confirmation": STRONG_PASSWORD,
            },
            content_type="application/json",
        )
        self.assertEqual(reuse.status_code, 400)

        # Senha antiga nao entra mais; a nova entra.
        old_login = self.client.post(
            reverse("auth-login"),
            {"email": "ana@example.com", "password": STRONG_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(old_login.status_code, 400)
        new_login = self.client.post(
            reverse("auth-login"),
            {"email": "ana@example.com", "password": NEW_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(new_login.status_code, 200)

    def test_post_sem_csrf_e_recusado_e_com_token_passa(self):
        self.register()
        self.client.post(reverse("auth-logout"))

        strict = Client(enforce_csrf_checks=True)
        refused = strict.post(
            reverse("auth-login"),
            {"email": "ana@example.com", "password": STRONG_PASSWORD},
            content_type="application/json",
        )
        self.assertEqual(refused.status_code, 403)

        csrf = strict.get(reverse("auth-csrf"))
        self.assertEqual(csrf.status_code, 200)
        token = csrf.json()["csrfToken"]

        accepted = strict.post(
            reverse("auth-login"),
            {"email": "ana@example.com", "password": STRONG_PASSWORD},
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(accepted.status_code, 200)
