# SquidFlag

**A self-hosted feature flag management platform built for developers
and engineering teams.**

[![License:
MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-26.x-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)

SquidFlag is an open-source feature flag management platform designed to
give developers control over how application features are released and
evaluated.

It provides a centralized dashboard for managing organizations,
projects, environments, and feature flags, together with an API and
TypeScript SDK for evaluating flags in applications.

The project is built as a self-hosted alternative to platforms such as
LaunchDarkly, with an emphasis on a straightforward developer experience
and a lightweight evaluation architecture.

## Features

-   **Organization and project management** --- Organize feature flags
    across organizations, projects, and environments.
-   **Environment management** --- Manage separate configurations for
    different application environments.
-   **Feature flag management** --- Create, update, archive, and restore
    boolean feature flags.
-   **Draft and publish workflow** --- Prepare configuration changes as
    drafts and publish them explicitly.
-   **Snapshot-based publishing** --- Publish immutable configuration
    snapshots for evaluation.
-   **Flag evaluation API** --- Evaluate individual flags or multiple
    flags through the public evaluation API.
-   **TypeScript SDK** --- Integrate feature flag evaluation into
    TypeScript applications.
-   **Role-based access control** --- Manage organization access through
    OWNER, ADMIN, EDITOR, and VIEWER roles.
-   **Authentication** --- Cookie-based authentication with access and
    refresh token rotation.
-   **Caching and rate limiting** --- Use Redis to support efficient
    evaluation and request rate limiting.
-   **Monitoring** --- Integrate Sentry for application error
    monitoring.

## Architecture

SquidFlag is structured as an npm workspaces monorepo.

``` text
SquidFlag/
├── apps/
│   ├── api/                 # NestJS API and evaluator
│   └── dashboard/           # Next.js dashboard
├── packages/
│   ├── contracts/           # Shared API and data contracts
│   ├── flag-engine/         # Feature flag evaluation logic
│   └── sdk/                 # TypeScript SDK
├── infra/
│   ├── docker-compose.yaml
│   ├── docker-compose.prod.yaml
│   ├── postgres-init/
│   └── redis-tls/
├── scripts/
├── package.json
└── README.md
```

### Evaluation flow

SquidFlag separates configuration management from feature flag
evaluation.

1.  Developers manage feature flags and configuration through the
    dashboard.
2.  The API processes configuration changes and publishes a snapshot.
3.  Published snapshots are stored in Cloudflare R2.
4.  Redis maintains the active snapshot reference for efficient access.
5.  The evaluator retrieves the active configuration and evaluates
    feature flags.
6.  Applications consume evaluation results through the public API or
    TypeScript SDK.

## Tech Stack

  Component        Technologies
  ---------------- ------------------------------
  Backend          NestJS, Fastify, TypeScript
  Frontend         Next.js, React, TypeScript
  Database         PostgreSQL, Prisma
  Cache            Redis
  Object storage   Cloudflare R2
  SDK              TypeScript, native Fetch API
  Validation       Zod, class-validator
  Testing          Jest, Supertest
  Monitoring       Sentry
  Infrastructure   Docker, Docker Compose

## Getting Started

### Prerequisites

Make sure you have the following installed:

-   Node.js 26.x
-   npm
-   Docker and Docker Compose
-   A Cloudflare R2 bucket and API credentials

The repository specifies Node.js 26 through its `engines` configuration.

### 1. Clone the repository

``` bash
git clone https://github.com/DimitarGeorgievski/SquidFlag.git
cd SquidFlag
```

### 2. Install dependencies

``` bash
npm install
```

### 3. Configure environment variables

Create the local environment files from their example templates:

``` bash
cp infra/.env.example infra/.env
cp apps/api/.env.example apps/api/.env
```

Configure the required values in both files.

The infrastructure configuration includes PostgreSQL and Redis
credentials. The API configuration includes database connections,
authentication secrets, Redis, and Cloudflare R2 credentials.

Make sure the passwords used in the database URLs match the
corresponding PostgreSQL role passwords configured in `infra/.env`.

### 4. Start the infrastructure

``` bash
npm run infra:up
```

This starts the local PostgreSQL and Redis containers.

### 5. Generate the Prisma client and apply migrations

``` bash
npm run db:generate
npm run db:migrate
```

### 6. Start the application

``` bash
npm run dev
```

This command starts the infrastructure if needed, builds the shared
packages, and runs the API and dashboard concurrently.

The application will be available at:

  Service             URL
  ------------------- ----------------------------
  Dashboard           http://localhost:3000
  API                 http://localhost:4000
  API documentation   http://localhost:4000/docs

## Environment Configuration

SquidFlag uses separate environment files for local development,
testing, and production.

  File                   Purpose
  ---------------------- ------------------------------------------
  `infra/.env`           Local PostgreSQL and Redis configuration
  `apps/api/.env`        Local API configuration
  `apps/api/.env.test`   Test database and Redis configuration
  `infra/.env.prod`      Production deployment configuration

Example files should be used as templates. Never commit real
credentials, API keys, database passwords, or authentication secrets.

### Cloudflare R2

The API and evaluator use Cloudflare R2 for published configuration
snapshots.

Configure the following variables in the API environment:

``` dotenv
R2_ENDPOINT=
R2_BUCKET=squidflag
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
```

Use credentials with the permissions required to access the configured
bucket.

## API

The backend exposes endpoints for authentication, organization and
project management, environments, feature flags, and feature flag
evaluation.

Swagger documentation is available at:

``` text
http://localhost:4000/docs
```

The public evaluation API supports individual and batch evaluation
requests.

## TypeScript SDK

SquidFlag includes a TypeScript SDK in `packages/sdk`.

The SDK provides application-side access to feature flag evaluation,
including individual and batch evaluation.

The SDK is currently maintained as part of the monorepo rather than
published as a public npm package.

Build the shared packages, including the SDK, with:

``` bash
npm run build:packages
```

## Development

### Available commands

  -----------------------------------------------------------------------
  Command                             Description
  ----------------------------------- -----------------------------------
  `npm run dev`                       Start infrastructure, build
                                      packages, and run API and dashboard

  `npm run api`                       Start the API in development mode

  `npm run dashboard`                 Start the dashboard in development
                                      mode

  `npm run dev:packages`              Watch and rebuild shared packages

  `npm run build:packages`            Build shared packages

  `npm run lint`                      Run ESLint across workspaces

  `npm run lint:fix`                  Automatically fix supported lint
                                      issues

  `npm run format`                    Format project files

  `npm run format:check`              Check formatting

  `npm run typecheck`                 Run TypeScript checks

  `npm run check`                     Run the complete validation
                                      pipeline
  -----------------------------------------------------------------------

### Database commands

  Command                       Description
  ----------------------------- ------------------------------
  `npm run db:generate`         Generate the Prisma client
  `npm run db:validate`         Validate the Prisma schema
  `npm run db:migrate:create`   Create a migration
  `npm run db:migrate`          Apply development migrations
  `npm run db:migrate:status`   Check migration status

### Testing

The project separates tests into unit, integration, and end-to-end
suites.

``` bash
npm run test:unit
npm run test:int
npm run test:e2e
```

Run the complete test suite:

``` bash
npm test
```

Before submitting changes, run the full validation pipeline:

``` bash
npm run check
```

## Production Deployment

Production services are defined in:

``` text
infra/docker-compose.prod.yaml
```

Configure `infra/.env.prod` using the corresponding example file,
including production database credentials, Redis TLS configuration,
Cloudflare R2 credentials, authentication secrets, and image settings.

Start the production services with:

``` bash
npm run prod
```

Other available commands:

``` bash
npm run prod:build
npm run prod:restart
npm run prod:ps
npm run prod:logs
npm run prod:down
```

The production Compose configuration separates the API into control and
evaluator roles. The evaluator uses Redis and Cloudflare R2 for feature
flag evaluation, while the control API handles management operations.

The production configuration expects the PostgreSQL service and shared
Docker network to be available separately.

## License

SquidFlag is licensed under the MIT License. See the [LICENSE](LICENSE)
file for details.
