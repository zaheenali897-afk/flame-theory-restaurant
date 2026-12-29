# Architecture

## Where things live

| Path | Contents |
| --- | --- |
| `src/app/(site)` | Public pages, cart, checkout, account |
| `src/app/admin` | Setup, management panel, page editor |
| `src/app/preview/[slug]` | Unpublished draft, staff only |
| `src/app/api` | Media upload and delivery, current visitor |
| `src/server/actions` | Every change to data |
| `src/lib` | Prices, schedule, permissions, settings, storage |
| `src/lib/cms/schema.ts` | The catalogue of page sections, styles and motion |
| `src/components/cms` | How each section looks. The site and the editor use the same code |
| `src/components/editor` | The visual editor |
| `art` | Scripts that made the food pictures, the burger film and the fire loop |

## How a request works

Pages are server components that read Postgres. Menu, settings and published pages are cached by tag and the tag is cleared when staff save, so edits appear at once. Changes go through server actions wrapped in `run()`, which validates with Zod, returns friendly errors and keeps unexpected ones in the log.

## Security

- **Accounts.** Passwords are hashed with scrypt. Sessions are random tokens; the database stores only their SHA-256 hash. Cookies are httpOnly, SameSite=Lax, and `__Host-` prefixed on HTTPS.
- **Roles.** Customer, Staff, Manager, Owner. `requirePermission()` runs inside every management action, so hiding a button is never the protection. The last owner cannot be demoted.
- **Prices.** The browser sends dish and option ids. The server prices them from the database. `seenTotal` only detects that a shopper saw an old price, in which case the order is refused.
- **Orders.** Guests follow an order through a long random key, stored hashed. Without it, or the owning account, the page is a 404.
- **Uploads.** Files are decoded and re-encoded with sharp, so only real images are stored.
- **Page editor.** Content is checked against the section catalogue. Unknown fields, script links and invalid style values are dropped. There is no field that accepts code.
- **Limits.** Login, signup, reset, orders, bookings, reviews and messages are rate limited in Postgres.
- **Headers.** Content Security Policy, HSTS, nosniff, frame and referrer policies are set in `next.config.ts`. The policy allows inline scripts because Next.js needs them for its bootstrap.

## Decisions

- **Our own accounts, not a service.** One database holds customers and staff, and there is no second provider to configure.
- **GSAP only.** Framer Motion and Anime.js were considered and left out. GSAP covers scroll, text and timelines; a second library would add weight for no new ability.
- **Smooth scrolling** uses Lenis, on pointer devices, and never when the visitor asks for less motion.
- **No online card payment yet.** Orders are paid in cash on delivery or at the counter, and staff record it. To add cards: pick a provider that serves your country, add a `PaymentMethod`, create the payment on the server for the stored order total, and mark it paid only from the provider's signed webhook.

## Known limits

- `npm audit` lists advisories in packages used by the Prisma command line tool. They are not in the code that serves visitors. Clearing them needs a new major version of Prisma.
- Without an email provider, customers get no confirmation email, and password resets go through staff.
- Uploads are limited to 4 MB, the request limit on Vercel.
