from django.db import models

class DailyPassword(models.Model):

    value = models.CharField(max_length=16)
    valid_until = models.DateTimeField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "daily_passwords"
