import mongoose from "mongoose";

const sellerCompanyVendorCodeSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seller",
      required: true,
    },
    sellerCompany: { type: String, required: true, trim: true },
    vendorCode: { type: String, required: true, uppercase: true, trim: true },
  },
  { timestamps: true },
);

sellerCompanyVendorCodeSchema.index(
  { group: 1, buyer: 1, seller: 1, sellerCompany: 1 },
  { unique: true },
);
sellerCompanyVendorCodeSchema.index({ vendorCode: 1 }, { unique: true });

export default mongoose.model(
  "SellerCompanyVendorCode",
  sellerCompanyVendorCodeSchema,
);
