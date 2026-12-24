from django.urls import path
from . import views

urlpatterns = [
    path("members/", views.get_members),
    path("member/me/", views.get_my_profile),
    path("member/<int:member_id>/", views.get_profile),
    path("balance/", views.get_my_balance),
    path("balance/history/", views.get_my_balance_history),
    path("invites/", views.create_invite),
    path("invites/<str:token>/", views.check_invite),
]
