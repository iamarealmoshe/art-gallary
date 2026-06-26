import "dotenv/config";
import cors from "cors";
import express from "express";
import http from "http";
import passport from "passport";
import { Server } from "socket.io";
import { configurePassport } from "./config/passport.js";
import { connectDatabase } from "./services/database.js";
import { setSocketServer } from "./services/realtime.js";
import authRoutes from "./routes/auth.js";
import artworkRoutes from "./routes/artworks.js";
import auctionRoutes from "./routes/auctions.js";

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;
const clientOrigins = (process.env.CLIENT_ORIGIN || "http://127.0.0.1:5173,http://127.0.0.1:5174")
  .split(",")
  .map((origin) => origin.trim());

const io = new Server(server, {
  cors: {
    origin: clientOrigins,
    methods: ["GET", "POST"]
  }
});

app.use(cors({ origin: clientOrigins }));
app.use(express.json());
configurePassport();
app.use(passport.initialize());

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, mode: process.env.MONGODB_URI ? "mongodb" : "demo-memory" });
});

app.use("/api/auth", authRoutes);
app.use("/api/artworks", artworkRoutes);
app.use("/api/auctions", auctionRoutes);

io.on("connection", (socket) => {
  socket.on("joinAuction", (auctionId) => {
    socket.join(`auction:${auctionId}`);
  });
});

setSocketServer(io);

await connectDatabase();

server.listen(port, () => {
  console.log(`Auction server running on http://127.0.0.1:${port}`);
});
