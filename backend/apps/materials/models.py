"""Modelo dos materiais de estudo.

Cada material pertence a uma pessoa: e esse vinculo que garante que
ninguem ve, edita ou apaga o material de outra conta. Nas proximas
etapas, resumo, flashcards e quiz nascem a partir deste conteudo.
"""

from django.conf import settings
from django.db import models


class Material(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="materials",
        verbose_name="dono",
    )
    title = models.CharField("titulo", max_length=120)
    content = models.TextField("conteudo")
    created_at = models.DateTimeField("criado em", auto_now_add=True)
    updated_at = models.DateTimeField("atualizado em", auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        verbose_name = "material"
        verbose_name_plural = "materiais"
        indexes = [
            # A lista do painel sempre filtra pelo dono e ordena
            # pelo mais recente; o indice deixa essa busca rapida.
            models.Index(fields=["owner", "-updated_at"]),
        ]

    def __str__(self):
        return self.title
