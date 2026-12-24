import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("members", "0002_invite_failed_attempts"),
    ]

    operations = [
        migrations.CreateModel(
            name="BalanceChange",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("amount", models.IntegerField()),
                ("reason", models.CharField(choices=[("start", "Start"), ("daily", "Daily")], max_length=16)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("member", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="balance_changes", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "balance_changes",
            },
        ),
    ]
