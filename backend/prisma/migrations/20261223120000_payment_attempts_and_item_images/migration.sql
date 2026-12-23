ALTER TABLE "OrderItem" ADD COLUMN "variantImage" TEXT, ADD COLUMN "productImage" TEXT;

CREATE TABLE "PaymentAttempt" (
    "code" SERIAL PRIMARY KEY,
    "paymentId" TEXT NOT NULL REFERENCES "Payment"("id") ON UPDATE CASCADE,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "linkId" TEXT,
    "accountNumber" TEXT,
    "description" TEXT,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PaymentAttempt_paymentId_idx" ON "PaymentAttempt"("paymentId");

INSERT INTO "PaymentAttempt" ("code", "paymentId", "status", "reference", "createdAt")
SELECT "payosOrderCode", id, CASE WHEN status = 'COMPLETED' THEN 'PAID' ELSE 'PENDING' END, "transactionId", "createdAt"
FROM "Payment" WHERE "payosOrderCode" IS NOT NULL;

-- Start above the previous nine-digit random codes.
SELECT setval('"PaymentAttempt_code_seq"', GREATEST(999999999, MAX(code))) FROM "PaymentAttempt";
