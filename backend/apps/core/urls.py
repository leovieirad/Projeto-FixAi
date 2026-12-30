"""Rotas do nucleo, ligadas em /api/ pelo config/urls.py."""

from django.urls import path

from .views import health

urlpatterns = [
    path("health/", health, name="health"),
]
