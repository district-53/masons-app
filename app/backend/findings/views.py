from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Finding
from .serializers import FindingSerializer

class FindingListView(APIView):
    def get(self, request):
        finding = Finding.objects.all().order_by("-created_at")
        serializer = FindingSerializer(
            finding, many=True, context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        serializer = FindingSerializer(
            data=request.data, context={"request": request}
        )
        if serializer.is_valid():
            finding = serializer.save(founder=request.user)
            return Response(
                FindingSerializer(
                    finding, context={"request": request}
                ).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class GetFindingDetailView(APIView):
    def get(self, request, pk):
        finding = get_object_or_404(Finding, pk=pk)
        serializer = FindingSerializer(
            finding, context={"request": request}
        )
        return Response(serializer.data)

class DeleteFindingView(APIView):
    def delete(self, request, pk):
        finding = get_object_or_404(Finding, pk=pk)
        if finding.founder != request.user:
            return Response(
                {"detail": "You do not have permission to delete this finding."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if finding.photo:
            finding.photo.delete(save=False)
        finding.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)



