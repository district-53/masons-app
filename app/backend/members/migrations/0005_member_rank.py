from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("members", "0004_expedition_rewards"),
    ]

    operations = [
        migrations.AddField(
            model_name="member",
            name="rank",
            field=models.CharField(
                choices=[("bronze", "Bronze"), ("silver", "Silver"), ("gold", "Gold")],
                db_default="bronze",
                default="bronze",
                max_length=6,
            ),
        ),
    ]
