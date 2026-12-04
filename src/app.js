import connectDB from "./config/db.js"
import mercadoPagoWebhook from "./controllers/mercadoPagoWebhook.js"
import express from "express"
import cors from "cors"
import authRoutes from "./routes/authRoutes.js"
import serviceRoutes from "./routes/serviceRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import barberRoutes from "./routes/barberRoutes.js"
import appointmentsRoutes from "./routes/appointmentsRoutes.js"
import clientRoutes from "./routes/clientRoutes.js"
import adminRoutes from "./routes/adminRoutes.js"
const app = express()

app.use(cors())

app.use(express.json())

app.post("/api/appointments/mercado-pago/webhook", mercadoPagoWebhook)
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB:", error.message);
        res.status(503).json({ message: "La base de datos no está disponible." });
    }
});

app.use("/api/auth", authRoutes)
app.use("/api/services", serviceRoutes)
app.use("/api/users", userRoutes)
app.use("/api/barbers", barberRoutes)
app.use("/api/appointments", appointmentsRoutes )
app.use("/api/clients", clientRoutes)
app.use("/api/admin", adminRoutes)

app.get("/", (req, res) => {
    res.send("Api funciona correctamente")
})


export default app;