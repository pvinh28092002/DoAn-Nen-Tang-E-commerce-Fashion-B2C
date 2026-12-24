// src/routes/category.route.ts
import { Router } from "express";
import {
  handleCreateCategory,
  handleGetCategories,
  handleGetCategoryTree,
  handleUpdateCategory,
  handleGetCategoryById,
  handleDeleteCategory,
} from "../controllers/category.controller.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();
router.get("/", handleGetCategories);
router.get("/tree", handleGetCategoryTree);
router.get("/:id", handleGetCategoryById);

router.use(authenticate);
router.use(requireRole("ADMIN"));

router.get("/admin/all", handleGetCategories);
router.post("/", handleCreateCategory);
router.put("/:id", handleUpdateCategory);
router.delete("/:id", handleDeleteCategory);

export default router;
