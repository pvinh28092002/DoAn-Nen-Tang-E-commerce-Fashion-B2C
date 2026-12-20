ALTER TABLE "Payment" ADD COLUMN "payosOrderCode" INTEGER;
CREATE UNIQUE INDEX "Payment_payosOrderCode_key" ON "Payment"("payosOrderCode");
