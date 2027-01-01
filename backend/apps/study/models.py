"""Modelos do conjunto de estudo gerado pela IA.

Cada material tem no maximo um conjunto: resumo, flashcards e quiz
nascem juntos, numa unica geracao, e gerar de novo substitui o
conjunto anterior. O registro de uso conta as geracoes de cada
pessoa para o limite diario proteger a cota gratuita do provedor.
"""

from django.conf import settings
from django.db import models


class StudySet(models.Model):
    # Um conjunto por material: se o material some, o conjunto some
    # junto, e o dono continua sendo o dono do material.
    material = models.OneToOneField(
        "materials.Material",
        on_delete=models.CASCADE,
        related_name="study_set",
        verbose_name="material",
    )
    summary = models.TextField("resumo")
    # Flashcards e quiz ficam em JSON porque sao listas geradas de
    # uma vez pela IA e lidas sempre inteiras, nunca item a item no
    # banco. O formato e validado no servico antes de salvar.
    flashcards = models.JSONField("flashcards", default=list)
    quiz = models.JSONField("quiz", default=list)
    # Qual modelo gerou, para saber a origem de cada conjunto.
    # No modo demonstracao, fica "demonstracao".
    model_name = models.CharField("modelo de IA", max_length=80, blank=True)
    is_demo = models.BooleanField("demonstracao", default=False)
    # Foto da ultima edicao do material no momento da geracao: se o
    # material mudar depois, a tela avisa que o conjunto ficou velho.
    material_updated_at = models.DateTimeField("material atualizado em")
    created_at = models.DateTimeField("criado em", auto_now_add=True)
    updated_at = models.DateTimeField("atualizado em", auto_now=True)

    class Meta:
        verbose_name = "conjunto de estudo"
        verbose_name_plural = "conjuntos de estudo"

    def __str__(self):
        return f"Estudo de {self.material.title}"


class GenerationUsage(models.Model):
    """Uma linha por geracao, para contar o uso diario de cada pessoa."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="generation_usages",
        verbose_name="usuario",
    )
    created_at = models.DateTimeField("gerado em", auto_now_add=True)

    class Meta:
        verbose_name = "uso de geracao"
        verbose_name_plural = "usos de geracao"
        indexes = [
            # A contagem do limite diario filtra por pessoa e data.
            models.Index(fields=["user", "-created_at"]),
        ]

    def __str__(self):
        return f"Geracao de {self.user} em {self.created_at:%d/%m/%Y %H:%M}"
