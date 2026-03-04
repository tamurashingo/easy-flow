.PHONY: up down logs build db-migrate db-seed db-reset dev

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f app

build:
	docker compose build --no-cache

db-migrate:
	docker compose exec app npx prisma migrate dev

db-seed:
	docker compose exec app npx tsx prisma/seed.ts

db-reset:
	docker compose exec app npx prisma migrate reset --force

dev:
	npm run dev

studio:
	npx prisma studio
