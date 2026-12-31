"""Endpoints de conta: cadastro, login, logout, sessao e recuperacao.

A sessao e a do proprio Django: cookie httpOnly que o JavaScript nao
le, com protecao CSRF em toda requisicao que muda estado. Nao uso
token guardado no navegador, porque token em localStorage vaza junto
com qualquer script injetado na pagina.
"""

from django.conf import settings
from django.contrib.auth import get_user_model, login, logout
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from django.views.decorators.csrf import csrf_protect
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .serializers import (
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()


class AuthRateThrottle(AnonRateThrottle):
    """Limite de tentativas nos endpoints publicos de conta.

    Segura forca bruta de senha e spam de recuperacao sem atrapalhar
    quem so errou a senha algumas vezes.
    """

    scope = "auth"


@method_decorator(csrf_protect, name="dispatch")
class CsrfView(APIView):
    """Entrega o token CSRF para o front mandar de volta no cabecalho."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


@method_decorator(csrf_protect, name="dispatch")
class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        # Cadastro feito ja entra logado, direto para o painel.
        login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        # login() troca o id da sessao, o que evita fixacao de sessao.
        login(request, user)
        return Response(UserSerializer(user).data)


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    """Quem esta logado nesta sessao. E assim que o front sabe se entra."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user is not None:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = (
                f"{settings.FRONTEND_URL}/redefinir-senha"
                f"?uid={uid}&token={token}"
            )
            send_mail(
                subject="Recuperação de senha do FixAi",
                message=(
                    "Você pediu para recuperar a senha da sua conta no FixAi.\n\n"
                    f"Abra este link para criar uma senha nova:\n{reset_url}\n\n"
                    "O link vale por 1 hora e só pode ser usado uma vez. "
                    "Se não foi você que pediu, ignore este e-mail: "
                    "sua senha continua a mesma."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

        # A resposta e sempre a mesma, exista a conta ou nao, para o
        # endpoint nao virar uma forma de descobrir e-mails cadastrados.
        return Response(
            {
                "detail": (
                    "Se este e-mail tiver uma conta no FixAi, "
                    "o link de recuperação foi enviado."
                )
            }
        )


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Senha alterada. Agora é só entrar com a senha nova."}
        )
