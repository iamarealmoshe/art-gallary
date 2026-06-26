import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { isMongoEnabled } from "./database.js";
import { publishAuctionUpdate } from "./realtime.js";
import User from "../models/User.js";
import Artwork from "../models/Artwork.js";
import Auction from "../models/Auction.js";

const now = Date.now();
const users = [
  {
    id: "u-artist",
    name: "Mira Vale",
    email: "artist@example.com",
    passwordHash: bcrypt.hashSync("password123", 10),
    role: "artist"
  },
  {
    id: "u-buyer",
    name: "Noah Stone",
    email: "buyer@example.com",
    passwordHash: bcrypt.hashSync("password123", 10),
    role: "buyer"
  }
];

const artworks = [
  {
    id: "art-1",
    title: "After the Monsoon",
    artistName: "Mira Vale",
    artistId: "u-artist",
    imageUrl: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80",
    medium: "Acrylic and mineral pigment on canvas",
    year: 2025,
    dimensions: "36 x 48 in",
    description: "A luminous abstract landscape inspired by wet streets, evening light, and the hush after rain.",
    provenance: "Direct from the artist's studio"
  },
  {
    id: "art-2",
    title: "Blue Room Study",
    artistName: "Jon Bell",
    artistId: "u-artist",
    imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=1200&q=80",
    medium: "Oil on linen",
    year: 2024,
    dimensions: "30 x 40 in",
    description: "A quiet interior study balancing architectural planes with saturated color fields.",
    provenance: "Artist proof, signed verso"
  },
  {
    id: "art-3",
    title: "Signal Garden",
    artistName: "Leah Ono",
    artistId: "u-artist",
    imageUrl: "https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=1200&q=80",
    medium: "Mixed media on panel",
    year: 2026,
    dimensions: "24 x 32 in",
    description: "Layered botanical marks and digital-age patterns collide in a compact panel work.",
    provenance: "First exhibited at North Pier Open Studios"
  }
];

const auctions = [
  {
    id: "auc-1",
    artworkId: "art-1",
    startPrice: 1200,
    currentPrice: 1600,
    increment: 100,
    startsAt: new Date(now - 1000 * 60 * 20).toISOString(),
    endsAt: new Date(now + 1000 * 60 * 45).toISOString(),
    status: "live",
    bids: [
      { id: "bid-1", bidderId: "u-buyer", bidderName: "Noah Stone", amount: 1350, createdAt: new Date(now - 1000 * 60 * 12).toISOString() },
      { id: "bid-2", bidderId: "u-collector", bidderName: "Ava Chen", amount: 1600, createdAt: new Date(now - 1000 * 60 * 5).toISOString() }
    ]
  },
  {
    id: "auc-2",
    artworkId: "art-2",
    startPrice: 900,
    currentPrice: 900,
    increment: 75,
    startsAt: new Date(now + 1000 * 60 * 30).toISOString(),
    endsAt: new Date(now + 1000 * 60 * 120).toISOString(),
    status: "upcoming",
    bids: []
  },
  {
    id: "auc-3",
    artworkId: "art-3",
    startPrice: 700,
    currentPrice: 950,
    increment: 50,
    startsAt: new Date(now - 1000 * 60 * 90).toISOString(),
    endsAt: new Date(now - 1000 * 60 * 10).toISOString(),
    status: "ended",
    winnerId: "u-buyer",
    bids: [
      { id: "bid-3", bidderId: "u-buyer", bidderName: "Noah Stone", amount: 950, createdAt: new Date(now - 1000 * 60 * 20).toISOString() }
    ]
  }
];

function signToken(user) {
  return jwt.sign(
    { id: user.id || user._id.toString(), role: user.role },
    process.env.JWT_SECRET || "dev-secret-change-me",
    { expiresIn: "7d" }
  );
}

function normalizeUser(user) {
  if (!user) return null;
  const plain = user.toObject ? user.toObject() : user;
  return {
    id: plain.id || plain._id.toString(),
    name: plain.name,
    email: plain.email,
    role: plain.role
  };
}

function normalizeArtwork(artwork) {
  if (!artwork) return null;
  const plain = artwork.toObject ? artwork.toObject() : artwork;
  return {
    ...plain,
    id: plain.id || plain._id.toString()
  };
}

function normalizeAuction(auction, artwork) {
  if (!auction) return null;
  const plain = auction.toObject ? auction.toObject() : auction;
  const normalizedArtwork = normalizeArtwork(artwork || plain.artworkId);
  return {
    ...plain,
    id: plain.id || plain._id.toString(),
    artworkId: normalizedArtwork?.id || plain.artworkId,
    artwork: normalizedArtwork,
    bids: [...(plain.bids || [])]
      .map((bid) => ({
        id: bid.id || bid._id?.toString(),
        bidderId: bid.bidderId?.toString?.() || bid.bidderId,
        bidderName: bid.bidderName,
        amount: bid.amount,
        createdAt: bid.createdAt
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  };
}

function applyStatus(auction) {
  const currentTime = Date.now();
  const startsAt = new Date(auction.startsAt).getTime();
  const endsAt = new Date(auction.endsAt).getTime();

  if (currentTime < startsAt) return "upcoming";
  if (currentTime > endsAt) return "ended";
  return "live";
}

export async function registerUser({ name, email, password, role }) {
  const normalizedEmail = email.toLowerCase();

  if (isMongoEnabled()) {
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) throw new Error("An account with this email already exists.");
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 10),
      role: role || "buyer"
    });
    return { user: normalizeUser(user), token: signToken(user) };
  }

  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const user = {
    id: `u-${Date.now()}`,
    name,
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 10),
    role: role || "buyer"
  };
  users.push(user);
  return { user: normalizeUser(user), token: signToken(user) };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase();
  const user = isMongoEnabled()
    ? await User.findOne({ email: normalizedEmail })
    : users.find((item) => item.email === normalizedEmail);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new Error("Invalid email or password.");
  }

  return { user: normalizeUser(user), token: signToken(user) };
}

export async function findUserById(id) {
  if (isMongoEnabled()) {
    return User.findById(id);
  }
  return users.find((user) => user.id === id);
}

export async function listArtworks() {
  if (isMongoEnabled()) {
    const records = await Artwork.find().sort({ createdAt: -1 });
    return records.map(normalizeArtwork);
  }
  return artworks;
}

export async function createArtwork(payload, user) {
  if (isMongoEnabled()) {
    const artwork = await Artwork.create({
      ...payload,
      artistId: user.id,
      artistName: payload.artistName || user.name
    });
    return normalizeArtwork(artwork);
  }

  const artwork = {
    id: `art-${Date.now()}`,
    ...payload,
    artistId: user.id,
    artistName: payload.artistName || user.name
  };
  artworks.unshift(artwork);
  return artwork;
}

export async function listAuctions() {
  if (isMongoEnabled()) {
    const records = await Auction.find().populate("artworkId").sort({ endsAt: 1 });
    return records.map((auction) => normalizeAuction(auction));
  }

  return auctions.map((auction) => {
    auction.status = applyStatus(auction);
    return normalizeAuction(auction, artworks.find((artwork) => artwork.id === auction.artworkId));
  });
}

export async function getAuction(id) {
  if (isMongoEnabled()) {
    const auction = await Auction.findById(id).populate("artworkId");
    return normalizeAuction(auction);
  }

  const auction = auctions.find((item) => item.id === id);
  if (!auction) return null;
  auction.status = applyStatus(auction);
  return normalizeAuction(auction, artworks.find((artwork) => artwork.id === auction.artworkId));
}

export async function placeBid(auctionId, user, amount) {
  const bidAmount = Number(amount);
  if (!Number.isFinite(bidAmount)) throw new Error("Enter a valid bid amount.");

  if (isMongoEnabled()) {
    const auction = await Auction.findById(auctionId).populate("artworkId");
    if (!auction) throw new Error("Auction not found.");
    const status = applyStatus(auction);
    if (status !== "live") throw new Error("Bidding is only open for live auctions.");
    const minimumBid = auction.currentPrice + auction.increment;
    if (bidAmount < minimumBid) throw new Error(`Minimum bid is $${minimumBid}.`);

    auction.currentPrice = bidAmount;
    auction.bids.push({ bidderId: user.id, bidderName: user.name, amount: bidAmount });
    await auction.save();

    const updated = await Auction.findById(auctionId).populate("artworkId");
    const normalized = normalizeAuction(updated);
    publishAuctionUpdate(normalized);
    return normalized;
  }

  const auction = auctions.find((item) => item.id === auctionId);
  if (!auction) throw new Error("Auction not found.");
  auction.status = applyStatus(auction);
  if (auction.status !== "live") throw new Error("Bidding is only open for live auctions.");
  const minimumBid = auction.currentPrice + auction.increment;
  if (bidAmount < minimumBid) throw new Error(`Minimum bid is $${minimumBid}.`);

  auction.currentPrice = bidAmount;
  auction.bids.push({
    id: `bid-${Date.now()}`,
    bidderId: user.id,
    bidderName: user.name,
    amount: bidAmount,
    createdAt: new Date().toISOString()
  });

  const normalized = normalizeAuction(auction, artworks.find((artwork) => artwork.id === auction.artworkId));
  publishAuctionUpdate(normalized);
  return normalized;
}
