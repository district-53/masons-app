from django.urls import path
from .views import (
    ExpeditionCommentView,
    ExpeditionListView,
    FinishExpeditionView,
    JoinExpeditionView,
    LeaveExpeditionView,
    GetExpeditionDetailView,
)

urlpatterns = [
    path("", ExpeditionListView.as_view(), name="expedition-list"),
    path("<int:pk>/", GetExpeditionDetailView.as_view(), name="expedition-detail"),
    path("<int:pk>/join/", JoinExpeditionView.as_view(), name="expedition-join"),
    path("<int:pk>/leave/", LeaveExpeditionView.as_view(), name="expedition-leave"),
    path("<int:pk>/finish/", FinishExpeditionView.as_view(), name="expedition-finish"),
    path("<int:pk>/comments/", ExpeditionCommentView.as_view(), name="expedition-comment"),
]
