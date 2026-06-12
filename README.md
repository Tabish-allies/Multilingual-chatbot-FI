# Multilingual Chatbot

An open-source, AI-powered multilingual customer support chatbot built with
Node.js. It understands queries in five Indian regional languages, detects
intent, and responds using either a live AI provider (Google Gemini / OpenAI)
or built-in template responses.

---

## Table of Contents

- [Features](#features)
- [Supported Languages](#supported-languages)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [API Reference](#api-reference)
- [Demo Mode](#demo-mode)
- [Production Deployment](#production-deployment)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

---

## Features

- **Multilingual support** -- English, Hindi, Tamil, Telugu, and Kannada.
- **AI-powered responses** -- Integrates with Google Gemini or OpenAI for dynamic, context-aware replies.
- **Template fallback** -- Built-in response templates ensure the chatbot works even without an AI API key.
- **Intent recognition** -- Detects 12+ intent categories (KYC status, transactions, complaints, onboarding, and more).
- **Language detection** -- Automatically identifies the user's language from script patterns, keywords, and the `franc` library.
- **PAN-based lookup** -- Verifies Indian PAN numbers and queries investor details from a SQL Server database.
- **KYC and onboarding status** -- Retrieves real-time KYC and onboarding progress from the database.
- **Smart escalation** -- Flags fraud, legal, or high-frustration queries for human agent review.
- **Content moderation** -- Validates AI output against harmful-content patterns before responding.
- **Modern web UI** -- Three HTML-based chat interfaces served as static files.

---

## Supported Languages

| Code | Language | Script           |
|------|----------|------------------|
| en   | English  | Latin            |
| hi   | Hindi    | Devanagari       |
| ta   | Tamil    | Tamil            |
| te   | Telugu   | Telugu           |
| kn   | Kannada  | Kannada          |

---

## Architecture Overview

```
Browser (HTML/JS)
    |
    v
Express Server (server.js / server-pan-query.js)
    |
    +-- Language Detection  (src/languageDetection.js)
    +-- Translation         (src/translation.js)
    +-- Intent Recognition  (src/intentRecognition.js)
    +-- Response Generator  (src/responseGenerator.js)
    +-- AI Service          (src/aiService.js)  --> Gemini / OpenAI API
    +-- KYC Service         (src/kycService.js)
    +-- Onboarding Service  (src/onboardingService.js)
    +-- PAN Validator       (src/panValidator.js)
    +-- Escalation          (src/escalation.js)
    +-- Database            (src/database.js)   --> MS SQL Server
```

---

## Project Structure

```
Multilingual-chatbot-FI/
|-- client/
|   |-- index.html              # General chat interface
|   |-- chat-pan-query.html     # Smart chat with PAN detection
|   |-- pan-query.html          # Dedicated PAN query interface
|-- src/
|   |-- aiService.js            # Gemini / OpenAI integration with fallback
|   |-- database.js             # MSSQL connection pool and query helpers
|   |-- escalation.js           # Escalation keywords and priority logic
|   |-- intentRecognition.js    # Keyword + pattern based intent scoring
|   |-- kycService.js           # KYC status lookup by PAN
|   |-- languageDetection.js    # Script-range and keyword detection
|   |-- onboardingService.js    # Onboarding step tracking (MF / EQ)
|   |-- panValidator.js         # PAN format validation and prompts
|   |-- responseGenerator.js    # Orchestrates AI + template responses
|   |-- templateResponses.js    # Static multilingual response templates
|   |-- translation.js          # Google Translate API + mock translations
|-- server.js                   # Main server (PAN-gated chat)
|-- server-pan-query.js         # Alternative server (smart PAN chat)
|-- pan-query-system.js         # CLI tool for PAN queries
|-- demo.js                     # Offline demo script
|-- package.json
|-- .env.example                # Environment variable template
|-- .gitignore
|-- LICENSE
|-- CONTRIBUTING.md
|-- CODE_OF_CONDUCT.md
|-- README.md
```

---

## Prerequisites

- **Node.js** v14 or higher -- https://nodejs.org/
- **npm** (included with Node.js)
- **Microsoft SQL Server** (optional) -- required only for database features (KYC, onboarding, PAN lookup). Not needed in demo mode.

---

## Installation

1. **Clone the repository**

```bash
git clone https://github.com/<your-username>/Multilingual-chatbot-FI.git
cd Multilingual-chatbot-FI
```

2. **Install dependencies**

```bash
npm install
```

3. **Create your environment file**

```bash
cp .env.example .env
```

4. **Edit `.env`** and fill in your own credentials. See [Configuration](#configuration) for details.

---

## Configuration

All configuration is done through environment variables in the `.env` file.
A fully documented template is provided in `.env.example`.

### Required Variables

| Variable         | Description                                      | Example                                                  |
|------------------|--------------------------------------------------|----------------------------------------------------------|
| `PORT`           | Port for the HTTP server                         | `5000`                                                   |
| `NODE_ENV`       | Environment mode                                 | `development`                                            |
| `DEMO_MODE`      | Run without database or AI keys (`true`/`false`) | `true`                                                   |

### AI Provider Variables

| Variable         | Description                                      | Example                                                  |
|------------------|--------------------------------------------------|----------------------------------------------------------|
| `OPENAI_API_KEY` | API key for Gemini or OpenAI                     | `your_api_key_here`                                      |
| `AI_BASE_URL`    | Base URL of the AI provider                      | `https://generativelanguage.googleapis.com/v1`           |
| `AI_MODEL`       | Model name                                       | `gemini-2.5-flash`                                       |
| `AI_MAX_TOKENS`  | Max output tokens                                | `800`                                                    |
| `AI_TEMPERATURE` | Sampling temperature (0.0 - 1.0)                 | `0.7`                                                    |

### Database Variables (optional -- only needed when `DEMO_MODE=false`)

| Variable    | Description                  | Example              |
|-------------|------------------------------|----------------------|
| `DB_USER`   | SQL Server username          | `your_db_username`   |
| `DB_SECRET` | SQL Server password          | `your_db_password`   |
| `DB_HOST`   | SQL Server host or IP        | `your_db_host_or_ip` |
| `DB_PORT`   | SQL Server port              | `1433`               |
| `DB_NAME`   | Database name                | `your_database_name` |

### Translation Variables (optional)

| Variable                    | Description                     | Example                  |
|-----------------------------|---------------------------------|--------------------------|
| `GOOGLE_TRANSLATE_API_KEY`  | Google Cloud Translation key    | `your_translate_key`     |

> **Important**: Never commit your `.env` file. It is already listed in `.gitignore`.

---

## Running the Application

### Demo mode (no database, no API keys)

```bash
# Ensure DEMO_MODE=true in your .env
npm start
```

Open `http://localhost:5000` in your browser.

### Development mode (with auto-reload)

```bash
npm run dev
```

### PAN query server (smart chat with database)

```bash
# Ensure DEMO_MODE=false and database variables are set
node server-pan-query.js
```

Open `http://localhost:5001` in your browser.

### CLI PAN query tool

```bash
node pan-query-system.js
```

---

## API Reference

### POST /api/chat

Process a user message and return a chatbot response.

**Request body:**

```json
{
  "message": "What is my KYC status?",
  "language": "hi",
  "sessionId": "unique-session-id"
}
```

**Response:**

```json
{
  "response": "aapka kyc status pending hai",
  "language": "hi",
  "intent": "KYC_STATUS",
  "escalated": false
}
```

### POST /api/verify-pan

Validate and store a PAN number for the session.

**Request body:**

```json
{
  "pan": "ABCDE1234F",
  "sessionId": "unique-session-id",
  "language": "en"
}
```

### POST /api/pan-query

Query investor details by PAN (server-pan-query.js only).

**Request body:**

```json
{
  "pan": "ABCDE1234F",
  "language": "en"
}
```

### POST /api/detect-language

Detect the language of input text.

**Request body:**

```json
{
  "text": "Mera KYC status kya hai?"
}
```

### GET /api/languages

Returns a list of supported languages.

### GET /api/health

Health check endpoint (server-pan-query.js only).

### GET /api/db-test

Test database connectivity (server.js only).

---

## Demo Mode

When `DEMO_MODE=true`:

- No database connection is required.
- No AI API key is required.
- Translation uses built-in mock dictionaries.
- Responses come from static templates in `src/templateResponses.js`.

This is the easiest way to explore the project without any external setup.

---

## Production Deployment

1. Set `DEMO_MODE=false` in `.env`.
2. Provide a valid AI API key (`OPENAI_API_KEY`).
3. Configure the database variables to point to your SQL Server instance.
4. Optionally add `GOOGLE_TRANSLATE_API_KEY` for production-grade translation.
5. Use a process manager like PM2:

```bash
npm install -g pm2
pm2 start server.js --name "multilingual-chatbot"
```

6. Place behind a reverse proxy (Nginx, Caddy, etc.) with TLS termination.
7. Set up monitoring and log aggregation as needed.

---

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before
getting started. The short version:

1. Fork the repository.
2. Create a feature branch (`feature/your-feature`).
3. Commit your changes with clear messages.
4. Open a pull request against `main`.

See the contributing guide for details on coding standards, adding new languages,
and the pull request process.

---

## Security

- **Never commit secrets.** All API keys and passwords must go in `.env`, which
  is excluded from version control by `.gitignore`.
- If you discover a security vulnerability, please open a private issue or
  contact the maintainers directly instead of disclosing it publicly.
- The `.env.example` file contains only placeholder values and is safe to commit.

---

## License

This project is licensed under the [MIT License](LICENSE).
