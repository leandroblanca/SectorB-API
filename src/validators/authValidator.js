import { body } from "express-validator";
import { email, names, password } from "./formValidators.js";

export const registerValidator = [
  ...names(30, 3),
  email().normalizeEmail(),
  password(20),
  body("repeatPassword").isString().bail().custom((value, { req }) => value === req.body.password)
    .withMessage("Las contraseñas no coinciden."),
];

export const loginValidator = [
  email(),
  body("password").isString().bail().isLength({ min: 1, max: 72 })
    .withMessage("Ingresá tu contraseña."),
];
