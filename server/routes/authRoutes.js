import { Router } from "express";
import { getSession, login, logout } from "../controllers/authController.js";
import { requireAdmin } from "../middleware/auth.js";
const router = Router();
router.post("/login", login);
router.get("/me", requireAdmin, getSession);
router.post("/logout", requireAdmin, logout);
var stdin_default = router;
export {
  stdin_default as default
};
