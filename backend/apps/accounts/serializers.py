"""Validacao dos dados de conta que chegam do front-end.

Nada que vem do navegador e confiavel: cada campo e conferido aqui,
no back-end, mesmo que a tela ja tenha validado. A senha nunca volta
na resposta e nunca e guardada em texto puro: quem cuida do hash e
o proprio Django, ao criar o usuario ou trocar a senha.
"""

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers

User = get_user_model()


def normalize_email(value: str) -> str:
    """E-mail sempre sem espacos e em minusculas, para nao duplicar conta."""
    return value.strip().lower()


class UserSerializer(serializers.ModelSerializer):
    """Dados publicos do usuario logado. Senha nao entra aqui, nunca."""

    name = serializers.CharField(source="first_name", read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "email"]
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password_confirmation = serializers.CharField(
        write_only=True, trim_whitespace=False
    )

    def validate_name(self, value):
        name = " ".join(value.split())
        if len(name) < 2:
            raise serializers.ValidationError("Informe seu nome.")
        return name

    def validate_email(self, value):
        email = normalize_email(value)
        # O e-mail tambem e o nome de usuario interno, entao a unicidade
        # vale para os dois campos e sem diferenciar maiusculas.
        if User.objects.filter(email__iexact=email).exists() or User.objects.filter(
            username__iexact=email
        ).exists():
            raise serializers.ValidationError(
                "Já existe uma conta com este e-mail. Tente entrar."
            )
        return email

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirmation"]:
            raise serializers.ValidationError(
                {"password_confirmation": "As senhas não conferem."}
            )

        # Validadores do Django: tamanho minimo, senha comum, senha so
        # de numeros e senha parecida com nome/e-mail sao recusadas.
        candidate = User(
            username=attrs["email"],
            email=attrs["email"],
            first_name=attrs["name"],
        )
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                {"password": list(error.messages)}
            ) from error
        return attrs

    def create(self, validated_data):
        # create_user aplica o hash da senha antes de salvar.
        return User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            first_name=validated_data["name"],
            password=validated_data["password"],
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = normalize_email(attrs["email"])
        user = authenticate(
            self.context.get("request"),
            username=email,
            password=attrs["password"],
        )
        # Mensagem generica de proposito: nao digo se foi o e-mail que
        # nao existe ou a senha que errou, para nao entregar essa pista.
        if user is None or not user.is_active:
            raise serializers.ValidationError("E-mail ou senha incorretos.")
        attrs["user"] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)

    def validate_email(self, value):
        return normalize_email(value)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password_confirmation = serializers.CharField(
        write_only=True, trim_whitespace=False
    )

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password_confirmation"]:
            raise serializers.ValidationError(
                {"new_password_confirmation": "As senhas não conferem."}
            )

        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist) as error:
            raise serializers.ValidationError(
                "Este link de recuperação é inválido ou já venceu. "
                "Peça um novo link."
            ) from error

        # O token do Django vence com o tempo e deixa de valer assim
        # que a senha muda, entao o mesmo link nao serve duas vezes.
        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                "Este link de recuperação é inválido ou já venceu. "
                "Peça um novo link."
            )

        try:
            validate_password(attrs["new_password"], user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                {"new_password": list(error.messages)}
            ) from error

        attrs["user"] = user
        return attrs

    def save(self, **kwargs):
        user = self.validated_data["user"]
        # set_password guarda so o hash novo. As sessoes antigas param
        # de valer porque o Django confere a sessao contra a senha.
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user
