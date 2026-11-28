import { Router } from "express";
import { getDashboardStats, getAdminCustomers } from "./dashboard.controller";
import { authenticateToken, requireRoles } from "../../middlewares/auth";

const router = Router();

router.get("/dashboard", authenticateToken, requireRoles(["admin", "support"]), getDashboardStats);
router.get("/customers", authenticateToken, requireRoles(["admin", "support"]), getAdminCustomers);

export default router;

