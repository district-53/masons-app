from django.urls import path
from .views import (
    FindingListView,
    GetFindingDetailView,
    DeleteFindingView,
)

urlpatterns = [
    path("", FindingListView.as_view(), name="finding-list"),
    path("<int:pk>/", GetFindingDetailView.as_view(), name="finding-detail"),
    path("<int:pk>/delete/", DeleteFindingView.as_view(), name="finding-delete"),
]
