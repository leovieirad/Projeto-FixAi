from django.urls import path

from .views import MaterialStudyView

urlpatterns = [
    path(
        "materials/<int:material_id>/study/",
        MaterialStudyView.as_view(),
        name="material-study",
    ),
]
