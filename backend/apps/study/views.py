"""Endpoints do conjunto de estudo de um material.

A regra central e a mesma dos materiais: tudo parte dos materiais
da pessoa logada. Material de outra conta nao existe para esta API,
nem para ver o conjunto, nem para gerar um novo.
"""

from django.conf import settings
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.materials.models import Material

from .models import GenerationUsage, StudySet
from .serializers import StudySetSerializer
from .services import StudyGenerationError, generate_study_payload


def _generations_today(user):
    # O dia conta no fuso do projeto (America/Sao_Paulo), nao em UTC:
    # o limite vira a meia-noite da pessoa, nao a de Londres.
    return GenerationUsage.objects.filter(
        user=user, created_at__date=timezone.localdate()
    ).count()


def _study_response(material, user, status_code=status.HTTP_200_OK):
    study_set = StudySet.objects.filter(material=material).first()
    return Response(
        {
            "study_set": StudySetSerializer(study_set).data if study_set else None,
            # Conjunto gerado antes da ultima edicao do material esta
            # desatualizado; a tela avisa e oferece gerar de novo.
            "is_outdated": bool(
                study_set and study_set.material_updated_at < material.updated_at
            ),
            "generations_today": _generations_today(user),
            "daily_limit": settings.STUDY_DAILY_GENERATION_LIMIT,
        },
        status=status_code,
    )


class MaterialStudyView(APIView):
    permission_classes = [IsAuthenticated]
    # Teto de ritmo alem do limite diario: gerar e a chamada mais
    # cara do produto, entao nada de rajada contra o provedor.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "study"

    def _material(self, request, material_id):
        return get_object_or_404(
            Material.objects.filter(owner=request.user), pk=material_id
        )

    def get(self, request, material_id):
        material = self._material(request, material_id)
        return _study_response(material, request.user)

    def post(self, request, material_id):
        material = self._material(request, material_id)

        if _generations_today(request.user) >= settings.STUDY_DAILY_GENERATION_LIMIT:
            return Response(
                {
                    "detail": (
                        "Você atingiu o limite de gerações de hoje. "
                        "Amanhã o limite renova e dá para gerar de novo."
                    )
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        try:
            payload, model_name, is_demo = generate_study_payload(material)
        except StudyGenerationError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_502_BAD_GATEWAY
            )

        # Gerar de novo substitui o conjunto anterior do material.
        StudySet.objects.update_or_create(
            material=material,
            defaults={
                **payload,
                "model_name": model_name,
                "is_demo": is_demo,
                "material_updated_at": material.updated_at,
            },
        )
        # So geracao que deu certo conta no limite diario.
        GenerationUsage.objects.create(user=request.user)
        return _study_response(material, request.user, status.HTTP_201_CREATED)
