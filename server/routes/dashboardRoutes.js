import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { requireAdmin } from "../middleware/auth.js";
const router = Router();
router.get("/stats", requireAdmin, getDashboardStats);
var stdin_default = router;
export {
  stdin_default as default
};
