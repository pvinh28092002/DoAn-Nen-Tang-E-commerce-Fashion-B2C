// Run with node --import tsx --test admin.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { inventoryQuerySchema, updateProductVariantSchema } from "./src/schemas/product-variant.schema.ts";

Object.assign(process.env, {
  DATABASE_URL: "postgresql://localhost:1/unused",
  PAYOS_API_KEY: "unused", PAYOS_CLIENT_ID: "unused", PAYOS_CHECKSUM_KEY: "unused",
});
const { prisma } = await import("./src/config/prisma.ts");
const { getInventory, stockAttention } = await import("./src/services/product-variant.service.ts");

prisma.$transaction = queries => Promise.all(queries);

test("inventory filters apply before pagination and use the dashboard scope for alerts", async t => {
  const list = prisma.productVariant.findMany = t.mock.fn(() => []);
  const count = prisma.productVariant.count = t.mock.fn(() => 12);
  for (const [stock, expected] of [
    ["out", { stockQuantity: 0 }],
    ["low", { stockQuantity: { gt: 0, lte: 5 } }],
    ["attention", stockAttention],
  ]) {
    const result = await getInventory(inventoryQuerySchema.parse({ page: "2", pageSize: "5", stock }));
    const [{ where, skip, take }] = list.mock.calls.at(-1).arguments;
    assert.deepEqual(where, expected);
    assert.deepEqual(count.mock.calls.at(-1).arguments, [{ where }]);
    assert.deepEqual([skip, take, result.totalPages], [5, 5, 3]);
  }
  await getInventory(inventoryQuerySchema.parse({ search: " abc ", stock: "attention", categoryId: "cat" }));
  const [{ where }] = list.mock.calls.at(-1).arguments;
  assert.equal(where.product.status, "ACTIVE");
  assert.equal(where.AND.product.categoryId, "cat");
  assert.equal(where.OR[0].sku.contains, "abc");
  assert.equal(where.OR[1].product.name.contains, "abc");
});

test("inventory rejects invalid filters and stock values", () => {
  for (const query of [{ page: 0 }, { pageSize: 101 }, { stock: "unknown" }]) {
    assert.equal(inventoryQuerySchema.safeParse(query).success, false);
  }
  for (const stock of [-1, 1.2, "", null]) {
    assert.equal(updateProductVariantSchema.safeParse({ stock }).success, false);
  }
  assert.ok(updateProductVariantSchema.safeParse({ stock: 0, expectedStock: 5 }).success);
});

test("dashboard work includes unresolved orders outside the Vietnam reporting period", async () => {
  const { dashboard } = await import("./src/services/order.service.ts");
  prisma.order.groupBy = ({ where }) => {
    if (where.createdAt) {
      assert.equal(where.createdAt.gte.getUTCHours(), 17);
      return [{ status: "PENDING", _count: 1 }];
    }
    assert.deepEqual(where.status.in, ["PENDING", "PROCESSING"]);
    return [{ status: "PENDING", _count: 17 }, { status: "PROCESSING", _count: 2 }];
  };
  prisma.order.count = ({ where }) => {
    assert.deepEqual(where, { status: "CANCELLED", paymentStatus: "COMPLETED" });
    return 3;
  };
  prisma.productVariant.count = ({ where }) => {
    assert.deepEqual(where, stockAttention);
    return 15;
  };
  prisma.productVariant.findMany = prisma.order.findMany = prisma.$queryRaw = () => [];
  prisma.user.count = prisma.product.count = () => 0;
  const result = await dashboard("7");
  assert.deepEqual([result.orders, result.pending, result.processing, result.alertCount, result.stockCount], [1, 17, 2, 3, 15]);
});
