import { checkBookingDeposits } from "./services/bookingDeposit.js";
import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config()

const PORT = process.env.PORT || 3000;

await connectDB();
const depositTimer = setInterval(() => {
  checkBookingDeposits().catch((error) => console.error("Señas pendientes:", error.message));
}, 15000);
depositTimer.unref();

app.listen(PORT)