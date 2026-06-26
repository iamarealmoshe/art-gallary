import express from "express";
import PDFDocument from "pdfkit";
import { requireAuth } from "../config/passport.js";
import { getAuction, listAuctions, placeBid } from "../services/dataStore.js";

const router = express.Router();

router.get("/", async (_request, response) => {
  response.json(await listAuctions());
});

router.get("/:id", async (request, response) => {
  const auction = await getAuction(request.params.id);
  if (!auction) return response.status(404).json({ message: "Auction not found." });
  response.json(auction);
});

router.post("/:id/bids", requireAuth, async (request, response) => {
  try {
    const auction = await placeBid(request.params.id, request.user, request.body.amount);
    response.status(201).json(auction);
  } catch (error) {
    response.status(400).json({ message: error.message });
  }
});

router.get("/:id/certificate", requireAuth, async (request, response) => {
  const auction = await getAuction(request.params.id);
  if (!auction) return response.status(404).json({ message: "Auction not found." });
  if (auction.status !== "ended") {
    return response.status(400).json({ message: "Certificates are available after an auction ends." });
  }

  const topBid = [...auction.bids].sort((a, b) => b.amount - a.amount)[0];
  if (!topBid || topBid.bidderId !== request.user.id) {
    return response.status(403).json({ message: "Only the winning bidder can download this certificate." });
  }

  response.setHeader("Content-Type", "application/pdf");
  response.setHeader("Content-Disposition", `attachment; filename="${auction.artwork.title}-certificate.pdf"`);

  const doc = new PDFDocument({ size: "A4", margin: 64 });
  doc.pipe(response);
  doc.fontSize(11).fillColor("#7a6a58").text("ATELIER AUCTION HOUSE", { align: "center" });
  doc.moveDown(2);
  doc.fontSize(26).fillColor("#1f2933").text("Certificate of Authenticity", { align: "center" });
  doc.moveDown(2);
  doc.fontSize(15).fillColor("#111827").text(`Artwork: ${auction.artwork.title}`);
  doc.moveDown(0.7);
  doc.text(`Artist: ${auction.artwork.artistName}`);
  doc.text(`Medium: ${auction.artwork.medium}`);
  doc.text(`Year: ${auction.artwork.year}`);
  doc.text(`Dimensions: ${auction.artwork.dimensions}`);
  doc.moveDown(1);
  doc.text(`Winning bidder: ${topBid.bidderName}`);
  doc.text(`Final hammer price: $${topBid.amount.toLocaleString()}`);
  doc.text(`Auction ID: ${auction.id}`);
  doc.moveDown(1);
  doc.fillColor("#374151").text(auction.artwork.provenance || "Sold directly through Atelier Auction House.");
  doc.moveDown(3);
  doc.fillColor("#111827").text("Authorized digital certificate", { align: "right" });
  doc.text(new Date().toLocaleDateString(), { align: "right" });
  doc.end();
});

export default router;
