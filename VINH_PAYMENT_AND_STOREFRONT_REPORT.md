# VINH storefront and payment update

## Release summary

The storefront keeps the existing hero, New Arrivals behavior, product information panel and related products. Customers can return to an unpaid bank order, open its current VietQR, and retry a closed attempt while the order is eligible. COD still goes directly to confirmation.

**Release status** — implemented and tested locally. Production migration, external provider acceptance and deployment are pending.

## Checkout, payment and inventory

| Event | Payment and stock behavior |
| --- | --- |
| Checkout | The server checks the submitted cart against its own quantities and VND prices, validates stock and computes the total. The existing transaction creates one order, decrements available stock conditionally and removes the matching cart rows. Duplicate submissions cannot consume those rows twice. |
| COD | Goes to `/orders/:orderId/success`. Existing collection and fulfillment rules apply. |
| Bank transfer | Goes to `/orders/:orderId/payment`. The authenticated payment endpoint locks the owner's order, checks the payment record and uses the original total. A unique attempt code is committed before the provider call. Refreshing this page never submits checkout. |
| Continue or retry | A signed provider lookup recovers an active link. Only an unpaid expired, failed or cancelled link can be replaced through retry. The new code stays on the same payment. Previous codes remain available for delayed webhooks. No stock changes or deadline extensions occur. |
| Verified payment | The SDK verifies webhook signatures. Signed provider lookups can also confirm payment. The server checks the code, link identity when known, amount and transaction reference. A redirect or iframe event only prompts a check. Settlement updates both payment records without another stock decrement. |
| Unpaid expiry | Previously abandoned transfers held stock indefinitely. The approved hold is 30 minutes from placement for new bank orders. The API checks due orders on startup and 60 seconds after each sweep. Payment stops at the deadline even if the sweep runs later. An order without an allocated attempt has no provider link to close. For allocated attempts the server checks all links, closes pending unpaid links and requires confirmation of zero funds and terminal status before releasing stock. |
| Manual cancellation and races | Customer and admin cancellation use the same guarded stock restoration as expiry. The order lock and conditional state transition prevent double restoration. A verified payment wins over an unpaid cancellation. A payment received after cancellation keeps the order cancelled and appears in the existing admin reconciliation queue. |
| Uncertain or extra funds | Partial, processing, mismatched or unreachable payments cannot release stock automatically. Check server warnings and PayOS records. A delayed settlement on an older attempt triggers best-effort cancellation of its replacement. Extra transfers require manual reconciliation. No automatic refund or re-fulfillment was added. |

The payment page polls every seven seconds while pending or processing. It includes the amount, order reference, reservation deadline when present, copy controls, the existing embedded PayOS checkout and a hosted checkout link for same-device payment. A failed check hides payment instructions and allows another check. History reflects the last recorded state. Details and payment resynchronize eligible orders.

The implementation uses the installed SDK's `paymentRequests.create/get/cancel` and `webhooks.verify`. The [PayOS API reference](https://payos.vn/docs/api/) shows the link ID in the lookup response and the transfer details in the creation response. Older links can be reopened from the verified ID. Their original account and description may only be available inside PayOS.

## API and storage changes

All paths below use `/api/v1`. Customer calls require the existing authenticated cookie. A signed session must contain a user ID.

| Endpoint | Change |
| --- | --- |
| `POST /orders/checkout` | Creates the order only. No inline checkout URL. Bank payment clients must open the payment route. A provider outage leaves a recoverable order. |
| `POST /orders/:orderId/payment?mode=check\|resume\|retry` | New owner-only endpoint. Check synchronizes without creating, resume is the default, and retry can replace a verified unusable link. Returns amount and status, plus applicable link ID, account, description and deadline. Status values are READY, PENDING, EXPIRED, FAILED, PROCESSING, CLOSED and COMPLETED. |
| `GET /orders`, `GET /orders/:orderId` | Adds nullable image snapshots, associated image fallbacks, reservation deadline and latest attempt status. |
| `POST /orders/:orderId/cancel`, `PATCH /orders/admin/:orderId/status` | Bank cancellation checks provider state before restoring inventory. |
| `POST /payments/payos/webhook` | Same callback address. Verified transfers resolve through the full attempt history. Duplicate notifications leave settlement and stock unchanged. |

Two additive Prisma migrations introduce `PaymentAttempt`, nullable `OrderItem.variantImage` and `productImage`, and nullable `Order.reservationUntil`. The migration copies existing PayOS codes and keeps the existing one-to-one Payment record. Codes start above the historical nine-digit range. No categories, marketing assets or historical image URLs were invented. Historical orders have no retroactive deadline.

Order images use the selected variant snapshot, another product image captured at checkout, associated images, then a neutral placeholder. Existing restrictive foreign keys prevent hard deletion of referenced variants. Archived items retain their saved names, options, quantities and prices. URLs are snapshots, so removing the underlying media can still trigger fallbacks.

## Storefront changes

- The homepage resolves four slugs to real category IDs. Missing categories are omitted. A category cover takes priority over a matching arrival and the VINH placeholder. The localized banner links guests to registration and signed-in customers to the shop.
- Catalog gutters are fluid. Product cards use 3∶4 images, two columns on phones, three on standard desktops and four from 1536px. The desktop filter scrolls within the header and footer bounds. The mobile drawer, URL filters, sorting and pagination remain in place.
- The product gallery gets about 60% of the desktop row, contained images on white, a bounded single image, two columns for multiple photos and swipe navigation below 1024px. The selected variant displays in stock above 10, low stock at 1–10 and out of stock at zero. Admin and backend counts are unchanged.
- Cart thumbnails are 96px on phones and 128px from 768px. Skeleton rows match the loaded row spacing, thumbnail ratio and divider token. The shared store layout fills the viewport and keeps the footer in document flow.
- History, details and confirmation use shared item rows. The protected detail route is `/orders/:orderId`. The former success URL still works. Cart, search, filter, remove and copy controls have visual icons and accessible names. The previous header had no quantity counter or installed general icon library. Small inline SVGs avoid an extra dependency.

## Files changed in this update

| Area | Files under the indicated directory |
| --- | --- |
| Backend | `backend/src/services/{order,payment}.service.ts`, `controllers/order.controller.ts`, `routes/order.route.ts`, `middlewares/auth.middleware.ts`, `server.ts`, plus `backend/swagger-output.json`, `backend/smoke.mjs` and the corresponding tracked backend build output under `dist` |
| Prisma | `backend/prisma/schema.prisma`, `migrations/20261223120000_payment_attempts_and_item_images/migration.sql`, `migrations/20261223133000_bank_reservation/migration.sql` |
| Store shell and catalog under frontend/src | `App.tsx`, `index.css`, `layouts/StoreLayout.tsx`, `i18n/{en,vi}.ts`, `pages/{HomePage,ProductsListingPage,ProductDetailPage,NotFoundPage}.tsx`, `features/products/components/{PdpDescription,ProductImageGallery}.tsx` |
| Cart and orders under frontend/src | `pages/{CartPage,CheckoutPage,PaymentPage,OrdersPage,OrderSuccessPage}.tsx`, `features/carts/components/CartItemCard.tsx`, `features/orders/{api,status-rules,types}.ts`, `features/orders/components/{CheckoutForm,PayOSCheckout,PaymentAction,OrderItems}.tsx` |
| Frontend tests | `frontend/order-payment.test.mjs` |

## Verification

| Check | Result |
| --- | --- |
| Prisma generate, validate, migrate deploy, schema diff | Passed on a fresh disposable loopback PostgreSQL database. All eight migrations applied and the final diff was empty. A separate rollback-only upgrade fixture preserved a legacy code, advanced the sequence and left its deadline unset. |
| Backend build and `node smoke.mjs` | Passed twice consecutively on the final backend build. Used real HTTP, PostgreSQL and SDK signature verification with simulated PayOS create, get and cancel. Covered ownership, malformed session, COD, stale prices, duplicate checkout, concurrent resume and retry, lost response, outages, invalid and repeated webhooks, late settlement, status recovery, stock and dashboard. Expiry was exercised by advancing test deadlines and invoking the sweep. |
| Frontend production build, ESLint and Node tests | Passed. Three tests cover product images, price selection and payment actions. |
| Headless Chrome | Passed 108 route checks with local API, media and iframe fixtures. Widths were 375, 390, 768, 1024, 1440 and 1920px across Vietnamese and English. Checked overflow, footer placement, columns, sticky filter boundaries, drawer, gallery movement, stock labels, cart sizes, guest registration, authenticated shopping, image fallback, empty states, COD, bank retry, refresh, polling, errors and URL state. |
| Pending | Real bank transfer and VietQR scan, live webhooks, hosted checkout and mobile clipboard, deployed cookies and deep links, production images and visual review on physical devices. No production database or external checkout was used. |

## Owner actions and operational limits

1. Create or reuse categories with slugs `tops`, `bottoms`, `accessories` and `outerwear`. Provide portrait covers in the existing category cover URL field. Prefer 3∶4 images, around 900 × 1200 or larger. The current ImageKit banner is the default. Set `VITE_HOME_BANNER_URL` before building for a different landscape crop.
2. Review old pending transfers and their recorded codes before rollout. Check for any older provider links without a matching code. Coordinate the API and storefront release to avoid old checkout clients or workers writing during the change. Back up the target database and run `npx prisma migrate deploy --config prisma7.config.ts` and `npx prisma generate --config prisma7.config.ts` from backend. Build both projects with `npm run build`.
3. Confirm the deployed frontend origin, allowed origins and PayOS credentials on the server. Register or verify the existing HTTPS webhook. Test a controlled transfer, interruption, expiry, late payment and refund reconciliation before opening live orders.
4. Keep an API process running for expiry. If it sleeps, stock release waits for the next sweep. Monitor reservation warnings, mismatched or extra payments and failed replacement-link cancellations. Provider calls hold an order lock with bounded timeouts. Review capacity under real traffic.

Implementation choices made locally include preserving legacy deadlines, using a periodic in-process sweep, storing URL snapshots, reusing the existing PayOS iframe, sharing confirmation and detail UI, and using the supplied ImageKit banner. The 30-minute hold was approved during implementation. No destructive migration, dependency addition, automatic refund or deployment was performed.
