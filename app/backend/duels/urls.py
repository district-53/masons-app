from django.urls import path

from .views import (
    DuelAcceptView,
    DuelDeclineView,
    DuelDetailView,
    DuelListCreateView,
    DuelPlayCardView,
)

urlpatterns = [
    path("duels/", DuelListCreateView.as_view(), name="duel-list-create"),
    path("duels/<int:duel_id>/", DuelDetailView.as_view(), name="duel-detail"),
    path("duels/<int:duel_id>/accept/", DuelAcceptView.as_view(), name="duel-accept"),
    path("duels/<int:duel_id>/decline/", DuelDeclineView.as_view(), name="duel-decline"),
    path("duels/<int:duel_id>/play/", DuelPlayCardView.as_view(), name="duel-play"),
]
