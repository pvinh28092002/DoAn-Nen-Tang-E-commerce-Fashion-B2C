// Run with node smoke.mjs against a disposable migrated local database.
import assert from "node:assert/strict";
import { PayOS } from "@payos/node";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

const fake = randomUUID();
Object.assign(process.env, {
  DATABASE_URL: "postgresql://demo@127.0.0.1:55492/postgres",
  NODE_ENV: "production", CORS_ORIGINS: "https://example.invalid", FRONTEND_URL: "https://example.invalid", PORT: "55493", JWT_SECRET: fake, PAYOS_API_KEY: fake,
  PAYOS_CLIENT_ID: fake, PAYOS_CHECKSUM_KEY: fake,
});
const sdk = new PayOS({ clientId: fake, apiKey: fake, checksumKey: fake });
const links = Object.getPrototypeOf(sdk.paymentRequests);
const provider = new Map();
const linkId = code => code.toString(16).padStart(32, "0");
let offline = false;
let creations = 0;
let loseResponse = false;
links.create = async ({ orderCode, amount, description, expiredAt }) => {
  if (offline) throw Error("offline");
  creations++;
  assert.equal(amount, 13000);
  assert(expiredAt > Date.now() / 1000);
  const id = linkId(orderCode);
  provider.set(orderCode, { id, orderCode, amount, status: "PENDING", amountPaid: 0, amountRemaining: amount, transactions: [] });
  if (loseResponse) throw Error("lost create response");
  return { paymentLinkId: id, orderCode, amount, currency: "VND", status: "PENDING", description, accountNumber: "1234" };
};
links.get = async code => {
  if (offline || !provider.has(code)) throw Error("offline");
  return provider.get(code);
};
links.cancel = async code => Object.assign(provider.get(code), { status: "CANCELLED" });
const { prisma } = await import("./dist/config/prisma.js");
const [db] = await prisma.$queryRawUnsafe("SHOW data_directory");
assert.match(db.data_directory, /vinh-db-test[\\/]data$/);
await import("./dist/server.js");

async function api(path, cookie = "", body, method = body ? "POST" : "GET", expected = 200) {
  const res = await fetch("http://127.0.0.1:55493/api/v1" + path, {
    method, headers: { cookie, ...(path.includes("webhook") ? {} : { Origin: "https://example.invalid" }), "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const json = await res.json();
  assert([expected].flat().includes(res.status), path + " " + res.status + " " + (json.message ?? ""));
  assert(!JSON.stringify(json).includes("passwordHash"));
  return { status: res.status, data: json.data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
}
assert.equal((await fetch("http://127.0.0.1:55493/api/v1/auth/login", {
  method: "POST", headers: { Origin: "https://untrusted.invalid" },
})).status, 403);
const person = { name: "Demo", email: fake + "@example.org", password: fake };
const { cookie: user, data: profile } = await api("/auth/register", "", person, "POST", 201);
const { cookie: other } = await api("/auth/register", "", { ...person, email: "other" + person.email }, "POST", 201);
await api("/auth/login", "", person);
await api("/users/me", user);
const staff = { ...person, email: "admin" + person.email };
await api("/auth/register", "", staff, "POST", 201);
await prisma.user.update({ where: { email: staff.email }, data: { role: "ADMIN" } });
const { cookie: admin } = await api("/auth/login", "", staff);
await api("/users", "", undefined, "GET", 401);
await api("/users", user, undefined, "GET", 403);
await api("/users/" + profile.id, admin, { name: "New" }, "PUT");
const variant = await prisma.productVariant.create({ data: {
  sku: fake, images: ["https://example.invalid/original.jpg"], price: 12000, stockQuantity: 5, size: "M",
  product: { create: { name: fake, slug: fake, category: { create: { name: fake, slug: fake } } } },
}});
assert(JSON.stringify((await api("/products?sizes=M&search=" + fake)).data).includes(fake));
const variantPath = "/product-variants/" + variant.id;
await api(variantPath, admin, { price: 12.5 }, "PUT", 400);
await api(variantPath, admin, { stock: 8, expectedStock: 1 }, "PUT", 409);
await api(variantPath, admin, { isActive: false, size: null }, "PUT");
await api(variantPath, "", undefined, "GET", 404);
await api("/product-variants/sku/" + fake, "", undefined, "GET", 404);
assert.equal((await api("/product-variants/admin/sku/" + fake, admin)).data.size, null);
await api(variantPath, admin, { isActive: true, size: "M" }, "PUT");
const add = () => api("/carts/items", user, { variantId: variant.id, quantity: 1 }, "POST", 201);
await add();
const item = "/carts/items/" + variant.id;
await api(item, user, { quantity: 2 }, "PUT");
await api(item, user, undefined, "DELETE");
const address = { recipient: "Demo", phone: "000", address: "Test", city: "Test", district: "Test" };
async function checkout(paymentMethod, expected = 201) {
  await add();
  return (await api("/orders/checkout", user, { address, paymentMethod }, "POST", expected)).data;
}
const change = (id, body, expected) => api("/orders/admin/" + id + "/status", admin, body, "PATCH", expected);
const stats = "/orders/admin/dashboard";
await api(stats, user, undefined, "GET", 403);
const ranges = ["7", "30", "all"];
const before = {};
for (const range of ranges) before[range] = (await api(stats + "?range=" + range, admin)).data;
const cod = await checkout("COD");
assert.equal(Number(cod.totalAmount), 13000);
await api("/orders/" + cod.id, other, undefined, "GET", 404);
await api("/orders/" + cod.id + "/cancel", other, {}, "POST", 404);
await api("/orders/admin/" + cod.id + "/status", user, { orderStatus: "PROCESSING" }, "PATCH", 403);
await change(cod.id, { orderStatus: "SHIPPED" }, 409);
for (const orderStatus of ["PROCESSING", "SHIPPED", "DELIVERED"]) await change(cod.id, { orderStatus });
await change(cod.id, { paymentStatus: "COMPLETED" });
const pay = async (order, mode = "resume", expected = 200, cookie = user) =>
  (await api("/orders/" + order.id + "/payment?mode=" + mode, cookie, { amount: 1 }, "POST", expected)).data;
await pay(cod, "resume", 409);
const read = async order => (await api("/orders/" + order.id, user)).data;
const start = async () => {
  const order = await checkout("BANK_TRANSFER");
  await pay(order);
  return read(order);
};
const initial = await checkout("BANK_TRANSFER");
assert.equal(initial.items[0].variantImage, "https://example.invalid/original.jpg");
assert.equal((await pay(initial, "check")).status, "READY");
await pay(initial, "resume", 401, "");
await pay(initial, "resume", 401, "token=" + jwt.sign({ role: "CUSTOMER" }, fake));
await pay(initial, "resume", 404, other);
const opened = await Promise.all([pay(initial), pay(initial)]);
assert.equal(creations, 1);
assert.deepEqual(opened[0], opened[1]);
const bank = await read(initial);
await change(bank.id, { orderStatus: "PROCESSING" }, 409);
await change(bank.id, { paymentStatus: "COMPLETED" }, 409);
async function webhook(order, amount = 13000, expected = 200, invalid = false) {
  const data = { orderCode: order.payment.payosOrderCode, amount, currency: "VND", code: "00",
    description: "test", accountNumber: "demo", reference: fake, transactionDateTime: "demo", paymentLinkId: linkId(order.payment.payosOrderCode), desc: "ok" };
  const signature = await sdk.crypto.createSignatureFromObj(data, fake);
  await api("/payments/payos/webhook", "", { data, signature: invalid ? "bad" : signature }, "POST", expected);
}
await webhook(bank, 13000, 400, true);
await webhook({ payment: { payosOrderCode: 77 } });
await webhook(bank, 1, 400);
const cancel = (order, status) => api("/orders/" + order.id + "/cancel", user, {}, "POST", status);
await prisma.payment.update({ where: { orderId: bank.id }, data: { status: "FAILED" } });
await cancel(bank, 409);
await prisma.payment.update({ where: { orderId: bank.id }, data: { status: "PENDING" } });
await cancel(bank, 200);
await cancel(bank, 400);
await Promise.all([webhook(bank), webhook(bank)]);
assert.equal((await pay(bank)).status, "CLOSED");
const late = await read(bank);
assert.equal((await api(stats, admin)).data.alertCount, before["30"].alertCount + 1);
assert.equal(late.status, "CANCELLED");
assert.equal(late.paymentStatus, "COMPLETED");
await change(bank.id, { paymentStatus: "REFUNDED" }, 409);
await change(bank.id, { paymentStatus: "REFUNDED", refundConfirmed: true });
await webhook(bank);
assert.equal((await read(bank)).payment.status, "REFUNDED");
const paid = await start();
await webhook(paid);
await change(paid.id, { orderStatus: "DELIVERED" }, 409);
await cancel(paid, 409);
assert.equal((await pay(paid)).status, "COMPLETED");
const outage = await checkout("BANK_TRANSFER");
offline = true;
await pay(outage, "resume", 502);
await cancel(outage, 502);
offline = false;
await pay(outage);
await cancel(outage, 200);
assert.equal((await prisma.productVariant.findUnique({ where: { id: variant.id } })).stockQuantity, 3);
for (const range of ranges) {
  const summary = (await api(stats + "?range=" + range, admin)).data;
  assert.equal(Number(summary.sales), Number(before[range].sales) + 26000);
  assert.equal(summary.orders, before[range].orders + 4);
  assert.equal(summary.alertCount, before[range].alertCount);
}
const stock = async () => (await prisma.productVariant.findUnique({ where: { id: variant.id } })).stockQuantity;
const { expireBankReservations } = await import("./dist/services/order.service.js");
const expire = order => prisma.order.update({ where: { id: order.id }, data: { reservationUntil: new Date(0) } });
const missed = await checkout("BANK_TRANSFER");
loseResponse = true;
const lost = await pay(missed);
loseResponse = false;
const saved = await read(missed);
assert.equal(lost.linkId, linkId(saved.payment.payosOrderCode));
assert.equal((await pay(missed)).linkId, lost.linkId);
await cancel(missed, 200);
const hold = await start();
const link = provider.get(hold.payment.payosOrderCode);
link.status = "EXPIRED";
assert.equal((await pay(hold)).status, "EXPIRED");
const count = creations;
await Promise.all([pay(hold, "retry"), pay(hold, "retry")]);
assert.equal(creations, count + 1);
const retried = await read(hold);
assert.equal(retried.reservationUntil, hold.reservationUntil);
const active = provider.get(retried.payment.payosOrderCode);
active.amountPaid = 500;
assert.equal((await pay(hold, "retry")).status, "PROCESSING");
assert.equal((await read(hold)).payment.attempts[0].status, "PROCESSING");
await expire(hold);
await expireBankReservations();
assert.equal(await stock(), 2);
active.amountPaid = 0;
offline = true;
await expireBankReservations();
offline = false;
assert.equal(await stock(), 2);
assert.equal((await pay(hold, "retry")).status, "CLOSED");
await Promise.all([expireBankReservations(), expireBankReservations()]);
assert.equal(await stock(), 3);
assert.equal(active.status, "CANCELLED");
await webhook(hold);
assert.equal((await read(hold)).paymentStatus, "COMPLETED");
assert.equal(await stock(), 3);
const untouched = await checkout("BANK_TRANSFER");
await expire(untouched);
await expireBankReservations();
assert.equal(await stock(), 3);
const synced = await start();
const remote = provider.get(synced.payment.payosOrderCode);
remote.amount = 1;
await pay(synced, "check", 502);
Object.assign(remote, { amount: 13000, amountPaid: 13000, amountRemaining: 0, status: "PAID", transactions: [{ reference: fake }] });
assert.equal((await pay(synced, "check")).status, "COMPLETED");
await webhook(synced);
assert.equal(await stock(), 2);
await prisma.productVariant.update({ where: { id: variant.id }, data: { stockQuantity: 3, images: [] } });
assert.equal((await read(synced)).items[0].variantImage, initial.items[0].variantImage);
const delayed = await start();
provider.get(delayed.payment.payosOrderCode).status = "CANCELLED";
await pay(delayed, "retry");
const replacement = await read(delayed);
await webhook(delayed);
assert.equal(provider.get(replacement.payment.payosOrderCode).status, "CANCELLED");
assert.equal((await pay(delayed, "retry")).status, "COMPLETED");
await webhook(replacement);
assert.equal(await stock(), 2);
await prisma.productVariant.update({ where: { id: variant.id }, data: { stockQuantity: 3 } });
const siblingImage = "https://example.invalid/sibling.jpg";
await prisma.productVariant.create({ data: {
  productId: variant.productId, sku: fake + "-L", size: "L", price: 12000, images: [siblingImage],
}});
const race = await start();
assert.equal(race.items[0].variantImage, null);
assert.equal(race.items[0].productImage, siblingImage);
await Promise.all([cancel(race, [200, 409]), webhook(race)]);
const settled = await read(race);
assert.equal(settled.payment.status, "COMPLETED");
assert.equal(settled.paymentStatus, "COMPLETED");
assert.equal(await stock(), settled.status === "CANCELLED" ? 3 : 2);
const baseline = await stock();
await add();
const [cartRow] = (await api("/carts", user)).data;
assert.deepEqual(cartRow.variant.images, []);
assert.deepEqual(cartRow.variant.product.variants.flatMap(v => v.images), [siblingImage]);
const line = await prisma.cartItem.findFirstOrThrow({ where: { variantId: variant.id } });
const draft = { address, paymentMethod: "COD", expectedItems: [{ id: line.id, quantity: 1, price: 1 }] };
await api("/orders/checkout", user, draft, "POST", 409);
draft.expectedItems[0].price = 12000;
const submit = () => api("/orders/checkout", user, draft, "POST", [201, 400, 409]);
const attempts = await Promise.all([submit(), submit()]);
const successes = attempts.filter(r => r.status === 201);
assert.equal(successes.length, 1);
const concurrent = successes[0].data;
await Promise.all([change(concurrent.id, { orderStatus: "PROCESSING" }, [200, 409]), cancel(concurrent, [200, 400, 409])]);
const final = await read(concurrent);
assert(["CANCELLED", "PROCESSING"].includes(final.status));
assert.equal(await stock(), baseline - Number(final.status === "PROCESSING"));
const adminCancel = await checkout("COD");
await change(adminCancel.id, { orderStatus: "CANCELLED" });
await change(adminCancel.id, { orderStatus: "PROCESSING" }, 409);
await change(adminCancel.id, { orderStatus: "CANCELLED" }, 400);
assert.equal(await stock(), baseline - Number(final.status === "PROCESSING"));
console.log("PASS races, stale prices, dashboard, auth, roles, catalog, cart, COD, status, simulated PayOS, cancellation, stock");
await prisma.$disconnect();
process.exit(0);
