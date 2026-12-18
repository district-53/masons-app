from django.urls import path
from .views import ExpeditionListView

urlpatterns = [
    path("", ExpeditionListView.as_view(), name="expedition-list"),
]
