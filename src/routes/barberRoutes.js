import { createBarberValidator, editBarberValidator, idValidator } from "../validators/formValidators.js";
import validationMiddleware from "../middlewares/validatorMiddleware.js";
import express from "express"
import { createBarberController, deleteBarberController, getBarberByIdController, getBarberController, updateBarberController } from "../controllers/barberController.js"
import verificarAdmin from "../middlewares/verificarAdmin.js"
import verificarToken from "../middlewares/authMiddleware.js"
const router = express.Router()

router.get("/",verificarToken, getBarberController)
router.get("/:id",verificarToken, verificarAdmin, idValidator, validationMiddleware, getBarberByIdController)
router.post("/",verificarToken, verificarAdmin, createBarberValidator, validationMiddleware, createBarberController )
router.put("/:id",verificarToken, verificarAdmin, idValidator, editBarberValidator, validationMiddleware, updateBarberController)
router.delete("/:id",verificarToken, verificarAdmin, idValidator, validationMiddleware, deleteBarberController)

export default router;