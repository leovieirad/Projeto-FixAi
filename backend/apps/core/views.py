"""Views do nucleo. Nesta etapa, so o endpoint de saude da API."""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    """
    Diz se a API esta no ar. E publico de proposito e nao entrega
    nenhum dado: serve para o front (e para nos) conferir a conexao.
    """
    return Response({"status": "ok", "service": "fixai-api"})
