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

For production, Liara deploys from this directory using `liara.json` and the
included Dockerfile. Configure `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`,
`DATABASE_URL`, CORS/CSRF origins and payment-gateway values in the service
environment, then run `python manage.py migrate` once against the production
database as a release step before routing traffic. Build from the repository root with:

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
