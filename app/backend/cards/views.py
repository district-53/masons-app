from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from members.models import Member

from .models import Card, CollectionItem
from .serializers import CardSerializer, CollectionItemSerializer


class CardListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cards = Card.objects.all().order_by("id")
        serializer = CardSerializer(cards, many=True)
        return Response(serializer.data)


class MemberCollectionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, member_id):
        member = get_object_or_404(Member, pk=member_id)
        if member != request.user and not member.collection_visible:
            return Response(
                {"detail": "This collection is hidden."},
                status=status.HTTP_403_FORBIDDEN,
            )
        items = CollectionItem.objects.filter(member=member).select_related("card").order_by("-received_at")
        serializer = CollectionItemSerializer(items, many=True)
        return Response(serializer.data)
