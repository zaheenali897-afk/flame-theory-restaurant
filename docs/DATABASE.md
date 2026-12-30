# Database

Postgres through Prisma. The schema is `prisma/schema.prisma`; changes are SQL files in `prisma/migrations`.

| Area | Tables |
| --- | --- |
| People | `User`, `CustomerProfile`, `Session`, `PasswordReset` |
| Menu | `Category`, `Product`, `ProductImage`, `OptionGroup`, `OptionChoice` |
| Ordering | `Cart`, `CartItem`, `Coupon`, `Order`, `OrderItem`, `OrderEvent`, `Payment` |
| Guests | `Review`, `Reservation`, `ContactMessage`, `Subscriber` |
| Content | `Page`, `PageSection`, `PageRevision`, `Media`, `MediaBlob`, `Setting` |
| Operations | `RateLimit`, `AuditLog` |

- **Money** is stored in the smallest unit (cents). `Order` keeps its own currency.
- **Orders are snapshots.** Items keep the name, options and price from the moment of ordering, so editing the menu never changes history.
- **Pages.** `PageSection` rows are the draft. Publishing copies them into a `PageRevision`, and `Page.publishedRevisionId` says which one visitors see. Restoring loads an old revision into the draft.
- **Reservations** store the restaurant's local date and time. Capacity is checked under a lock, so two people cannot take the last seats.
- **Media.** `Media.url` contains `{w}`, replaced by 480, 960 or 1600. `MediaBlob` holds uploads only when Supabase is not connected.

## Changing the schema

```bash
npx prisma migrate dev --name what_changed
```

Commit the new folder. The next production build applies it. Take a Neon branch or snapshot first if the change removes data.

## Production

Neon project `flame-theory-production` (`silent-tooth-16461318`), database `flame_theory`, Singapore. It belongs only to this site. The app uses the pooled address and migrations use the direct one.

## Articles

`Post.blocks` holds text and pictures, checked by `src/lib/blog-schema.ts` on the way in and out. Visitors only see posts with `published` set.
