import { appointmentValidator, idValidator } from "../validators/formValidators.js";
import validationMiddleware from "../middlewares/validatorMiddleware.js";
import { getDepositStatus } from "../controllers/appointmentController.js";
import express from "express"
import { createAppointmentController, getAppointmentByIdController, getAppointmentsController, getAvailabilityController, getMyAppointmentsController, updateAppointmentStatusController } from "../controllers/appointmentController.js"
import verificarToken from "../middlewares/authMiddleware.js";
import verificarAdmin from "../middlewares/verificarAdmin.js";
const router = express.Router()

router.post("/", verificarToken, appointmentValidator, validationMiddleware, createAppointmentController)
router.get("/",verificarToken, verificarAdmin, getAppointmentsController)
router.get("/my-appointments", verificarToken, getMyAppointmentsController)
router.get("/availability", verificarToken, getAvailabilityController)
router.get("/:id/test-deposit", verificarToken, getDepositStatus)
router.get("/:id", verificarToken, verificarAdmin, idValidator, validationMiddleware, getAppointmentByIdController)
router.patch("/:id/status", verificarToken, verificarAdmin, idValidator, validationMiddleware, updateAppointmentStatusController)
export default router;