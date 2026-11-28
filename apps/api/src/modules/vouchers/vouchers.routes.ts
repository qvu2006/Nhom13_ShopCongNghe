import { Router } from "express";
import {
  getPublicVouchers,
  getAdminVouchers,
  createAdminVoucher,
  toggleAdminVoucher,
} from "./vouchers.controller";
import { authenticateToken, requireRoles } from "../../middlewares/auth";

const router = Router();

router.get("/vouchers", getPublicVouchers);
router.get("/admin/vouchers", authenticateToken, requireRoles(["admin"]), getAdminVouchers);
router.post("/admin/vouchers", authenticateToken, requireRoles(["admin"]), createAdminVoucher);
router.patch("/admin/vouchers/:id/toggle", authenticateToken, requireRoles(["admin"]), toggleAdminVoucher);

export default router;
