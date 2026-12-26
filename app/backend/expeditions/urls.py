from django.urls import path
from .views import (
    CancelExpeditionView,
    ExpeditionCommentView,
    ExpeditionListView,
    JoinExpeditionView,
    LeaveExpeditionView,
    GetExpeditionDetailView,
    PickCardView,
    DeleteExpeditionView,
)

urlpatterns = [
    path("", ExpeditionListView.as_view(), name="expedition-list"),
    path("<int:pk>/", GetExpeditionDetailView.as_view(), name="expedition-detail"),
    path("<int:pk>/join/", JoinExpeditionView.as_view(), name="expedition-join"),
    path("<int:pk>/leave/", LeaveExpeditionView.as_view(), name="expedition-leave"),
    path("<int:pk>/cancel/", CancelExpeditionView.as_view(), name="expedition-cancel"),
    path("<int:pk>/pick/", PickCardView.as_view(), name="expedition-pick"),
    path("<int:pk>/delete/", DeleteExpeditionView.as_view(), name="expedition-delete"),
    path("<int:pk>/comments/", ExpeditionCommentView.as_view(), name="expedition-comment"),
]
