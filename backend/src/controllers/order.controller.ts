import { Request, Response, NextFunction } from "express";
import {
  adminOrdersQuerySchema,
  checkoutSchema,
  updateOrderStatusSchema,
} from "../schemas/order.schema.js";
import {
  dashboard,
  createOrder,
  getOrders,
  getOrderById,
  cancelOrderById,
  getAllOrdersAdmin,
  updateOrderStatus,
} from "../services/order.service.js";
import { bankPayment, processPayOSWebhook } from "../services/payment.service.js";

export async function handleBankPayment(req: Request<{ orderId: string }>, res: Response) {
  const mode = req.query.mode ?? "resume";
  if (mode !== "check" && mode !== "resume" && mode !== "retry") {
    res.status(400).json({ success: false, message: "Invalid payment action" });
    return;
  }
  res.json({ success: true, data: await bankPayment(req.user!.id, req.params.orderId, mode) });
}

export async function handleDashboard(req: Request, res: Response) {
  const range = req.query.range ?? "30";
  if (range !== "7" && range !== "30" && range !== "all") {
    res.status(400).json({ success: false, message: "Invalid date range" });
    return;
  }
  res.json({ success: true, data: await dashboard(range) });
}

export async function handlePayOSWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await processPayOSWebhook(req.body);
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}
export async function handleCreateOrder(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = checkoutSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid order data",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }
    const orderData = result.data; // contains paymentmethod and either addressId or address object
    const newOrder = await createOrder(userId, orderData);
    res.status(201).json({
      success: true,
      data: newOrder,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleGetOrders(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.id;
    const orders = await getOrders(userId);
    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}
export async function handleGetOrderById(
  req: Request<{ orderId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.id;
    const orderId = req.params.orderId;
    const orderData = await getOrderById(userId, orderId);
    res.status(200).json({
      success: true,
      data: orderData,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleCancelOrder(
  req: Request<{ orderId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.id;
    const orderId = req.params.orderId;
    const orderData = await cancelOrderById(userId, orderId);
    res.status(200).json({
      success: true,
      data: orderData,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleGetAllOrdersAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = adminOrdersQuerySchema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid order query parameters",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }

    const orders = await getAllOrdersAdmin(result.data);
    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateOrderStatusAdmin(
  req: Request<{ orderId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const orderId = req.params.orderId;
    const result = updateOrderStatusSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid Order data",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }
    const updateData = result.data;
    const updatedOrder = await updateOrderStatus(orderId, updateData);
    res.status(200).json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
}
