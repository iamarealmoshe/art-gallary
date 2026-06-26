import mongoose from "mongoose";

const bidSchema = new mongoose.Schema(
  {
    bidderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    bidderName: { type: String, required: true },
    amount: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const auctionSchema = new mongoose.Schema(
  {
    artworkId: { type: mongoose.Schema.Types.ObjectId, ref: "Artwork", required: true },
    startPrice: { type: Number, required: true },
    currentPrice: { type: Number, required: true },
    increment: { type: Number, default: 50 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: { type: String, enum: ["upcoming", "live", "ended"], default: "live" },
    bids: [bidSchema],
    winnerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

export default mongoose.model("Auction", auctionSchema);
