"""Endpoints dos materiais de estudo.

A regra central: toda busca parte dos materiais da pessoa logada.
Material de outra conta simplesmente nao existe para esta API, nem
para ver, nem para editar, nem para apagar.
"""

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Material
from .serializers import MaterialSerializer


class MaterialViewSet(viewsets.ModelViewSet):
    serializer_class = MaterialSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Material.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        # O dono vem da sessao, nunca do corpo da requisicao: assim
        # ninguem cria material no nome de outra pessoa.
        serializer.save(owner=self.request.user)
