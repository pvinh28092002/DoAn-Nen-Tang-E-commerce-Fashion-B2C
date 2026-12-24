import {
  getInventory,
  getVariantById,
  getVariantBySku,
  createVariant,
  updateVariant,
} from "../services/product-variant.service.js";
import { Request, Response, NextFunction } from "express";
import {
  inventoryQuerySchema,
  createProductVariantSchema,
  updateProductVariantSchema,
} from "../schemas/product-variant.schema.js";

export async function handleGetInventory(req: Request, res: Response) {
  const query = inventoryQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ success: false, message: "Invalid inventory filters", errors: query.error.flatten().fieldErrors });
    return;
  }
  res.json({ success: true, data: await getInventory(query.data) });
}

export async function handleGetVariantById(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const variant = await getVariantById(req.params.id);
    res.status(200).json({
      success: true,
      data: variant,
    });
  } catch (error) {
    next(error);
  }
}
export async function handleGetVariantsBySku(
  req: Request<{ sku: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const variant = await getVariantBySku(req.params.sku, req.user?.role === "ADMIN");
    res.status(200).json({
      success: true,
      data: variant,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateVariant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = createProductVariantSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid Variant data",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }

    const variantData = result.data;
    const newVariant = await createVariant(variantData);
    res.status(201).json({
      success: true,
      data: newVariant,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateVariant(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = updateProductVariantSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid Variant data",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }
    const variantData = result.data;
    const newVariant = await updateVariant(req.params.id, variantData);
    res.status(200).json({
      success: true,
      data: newVariant,
    });
  } catch (error) {
    next(error);
  }
}
