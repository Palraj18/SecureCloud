# Contributing to SecureCloud

Thank you for your interest in improving SecureCloud!

SecureCloud is a cloud-based file storage and access management application built using React, Node.js, Express, MongoDB and Supabase Storage.

## Ways to Contribute

- Report bugs and unexpected behaviour.
- Improve documentation.
- Suggest new features.
- Improve UI and accessibility.
- Add automated tests.
- Improve application performance and security.

## Getting Started

### 1. Fork and Clone

Fork the repository and clone your fork.

```bash
git clone https://github.com/YOUR_USERNAME/SecureCloud.git
cd SecureCloud
```

After cloning, run `git remote -v`. If `upstream` is missing, add the original repository once.

```bash
git remote add upstream https://github.com/Palraj18/SecureCloud.git
```

Before starting a new contribution, commit or stash any local changes. Then update your local `main` branch.

```bash
git switch main
git fetch upstream
git merge --ff-only upstream/main
```

If Git cannot fast-forward, inspect the differences with `git log --oneline --left-right main...upstream/main` before continuing.

### 2. Install Dependencies

Install backend dependencies.

```bash
npm install
```

Install frontend dependencies.

```bash
cd client
npm install
cd ..
```

### 3. Configure Environment Variables

Create a local `.env` file using `.env.example`.

Refer to the [README](README.md#installation) for configuration instructions.

Never commit credentials, API secrets or environment files.

### 4. Create a Development Branch

```bash
git checkout -b feature/your-feature-name
```

## Branch Naming Conventions

| Type | Example |
|------|---------|
| Feature | `feature/file-search` |
| Bug Fix | `fix/upload-validation` |
| Documentation | `docs/setup-guide` |
| Refactoring | `refactor/file-service` |
| Testing | `test/file-permissions` |

## Commit Guidelines

Use clear and descriptive commit messages.

```text
feat: add file search functionality
fix: resolve upload validation error
docs: improve installation instructions
test: add file permission tests
refactor: simplify storage service
```

## Testing

Run backend tests from the project root.

```bash
npm test
```

Run frontend checks.

```bash
cd client
npm run lint
npm run build
```

Documentation-only changes should be checked for formatting, accuracy and broken links.

## Pull Request Checklist

- [ ] Changes have a clear purpose.
- [ ] Relevant tests have been performed.
- [ ] Documentation has been updated where necessary.
- [ ] No sensitive information has been committed.
- [ ] Existing functionality has been considered.
- [ ] UI changes include screenshots where appropriate.

## Reporting Bugs

Please include:

- A clear description of the issue.
- Steps to reproduce.
- Expected behaviour.
- Actual behaviour.
- Relevant environment details.
- Screenshots or sanitized error logs.

## Security

Please avoid reporting sensitive vulnerabilities through public issues.

Never include passwords, private keys, database connection strings or authentication tokens in contributions.

## Community Guidelines

Be respectful, constructive and collaborative when participating in discussions and code reviews.

Thank you for contributing to SecureCloud!
