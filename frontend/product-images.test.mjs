// node --experimental-strip-types --test product-images.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { getProductThumbnail, getProductImages, getProductPrice, productImageUrl } from "./src/features/products/utils.ts";

test("Listing cover is independent of variant order and falls back to active photos", () => {
  const red = { isActive: true, images: ["front", "back"] };
  const blue = { isActive: true, images: ["side", "detail"] };
  const product = { variants: [red, blue], coverImage: "detail" };
  assert.equal(getProductThumbnail(product), "detail");
  assert.deepEqual(getProductImages(product.variants, blue), ["side", "detail", "front", "back"]);
  blue.isActive = false;
  assert.equal(getProductThumbnail(product), "front");
  red.images = [];
  assert.equal(getProductThumbnail(product), null);
});

test("Selected photos lead, with stable unique gallery entries", () => {
  const red = { images: [" red ", "", "red"] };
  const blue = { images: ["blue", " red"] };
  assert.deepEqual(getProductImages([]), []);
  assert.deepEqual(getProductImages([red]), ["red"]);
  assert.deepEqual(getProductImages([red, blue], blue), ["blue", "red"]);
  const signed = "https://ik.imagekit.io/shop/p.jpg?token=test";
  assert.equal(productImageUrl(signed, 900), signed);
  assert.equal(productImageUrl("https://example.org/p.jpg", 900), "https://example.org/p.jpg");
});

test("An empty variant falls back to a sibling after any saved photos", () => {
  const variants = [{ images: [] }, { images: [" ", "sibling"] }];
  assert.deepEqual(getProductImages(variants, variants[0]), ["sibling"]);
  assert.deepEqual(getProductImages(variants, { images: ["snapshot", ""] }), ["snapshot", "sibling"]);
});

test("Card prices exclude inactive and sold out SKUs", () => {
  const sku = { price: "350000", stockQuantity: 1, isActive: true };
  const variants = [{ ...sku, price: "1", isActive: false }, { ...sku, stockQuantity: 0 }];
  assert.equal(getProductPrice({ variants }), null);
  assert.equal(getProductPrice({ variants: [...variants, sku] }), 350000);
});
