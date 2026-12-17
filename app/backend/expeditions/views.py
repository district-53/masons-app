from rest_framework import generics
from .models import Expedition
from .serializers import ExpeditionSerializer


class ExpeditionListView(generics.ListAPIView):
    queryset = Expedition.objects.all()
    serializer_class = ExpeditionSerializer
