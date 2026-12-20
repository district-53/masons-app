from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Card
from .serializers import CardSerializer

class GetCardDetailView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request, pk):
        card = get_object_or_404(Card, pk=pk)
        serializer = CardSerializer(
            card, context={"request": request}
        )
        return Response(serializer.data)

class GetCardListView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request):
        cards = Card.objects.all()
        serializer = CardSerializer(
            cards, many=True, context={"request": request}
        )
        return Response(serializer.data)
