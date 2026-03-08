# AI Study Assistant

A full-stack application that helps students manage study materials and interact with them using AI — summarize notes, ask questions, and generate quizzes.

## Tech Stack

| Layer       | Technology                        |
| ----------- | --------------------------------- |
| Frontend    | React 18, Tailwind CSS, Axios     |
| Backend     | Python 3.12, FastAPI              |
| Database    | MySQL 8.0                         |
| AI          | GROQ API (Llama 3.3 70B)         |
| Containers  | Docker & Docker Compose           |
| Deployment  | AWS EC2                           |

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy database models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic layer
│   │   ├── routes/          # API route handlers
│   │   ├── config.py        # Environment-based settings
│   │   ├── database.py      # Async DB engine & session
│   │   ├── dependencies.py  # Auth dependencies (JWT)
│   │   └── main.py          # FastAPI app entry point
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client & endpoint wrappers
│   │   ├── context/         # React context (Auth)
│   │   ├── components/      # Shared UI components
│   │   └── pages/           # Page-level components
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── db/
│   └── init.sql             # DB init script
├── docker-compose.yml
└── README.md
```

## Quick Start (Docker)

### Prerequisites
- Docker & Docker Compose installed
- A GROQ API key (get one at https://console.groq.com)

### Steps

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd pythonProject
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and set your GROQ_API_KEY and SECRET_KEY
   ```

3. **Start all services**
   ```bash
   docker-compose up --build -d
   ```

4. **Access the application**
   - Frontend: http://localhost
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## Local Development (Without Docker)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

pip install -r requirements.txt

# Edit backend/.env with your database URL and GROQ key
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:8000`.

### Database

Run MySQL locally or via Docker:
```bash
docker run -d --name study_mysql \
  -e MYSQL_ROOT_PASSWORD=rootpassword \
  -e MYSQL_DATABASE=ai_study_assistant \
  -e MYSQL_USER=studyuser \
  -e MYSQL_PASSWORD=studypass \
  -p 3306:3306 \
  mysql:8.0
```

## API Endpoints

| Method | Endpoint                    | Description                  |
| ------ | --------------------------- | ---------------------------- |
| POST   | `/api/auth/register`        | Register new user            |
| POST   | `/api/auth/login`           | Login & get JWT token        |
| GET    | `/api/auth/me`              | Get current user profile     |
| PUT    | `/api/auth/me`              | Update profile               |
| POST   | `/api/auth/change-password` | Change password              |
| GET    | `/api/notes/`               | List notes (paginated)       |
| POST   | `/api/notes/`               | Create a note                |
| GET    | `/api/notes/{id}`           | Get a note                   |
| PUT    | `/api/notes/{id}`           | Update a note                |
| DELETE | `/api/notes/{id}`           | Delete a note                |
| POST   | `/api/ai/summarize`         | AI-summarize a note          |
| POST   | `/api/ai/chat`              | Send chat message to AI      |
| GET    | `/api/ai/sessions`          | List chat sessions           |
| GET    | `/api/ai/sessions/{id}`     | Get session with messages    |
| DELETE | `/api/ai/sessions/{id}`     | Delete chat session          |
| POST   | `/api/quizzes/generate`     | Generate quiz from note      |
| GET    | `/api/quizzes/`             | List quizzes                 |
| GET    | `/api/quizzes/{id}`         | Get quiz with questions      |
| POST   | `/api/quizzes/{id}/submit`  | Submit answers & get results |
| GET    | `/api/health`               | Health check                 |

## AWS EC2 Deployment

1. **Launch an EC2 instance** (Amazon Linux 2 or Ubuntu, t2.medium or larger)

2. **Install Docker**
   ```bash
   sudo yum update -y          # Amazon Linux
   sudo yum install -y docker
   sudo service docker start
   sudo usermod -a -G docker ec2-user

   # Install Docker Compose
   sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
   sudo chmod +x /usr/local/bin/docker-compose
   ```

3. **Clone and configure**
   ```bash
   git clone <your-repo-url>
   cd pythonProject
   cp .env.example .env
   nano .env   # Set GROQ_API_KEY and a strong SECRET_KEY
   ```

4. **Launch**
   ```bash
   docker-compose up --build -d
   ```

5. **Security Group** — ensure ports 80 (HTTP) and optionally 443 (HTTPS) are open in your EC2 security group.

## Architecture Highlights

- **Clean separation**: API routes → services (business logic) → data models
- **Async throughout**: FastAPI + SQLAlchemy async + aiomysql
- **JWT authentication**: Stateless auth with configurable expiration
- **AI abstraction**: The `ai_service.py` module wraps GROQ; swap providers by editing one file
- **Docker-ready**: One command to start the full stack
- **Scalable**: Backend and frontend scale independently behind a reverse proxy

## License

MIT
