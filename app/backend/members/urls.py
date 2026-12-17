from django.urls import path
from . import views

urlpatterns = [
    path("invites/", views.create_invite),
    path("invites/<str:token>/", views.check_invite),
]
