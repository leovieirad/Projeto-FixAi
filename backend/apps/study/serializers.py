"""Traducao entre o conjunto de estudo do banco e o JSON da API."""

from rest_framework import serializers

from .models import StudySet


class StudySetSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudySet
        fields = [
            "id",
            "material",
            "summary",
            "flashcards",
            "quiz",
            "model_name",
            "is_demo",
            "material_updated_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields
