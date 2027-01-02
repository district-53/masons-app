from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from members.models import Rank
from .models import Vote, Voting, VotingStatus
from .serializers import RANK_ELIGIBLE_VOTERS, VotingSerializer, get_voting_requirements

NEXT_RANK = {
    Rank.BRONZE: Rank.SILVER,
    Rank.SILVER: Rank.GOLD,
}


def _finalize_if_needed(voting):
    with transaction.atomic():
        voting = Voting.objects.select_for_update().select_related("member").get(pk=voting.pk)
        if voting.status != VotingStatus.ACTIVE:
            return voting

        vote_yes = voting.votes.filter(choice=True).count()
        eligible_count, required_votes = get_voting_requirements(voting.target_rank)

        if eligible_count == 0 or vote_yes >= required_votes:
            voting.status = VotingStatus.PASSED
            voting.save(update_fields=["status"])
            voting.member.rank = voting.target_rank
            voting.member.save(update_fields=["rank"])
        elif timezone.now() >= voting.expires_at:
            voting.status = VotingStatus.EXPIRED
            voting.save(update_fields=["status"])

        return voting


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_voting(request):
    voting = get_object_or_404(Voting, status=VotingStatus.ACTIVE)
    voting = _finalize_if_needed(voting)
    return Response(VotingSerializer(voting, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_voting(request):
    target_rank = NEXT_RANK.get(request.user.rank)
    if not target_rank:
        return Response(
            {"error": "Already at maximum rank."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    active_voting = Voting.objects.filter(status=VotingStatus.ACTIVE).first()
    if active_voting:
        active_voting = _finalize_if_needed(active_voting)
        if active_voting.status == VotingStatus.ACTIVE:
            return Response(
                {"error": "An active voting already exists."},
                status=status.HTTP_409_CONFLICT,
            )

    try:
        with transaction.atomic():
            voting = Voting.objects.create(
                member=request.user,
                target_rank=target_rank,
                status=VotingStatus.ACTIVE,
                expires_at=timezone.now() + timedelta(hours=48),
            )
            Vote.objects.create(voting=voting, member=request.user, choice=True)
    except IntegrityError:
        return Response(
            {"error": "An active voting already exists."},
            status=status.HTTP_409_CONFLICT,
        )

    voting = _finalize_if_needed(voting)

    return Response(
        {
            "message": "Voting created successfully.",
            "voting_id": voting.id,
            "status": voting.status,
        },
        status=status.HTTP_201_CREATED,
    )


def _record_vote(request, choice):
    voting = get_object_or_404(Voting, status=VotingStatus.ACTIVE)
    voting = _finalize_if_needed(voting)

    if voting.status != VotingStatus.ACTIVE:
        return Response(
            {"error": f"Voting is no longer active (status: {voting.status})."},
            status=status.HTTP_409_CONFLICT,
        )

    allowed_ranks, _ = RANK_ELIGIBLE_VOTERS[voting.target_rank]
    if request.user.rank not in allowed_ranks:
        return Response(
            {"error": "Your rank is not eligible to vote in this voting."},
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        Vote.objects.create(voting=voting, member=request.user, choice=choice)
    except IntegrityError:
        return Response(
            {"error": "You have already voted."},
            status=status.HTTP_409_CONFLICT,
        )

    voting = _finalize_if_needed(voting)
    return Response(
        {
            "message": "Vote recorded successfully.",
            "status": voting.status,
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def vote_yes(request):
    return _record_vote(request, True)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def vote_no(request):
    return _record_vote(request, False)

