from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .emails import send_expedition_cancelled_email, send_expedition_new_email
from .models import Expedition, Participant, Status
from .serializers import CommentSerializer, ExpeditionSerializer
from cards.services import reward_expedition_participants

def finish_expired_expeditions():
    expired = Expedition.objects.filter(
        status__in=[Status.OPEN, Status.FULL],
        ends_at__lte=timezone.now(),
    )
    for exp in expired:
        exp.status = Status.FINISHED
        exp.save(update_fields=["status"])
        reward_expedition_participants(exp)


class ExpeditionListView(APIView):
    def get(self, request):
        finish_expired_expeditions()
        expeditions = Expedition.objects.all().order_by("-created_at")
        serializer = ExpeditionSerializer(
            expeditions, many=True, context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        serializer = ExpeditionSerializer(
            data=request.data, context={"request": request}
        )
        if serializer.is_valid():
            expedition = serializer.save(leader=request.user)
            Participant.objects.get_or_create(
                expedition=expedition, member=request.user
            )
            send_expedition_new_email(expedition)
            return Response(
                ExpeditionSerializer(
                    expedition, context={"request": request}
                ).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class GetExpeditionDetailView(APIView):
    def get(self, request, pk):
        finish_expired_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)
        serializer = ExpeditionSerializer(
            expedition, context={"request": request}
        )
        return Response(serializer.data)


class JoinExpeditionView(APIView):
    def post(self, request, pk):
        finish_expired_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)

        if expedition.status != Status.OPEN:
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
            expedition.status = Status.FULL
            expedition.save(update_fields=["status"])
            return Response(
                {"detail": "This expedition is already full."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        Participant.objects.create(expedition=expedition, member=request.user)

        participants_count = expedition.participants.count()
        if (
            expedition.max_members is not None
            and participants_count >= expedition.max_members
        ):
            expedition.status = Status.FULL
            expedition.save(update_fields=["status"])

        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
                "joined": True,
                "participants_count": participants_count,
                "message": "Successfully joined the expedition.",
            },
            status=status.HTTP_201_CREATED,
        )


class LeaveExpeditionView(APIView):
    def post(self, request, pk):
        finish_expired_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)

        if expedition.leader == request.user:
            return Response(
                {"detail": "The leader cannot leave their own expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if expedition.status not in [Status.OPEN, Status.FULL]:
            return Response(
                {"detail": f"Cannot leave a {expedition.status} expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participant = Participant.objects.filter(
            expedition=expedition, member=request.user
        ).first()

        if not participant:
            return Response(
                {"detail": "You are not a participant of this expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participant.delete()

        participants_count = expedition.participants.count()
        if (
            expedition.status == Status.FULL
            and (
                expedition.max_members is None
                or participants_count < expedition.max_members
            )
        ):
            expedition.status = Status.OPEN
            expedition.save(update_fields=["status"])

        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
                "joined": False,
                "participants_count": participants_count,
                "message": "Successfully left the expedition.",
            },
            status=status.HTTP_200_OK,
        )


class CancelExpeditionView(APIView):
    def post(self, request, pk):
        finish_expired_expeditions()
        expedition = get_object_or_404(Expedition, pk=pk)

        if expedition.leader != request.user:
            return Response(
                {"detail": "Only the leader can cancel this expedition."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if expedition.status in [Status.FINISHED, Status.CANCELLED]:
            return Response(
                {"detail": f"Cannot cancel a {expedition.status} expedition."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        expedition.status = Status.CANCELLED
        expedition.save(update_fields=["status"])
        send_expedition_cancelled_email(expedition)

        return Response(
            {
                "id": expedition.id,
                "status": expedition.status,
            },
            status=status.HTTP_200_OK,
        )


class DeleteExpeditionView(APIView):
    def delete(self, request, pk):
        expedition = get_object_or_404(Expedition, pk=pk)
        if expedition.leader != request.user:
            return Response(
                {"detail": "Only the leader can delete this expedition."},
                status=status.HTTP_403_FORBIDDEN,
            )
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
