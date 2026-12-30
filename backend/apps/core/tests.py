"""Testes do nucleo: o endpoint de saude responde sem login."""

from django.test import TestCase
from django.urls import reverse


class HealthEndpointTests(TestCase):
    def test_health_responde_ok(self):
        response = self.client.get(reverse("health"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
