"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path

from .views import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health),
    path("api/auth/", include("members.auth.urls")),
    path("api/", include("members.urls")),
    path("api/", include("gate.urls")),
    path("api/", include("cards.urls")),
    path("api/expeditions/", include("expeditions.urls")),
    path("api/findings/", include("findings.urls")),
    path("api/", include("duels.urls")),
    path('api/votings/', include('votings.urls')),
]
