import jwt from "jsonwebtoken";
import User from "../models/user.js";

async function verificarToken(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) {
    return res.status(401).json({ success: false, message: "Iniciá sesión para continuar." });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ success: false, message: "Tu sesión venció o no es válida." });
  }

  if (typeof decoded?.id !== "string" || !/^[a-f0-9]{24}$/i.test(decoded.id)) {
    return res.status(401).json({ success: false, message: "Tu sesión no es válida." });
  }

  try {
    const user = await User.findById(decoded.id).select("email role status");
    if (!user || user.status === "inactive") {
      return res.status(401).json({ success: false, message: "Tu cuenta no está habilitada." });
    }

    req.user = { id: user.id, role: user.role, email: user.email };
    return next();
  } catch (error) {
    console.error("Error al verificar la cuenta:", error.message);
    return res.status(503).json({ success: false, message: "No se pudo verificar tu cuenta. Intenta de nuevo." });
  }
}

export default verificarToken;
