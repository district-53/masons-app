from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Expedition, Participant, Status
from .serializers import CommentSerializer, ExpeditionSerializer
from cards.services import reward_expedition_participants

class ExpeditionListView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request):
        expeditions = Expedition.objects.all().order_by("-created_at")
        serializer = ExpeditionSerializer(
            expeditions, many=True, context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        serializer = ExpeditionSerializer(
            data=request.data, context={"request": request}
        )
        if serializer.is_valid():
            expedition = serializer.save(leader=request.user)
            Participant.objects.get_or_create(
                expedition=expedition, member=request.user
            )
            return Response(
                ExpeditionSerializer(
                    expedition, context={"request": request}
                ).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class GetExpeditionDetailView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)
        serializer = ExpeditionSerializer(
            expedition, context={"request": request}
        )
        return Response(serializer.data)


class JoinExpeditionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)

        if expedition.status in [Status.FINISHED, Status.CANCELLED]:
            return Response(
                {"detail": f"Cannot join a {expedition.status} expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Participant.objects.filter(
            expedition=expedition, member=request.user
        ).exists():
            return Response(
                {"detail": "You have already joined this expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            expedition.max_members is not None
            and expedition.participants.count() >= expedition.max_members
        ):
            return Response(
                {"detail": "This expedition is already full."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        Participant.objects.create(expedition=expedition, member=request.user)

        return Response(
            {
                "id": expedition.id,
                "joined": True,
                "participants_count": expedition.participants.count(),
                "message": "Successfully joined the expedition.",
            },
            status=status.HTTP_201_CREATED,
        )


class LeaveExpeditionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)

        participant = Participant.objects.filter(
            expedition=expedition, member=request.user
        ).first()

        if not participant:
            return Response(
                {"detail": "You are not a participant of this expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participant.delete()

        return Response(
            {
                "id": expedition.id,
                "joined": False,
                "participants_count": expedition.participants.count(),
                "message": "Successfully left the expedition.",
            },
            status=status.HTTP_200_OK,
        )


class ExpeditionCommentView(APIView):
    permission_classes = [IsAuthenticated]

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

class FinishExpeditionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)

        if expedition.leader != request.user:
            return Response(
                {"detail": "Only the leader can finish this expedition."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if expedition.status != Status.OPEN:
            return Response(
                {"detail": f"Cannot finish a {expedition.status} expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        expedition.status = Status.FINISHED
        expedition.save(update_fields=["status"])
        rewards = reward_expedition_participants(expedition)

        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
                "rewards_count": len(rewards),
            },
            status=status.HTTP_200_OK,
        )
