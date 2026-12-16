import { Router } from "express";
import Company from "../models/Company.js";
import Seller from "../models/Seller.js";
import SellerCompanyVendorCode from "../models/SellerCompanyVendorCode.js";
import { invalidate } from "../middleware/cache.js";

const router = Router();

const normalizeVendorCode = (value) => String(value || "").trim().toUpperCase();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isDuplicateKeyError = (error) => error?.code === 11000;

const findDuplicateVendorCode = (vendorCode, excludeId) =>
  SellerCompanyVendorCode.findOne({
    vendorCode: {
      $regex: `^${escapeRegex(vendorCode)}$`,
      $options: "i",
    },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });

const resolveRelations = async ({ group, buyer, seller, sellerCompany }) => {
  const buyerExistsInGroup = await Company.exists({ _id: buyer, groupId: group });
  if (!buyerExistsInGroup) {
    return { error: "Buyer company must belong to the selected group" };
  }

  const sellerProfile = await Seller.findById(seller).select("companies").lean();
  const normalizedCompany = String(sellerCompany || "").trim().toLowerCase();
  const resolvedSellerCompany = sellerProfile?.companies?.find(
    (company) => String(company).trim().toLowerCase() === normalizedCompany,
  );
  if (!resolvedSellerCompany) {
    return { error: "Seller company must belong to the selected seller" };
  }

  return { sellerCompany: resolvedSellerCompany };
};

router.post("/", async (req, res) => {
  try {
    const { group, buyer, seller } = req.body;
    const sellerCompanyInput = String(req.body.sellerCompany || "").trim();
    const vendorCode = normalizeVendorCode(req.body.vendorCode);

    if (!group || !buyer || !seller || !sellerCompanyInput || !vendorCode) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const relations = await resolveRelations({
      group,
      buyer,
      seller,
      sellerCompany: sellerCompanyInput,
    });
    if (relations.error) {
      return res.status(400).json({ message: relations.error });
    }

    if (await findDuplicateVendorCode(vendorCode)) {
      return res.status(409).json({ message: "Vendor code must be unique" });
    }

    const combination = {
      group,
      buyer,
      seller,
      sellerCompany: relations.sellerCompany,
    };
    if (await SellerCompanyVendorCode.findOne(combination)) {
      return res.status(409).json({
        message: "Vendor code already exists for this combination",
      });
    }

    const vendorCodeRecord = await SellerCompanyVendorCode.create({
      ...combination,
      vendorCode,
    });
    invalidate("/api/vendor-company-codes");
    res.status(201).json(vendorCodeRecord);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: "Vendor code or combination already exists" });
    }
    res.status(500).json({ message: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
    const search = String(req.query.search || "").trim();
    const query = {};

    if (search) {
      query.vendorCode = {
        $regex: escapeRegex(search),
        $options: "i",
      };
    }
    if (req.query.group) query.group = req.query.group;
    if (req.query.buyer) query.buyer = req.query.buyer;
    if (req.query.seller) query.seller = req.query.seller;
    if (req.query.sellerCompany) {
      query.sellerCompany = {
        $regex: `^${escapeRegex(String(req.query.sellerCompany).trim())}$`,
        $options: "i",
      };
    }

    const [items, total] = await Promise.all([
      SellerCompanyVendorCode.find(query)
        .populate("group", "groupName")
        .populate("buyer", "companyName")
        .populate("seller", "sellerName companies")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      SellerCompanyVendorCode.countDocuments(query),
    ]);

    res.json({
      data: items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const vendorCode = await SellerCompanyVendorCode.findById(req.params.id)
      .populate("group", "groupName")
      .populate("buyer", "companyName")
      .populate("seller", "sellerName companies")
      .lean();

    if (!vendorCode) {
      return res.status(404).json({ message: "Vendor code not found" });
    }

    res.json(vendorCode);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { group, buyer, seller } = req.body;
    const sellerCompanyInput = String(req.body.sellerCompany || "").trim();
    const vendorCode = normalizeVendorCode(req.body.vendorCode);

    if (!group || !buyer || !seller || !sellerCompanyInput || !vendorCode) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const relations = await resolveRelations({
      group,
      buyer,
      seller,
      sellerCompany: sellerCompanyInput,
    });
    if (relations.error) {
      return res.status(400).json({ message: relations.error });
    }

    if (await findDuplicateVendorCode(vendorCode, req.params.id)) {
      return res.status(409).json({ message: "Vendor code must be unique" });
    }

    const combination = {
      group,
      buyer,
      seller,
      sellerCompany: relations.sellerCompany,
      _id: { $ne: req.params.id },
    };
    if (await SellerCompanyVendorCode.findOne(combination)) {
      return res.status(409).json({
        message: "Vendor code already exists for this combination",
      });
    }

    const updatedVendorCode = await SellerCompanyVendorCode.findByIdAndUpdate(
      req.params.id,
      {
        group,
        buyer,
        seller,
        sellerCompany: relations.sellerCompany,
        vendorCode,
      },
      { new: true, runValidators: true },
    );

    if (!updatedVendorCode) {
      return res.status(404).json({ message: "Vendor code not found" });
    }

    invalidate("/api/vendor-company-codes");
    res.json(updatedVendorCode);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: "Vendor code or combination already exists" });
    }
    res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deletedVendorCode = await SellerCompanyVendorCode.findByIdAndDelete(
      req.params.id,
    );

    if (!deletedVendorCode) {
      return res.status(404).json({ message: "Vendor code not found" });
    }

    invalidate("/api/vendor-company-codes");
    res.json({ message: "Vendor code deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
