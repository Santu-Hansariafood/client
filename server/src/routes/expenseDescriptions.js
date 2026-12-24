import express from "express";
import ExpenseDescription from "../models/ExpenseDescription.js";
import authJwt from "../middleware/authJwt.js";
import {
  adminOnly,
  expenseApprovalAuthorityOnly,
} from "../middleware/roleMiddleware.js";

const router = express.Router();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", authJwt, async (_req, res) => {
  try {
    const descriptions = await ExpenseDescription.find().sort({ name: 1 });
    res.json(descriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", authJwt, expenseApprovalAuthorityOnly, async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    return res.status(400).json({ message: "Expense description is required" });
  }
  if (name.length > 100) {
    return res
      .status(400)
      .json({ message: "Expense description must be 100 characters or fewer" });
  }

  try {
    const existing = await ExpenseDescription.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Expense description already exists" });
    }

    const description = await ExpenseDescription.create({
      name,
      createdBy: req.user.id || req.user._id,
    });
    res.status(201).json(description);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", authJwt, adminOnly, async (req, res) => {
  try {
    const description = await ExpenseDescription.findById(req.params.id);
    if (!description) {
      return res.status(404).json({ message: "Expense description not found" });
    }
    await description.deleteOne();
    res.json({ message: "Expense description removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
