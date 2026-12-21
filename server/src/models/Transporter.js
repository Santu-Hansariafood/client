import mongoose from "mongoose";
import bcrypt from "bcrypt";

const transporterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    mobile: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    passwordChangedAt: { type: Date },
    panNumber: { type: String, default: "" },
    aadhaarNumber: { type: String, default: "" },
    gstNumber: { type: String, default: "0" },
    address: { type: String, default: "" },
    villageOrTown: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pinCode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9]\d{5}$/, "Please enter a valid 6-digit PIN code."],
    },
    vehicles: [
      {
        number: { type: String },
        type: { type: String },
        ownerName: { type: String },
      },
    ],
    vehicleDetails: {
      number: { type: String },
      type: { type: String },
      ownerName: { type: String },
    },
    driverDetails: {
      name: { type: String },
      licenseNumber: { type: String },
      phoneNumber: { type: String },
    },
    bankDetails: {
      accountHolderName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
      bankName: { type: String },
      branchName: { type: String },
    },
    role: { type: String, default: "Transporter" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    otp: { type: String },
    otpExpires: { type: Date },
    otpVerified: { type: Boolean, default: false },
    otpVerifiedAt: { type: Date },
  },
  { timestamps: true },
);

transporterSchema.pre("save", async function () {
  if (this.mobile) {
    const match = String(this.mobile)
      .trim()
      .match(/^(?:\+91|0)?([6-9]\d{9})$/);
    if (match) {
      this.mobile = match[1];
    }
  }
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

transporterSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

transporterSchema.index({ email: 1 });
transporterSchema.index({ mobile: 1 });

export default mongoose.model("Transporter", transporterSchema);
