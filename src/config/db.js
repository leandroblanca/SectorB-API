import mongoose from "mongoose";

let connecting;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose.connect(process.env.MONGODB_URI)
    .finally(() => { connecting = undefined; });
  await connecting;
}

export default connectDB;
