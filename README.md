# Masons

## Run the app

You need Docker with Compose.

```bash
cp .env.example .env        # then set your own passwords in .env
docker compose up --build -d
```

| What | Address |
|---|---|
| App | http://localhost:8080 |
| API | http://localhost:8080/api/ |
| Mailpit (emails) | http://localhost:8025 |

What starts:

- `lb`: Nginx on port 8080. Sends `/api/` and `/admin/` to the backends, everything else to the frontends
- `frontend` x2: the built React app, served by Nginx
- `backend` x2: Django with gunicorn
- `migrate`: runs the database migrations once, then stops
- `postgres`: the database, data is kept in the `pgdata` volume
- `mailpit`: catches emails for testing
- `mailer`: our Go service, sends the emails from the backend through SMTP


## Demo data

After the first start, add demo members, expeditions and cards, and an invite to `test@example.com`:

```bash
docker compose exec backend python manage.py seed
```

- Log in at http://localhost:8080/authorization as `owl@mason.org` / `Pass1234`
  (also `pinguin@mason.org` and `crow@mason.org`, same password)
- The invite email is in Mailpit: http://localhost:8025. Open its link in a private window to try the gate and registration.
  Every run of `seed` sends a new invite, only the newest link works.

These users have known passwords: local development only.


## Useful commands

```bash
docker compose ps                     # status, backends should be "healthy"
docker compose logs -f backend        # logs of both backends
docker compose logs migrate           # did the migrations work
docker compose exec backend python manage.py createsuperuser   # only for /admin/
docker compose run --rm -v "${PWD}/app/backend/tests:/app/tests" backend python manage.py test   # run the tests
docker compose down                   # stop, keep the data
docker compose down -v                # stop and delete the database
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `required variable ... is missing a value` | Create `.env` from `.env.example` |
| `backend` never starts | `docker compose logs migrate`, the migrations failed |
| `password authentication failed` | The database was created with another password: `docker compose down -v` |
| 502 Bad Gateway after rebuilding | `docker compose restart lb`, Nginx keeps the old container addresses |
| Port 8080 is busy | Stop the other app, or change `127.0.0.1:8080` in `docker-compose.yml` |

For frontend development with hot reload, see `app/frontend/README.md`.
