COMPOSE          := docker compose -f docker/docker-compose.yml
COMPOSE_DEV      := docker compose -f docker/docker-compose.dev.yml
COMPOSE_TEST     := docker compose -f docker/docker-compose.test.yml
COMPOSE_BENCH    := docker compose -f docker/docker-compose.benchmark.yml
IMAGE            := openpieces:local
PNPM             := pnpm

.DEFAULT_GOAL := help

# ── Build ──────────────────────────────────────────────

.PHONY: build
build: ## Build production image from local source
	docker build -t $(IMAGE) -f docker/Dockerfile .

# ── Production ─────────────────────────────────────────

.PHONY: up
up: ## Build and start all production services
	$(COMPOSE) up -d --build

.PHONY: down
down: ## Stop production services
	$(COMPOSE) down

.PHONY: logs
logs: ## Tail production logs
	$(COMPOSE) logs -f

.PHONY: ps
ps: ## Show production service status
	$(COMPOSE) ps

.PHONY: restart
restart: ## Restart production services
	$(COMPOSE) restart

# ── Development ────────────────────────────────────────

.PHONY: install
install: ## Install dependencies via pnpm
	$(PNPM) install

.PHONY: setup-dev
setup-dev: ## First-time setup (install + build dev pieces)
	node bin/tools/setup-dev.js

.PHONY: dev
dev: dev-up ## Start full dev environment (infra + all servers)
	$(PNPM) run dev

.PHONY: dev-backend
dev-backend: dev-up ## Start infra + backend dev servers only
	$(PNPM) run dev:backend

.PHONY: dev-frontend
dev-frontend: dev-up ## Start infra + frontend dev servers
	$(PNPM) run dev:frontend

.PHONY: dev-up
dev-up: ## Start dev infra (postgres + redis)
	$(COMPOSE_DEV) up -d

.PHONY: dev-down
dev-down: ## Stop dev infra
	$(COMPOSE_DEV) down

.PHONY: dev-logs
dev-logs: ## Tail dev infra logs
	$(COMPOSE_DEV) logs -f

# ── Testing & Quality ─────────────────────────────────

.PHONY: test
test: ## Run unit tests (engine + shared)
	$(PNPM) run test-unit

.PHONY: test-api
test-api: ## Run API tests (migrations + CE + EE)
	$(PNPM) run test-api

.PHONY: test-e2e
test-e2e: ## Run end-to-end Playwright tests
	$(PNPM) run test:e2e

.PHONY: test-docker
test-docker: ## Run API tests in Docker
	UID="$$(id -u)" GID="$$(id -g)" $(COMPOSE_TEST) --profile full up --exit-code-from app --attach app

.PHONY: lint
lint: ## Lint core packages
	$(PNPM) run lint-core

.PHONY: lint-pieces
lint-pieces: ## Lint all piece packages
	$(PNPM) run lint-pieces

.PHONY: lint-fix
lint-fix: ## Lint non-piece packages with auto-fix
	$(PNPM) run lint-dev

# ── Database ──────────────────────────────────────────

.PHONY: db-migration
db-migration: ## Generate a new migration (NAME=<name>)
	$(PNPM) run db-migration $(NAME)

.PHONY: check-migrations
check-migrations: ## Verify migration integrity
	$(PNPM) run check-migrations

# ── Benchmark ──────────────────────────────────────────

.PHONY: bench
bench: ## Build image and run benchmark stack
	docker build -t openpieces-benchmark:local -f docker/Dockerfile .
	$(COMPOSE_BENCH) up -d

.PHONY: bench-run
bench-run: ## Run full local benchmark (build, start, test, parse)
	bin/benchmark/run-local.sh

.PHONY: bench-down
bench-down: ## Stop benchmark stack and remove volumes
	$(COMPOSE_BENCH) down -v

.PHONY: bench-logs
bench-logs: ## Tail benchmark logs
	$(COMPOSE_BENCH) logs -f

# ── Smoke Tests ────────────────────────────────────────

.PHONY: smoke
smoke: ## Run basic smoke test (FLOW_ID=<id> [URL=localhost:8080])
	bin/smoke-test/verify.sh $(FLOW_ID) $(URL)

.PHONY: smoke-delay
smoke-delay: ## Run delay/waitpoint smoke test ([URL=localhost:8080])
	bin/smoke-test/verify-delay.sh $(URL)

.PHONY: smoke-memory
smoke-memory: ## Run memory stability test (FLOW_ID=<id> [URL=localhost:8080])
	bin/smoke-test/verify-memory.sh $(FLOW_ID) $(URL)

# ── Documentation ─────────────────────────────────────

.PHONY: docs
docs: ## Start local docs preview (Mintlify)
	cd docs && npx mintlify@latest dev

.PHONY: docs-check
docs-check: ## Check docs for broken links
	cd docs && npx mintlify@latest broken-links

# ── Cleanup ────────────────────────────────────────────

.PHONY: reset
reset: ## Stop production and delete data volumes
	$(COMPOSE) down -v

.PHONY: reset-dev
reset-dev: ## Stop dev services and delete data volumes
	$(COMPOSE_DEV) down -v

.PHONY: clean
clean: ## Remove all containers, volumes, and local images
	$(COMPOSE) down -v --rmi local 2>/dev/null || true
	$(COMPOSE_DEV) down -v 2>/dev/null || true
	$(COMPOSE_BENCH) down -v --rmi local 2>/dev/null || true

# ── Deploy ─────────────────────────────────────────────

.PHONY: deploy
deploy: ## Generate .env with random secrets and start
	bin/tools/deploy.sh
	$(COMPOSE) up -d --build

.PHONY: update
update: ## Pull latest code, rebuild, and restart
	git pull
	$(COMPOSE) up -d --build

# ── Help ───────────────────────────────────────────────

.PHONY: help
help: ## Show available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'
