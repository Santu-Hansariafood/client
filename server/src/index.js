import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../../.env");
dotenv.config({ path: envPath });

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import connect from "./lib/db.js";
import cluster from "node:cluster";
import os from "node:os";
import authRoutes from "./routes/auth.js";
import apiKey from "./middleware/apiKey.js";
import authJwt from "./middleware/authJwt.js";
import { cache } from "./middleware/cache.js";
import sellerRoutes from "./routes/sellers.js";
import buyerRoutes from "./routes/buyers.js";
import commodityRoutes from "./routes/commodities.js";
import companyRoutes from "./routes/companies.js";
import bidLocationRoutes from "./routes/bidLocations.js";
import bidRoutes from "./routes/bids.js";
import sellerCompanyRoutes from "./routes/sellerCompanies.js";
import participateRoutes from "./routes/participateBids.js";
import confirmBidRoutes from "./routes/confirmBids.js";
import agentRoutes from "./routes/agents.js";
import selfOrderRoutes from "./routes/selfOrders.js";
import saudaNoRoutes from "./routes/saudaNo.js";
import qualityParameterRoutes from "./routes/qualityParameters.js";
import groupRoutes from "./routes/groups.js";
import consigneeRoutes from "./routes/consignees.js";
import emailRoutes from "./routes/email.js";
import employeeRoutes from "./routes/employees.js";
import transporterRoutes from "./routes/transporters.js";
import transporterBidRoutes from "./routes/transporterBids.js";
import notificationRoutes from "./routes/notifications.js";
import loadingEntryRoutes from "./routes/loadingEntries.js";
import saudaReportRoutes from "./routes/saudaReports.js";
import auditReportRoutes from "./routes/auditReports.js";
import paymentRoutes from "./routes/payments.js";
import paymentReceivedRoutes from "./routes/paymentReceived.js";
import vendorCodeRoutes from "./routes/vendorCodes.js";
import sellerCompanyVendorCodeRoutes from "./routes/sellerCompanyVendorCodes.js";
import expenseCategoryRoutes from "./routes/expenseCategories.js";
import expenseDescriptionRoutes from "./routes/expenseDescriptions.js";
import expenseRequestRoutes from "./routes/expenseRequests.js";
import uploadRoutes from "./routes/uploads.js";
import dashboardRoutes from "./routes/dashboard.js";
import blogRoutes from "./routes/blogs.js";
import employeeWorkRoutes from "./routes/employeeWorks.js";
import financerRoutes from "./routes/financers.js";
import { startNotificationCleanup } from "./lib/scheduler.js";
import http from "http";
import { initSocket } from "./lib/socket.js";
import {
  getConfiguredCorsOrigins,
  isTrustedRequestOrigin,
} from "./utils/corsOrigins.js";

const app = express();
app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "blob:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "blob:", "https://ik.imagekit.io"],
      fontSrc: ["'self'", "data:"],
      mediaSrc: ["'self'", "blob:", "data:", "https://ik.imagekit.io"],
      frameSrc: ["'self'", "blob:", "data:", "https://ik.imagekit.io"],
      objectSrc: ["'self'", "blob:", "data:", "https://ik.imagekit.io"],
      workerSrc: ["'self'", "blob:"],
      connectSrc: ["'self'", "https://ik.imagekit.io", "wss:", "ws:"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
}));

app.use(compression({ 
  level: 6,
  threshold: 1024, // Only compress responses larger than 1KB
}));

const corsOrigins = getConfiguredCorsOrigins();

const corsOptions = {
  origin: (origin, callback) => {
    callback(null, !origin || corsOrigins.has(origin));
  },
  credentials: true,
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-api-key",
    "Origin",
    "Accept",
    "X-Requested-With",
  ],
  exposedHeaders: ["X-Cache"],
  maxAge: 86400,
};

app.use(cors(corsOptions));
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (!origin) {
    return next();
  }

  const requestOrigin = `${req.protocol}://${req.get("host")}`;
  if (!isTrustedRequestOrigin(origin, requestOrigin, corsOrigins)) {
    return res.status(403).json({ message: "Untrusted request origin" });
  }

  next();
});
app.use(cookieParser());

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  Object.defineProperty(req, "query", {
    configurable: true,
    enumerable: true,
    writable: true,
    value: req.query,
  });
  next();
});
app.use(mongoSanitize());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many login attempts, please try again later.",
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many OTP requests, please try again later.",
});

const staticOptions = {
  maxAge: "30d",
  immutable: true,
  etag: false,
  lastModified: true,
};
app.use("/logo", express.static(path.join(__dirname, "../../public/logo"), staticOptions));
app.use("/icons", express.static(path.join(__dirname, "../../public/icons"), staticOptions));
app.use("/images", express.static(path.join(__dirname, "../../public/images"), staticOptions));
app.use("/teams", express.static(path.join(__dirname, "../../public/teams"), staticOptions));
app.use("/uploads", express.static(path.join(__dirname, "../uploads"), { 
  maxAge: "1d",
  lastModified: true,
}));

app.use((req, res, next) => {
  next();
});

app.get("/api/keep-alive", (_, res) => {
  res.json({ ok: true });
});

app.use("/api", apiKey);
app.use("/api/forgot-password", otpLimiter);
app.use("/api/verify-otp", loginLimiter);
app.use("/api/change-password-otp", otpLimiter);
app.use("/api/reset-password", loginLimiter);
app.use("/api/admin/login", loginLimiter);
app.use("/api/employees/login", loginLimiter);
app.use("/api/transporters/login", loginLimiter);
app.use("/api/buyers/login", loginLimiter);
app.use("/api/sellers/login", loginLimiter);
app.use("/api", authRoutes);
app.use("/api/sellers", cache(30), authJwt, sellerRoutes);
app.use("/api/buyers", cache(30), authJwt, buyerRoutes);
app.use("/api/commodities", cache(60), authJwt, commodityRoutes);
app.use("/api/companies", cache(60), authJwt, companyRoutes);
app.use("/api/seller-company", cache(60), authJwt, sellerCompanyRoutes);
app.use("/api/bid-locations", cache(60), authJwt, bidLocationRoutes);
app.use("/api/bids", cache(10), authJwt, bidRoutes);
app.use("/api/participatebids", cache(5), authJwt, participateRoutes);
app.use("/api/confirm-bid", cache(10), authJwt, confirmBidRoutes);
app.use("/api/agents", cache(120), authJwt, agentRoutes);
app.use("/api/self-order", cache(5), authJwt, selfOrderRoutes);
app.use("/api/sauda-no", cache(60), authJwt, saudaNoRoutes);
app.use("/api/quality-parameters", cache(60), authJwt, qualityParameterRoutes);
app.use("/api/groups", cache(60), authJwt, groupRoutes);
app.use("/api/consignees", cache(30), authJwt, consigneeRoutes);
app.use("/api/email", authJwt, emailRoutes);
app.use("/api/employees", authJwt, employeeRoutes);
app.use("/api/transporters", cache(60), authJwt, transporterRoutes);
app.use("/api/transporter-bids", authJwt, transporterBidRoutes);
app.use("/api/notifications", cache(5), authJwt, notificationRoutes);
app.use("/api/loading-entries", cache(5), authJwt, loadingEntryRoutes);
app.use("/api/sauda-reports", cache(5), authJwt, saudaReportRoutes);
app.use("/api/audit-reports", authJwt, auditReportRoutes);
app.use("/api/payments", cache(5), authJwt, paymentRoutes);
app.use("/api/payment-received", authJwt, paymentReceivedRoutes);
app.use("/api/vendor-codes", cache(5), authJwt, vendorCodeRoutes);
app.use(
  "/api/vendor-company-codes",
  cache(5),
  authJwt,
  sellerCompanyVendorCodeRoutes,
);
app.use("/api/expense-categories", authJwt, expenseCategoryRoutes);
app.use("/api/expense-descriptions", authJwt, expenseDescriptionRoutes);
app.use("/api/expense-requests", authJwt, expenseRequestRoutes);
app.use("/api/uploads", authJwt, uploadRoutes);
app.use("/api/dashboard", cache(60), authJwt, dashboardRoutes);
app.use("/api/blogs", cache(120), authJwt, blogRoutes);
app.use("/api/employee-works", authJwt, employeeWorkRoutes);
app.use("/api/financers", authJwt, financerRoutes);

if (process.env.NODE_ENV === "production") {
  const distPath = path.join(__dirname, "../../dist");
  app.use(express.static(distPath, {
    maxAge: "1y",
    immutable: true,
    etag: true,
    lastModified: true,
  }));
  app.get("/{*splat}", (req, res) => {
    if (!req.path.startsWith("/api/")) {
      res.sendFile(path.join(distPath, "index.html"));
    } else {
      res.status(404).json({ message: "API route not found" });
    }
  });
}

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = initSocket(server);

const start = async () => {
  await connect();
  startNotificationCleanup(12);
  server.listen(PORT);
};

// Enable cluster mode by default in production
const isClusterMode = process.env.CLUSTER_MODE !== "0" && process.env.NODE_ENV === "production";
if (isClusterMode) {
  if (cluster.isPrimary) {
    const count = os.cpus().length;
    for (let i = 0; i < count; i++) cluster.fork();
    cluster.on("exit", (worker, code, signal) => {
      cluster.fork();
    });
  } else {
    start();
  }
} else {
  start();
}
