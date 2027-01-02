from django.urls import path
from . import views


urlpatterns = [
    path("", views.get_voting),
    path("create/", views.create_voting),
    path("yes/", views.vote_yes),
    path("no/", views.vote_no),
]
