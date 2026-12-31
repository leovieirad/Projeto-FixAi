"""Traducao entre o material do banco e o JSON da API.

Aqui tambem moram as validacoes de entrada: titulo e conteudo sao
conferidos no servidor, nunca so na tela, porque a API pode ser
chamada por fora do front-end.
"""

from rest_framework import serializers

from .models import Material

MAX_CONTENT_LENGTH = 50_000
MIN_CONTENT_LENGTH = 20


class MaterialSerializer(serializers.ModelSerializer):
    # Na lista do painel mostro um trecho e o tamanho, sem mandar o
    # texto inteiro de todos os materiais de uma vez.
    excerpt = serializers.SerializerMethodField()
    character_count = serializers.SerializerMethodField()

    class Meta:
        model = Material
        fields = [
            "id",
            "title",
            "content",
            "excerpt",
            "character_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_excerpt(self, material):
        text = " ".join(material.content.split())
        return text[:180] + ("..." if len(text) > 180 else "")

    def get_character_count(self, material):
        return len(material.content)

    def validate_title(self, value):
        title = value.strip()
        if len(title) < 3:
            raise serializers.ValidationError(
                "Dê um título com pelo menos 3 letras para reconhecer o material."
            )
        return title

    def validate_content(self, value):
        content = value.strip()
        if len(content) < MIN_CONTENT_LENGTH:
            raise serializers.ValidationError(
                "Cole um conteúdo um pouco maior para eu conseguir estudar com você."
            )
        if len(content) > MAX_CONTENT_LENGTH:
            raise serializers.ValidationError(
                "Esse conteúdo passou do limite de 50 mil caracteres. "
                "Divida em materiais menores."
            )
        return content
