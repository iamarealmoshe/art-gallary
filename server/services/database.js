import mongoose from "mongoose";

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    console.log("MONGODB_URI not set; using demo in-memory data.");
    return;
  }

  mongoose.set("strictQuery", true);
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB.");
}

export function isMongoEnabled() {
  return Boolean(process.env.MONGODB_URI && mongoose.connection.readyState === 1);
}
