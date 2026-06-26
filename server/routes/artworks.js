import express from "express";
import { requireAuth } from "../config/passport.js";
import { createArtwork, listArtworks } from "../services/dataStore.js";

const router = express.Router();

router.get("/", async (_request, response) => {
  response.json(await listArtworks());
});

router.post("/", requireAuth, async (request, response) => {
  try {
    if (!["artist", "admin"].includes(request.user.role)) {
      return response.status(403).json({ message: "Only artists can create artworks." });
    }

    const artwork = await createArtwork(request.body, request.user);
    response.status(201).json(artwork);
  } catch (error) {
    response.status(400).json({ message: error.message });
  }
});

export default router;
