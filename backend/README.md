# Backend local development and deployment

Install the pinned packages from this directory and export the values in
`.env.example` (use a private `SECRET_KEY` and a PostgreSQL database URL). Then:

```sh
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python -m catalog.seed_demo
python manage.py runserver 0.0.0.0:8000
```

For production, Liara deploys this directory as a separate backend service using
`liara.json` and the included Dockerfile. The Dockerfile binds Gunicorn to
`0.0.0.0:80`, matching the Liara service port `80`; port `8000` above is only
for local development. Do not change these ports to match the separately
deployed frontend, which serves Next.js on port `3000`.

Configure `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, `DATABASE_URL`,
`CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` and payment-gateway values in
the backend service environment. Set `ALLOWED_HOSTS` to the backend hostname
without a scheme, and set CORS/CSRF origins to the frontend's exact public
origin, including `https://` and without a path. The Docker startup command
runs `python manage.py migrate --noinput` before starting Gunicorn, so migration
errors stop startup instead of serving requests against a missing schema.
Applying the same migrations on a later start is safe; do not use destructive
migration commands to address deployment failures. Gunicorn starting
successfully does not by itself verify database connectivity or schema state.
Build from the repository root with:

```sh
docker build -f backend/Dockerfile backend
```

The expiration scheduler is an independent process, not a web worker thread.
Deploy a second Liara worker/service from the same directory/image with the
same database and environment and command `python -m payments.run_scheduler`.
It polls once per minute and can safely be restarted. For one-shot operation
use `python -m payments.run_scheduler --once`.

The generic gateway adapter requires a provider that implements the request and
response contract documented in the root `API_CONTRACT.md`; no provider secrets
or fake local payment-success mode are included.
