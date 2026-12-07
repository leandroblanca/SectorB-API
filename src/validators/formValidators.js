import { body, param } from "express-validator";

export const personName = /^[\p{L}\p{M}]+(?:[ '’\-][\p{L}\p{M}]+)*$/u;
const roles = ["active", "inactive"];

function text(field, label) {
  return body(field).isString().withMessage(label + " debe ser texto.").bail().trim();
}

function name(field, label, min, max) {
  return text(field, label).isLength({ min, max })
    .withMessage(label + " debe tener entre " + min + " y " + max + " caracteres.").bail().matches(personName)
    .withMessage(label + " debe tener entre " + min + " y " + max + " caracteres. Usá letras, espacios, guiones o apóstrofos.");
}

export function email(max = 254) {
  return text("email", "El correo").isLength({ max }).withMessage("El correo es demasiado largo.").bail().isEmail()
    .withMessage("Ingresá un correo electrónico válido.").bail().toLowerCase();
}

export function password(max, symbol = false) {
  return body("password").isString().withMessage("La contraseña debe ser texto.").bail().custom((value) => {
    if (value.length < 8 || value.length > max || Buffer.byteLength(value) > 72) {
      throw new Error("La contraseña debe tener entre 8 y " + max + " caracteres y hasta 72 bytes.");
    }
    if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/\d/.test(value)) {
      throw new Error("La contraseña debe incluir una mayúscula, una minúscula y un número.");
    }
    if (symbol && !/[^A-Za-z0-9\s]/.test(value)) {
      throw new Error("La contraseña debe incluir un símbolo.");
    }
    return true;
  });
}

export function names(max, lastMin = 1) {
  return [name("name", "El nombre", 3, max), name("lastname", "El apellido", lastMin, max)];
}

const accountStatus = () => body("status").isString().bail().isIn(roles)
  .withMessage("Elegí un estado de cliente válido.");

export const createClientValidator = [...names(101), email(), password(72)];
export const editClientValidator = [...names(101).map(rule => rule.optional()), email().optional(), accountStatus().optional()];
export const clientStatusValidator = [accountStatus()];
export const createAdminValidator = [...names(50, 3), email(100), password(50, true)];
export const profileValidator = [
  ...names(101),
  email(),
  body("currentPassword").optional().isString().bail().isLength({ max: 72 }),
  body("newPassword").optional().isString().bail().isLength({ max: 72 }),
];

function serviceFields() {
  return [
    text("title", "El nombre del servicio").isLength({ min: 3, max: 50 })
      .withMessage("Ingresá un nombre de servicio de entre 3 y 50 caracteres."),
    text("description", "La descripción").isLength({ min: 1, max: 200 })
      .withMessage("Ingresá una descripción de hasta 200 caracteres."),
    body("price").custom((value) => (typeof value === "number" || typeof value === "string") &&
      /^\d+(?:\.\d{1,2})?$/.test(String(value)) && Number.isSafeInteger(Math.round(Number(value) * 100)))
      .withMessage("Ingresá un precio igual o mayor a cero, con hasta dos decimales.").bail().toFloat(),
    body("duration").custom((value) => (typeof value === "number" || typeof value === "string") &&
      /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) >= 15)
      .withMessage("La duración debe ser un número entero de al menos 15 minutos.").bail().toInt(),
  ];
}

const optionalImage = () => text("image", "La imagen").isLength({ max: 2048 })
  .withMessage("La referencia de la imagen es demasiado larga.").optional();
const optionalActive = () => body("active").custom((value) => typeof value === "boolean")
  .withMessage("El estado activo debe ser verdadero o falso.").optional();

export const createServiceValidator = [...serviceFields(), optionalImage(), optionalActive()];
export const editServiceValidator = [...serviceFields().map(rule => rule.optional()), optionalImage(), optionalActive()];
export const createBarberValidator = [...names(50), optionalImage()];
export const editBarberValidator = [...names(50).map(rule => rule.optional()), optionalImage(), optionalActive()];

const objectId = (chain, label) => chain.isString().withMessage("El identificador de " + label + " no es válido.").bail().isMongoId()
  .withMessage("El identificador de " + label + " no es válido.");
export const idValidator = objectId(param("id"), "la ruta");
export const appointmentValidator = [
  objectId(body("service"), "servicio"),
  objectId(body("barber"), "barbero"),
  objectId(body("client").if((_, { req }) => req.user.role === "admin"), "cliente"),
  text("date", "La fecha").matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Elegí una fecha válida."),
  text("time", "El horario").matches(/^\d{2}:\d{2}$/).withMessage("Elegí un horario válido."),
  text("notes", "Las notas").isLength({ max: 500 }).withMessage("Las notas deben tener hasta 500 caracteres.").optional(),
];
