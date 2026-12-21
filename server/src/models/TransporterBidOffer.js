import mongoose from "mongoose";

const transporterBidOfferSchema = new mongoose.Schema(
  {
    transporterBid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TransporterBid",
      required: true,
    },
    transporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transporter",
      required: true,
    },
    freightPerKm: { type: Number, required: true, min: 0.01 },
    totalValue: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

transporterBidOfferSchema.index(
  { transporterBid: 1, transporter: 1 },
  { unique: true },
);

export default mongoose.model("TransporterBidOffer", transporterBidOfferSchema);
