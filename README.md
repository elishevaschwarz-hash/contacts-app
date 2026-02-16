# Contacts List App

A simple contacts management application built with Flask, SQLite, and vanilla HTML/CSS/JavaScript.

## Tech Stack

- **Backend:** Python Flask + SQLAlchemy + SQLite
- **Frontend:** Vanilla HTML/CSS/JavaScript (no frameworks)
- **Deployment:** Railway (nginx + gunicorn)

## Project Structure

```
contact_demo/
├── backend/
│   ├── app/
│   │   ├── __init__.py      # Flask app factory
│   │   ├── config.py        # Environment configs
│   │   ├── database.py      # DB initialization
│   │   ├── models.py        # Contact model
│   │   └── routes.py        # API endpoints
│   ├── requirements.txt
│   ├── run.py               # Entry point
│   ├── Procfile
│   └── railway.toml
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── railway.toml
├── docker-compose.yml
└── README.md
```

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

The API runs at `http://localhost:5000`.

### Frontend

Open `frontend/index.html` in a browser, or use Docker Compose:

```bash
docker-compose up
```

- Backend: http://localhost:5000
- Frontend: http://localhost:3000

## API Endpoints

| Method | Endpoint            | Description          |
|--------|---------------------|----------------------|
| GET    | /api/health         | Health check         |
| GET    | /api/contacts       | List contacts        |
| GET    | /api/contacts/:id   | Get single contact   |
| POST   | /api/contacts       | Create contact       |
| PUT    | /api/contacts/:id   | Update contact       |
| DELETE | /api/contacts/:id   | Delete contact       |

### Query Parameters (GET /api/contacts)

- `search` — search across name, email, phone, company
- `sort_by` — field to sort by (default: `last_name`)
- `sort_order` — `asc` or `desc` (default: `asc`)

### Example: Create a Contact

```bash
curl -X POST http://localhost:5000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"first_name": "Jane", "last_name": "Doe", "email": "jane@example.com"}'
```

## Railway Deployment

### Setup

1. Create a Railway project with **Staging** and **Production** environments
2. Add two services per environment: `backend` and `frontend`
3. Set root directories: `backend/` and `frontend/`

### Backend Environment Variables

| Variable    | Value                          |
|-------------|--------------------------------|
| FLASK_ENV   | `staging` or `production`      |
| SECRET_KEY  | random secure string           |
| CORS_ORIGINS| frontend domain URL            |

### Frontend Environment Variables

| Variable     | Value                                    |
|--------------|------------------------------------------|
| BACKEND_URL  | backend internal URL (e.g. `backend.railway.internal:PORT`) |
