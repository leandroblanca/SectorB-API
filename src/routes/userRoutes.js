import { clientStatusValidator, createClientValidator, editClientValidator, idValidator, profileValidator } from "../validators/formValidators.js";
import validationMiddleware from "../middlewares/validatorMiddleware.js";
import express from "express"
import verificarToken from "../middlewares/authMiddleware.js"
import { createUserContoller, getUserController, updateUserController, updateUserStatusController } from "../controllers/userController.js"
import verificarAdmin from "../middlewares/verificarAdmin.js"

import { getMyProfileController, updateMyProfileController } from "../controllers/profileController.js"

const router = express.Router()

router.get("/me", verificarToken, getMyProfileController)
router.patch("/me", verificarToken, profileValidator, validationMiddleware, updateMyProfileController)

router.get("/", verificarToken, verificarAdmin, getUserController)
router.patch("/:id/status", verificarToken, verificarAdmin, idValidator, clientStatusValidator, validationMiddleware, updateUserStatusController)
router.patch("/:id", verificarToken, verificarAdmin, idValidator, editClientValidator, validationMiddleware, updateUserController)
router.post("/", verificarToken, verificarAdmin, createClientValidator, validationMiddleware, createUserContoller)

export default router;