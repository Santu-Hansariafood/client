import { Router } from "express";
import mongoose from "mongoose";
import Consignee from "../models/Consignee.js";
import SellerCompany from "../models/SellerCompany.js";
import TransporterBid from "../models/TransporterBid.js";

const router = Router();

const hasPermission = (req, permission) =>
  req.user?.role === "Admin" ||
  (req.user?.role === "Employee" &&
    (req.authUser?.allowedPermissions || []).some((item) => {
      if (typeof item !== "string") return false;
      return (item.startsWith("/") ? item : `/${item}`) === permission;
    }));

const requirePermission = (permission) => (req, res, next) => {
  if (hasPermission(req, permission)) return next();
  return res.status(403).json({ message: "Transporter bid permission required." });
};

const formatAddress = (parts) =>
  parts
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");

router.get(
  "/locations/:kind/:pin",
  requirePermission("/transporter-bids/create"),
  async (req, res) => {
    const { kind } = req.params;
    const pin = String(req.params.pin || "").trim();

    if (!/^[1-9]\d{5}$/.test(pin)) {
      return res.status(400).json({ message: "Enter a valid 6-digit PIN code." });
    }

    try {
      let addresses;
      if (kind === "source") {
        const companies = await SellerCompany.find({ pinNo: pin })
          .select("companyName address district state pinNo")
          .sort({ companyName: 1 })
          .lean();
        addresses = companies.map((company) => ({
          id: company._id,
          label: company.companyName,
          address: formatAddress([
            company.address,
            company.district,
            company.state,
            company.pinNo,
          ]),
        }));
      } else if (kind === "destination") {
        const consignees = await Consignee.find({ pin })
          .select("name location district state pin")
          .sort({ name: 1 })
          .lean();
        addresses = consignees.map((consignee) => ({
          id: consignee._id,
          label: consignee.name,
          address: formatAddress([
            consignee.location,
            consignee.district,
            consignee.state,
            consignee.pin,
          ]),
        }));
      } else {
        return res.status(400).json({ message: "Unknown location type." });
      }

      if (addresses.length === 0) {
        return res.status(404).json({
          message: `No ${kind === "source" ? "seller company" : "consignee"} is registered with this PIN.`,
        });
      }

      res.json({ pin, addresses });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
);

router.get("/", requirePermission("/transporter-bids/list"), async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const [data, total] = await Promise.all([
      TransporterBid.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      TransporterBid.countDocuments(),
    ]);

    res.json({
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post(
  "/",
  requirePermission("/transporter-bids/create"),
  async (req, res) => {
    try {
      const sourcePin = String(req.body.sourcePin || "").trim();
      const destinationPin = String(req.body.destinationPin || "").trim();
      const totalDistance = Number(req.body.totalDistance);
      const sourceId = req.body.sourceSellerCompany;
      const destinationId = req.body.destinationConsignee;

      if (!/^[1-9]\d{5}$/.test(sourcePin) || !/^[1-9]\d{5}$/.test(destinationPin)) {
        return res.status(400).json({ message: "Source and destination PINs must be valid 6-digit codes." });
      }
      if (!Number.isFinite(totalDistance) || totalDistance <= 0) {
        return res.status(400).json({ message: "Enter a distance greater than zero." });
      }
      if (
        !mongoose.Types.ObjectId.isValid(sourceId) ||
        !mongoose.Types.ObjectId.isValid(destinationId)
      ) {
        return res.status(400).json({ message: "Select a registered source and destination address." });
      }

      const [source, destination] = await Promise.all([
        SellerCompany.findOne({ _id: sourceId, pinNo: sourcePin })
          .select("address district state pinNo")
          .lean(),
        Consignee.findOne({ _id: destinationId, pin: destinationPin })
          .select("location district state pin")
          .lean(),
      ]);

      if (!source || !destination) {
        return res.status(400).json({
          message: "The selected address does not match its PIN. Look up both addresses again.",
        });
      }

      const bid = await TransporterBid.create({
        sourcePin,
        sourceAddress: formatAddress([
          source.address,
          source.district,
          source.state,
          source.pinNo,
        ]),
        sourceSellerCompany: source._id,
        destinationPin,
        destinationAddress: formatAddress([
          destination.location,
          destination.district,
          destination.state,
          destination.pin,
        ]),
        destinationConsignee: destination._id,
        totalDistance,
        createdBy: req.authUser._id,
        createdByRole: req.user.role,
      });

      res.status(201).json(bid);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
);

export default router;
