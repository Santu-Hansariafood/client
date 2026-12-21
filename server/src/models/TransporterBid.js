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
    freightPerKm: { type: Number, required: true, min: 0.01 },
    totalValue: { type: Number, required: true, min: 0 },
    invitedTransporters: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Transporter" },
    ],
    status: {
      type: String,
      enum: ["open", "accepted"],
      default: "open",
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transporter",
      default: null,
    },
    acceptedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    createdByRole: { type: String, required: true },
  },
  { timestamps: true },
);

transporterBidSchema.index({ createdAt: -1 });
transporterBidSchema.index({ sourcePin: 1, destinationPin: 1 });

export default mongoose.model("TransporterBid", transporterBidSchema);
