from django.urls import path
from .views import (
    GetCardDetailView,
    GetCardListView,
)

urlpatterns = [
    path("", GetCardListView.as_view(), name="card-list"),
    path("<int:pk>", GetCardDetailView.as_view(), name="card-detail"),
]
