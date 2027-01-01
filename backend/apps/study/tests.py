"""Testes da geracao de estudo: isolamento, limite e resposta da IA."""

import urllib.error
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from apps.materials.models import Material

from .models import GenerationUsage, StudySet
from .services import StudyGenerationError, generate_study_payload, validate_study_payload

User = get_user_model()
CONTENT = (
    "A fotossintese transforma luz solar, agua e gas carbonico em "
    "glicose e oxigenio nas plantas."
)


@override_settings(GEMINI_API_KEY="")
class StudyApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.ana = User.objects.create_user(
            username="ana@example.com",
            email="ana@example.com",
            password="caderno-azul-42-estuda",
        )
        self.bruno = User.objects.create_user(
            username="bruno@example.com",
            email="bruno@example.com",
            password="caderno-azul-42-estuda",
        )
        self.material = Material.objects.create(
            owner=self.ana, title="Biologia", content=CONTENT
        )
        self.client = APIClient()
        self.url = reverse("material-study", args=[self.material.id])

    def test_sem_conjunto_ainda(self):
        self.client.force_authenticate(self.ana)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["study_set"])
        self.assertEqual(response.data["generations_today"], 0)

    def test_gera_conjunto_de_demonstracao_sem_chave(self):
        self.client.force_authenticate(self.ana)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["study_set"]["is_demo"])
        self.assertGreaterEqual(len(response.data["study_set"]["flashcards"]), 5)
        self.assertGreaterEqual(len(response.data["study_set"]["quiz"]), 3)
        self.assertEqual(response.data["generations_today"], 1)
        self.assertEqual(StudySet.objects.count(), 1)

    def test_gerar_de_novo_substitui_o_conjunto(self):
        self.client.force_authenticate(self.ana)
        self.client.post(self.url)
        first_id = StudySet.objects.get().id
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(StudySet.objects.count(), 1)
        self.assertEqual(StudySet.objects.get().id, first_id)
        self.assertEqual(GenerationUsage.objects.count(), 2)

    def test_material_de_outra_pessoa_nao_existe_para_mim(self):
        self.client.force_authenticate(self.bruno)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.post(self.url).status_code, 404)
        self.assertEqual(StudySet.objects.count(), 0)

    def test_sem_login_nao_acessa(self):
        self.assertIn(self.client.get(self.url).status_code, {401, 403})
        self.assertIn(self.client.post(self.url).status_code, {401, 403})

    @override_settings(STUDY_DAILY_GENERATION_LIMIT=2)
    def test_limite_diario_barra_a_terceira_geracao(self):
        self.client.force_authenticate(self.ana)
        self.assertEqual(self.client.post(self.url).status_code, 201)
        self.assertEqual(self.client.post(self.url).status_code, 201)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 429)
        self.assertEqual(GenerationUsage.objects.count(), 2)

    def test_conjunto_fica_desatualizado_quando_material_muda(self):
        self.client.force_authenticate(self.ana)
        self.client.post(self.url)
        self.material.content = CONTENT + " A clorofila capta a luz."
        self.material.save()
        response = self.client.get(self.url)
        self.assertTrue(response.data["is_outdated"])

    def test_erro_da_ia_nao_salva_nada_nem_conta_uso(self):
        self.client.force_authenticate(self.ana)
        with patch(
            "apps.study.views.generate_study_payload",
            side_effect=StudyGenerationError("A IA nao respondeu agora."),
        ):
            response = self.client.post(self.url)
        self.assertEqual(response.status_code, 502)
        self.assertEqual(StudySet.objects.count(), 0)
        self.assertEqual(GenerationUsage.objects.count(), 0)


class StudyServiceTests(TestCase):
    def setUp(self):
        cache.clear()
        self.material = Material(title="Biologia", content=CONTENT)

    def test_validacao_barra_resposta_fora_do_formato(self):
        with self.assertRaises(StudyGenerationError):
            validate_study_payload({"summary": "curto", "flashcards": [], "quiz": []})

    def test_validacao_barra_quiz_com_alternativas_repetidas(self):
        payload = {
            "summary": "Resumo com tamanho suficiente para passar na validacao do servico.",
            "flashcards": [
                {"front": f"Pergunta {i}?", "back": f"Resposta {i}."} for i in range(5)
            ],
            "quiz": [
                {
                    "question": "Qual gas a planta libera?",
                    "options": ["Oxigenio", "Oxigenio", "Helio", "Argonio"],
                    "correct_index": 0,
                    "explanation": "A fotossintese libera oxigenio.",
                }
                for _ in range(3)
            ],
        }
        with self.assertRaises(StudyGenerationError):
            validate_study_payload(payload)

    @override_settings(GEMINI_API_KEY="chave-ficticia")
    def test_cota_do_provedor_vira_mensagem_clara(self):
        error = urllib.error.HTTPError(
            url="https://example.com", code=429, msg="quota", hdrs=None, fp=None
        )
        with patch("apps.study.services.urllib.request.urlopen", side_effect=error):
            with self.assertRaises(StudyGenerationError) as context:
                generate_study_payload(self.material)
        self.assertIn("cota gratuita", str(context.exception))
