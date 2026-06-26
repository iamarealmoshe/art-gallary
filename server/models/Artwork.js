import mongoose from "mongoose";

const artworkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    artistName: { type: String, required: true },
    artistId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    imageUrl: { type: String, required: true },
    medium: { type: String, required: true },
    year: { type: Number, required: true },
    dimensions: { type: String, required: true },
    description: { type: String, required: true },
    provenance: { type: String, default: "" }
  },
  { timestamps: true }
);

export default mongoose.model("Artwork", artworkSchema);
