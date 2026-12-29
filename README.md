# Flame Theory

A restaurant website with its own management system: menu, ordering, table booking, reviews, customer accounts, and a visual page editor. Built with Next.js, React, TypeScript, Prisma and Postgres.

Live: https://flame-theory-peach.vercel.app

## Run it

You need Node 22 or newer and a Postgres database.

```bash
npm install
```
```bash
cp .env.example .env
```

Fill in `DATABASE_URL` and `SETUP_TOKEN`, then:

```bash
npm run db:migrate
```
```bash
npm run db:seed
```
```bash
npm run dev
```

Open `http://localhost:3000/admin/setup` to create the owner account. The seed adds a menu, pages and images. It never creates customers, orders or reviews, and does nothing if content already exists.

## Check it

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests for prices, coupons, opening hours, roles and page sections |
| `npm run build` | Production build |
| `npm run test:e2e` | Drives a running site in Chromium, then attacks it. See [Deployment](docs/DEPLOYMENT.md#end-to-end-tests) |

## Before you open

The starter menu is a placeholder. Check every one of these with the kitchen and, for the policies, a lawyer:

- prices, cooking temperatures and cooking times
- **allergens and dietary labels**
- privacy, terms and refund pages
- address, phone, opening hours, timezone and currency (Admin, Settings)

The food pictures and the burger on the home page are computer renders made for this brand, not photographs of real dishes. The fire is real, licensed footage ([sources](docs/DESIGN-SYSTEM.md#the-fire-and-the-burger)). Replace them in Admin, Images when you have your own.

## Documents

- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Database](docs/DATABASE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Admin guide](docs/ADMIN-GUIDE.md)
- [Installed skills](docs/INSTALLED-SKILLS.md)
