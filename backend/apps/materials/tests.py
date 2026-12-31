"""Testes dos materiais: o isolamento entre contas e o principal."""

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Material

User = get_user_model()
CONTENT = "A fotossintese transforma luz, agua e gas carbonico em energia para a planta."


class MaterialApiTests(TestCase):
    def setUp(self):
        self.ana = User.objects.create_user(
            username="ana@example.com", email="ana@example.com", password="senha-ficticia-1"
        )
        self.bruno = User.objects.create_user(
            username="bruno@example.com",
            email="bruno@example.com",
            password="senha-ficticia-2",
        )
        self.client = APIClient()
        self.list_url = reverse("material-list")

    def detail_url(self, material):
        return reverse("material-detail", args=[material.id])

    def create_material(self, owner, title="Biologia"):
        return Material.objects.create(owner=owner, title=title, content=CONTENT)

    def test_cria_material_para_a_pessoa_logada(self):
        self.client.force_authenticate(self.ana)
        response = self.client.post(
            self.list_url, {"title": " Biologia ", "content": CONTENT}, format="json"
        )
        self.assertEqual(response.status_code, 201)
        material = Material.objects.get()
        self.assertEqual(material.owner, self.ana)
        self.assertEqual(material.title, "Biologia")
        self.assertEqual(response.data["character_count"], len(CONTENT))

    def test_lista_so_mostra_os_meus_materiais(self):
        self.create_material(self.ana, "Da Ana")
        self.create_material(self.bruno, "Do Bruno")
        self.client.force_authenticate(self.ana)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["title"] for item in response.data], ["Da Ana"])

    def test_material_de_outra_pessoa_nao_existe_para_mim(self):
        material = self.create_material(self.bruno)
        self.client.force_authenticate(self.ana)
        url = self.detail_url(material)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(
            self.client.patch(url, {"title": "Invadido"}, format="json").status_code,
            404,
        )
        self.assertEqual(self.client.delete(url).status_code, 404)
        material.refresh_from_db()
        self.assertEqual(material.title, "Biologia")

    def test_edita_e_apaga_o_proprio_material(self):
        material = self.create_material(self.ana)
        self.client.force_authenticate(self.ana)
        url = self.detail_url(material)
        response = self.client.patch(
            url, {"title": "Biologia celular"}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["title"], "Biologia celular")
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertFalse(Material.objects.exists())

    def test_sem_login_nao_acessa_materiais(self):
        self.assertIn(self.client.get(self.list_url).status_code, (401, 403))
        self.assertIn(
            self.client.post(
                self.list_url, {"title": "Biologia", "content": CONTENT}, format="json"
            ).status_code,
            (401, 403),
        )

    def test_valida_titulo_e_conteudo(self):
        self.client.force_authenticate(self.ana)
        response = self.client.post(
            self.list_url, {"title": "Oi", "content": "curto"}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("content", response.data)
        response = self.client.post(
            self.list_url,
            {"title": "Biologia", "content": "x" * 50_001},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Material.objects.exists())
