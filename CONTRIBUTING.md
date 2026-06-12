# Contributing to Multilingual Chatbot

Thank you for your interest in contributing. This guide explains how to get
involved, from reporting bugs to submitting pull requests.

---

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [How Can I Contribute?](#how-can-i-contribute)
3. [Development Setup](#development-setup)
4. [Branching Strategy](#branching-strategy)
5. [Commit Messages](#commit-messages)
6. [Pull Request Process](#pull-request-process)
7. [Coding Standards](#coding-standards)
8. [Reporting Bugs](#reporting-bugs)
9. [Suggesting Features](#suggesting-features)

---

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md).
By participating, you agree to uphold this code. Report unacceptable behavior
by opening an issue.

---

## How Can I Contribute?

- **Report bugs** -- Open an issue describing the problem and steps to reproduce.
- **Suggest features** -- Open an issue with the `enhancement` label.
- **Fix bugs** -- Pick an issue labelled `bug` and submit a pull request.
- **Add language support** -- Extend translation maps, language detection patterns, and template responses.
- **Improve documentation** -- Fix typos, clarify setup steps, or add examples.
- **Write tests** -- Help improve code reliability with unit or integration tests.

---

## Development Setup

1. Fork the repository and clone your fork:

```bash
git clone https://github.com/<your-username>/Multilingual-chatbot-FI.git
cd Multilingual-chatbot-FI
```

2. Install dependencies:

```bash
npm install
```

3. Create your environment file:

```bash
cp .env.example .env
```

4. Edit `.env` and fill in your own credentials (API keys, database, etc.).

5. Start the development server:

```bash
npm run dev
```

6. Open `http://localhost:5000` in your browser.

---

## Branching Strategy

- **main** -- Stable, production-ready code.
- **feature/<name>** -- New features (e.g., `feature/add-marathi-support`).
- **fix/<name>** -- Bug fixes (e.g., `fix/translation-fallback`).
- **docs/<name>** -- Documentation changes.

Always branch off `main` and keep your branch up to date before opening a PR.

---

## Commit Messages

Use clear, descriptive commit messages:

```
<type>: <short summary>

<optional body with more detail>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.

Examples:
- `feat: add Marathi language support`
- `fix: handle null PAN in KYC lookup`
- `docs: update setup instructions for Windows`

---

## Pull Request Process

1. Ensure your code works locally with `npm start` or `npm run dev`.
2. Update documentation if your change affects setup steps or API behavior.
3. Keep pull requests focused -- one feature or fix per PR.
4. Fill in the PR template (if provided) with a clear description.
5. A maintainer will review your PR and may request changes.
6. Once approved, the PR will be merged into `main`.

---

## Coding Standards

- **Language**: JavaScript (Node.js, ES6+).
- **Style**: Use consistent indentation (2 spaces). Follow existing patterns.
- **No hardcoded credentials**: All secrets must come from environment variables.
- **Error handling**: Always wrap async operations in try/catch and log errors.
- **Comments**: Add comments only where the code is not self-explanatory.
- **Naming**: Use camelCase for variables and functions, PascalCase for classes.

---

## Reporting Bugs

When opening a bug report, include:

- **Description**: What happened vs. what you expected.
- **Steps to reproduce**: Numbered steps to trigger the bug.
- **Environment**: OS, Node.js version, browser (if UI-related).
- **Logs**: Relevant console output or error messages.
- **Screenshots**: If applicable.

---

## Suggesting Features

When suggesting a feature, include:

- **Problem**: What limitation or gap the feature addresses.
- **Proposed solution**: How you envision it working.
- **Alternatives considered**: Other approaches you thought of.
- **Additional context**: Mockups, references, or examples.

---

## Adding a New Language

To add support for a new Indian regional language:

1. **Language detection** -- Add script ranges and keywords to `src/languageDetection.js`.
2. **Translation** -- Add mock translation entries to `src/translation.js`.
3. **Template responses** -- Add response strings for the new language code in `src/templateResponses.js`.
4. **PAN validator prompts** -- Add prompts in the new language to `src/panValidator.js`.
5. **Onboarding prompts** -- Add prompts in `src/onboardingService.js`.
6. **Server language list** -- Add the language to the `/api/languages` endpoint in `server.js`.
7. **Client UI** -- Add a language button in the HTML files under `client/`.

---

Thank you for contributing!
