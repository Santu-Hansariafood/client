import { Router } from "express";
import mongoose from "mongoose";
import Consignee from "../models/Consignee.js";
import SellerCompany from "../models/SellerCompany.js";
import Transporter from "../models/Transporter.js";
import TransporterBid from "../models/TransporterBid.js";
import TransporterBidOffer from "../models/TransporterBidOffer.js";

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

const requireTransporter = (req, res, next) => {
  if (req.user?.role === "Transporter") return next();
  return res.status(403).json({ message: "Transporter access required." });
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

router.get("/my", requireTransporter, async (req, res) => {
  try {
    const transporterId = req.user.sub;
    const bids = await TransporterBid.find({
      $or: [
        { status: "open", invitedTransporters: transporterId },
        { status: "accepted", acceptedBy: transporterId },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();
    const offers = await TransporterBidOffer.find({
      transporterBid: { $in: bids.map((bid) => bid._id) },
      transporter: transporterId,
    }).lean();
    const offersByBid = new Map(
      offers.map((offer) => [String(offer.transporterBid), offer]),
    );
    const bidsWithOffers = bids.map((bid) => ({
      ...bid,
      myOffer: offersByBid.get(String(bid._id)) || null,
    }));

    res.json({
      open: bidsWithOffers.filter((bid) => bid.status === "open"),
      accepted: bidsWithOffers.filter((bid) => bid.status === "accepted"),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id/respond", requireTransporter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid transporter bid ID." });
  }

  try {
    const transporterId = req.user.sub;
    const bid = await TransporterBid.findOne({
      _id: req.params.id,
      status: "open",
      invitedTransporters: transporterId,
    }).lean();
    if (!bid) {
      const existingBid = await TransporterBid.findById(req.params.id)
        .select("invitedTransporters status")
        .lean();
      if (!existingBid) {
        return res.status(404).json({ message: "Transporter bid not found." });
      }
      if (
        !(existingBid.invitedTransporters || []).some(
          (id) => String(id) === String(transporterId),
        )
      ) {
        return res.status(403).json({
          message: "This transporter bid was not offered to your account.",
        });
      }
      return res.status(409).json({
        message: "This transporter bid is no longer open for offers.",
      });
    }

    const offer = await TransporterBidOffer.findOne({
      transporterBid: bid._id,
      transporter: transporterId,
    }).lean();
    res.json({ bid, offer });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/:id/offers", requireTransporter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid transporter bid ID." });
  }

  const freightPerKm = Number(req.body.freightPerKm);
  if (!Number.isFinite(freightPerKm) || freightPerKm <= 0) {
    return res.status(400).json({ message: "Enter a freight rate greater than zero." });
  }

  try {
    const transporterId = req.user.sub;
    const bid = await TransporterBid.findOne({
      _id: req.params.id,
      status: "open",
      invitedTransporters: transporterId,
    })
      .select("totalDistance")
      .lean();

    if (!bid) {
      const existingBid = await TransporterBid.findById(req.params.id)
        .select("invitedTransporters status")
        .lean();
      if (!existingBid) {
        return res.status(404).json({ message: "Transporter bid not found." });
      }
      if (
        !(existingBid.invitedTransporters || []).some(
          (id) => String(id) === String(transporterId),
        )
      ) {
        return res.status(403).json({
          message: "This transporter bid was not offered to your account.",
        });
      }
      return res.status(409).json({
        message: "This transporter bid is no longer open for offers.",
      });
    }

    const offer = await TransporterBidOffer.findOneAndUpdate(
      { transporterBid: bid._id, transporter: transporterId },
      {
        $set: {
          freightPerKm,
          totalValue: Math.round(bid.totalDistance * freightPerKm * 100) / 100,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();

    res.status(201).json(offer);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post(
  "/:id/award/:transporterId",
  requirePermission("/transporter-bids/list"),
  async (req, res) => {
    const { id, transporterId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(transporterId)
    ) {
      return res.status(400).json({ message: "Invalid transporter bid or transporter ID." });
    }

    try {
      const offer = await TransporterBidOffer.findOne({
        transporterBid: id,
        transporter: transporterId,
      }).lean();
      if (!offer) {
        return res.status(404).json({
          message: "No offer from this transporter exists for the selected bid.",
        });
      }

      const bid = await TransporterBid.findOneAndUpdate(
        { _id: id, status: "open", invitedTransporters: transporterId },
        {
          $set: {
            status: "accepted",
            acceptedBy: transporterId,
            acceptedAt: new Date(),
          },
        },
        { new: true, runValidators: true },
      ).lean();
      if (!bid) {
        return res.status(409).json({
          message: "This bid has already been awarded or is no longer open.",
        });
      }

      res.json({ bid, offer });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
);

router.get("/", requirePermission("/transporter-bids/list"), async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const status = String(req.query.status || "all");
    const query =
      status === "all" ? {} : ["open", "accepted"].includes(status) ? { status } : null;
    if (!query) {
      return res.status(400).json({ message: "Invalid transporter bid status." });
    }

    const [pageBids, total] = await Promise.all([
      TransporterBid.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("invitedTransporters", "name mobile")
        .populate("acceptedBy", "name mobile")
        .lean(),
      TransporterBid.countDocuments(query),
    ]);
    const offers = await TransporterBidOffer.find({
      transporterBid: { $in: pageBids.map((bid) => bid._id) },
    })
      .populate("transporter", "name mobile")
      .sort({ totalValue: 1 })
      .lean();
    const offersByBid = new Map();
    for (const offer of offers) {
      const key = String(offer.transporterBid);
      const list = offersByBid.get(key) || [];
      list.push(offer);
      offersByBid.set(key, list);
    }
    const data = pageBids.map((bid) => ({
      ...bid,
      offers: offersByBid.get(String(bid._id)) || [],
    }));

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
      const freightPerKm = Number(req.body.freightPerKm);
      const sourceId = req.body.sourceSellerCompany;
      const destinationId = req.body.destinationConsignee;
      const requestedTransporterIds = Array.isArray(req.body.transporterIds)
        ? [...new Set(req.body.transporterIds.map(String))]
        : [];

      if (!/^[1-9]\d{5}$/.test(sourcePin) || !/^[1-9]\d{5}$/.test(destinationPin)) {
        return res.status(400).json({ message: "Source and destination PINs must be valid 6-digit codes." });
      }
      if (!Number.isFinite(totalDistance) || totalDistance <= 0) {
        return res.status(400).json({ message: "Enter a distance greater than zero." });
      }
      if (!Number.isFinite(freightPerKm) || freightPerKm <= 0) {
        return res.status(400).json({ message: "Enter a freight rate greater than zero." });
      }
      if (
        requestedTransporterIds.length === 0 ||
        requestedTransporterIds.some((id) => !mongoose.Types.ObjectId.isValid(id))
      ) {
        return res.status(400).json({ message: "Select at least one transporter." });
      }
      if (
        !mongoose.Types.ObjectId.isValid(sourceId) ||
        !mongoose.Types.ObjectId.isValid(destinationId)
      ) {
        return res.status(400).json({ message: "Select a registered source and destination address." });
      }

      const [source, destination, transporters] = await Promise.all([
        SellerCompany.findOne({ _id: sourceId, pinNo: sourcePin })
          .select("address district state pinNo")
          .lean(),
        Consignee.findOne({ _id: destinationId, pin: destinationPin })
          .select("location district state pin")
          .lean(),
        Transporter.find({
          _id: { $in: requestedTransporterIds },
          status: "Active",
        })
          .select("_id")
          .lean(),
      ]);

      if (!source || !destination) {
        return res.status(400).json({
          message: "The selected address does not match its PIN. Look up both addresses again.",
        });
      }
      if (transporters.length !== requestedTransporterIds.length) {
        return res.status(400).json({
          message: "Every selected transporter must have an active account.",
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
        freightPerKm,
        totalValue: Math.round(totalDistance * freightPerKm * 100) / 100,
        invitedTransporters: requestedTransporterIds,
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
