from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .emails import send_expedition_cancelled_email, send_expedition_new_email
from .models import Expedition
from .serializers import (
    CommentSerializer,
    ExpeditionDetailSerializer,
    ExpeditionSerializer,
    InvestmentSerializer,
    PickCardSerializer,
)


class ExpeditionListView(APIView):
    def get(self, request):
        services.update_expeditions()
        expeditions = Expedition.objects.all().order_by("-created_at")
        serializer = ExpeditionSerializer(
            expeditions, many=True, context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        serializer = ExpeditionSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        fields = serializer.validated_data
        investment = fields.pop("investment")

        expedition = services.create_expedition(request.user, investment, fields)
        send_expedition_new_email(expedition)
        return Response(
            ExpeditionSerializer(expedition, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class GetExpeditionDetailView(APIView):
    def get(self, request, pk):
        services.update_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)
        return Response(ExpeditionDetailSerializer(expedition, context={"request": request}).data)


class JoinExpeditionView(APIView):
    def post(self, request, pk):
        services.update_expeditions()
        serializer = InvestmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        expedition = services.join_expedition(pk, request.user, serializer.validated_data["investment"])
        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
                "joined": True,
                "participants_count": expedition.participants.count(),
                "message": "Successfully joined the expedition.",
            },
            status=status.HTTP_201_CREATED,
        )


class LeaveExpeditionView(APIView):
    def post(self, request, pk):
        services.update_expeditions()
        expedition = services.leave_expedition(pk, request.user)
        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
                "joined": False,
                "participants_count": expedition.participants.count(),
                "message": "Successfully left the expedition.",
            }
        )


class CancelExpeditionView(APIView):
    def post(self, request, pk):
        services.update_expeditions()
        expedition = services.cancel_expedition(pk, request.user)
        send_expedition_cancelled_email(expedition)
        return Response({"id": expedition.id, "status": expedition.status})


class PickCardView(APIView):
    def post(self, request, pk):
        services.update_expeditions()
        serializer = PickCardSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        expedition = services.pick_card(pk, request.user, serializer.validated_data["reward_card"])
        return Response(ExpeditionDetailSerializer(expedition, context={"request": request}).data)



class DeleteExpeditionView(APIView):
    def delete(self, request, pk):
        services.update_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)
        if expedition.leader != request.user:
            return Response(
                {"detail": "Only the leader can delete this expedition."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if expedition.status in services.ACTIVE:
            services.cancel_expedition(pk, request.user)
        if expedition.photo:
            expedition.photo.delete(save=False)
        expedition.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExpeditionCommentView(APIView):
    def get(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)
        comments = expedition.comments.all().order_by("created_at")
        serializer = CommentSerializer(comments, many=True)
        return Response(serializer.data)

    def post(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)
        serializer = CommentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(expedition=expedition, author=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
