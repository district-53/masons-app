from django.conf import settings
from storages.backends.s3 import S3Storage


class MediaStorage(S3Storage):
    def url(self, name, **kwargs):
        # the browser can't open seaweedfs:8333, so the link goes through the load balancer
        return super().url(name, **kwargs).replace(settings.AWS_S3_ENDPOINT_URL, "")
