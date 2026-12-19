from django.urls import path
from . import views

urlpatterns = [
    path("trade/", views.create_trade),
    path("trade/<int:trade_id>/", views.get_trade),
    path("trades/", views.list_trades),
    path("trade/<int:trade_id>/accept/", views.accept_trade),
    path("trade/<int:trade_id>/reject/", views.reject_trade),
    path("trade/<int:trade_id>/decline/", views.decline_trade),
]
