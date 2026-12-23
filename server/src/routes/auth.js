import { Router } from "express";
import { randomInt } from "node:crypto";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import User from "../models/User.js";
import Buyer from "../models/Buyer.js";
import Seller from "../models/Seller.js";
import Employee from "../models/Employee.js";
import Transporter from "../models/Transporter.js";
import authJwt from "../middleware/authJwt.js";
import { getModelByRole } from "../utils/authSession.js";
import { sendOtpMessage } from "../lib/hfConnect.js";

const router = Router();
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const getClientIp = (req) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : String(forwardedFor || "")
        .split(",")[0]
        .trim();
  return forwardedIp || req.ip || req.socket?.remoteAddress || null;
};

const getClientDevice = (req) => {
  const userAgent = String(req.headers["user-agent"] || "").toLowerCase();
  const browser = userAgent.includes("edg/")
    ? "Edge"
    : userAgent.includes("opr/")
      ? "Opera"
      : userAgent.includes("firefox/")
        ? "Firefox"
        : userAgent.includes("chrome/")
          ? "Chrome"
          : userAgent.includes("safari/")
            ? "Safari"
            : "Unknown browser";
  const device = userAgent.includes("iphone")
    ? "iPhone"
    : userAgent.includes("ipad")
      ? "iPad"
      : userAgent.includes("android")
        ? "Android device"
        : userAgent.includes("windows")
          ? "Windows"
          : userAgent.includes("mac os")
            ? "Mac"
            : userAgent.includes("linux")
              ? "Linux"
              : "Unknown device";

  return `${browser} on ${device}`;
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const secure = process.env.NODE_ENV === "production";
  const baseOptions = {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
  };

  res.cookie("accessToken", accessToken, {
    ...baseOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie("refreshToken", refreshToken, {
    ...baseOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
};

const markUserSessionState = async (Model, userId, isLoggedIn) => {
  if (!Model || !userId) return;

  await Model.findByIdAndUpdate(userId, {
    isLoggedIn,
    lastActiveAt: new Date(),
    ...(isLoggedIn ? { lastLoginAt: new Date() } : {}),
  });
};

const getEmailByRole = (user, role) => {
  switch (role) {
    case "Admin":
    case "Employee":
    case "Transporter":
      return user.email;
    case "Buyer":
      return Array.isArray(user.email) ? user.email[0] : user.email;
    case "Seller":
      return Array.isArray(user.emails) ? user.emails[0]?.value : null;
    default:
      return null;
  }
};

const renderOtpTemplate = (template, payload) => {
  const digits = String(payload.otp).padStart(6, "0").split("");
  const replacements = [
    ["{{otp}}", payload.otp],
    ["{{otpDigit1}}", digits[0]],
    ["{{otpDigit2}}", digits[1]],
    ["{{otpDigit3}}", digits[2]],
    ["{{otpDigit4}}", digits[3]],
    ["{{otpDigit5}}", digits[4]],
    ["{{otpDigit6}}", digits[5]],
    ["{{year}}", new Date().getFullYear()],
    ["{{userName}}", payload.userName],
    ["{{actionType}}", payload.actionType],
    ["{{subjectTag}}", payload.subjectTag],
    ["{{refId}}", payload.refId],
    ["{{actionDescription}}", payload.actionDescription],
    ["{{device}}", payload.device],
    ["{{requestTime}}", new Date().toLocaleString("en-IN")],
    ["{{subject}}", payload.subject],
  ];

  return replacements.reduce(
    (output, [placeholder, value]) =>
      output.split(placeholder).join(String(value).replace(/[$]/g, "$$$$")),
    template,
  );
};

const sendOtpEmail = async (email, user, otp, action, device) => {
  const templatePath = path.join(__dirname, "../templates/otp-email.html");
  const emailTemplate = await fs.readFile(templatePath, "utf8");
  const isPasswordReset = action === "Password Reset";
  const subject = `${action} OTP - Hansaria Food Private Limited`;
  const displayName =
    user.name || user.sellerName || user.buyerName || "Valued User";
  const html = renderOtpTemplate(emailTemplate, {
    otp,
    userName: displayName,
    actionType: action,
    subjectTag: isPasswordReset ? "RESET OTP" : "CHANGE OTP",
    refId: `${isPasswordReset ? "PWR" : "CHG"}-${Date.now().toString().slice(-8)}`,
    actionDescription: isPasswordReset
      ? "reset your password"
      : "change your account password",
    device,
    subject,
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject,
    html,
  });
};

const sendOtpToBothChannels = async ({
  email,
  mobile,
  user,
  otp,
  action,
  device,
}) => {
  const messageAction =
    action === "Password Reset" ? "password reset" : "password change";
  const [emailResult, mobileResult] = await Promise.allSettled([
    sendOtpEmail(email, user, otp, action, device),
    sendOtpMessage(
      mobile,
      `Your Hansaria Food ${messageAction} OTP is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
    ),
  ]);

  if (emailResult.status === "rejected") {
    console.error("OTP email delivery failed:", emailResult.reason?.message);
  }
  if (mobileResult.status === "rejected") {
    console.error(
      "HF Connect OTP delivery failed:",
      mobileResult.reason?.message,
    );
  }

  return {
    emailSent: emailResult.status === "fulfilled",
    mobileSent: mobileResult.status === "fulfilled",
  };
};

router.post("/forgot-password", async (req, res) => {
  try {
    const { mobile, role } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    const Model = getModelByRole(role);
    if (!Model) return res.status(400).json({ message: "Invalid role" });

    const query =
      role === "Seller"
        ? { "phoneNumbers.value": normalizedMobile }
        : { mobile: normalizedMobile };

    const user = await Model.findOne(query);
    if (!user) {
      return res
        .status(202)
        .json({ message: "If the account is eligible, an OTP will be sent." });
    }

    const email = getEmailByRole(user, role);
    if (!email) {
      return res
        .status(202)
        .json({ message: "If the account is eligible, an OTP will be sent." });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    user.otp = otp;
    user.otpExpires = otpExpires;
    user.otpVerified = false;
    user.otpVerifiedAt = undefined;
    await user.save();

    const delivery = await sendOtpToBothChannels({
      email,
      mobile: normalizedMobile,
      user,
      otp,
      action: "Password Reset",
      device: getClientDevice(req),
    });
    if (!delivery.emailSent && !delivery.mobileSent) {
      user.otp = undefined;
      user.otpExpires = undefined;
      user.otpVerified = false;
      user.otpVerifiedAt = undefined;
      await user.save();
      return res
        .status(502)
        .json({ message: "Failed to send OTP. Please try again later." });
    }
    if (!delivery.emailSent || !delivery.mobileSent) {
      return res.status(202).json({
        message: `OTP sent to your ${
          delivery.emailSent ? "email" : "mobile"
        } only. Delivery to your ${
          delivery.emailSent ? "mobile" : "email"
        } failed.`,
        delivery: "partial",
      });
    }
    res.status(202).json({
      message: "OTP sent to your registered email and mobile number.",
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { mobile, role, otp } = req.body;
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    const Model = getModelByRole(role);
    if (!Model) return res.status(400).json({ message: "Invalid role" });

    const query =
      role === "Seller"
        ? { "phoneNumbers.value": normalizedMobile }
        : { mobile: normalizedMobile };

    const user = await Model.findOne(query);
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    if (
      !user.otp ||
      user.otp !== otp ||
      !user.otpExpires ||
      user.otpExpires.getTime() <= Date.now()
    ) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    user.otpVerifiedAt = new Date();
    user.otpVerified = true;
    await user.save();

    res.json({ message: "OTP verified successfully" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/change-password-otp", authJwt, async (req, res) => {
  try {
    const { mobile, role } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    const Model = getModelByRole(req.user.role);
    if (!Model || req.user.role !== role) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const user = await Model.findById(req.user.sub);
    if (!user) return res.status(401).json({ message: "User not found" });

    const accountMobiles =
      role === "Seller"
        ? user.phoneNumbers.map((phone) => phone.value)
        : Array.isArray(user.mobile)
          ? user.mobile
          : [user.mobile];
    if (!accountMobiles.includes(normalizedMobile)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const email = getEmailByRole(user, role);
    if (!email) {
      return res.status(400).json({
        message: "No email address found for your account.",
      });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    user.otp = otp;
    user.otpExpires = otpExpires;
    user.otpVerified = false;
    user.otpVerifiedAt = undefined;
    await user.save();

    const delivery = await sendOtpToBothChannels({
      email,
      mobile: normalizedMobile,
      user,
      otp,
      action: "Change Password",
      device: getClientDevice(req),
    });
    if (!delivery.emailSent && !delivery.mobileSent) {
      user.otp = undefined;
      user.otpExpires = undefined;
      user.otpVerified = false;
      user.otpVerifiedAt = undefined;
      await user.save();
      return res
        .status(502)
        .json({ message: "Failed to send OTP. Please try again later." });
    }
    if (!delivery.emailSent || !delivery.mobileSent) {
      return res.status(202).json({
        message: `OTP sent to your ${
          delivery.emailSent ? "email" : "mobile"
        } only. Delivery to your ${
          delivery.emailSent ? "mobile" : "email"
        } failed.`,
        delivery: "partial",
      });
    }
    res.json({ message: "OTP sent to your registered email and mobile number." });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { mobile, role, otp, newPassword, keepSession } = req.body;
    if (
      typeof newPassword !== "string" ||
      Buffer.byteLength(newPassword, "utf8") < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and no more than 72 bytes.",
      });
    }
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    const Model = getModelByRole(role);
    if (!Model) return res.status(400).json({ message: "Invalid role" });

    const query =
      role === "Seller"
        ? { "phoneNumbers.value": normalizedMobile }
        : { mobile: normalizedMobile };

    const user = await Model.findOne(query);
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    if (
      !user.otp ||
      user.otp !== otp ||
      !user.otpExpires ||
      user.otpExpires.getTime() <= Date.now()
    ) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.otp = undefined;
    user.otpExpires = undefined;
    user.otpVerified = false;
    user.otpVerifiedAt = undefined;
    await user.save();

    if (keepSession && req.cookies?.accessToken) {
      const displayName =
        user.name || user.sellerName || user.buyerName || normalizedMobile;
      const freshAccessToken = jwt.sign(
        {
          sub: user._id.toString(),
          role,
          mobile: normalizedMobile,
          name: displayName,
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" },
      );
      const freshRefreshToken = jwt.sign(
        {
          sub: user._id.toString(),
          role,
          mobile: normalizedMobile,
          name: displayName,
        },
        process.env.JWT_SECRET,
        { expiresIn: "30d" },
      );
      setAuthCookies(res, freshAccessToken, freshRefreshToken);

      return res.json({
        message: "Password updated successfully.",
        token: freshAccessToken,
        refreshToken: freshRefreshToken,
      });
    }

    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });

    res.json({
      message:
        "Password reset successfully. All logged-in devices have been signed out.",
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/refresh-token", async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ message: "Session expired" });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    const Model = getModelByRole(decoded.role);
    if (!Model) {
      return res.status(401).json({ message: "Invalid session" });
    }

    const user = await Model.findById(decoded.sub).select(
      "_id passwordChangedAt",
    );
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (
      user.passwordChangedAt &&
      decoded.iat &&
      Math.floor(new Date(user.passwordChangedAt).getTime() / 1000) >
        decoded.iat
    ) {
      return res
        .status(401)
        .json({ message: "Session expired. Please login again." });
    }

    const newAccessToken = jwt.sign(
      {
        sub: user._id.toString(),
        role: decoded.role,
        mobile: decoded.mobile,
        name: decoded.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return res.json({
      token: newAccessToken,
      role: decoded.role,
      mobile: decoded.mobile,
      name: decoded.name,
    });
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Invalid or expired refresh token" });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const token =
      req.cookies?.accessToken ||
      req.header("authorization")?.replace(/^Bearer\s+/i, "");
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
        ignoreExpiration: true,
      });
      if (decoded?.role && decoded?.sub) {
        const Model = getModelByRole(decoded.role);
        if (Model) {
          await Model.findByIdAndUpdate(decoded.sub, {
            isLoggedIn: false,
            lastActiveAt: new Date(),
          });
        }
      }
    }

    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
    return res.json({ message: "Logged out successfully" });
  } catch (error) {
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
    return res.json({ message: "Logged out successfully" });
  }
});

router.post("/admin/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT_SECRET is not configured" });
    }
    const user = await User.findOne({
      role: "Admin",
      mobile: normalizedMobile,
    });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    let isPasswordValid = false;
    if (user.password.startsWith("$2")) {
      isPasswordValid = await user.comparePassword(password);
    } else {
      if (user.password === password) {
        isPasswordValid = true;
        user.password = password;
        await user.save();
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        role: "Admin",
        mobile: normalizedMobile,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const refreshToken = jwt.sign(
      {
        sub: user._id.toString(),
        role: "Admin",
        mobile: normalizedMobile,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    await User.findByIdAndUpdate(user._id, {
      lastActiveAt: new Date(),
      isLoggedIn: true,
      lastLoginAt: new Date(),
      $inc: { loginCount: 1 },
    });

    setAuthCookies(res, token, refreshToken);

    res.json({
      role: "Admin",
      mobile: normalizedMobile,
      name: user.name,
      user: {
        id: user._id,
        name: user.name,
        role: "Admin",
        mobile: normalizedMobile,
      },
      token,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/employees/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT_SECRET is not configured" });
    }
    const employee = await Employee.findOne({
      mobile: normalizedMobile,
    });
    if (!employee) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    if (employee.status === "Inactive") {
      return res.status(403).json({ message: "Your account is inactive." });
    }

    let isPasswordValid = false;
    if (employee.password.startsWith("$2")) {
      isPasswordValid = await employee.comparePassword(password);
    } else {
      if (employee.password === password) {
        isPasswordValid = true;
        employee.password = password;
        await employee.save();
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        sub: employee._id.toString(),
        role: "Employee",
        mobile: normalizedMobile,
        name: employee.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const refreshToken = jwt.sign(
      {
        sub: employee._id.toString(),
        role: "Employee",
        mobile: normalizedMobile,
        name: employee.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    await Employee.findByIdAndUpdate(employee._id, {
      lastActiveAt: new Date(),
      isLoggedIn: true,
      lastLoginAt: new Date(),
      $inc: { loginCount: 1 },
    });

    setAuthCookies(res, token, refreshToken);

    res.json({
      role: "Employee",
      mobile: normalizedMobile,
      name: employee.name,
      user: {
        id: employee._id,
        name: employee.name,
        role: "Employee",
        mobile: normalizedMobile,
        email: employee.email || "",
        employeeId: employee.employeeId || "",
        sex: employee.sex || "",
        status: employee.status || "Active",
        allowedPermissions: employee.allowedPermissions || [],
        expenseApprovalAuthority: employee.expenseApprovalAuthority === true,
      },
      token,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/transporters/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT_SECRET is not configured" });
    }
    const transporter = await Transporter.findOne({
      mobile: normalizedMobile,
    });
    if (!transporter) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    if (transporter.status === "Inactive") {
      return res.status(403).json({ message: "Your account is inactive." });
    }

    let isPasswordValid = false;
    if (transporter.password.startsWith("$2")) {
      isPasswordValid = await transporter.comparePassword(password);
    } else {
      if (transporter.password === password) {
        isPasswordValid = true;
        transporter.password = password;
        await transporter.save();
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        sub: transporter._id.toString(),
        role: "Transporter",
        mobile: normalizedMobile,
        name: transporter.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const refreshToken = jwt.sign(
      {
        sub: transporter._id.toString(),
        role: "Transporter",
        mobile: normalizedMobile,
        name: transporter.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    await Transporter.findByIdAndUpdate(transporter._id, {
      lastActiveAt: new Date(),
      isLoggedIn: true,
      lastLoginAt: new Date(),
      $inc: { loginCount: 1 },
    });

    setAuthCookies(res, token, refreshToken);

    res.json({
      role: "Transporter",
      mobile: normalizedMobile,
      name: transporter.name,
      user: {
        id: transporter._id,
        name: transporter.name,
        role: "Transporter",
        mobile: normalizedMobile,
        email: transporter.email || "",
        vehicleDetails: transporter.vehicleDetails || {},
        status: transporter.status || "Active",
      },
      token,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/buyers/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;
    let normalizedMobile = String(mobile || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedMobile.match(phoneRegex);
    if (phoneMatch) {
      normalizedMobile = phoneMatch[1];
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Server configuration error" });
    }

    if (!normalizedMobile || !password) {
      return res
        .status(400)
        .json({ message: "Mobile and password are required" });
    }

    const buyer = await Buyer.findOne({
      mobile: normalizedMobile,
    }).populate("companyIds", "companyName");

    if (!buyer) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    let isPasswordValid = false;
    if (buyer.password.startsWith("$2")) {
      isPasswordValid = await buyer.comparePassword(password);
    } else {
      if (buyer.password === password) {
        isPasswordValid = true;
        buyer.password = password;
        await buyer.save();
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (buyer.status === "Inactive") {
      return res
        .status(403)
        .json({ message: "Your account is inactive. Please contact support." });
    }

    const token = jwt.sign(
      {
        sub: buyer._id.toString(),
        role: "Buyer",
        mobile: normalizedMobile,
        name: buyer.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const refreshToken = jwt.sign(
      {
        sub: buyer._id.toString(),
        role: "Buyer",
        mobile: normalizedMobile,
        name: buyer.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    await Buyer.findByIdAndUpdate(buyer._id, {
      lastActiveAt: new Date(),
      lastLoginAt: new Date(),
      lastLoginIp: getClientIp(req),
      lastLoginDevice: getClientDevice(req),
      isLoggedIn: true,
      $inc: { loginCount: 1 },
    });

    setAuthCookies(res, token, refreshToken);

    res.json({
      role: "Buyer",
      mobile: normalizedMobile,
      name: buyer.name,
      user: {
        id: buyer._id,
        name: buyer.name,
        role: "Buyer",
        mobile: normalizedMobile,
        email: buyer.email || [],
        status: buyer.status || "Active",
        companyIds: (buyer.companyIds || []).map((c) => c._id || c),
        companyNames: (buyer.companyIds || []).map((c) => c.companyName || ""),
      },
      token,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/sellers/login", async (req, res) => {
  try {
    const { phone, password } = req.body;
    let normalizedPhone = String(phone || "").trim();
    const phoneRegex = /^(?:\+91|0)?([6-9]\d{9})$/;
    const phoneMatch = normalizedPhone.match(phoneRegex);
    if (phoneMatch) {
      normalizedPhone = phoneMatch[1];
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Server configuration error" });
    }

    if (!normalizedPhone || !password) {
      return res
        .status(400)
        .json({ message: "Phone and password are required" });
    }

    const seller = await Seller.findOne({
      "phoneNumbers.value": normalizedPhone,
    });

    if (!seller) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    let isPasswordValid = false;
    if (seller.password.startsWith("$2")) {
      isPasswordValid = await seller.comparePassword(password);
    } else {
      if (seller.password === password) {
        isPasswordValid = true;
        seller.password = password;
        await seller.save();
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (seller.status === "inactive") {
      return res.status(403).json({ message: "Your account is inactive." });
    }

    const token = jwt.sign(
      {
        sub: seller._id.toString(),
        role: "Seller",
        mobile: normalizedPhone,
        name: seller.sellerName,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    const refreshToken = jwt.sign(
      {
        sub: seller._id.toString(),
        role: "Seller",
        mobile: normalizedPhone,
        name: seller.sellerName,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    await Seller.findByIdAndUpdate(seller._id, {
      lastActiveAt: new Date(),
      lastLoginAt: new Date(),
      lastLoginIp: getClientIp(req),
      lastLoginDevice: getClientDevice(req),
      isLoggedIn: true,
      $inc: { loginCount: 1 },
    });

    setAuthCookies(res, token, refreshToken);

    res.json({
      role: "Seller",
      mobile: normalizedPhone,
      name: seller.sellerName,
      user: {
        id: seller._id,
        name: seller.sellerName,
        role: "Seller",
        mobile: normalizedPhone,
        emails: seller.emails || [],
        status: seller.status || "active",
      },
      token,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
