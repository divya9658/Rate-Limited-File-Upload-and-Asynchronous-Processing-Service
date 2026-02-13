# File Processing Service (Asynchronous & Rate-Limited)

A robust backend microservice architecture designed to handle secure file uploads, enforce resource protection through rate limiting, and manage intensive processing tasks asynchronously using a message queue.

---

## 🏗️ System Architecture

The system follows a decoupled, producer-consumer microservices pattern:

**API Service (Producer)**

* Receives files
* Saves them to a shared volume
* Logs metadata in MySQL
* Publishes a task to RabbitMQ

**Message Queue (RabbitMQ)**

* Orchestrates task distribution
* Ensures message durability

**Worker Service (Consumer)**

* Listens for tasks
* Simulates heavy processing (7–10 seconds)
* Updates database status

**Database (MySQL)**

* Single source of truth for file metadata and processing states

---

## 🚀 Getting Started

### Prerequisites

* Docker and Docker Compose (Desktop or Engine)
* API testing tool (curl, Postman, or Thunder Client)

### One-Command Setup

From the root directory of the project, run:

```bash
docker-compose up --build
```

This command:

* Builds API and Worker images
* Pulls MySQL and RabbitMQ images
* Sets up container networking
* Initializes the database schema

---

## 📡 API Documentation

### 1️⃣ Upload File

**Endpoint:** `POST /api/v1/upload`
**Content-Type:** `multipart/form-data`
**Body:** `file` (binary)

#### ✅ Success Response — 201 Created

```json
{
  "file_id": "c3cf9bff-77e3-4d3b-824a-6197e9b02c5c",
  "message": "File uploaded successfully and submitted for processing."
}
```

#### ⛔ Rate Limit Exceeded — 429 Too Many Requests

```json
{
  "message": "Rate limit exceeded. Please try again later."
}
```

---

### 2️⃣ Check Processing Status

**Endpoint:** `GET /api/v1/files/{file_id}/status`

#### ✅ Success Response — 200 OK

```json
{
  "file_id": "c3cf9bff-77e3-4d3b-824a-6197e9b02c5c",
  "status": "pending | processing | completed | failed",
  "original_filename": "sample.txt",
  "upload_timestamp": "2026-02-13T10:00:00Z"
}
```

---

## 🛠️ Key Implementation Details

### Intelligent Rate Limiting

To prevent resource exhaustion and DoS attacks, the `/upload` endpoint is protected by a rate limiter.

* **Limit:** 5 requests per minute per IP
* **Strategy:** Fixed-window
* **Implementation:** `express-rate-limit` middleware applied directly to the Express route

---

### Asynchronous Background Processing

File processing is offloaded to a Worker service so the API stays responsive.

* Users receive an immediate response after upload
* Background processing may take 7–10 seconds

**Reliability Features**

* Message durability enabled in the queue
* Tasks are not lost if the worker crashes

**Acknowledgements**

* Workers use manual acknowledgements (`ack`)
* Messages are removed only after successful processing

---

### Data Persistence & Integrity

**MySQL**

* Stores structured file metadata
* Tracks processing state transitions

**Shared Volumes**

* Docker volume maps the `uploads/` directory
* Accessible by both API and Worker containers

**Health Checks**

* Defined in `docker-compose.yml`
* Ensures API and Worker start only after dependencies are ready

---

## 🧪 Testing Strategy

### Manual Testing with curl

```bash
# Windows PowerShell — Upload file
curl.exe -X POST http://localhost:8000/api/v1/upload -F "file=@path/to/your/file.txt"

# Check status
curl.exe http://localhost:8000/api/v1/files/{ID}/status
```

---

### Automated Integration Tests

Located in the `/tests` folder.

Tests verify:

* Successful file upload and ID generation
* Rate limit enforcement (429 after 5 requests)
* Database status transitions from `pending` to `completed`

---

## 📄 Environment Variables (.env.example)

```env
DATABASE_URL=mysql://root:root_password@mysql_db:3306/file_service_db
MYSQL_ROOT_PASSWORD=root_password
MYSQL_DATABASE=file_service_db
RABBITMQ_URL=amqp://rabbitmq
PORT=8000
```

---
