from django.urls import path

from .views import CardListView, MemberCollectionView

urlpatterns = [
    path("cards/", CardListView.as_view(), name="card-list"),
    path("members/<int:member_id>/collection/", MemberCollectionView.as_view(), name="member-collection"),
]
