from django.contrib import admin

from .models import GenerationUsage, StudySet


@admin.register(StudySet)
class StudySetAdmin(admin.ModelAdmin):
    list_display = ("material", "model_name", "is_demo", "updated_at")
    readonly_fields = ("created_at", "updated_at")


@admin.register(GenerationUsage)
class GenerationUsageAdmin(admin.ModelAdmin):
    list_display = ("user", "created_at")
    readonly_fields = ("created_at",)
