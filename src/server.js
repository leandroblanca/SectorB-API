import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { checkBookingDeposits } from "./services/bookingDeposit.js";

if (!process.env.VERCEL) {
  await connectDB();
  const depositTimer = setInterval(() => {
    checkBookingDeposits().catch((error) => console.error("Señas pendientes:", error.message));
  }, 15000);
  depositTimer.unref();
  app.listen(process.env.PORT || 3000);
}

export default app;
