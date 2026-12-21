import mongoose from "mongoose";

const transporterBidSchema = new mongoose.Schema(
  {
    sourcePin: { type: String, required: true, trim: true },
    sourceAddress: { type: String, required: true, trim: true },
    sourceSellerCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SellerCompany",
      required: true,
    },
    destinationPin: { type: String, required: true, trim: true },
    destinationAddress: { type: String, required: true, trim: true },
    destinationConsignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Consignee",
      required: true,
    },
    totalDistance: { type: Number, required: true, min: 0.1 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    createdByRole: { type: String, required: true },
  },
  { timestamps: true },
);

transporterBidSchema.index({ createdAt: -1 });
transporterBidSchema.index({ sourcePin: 1, destinationPin: 1 });

export default mongoose.model("TransporterBid", transporterBidSchema);
