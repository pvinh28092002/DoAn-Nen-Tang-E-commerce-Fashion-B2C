# VINH E-Commerce UI refinement

22 December 2026 · Frontend only. Paths below are relative to `frontend/src` unless specified.

## Summary and design

The storefront now uses a split photographic homepage, warmer neutral surfaces, charcoal type and restrained green accents. The existing Manrope and DM Sans families remain. Product photos use a common 4:5 frame. The admin area keeps denser spacing, tabular numbers, stronger selected navigation and independently scrollable tables.

`index.css` defines Tailwind 4 color, type, interaction, focus, motion, radius, shadow, gutter, container and aspect tokens. The storefront frame caps at 96rem. Native modal dialogs share `components/Dialog.tsx` for focus containment, restoration and Escape. Reduced motion disables smooth scrolling and animation duration.

## Implemented and verified

| Area | Finding and change | Principal files |
| --- | --- | --- |
| Product detail | One image inherited the entire two-photo column. The purchase panel now chooses the layout using the unique image count and selected SKU. | `pages/ProductDetailPage.tsx`, `features/products/components/PdpDescription.tsx`, `ProductImageGallery.tsx`, `features/products/utils.ts` |
| Browsing | Search was parsed from URLs without a storefront search field. Search now preserves filters and resets pagination. Filter controls have unique IDs. Loading frames match product cards. | `pages/ProductsListingPage.tsx`, `ProductFilterSidebar.tsx`, `StorePagination.tsx`, `ProductCard.tsx` |
| Session | Profile errors previously cleared the user indiscriminately. A temporary failure blocks protected content with a retry. Expired sessions return to sign-in and the admin role check remains. | `context/AuthContext.tsx`, `lib/api-client.ts`, `components/ProtectedRoute.tsx`, `App.tsx` |
| Checkout and results | Address labels lacked input associations. The form locks during submission and unlocks on conflict. Order receipt and payment status are separate. A paid redirect with a pending API record still showed pending. | `features/orders/components/CheckoutForm.tsx`, `pages/CheckoutPage.tsx`, `OrderSuccessPage.tsx` |
| Admin | Opening order details at 320px exposed horizontal overflow after the table loaded. Positioned table wrappers, wrapping pagination and responsive controls fixed it in the rerun. Product, category and order dialogs support keyboard dismissal. | `features/orders/components/OrderTable.tsx`, `OrderDetailModal.tsx`, `ProductCreationModal.tsx`, `pages/admin/CategoriesPage.tsx`, `components/Pagination.tsx` |

### Adaptive gallery

- Zero or one image uses a centered two-column desktop layout capped at 64rem. The placeholder and photo share a viewport-aware frame capped at 30rem wide and 37.5rem tall.
- Two or more images use two equal desktop columns. An odd last image keeps its column. The same DOM provides mobile snap scrolling. Single images have no slide controls.
- Active SKU photos come first. Other active photos remain accessible. Blank and duplicate URLs are removed. A changed image sequence remounts the carousel and viewer. Broken images retain their reserved frame. Images use contain sizing and the lightbox uses original URLs.
- Changing color retains an available size when possible. Price, available units and quantity limits follow the selected SKU. No sticky purchase panel obscures long descriptions.

## Implemented with partial verification

- **Storefront** — `layouts/StoreLayout.tsx` retains the existing header stacking change. Active navigation, catalog links and the footer replace placeholder support copy. `pages/HomePage.tsx` pairs the existing photograph with a collection link, live root categories and recent products. `RelatedProducts.tsx` no longer holds a session-long catalog cache. This trades extra reads on revisits for fresher availability.
- **Cart and orders** — `CartPage.tsx` blocks checkout during item mutations. `CartItemCard.tsx` wraps controls and handles failed images. `OrderSummary.tsx` and `OrdersPage.tsx` separate totals, status and actions. Cancellation is serialized. No changes to expected price checks, shipping amount, payment verification or refund rules.
- **Account and copy** — Login and registration forms have larger fields and consistent actions. Failed logout now warns the user. `i18n/vi.ts` and `en.ts` include search, stock and recovery text. Generic slogans, duplicate headings and unsupported image availability promises were removed.
- **Admin** — `AdminLayout.tsx`, dashboard, products, categories and orders pages share typography and surface treatments. Product and category columns retain legible widths. Variant fields have labels, whole VND step alignment and upload guards. Cancelled edits reset. `ImageUploader.tsx` deduplicates URLs and retains partial upload successes. Dashboard definitions and payment confirmations are unchanged.

## Checks performed

| Check | Result |
| --- | --- |
| Frontend `npm run build` | Passed TypeScript project build and Vite production build. JS 122.34 kB gzip, CSS 9.30 kB gzip. |
| Frontend `npm run lint` | Passed with no warnings. |
| Frontend `node --experimental-strip-types --test product-images.test.mjs` | Two passed, covering image selection, URL handling and eligible prices. |
| Headless Chrome, production build, synthetic API responses and image fixtures | Passed at 320, 390, 768, 1366 and 1920px. Home, listing, detail, auth, empty and populated cart, checkout, history, result, dashboard, products, edit, categories and admin orders had no document overflow or uncaught runtime errors in the final run. |
| Chrome interactions | Passed gallery counts 0–5 plus duplicate, blank and broken URLs, varied aspect ratios, lightbox Escape, variant switch and cart payload, sold-out and quantity cap, carousel reset, search persistence, dialog focus and Escape, profile retry, 401 and role redirects, checkout conflict and pending payment. Vietnamese pages and selected English flows were exercised. |
| `backend/smoke.mjs` | Passed against a fresh temporary loopback PostgreSQL cluster loaded from repository migrations using the existing backend build. Covered auth, roles, catalog, cart, COD, stale price, races, order status, simulated PayOS, cancellation, inventory and dashboard. Cluster stopped. |

## Open issues, limits and follow-up

- Browser checks used isolated fixtures. Live photography, hosted fonts, ImageKit uploads, real PayOS, physical touch gestures, screen readers and other browser engines remain unverified. No real payments or production writes took place.
- The old disposable database lacked a PostgreSQL directory. It was left untouched after startup failed. The successful smoke run used a separate new cluster.
- The storefront cannot distinguish SKUs sharing the same normalized color and size. Confirm the desired merchandising rule before changing selection. A broken multi-image entry retains a placeholder slide. Some API errors still display server-provided text.
- Verify the deployed hero crop, large live catalogs, upload interruptions and slow-network form recovery in staging. Confirm support contacts and policy text before publishing them.
- Update the earlier audit and implementation report references to gallery behavior, session errors, search, modal keyboard behavior and admin screenshots. No API, schema, deployment, thesis or metric documentation changes are required for these frontend changes.
