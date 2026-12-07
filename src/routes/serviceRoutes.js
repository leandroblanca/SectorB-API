import { createServiceValidator, editServiceValidator, idValidator } from "../validators/formValidators.js";
import validationMiddleware from "../middlewares/validatorMiddleware.js";
import express from "express";
import  {CreateServiceController, deleteServiceController, getServiceByIdController, getServiceController, updateServiceController } from "../controllers/serviceController.js";
import verificarAdmin from "../middlewares/verificarAdmin.js";
import verificarToken from "../middlewares/authMiddleware.js";
const router = express.Router()

router.post("/",verificarToken, verificarAdmin, createServiceValidator, validationMiddleware, CreateServiceController)

router.get("/",verificarToken,  getServiceController)

router.get("/:id",verificarToken, verificarAdmin, idValidator, validationMiddleware, getServiceByIdController)

router.put("/:id",verificarToken, verificarAdmin, idValidator, editServiceValidator, validationMiddleware, updateServiceController)

router.delete("/:id",verificarToken, verificarAdmin, idValidator, validationMiddleware, deleteServiceController)
export default router;