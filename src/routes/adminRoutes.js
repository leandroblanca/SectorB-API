import { createAdminValidator } from "../validators/formValidators.js";
import validationMiddleware from "../middlewares/validatorMiddleware.js";
import { Router } from "express";

import verificarToken from "../middlewares/authMiddleware.js";
import verificarAdmin from "../middlewares/verificarAdmin.js";
import { createAdminController } from "../controllers/adminController.js";

const router = Router()

router.post("/create-admin", verificarToken, verificarAdmin, createAdminValidator, validationMiddleware, createAdminController)

export default router;