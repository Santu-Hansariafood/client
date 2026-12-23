import nodemailer from "nodemailer";

const getPaymentTransportConfig = () => {
  const service = process.env.EMAIL_SERVICE || "gmail";
  const host = process.env.EMAIL_HOST || process.env.SMTP_HOST;
  const port = process.env.EMAIL_PORT || process.env.SMTP_PORT;
  const secure = process.env.EMAIL_SECURE !== undefined
    ? process.env.EMAIL_SECURE === "true"
    : undefined;

  const baseConfig = host
    ? {
        host,
        port: Number(port || 587),
        secure: secure ?? Number(port || 587) === 465,
      }
    : {
        service,
        host: service === "gmail" ? "smtp.gmail.com" : undefined,
        port: service === "gmail" ? 465 : undefined,
        secure: service === "gmail" ? true : undefined,
      };

  let paymentServiceConfig = {};
  if (process.env.PAYMENTS_EMAIL_SERVICE) {
    paymentServiceConfig = { service: process.env.PAYMENTS_EMAIL_SERVICE };
  } else if (process.env.PAYMENTS_SMTP_HOST) {
    const paymentPort = Number(process.env.PAYMENTS_SMTP_PORT || 587);
    paymentServiceConfig = {
      host: process.env.PAYMENTS_SMTP_HOST,
      port: paymentPort,
      secure: process.env.PAYMENTS_SMTP_SECURE !== undefined
        ? process.env.PAYMENTS_SMTP_SECURE === "true"
        : paymentPort === 465,
    };
  }

  const authEmail = String(
    process.env.PAYMENTS_EMAIL ||
      process.env.PAYMENT_EMAIL ||
      process.env.EMAIL_USER ||
      "",
  ).trim();
  const authPassword = String(
    process.env.PAYMENTS_PASS ||
      process.env.PAYMENT_PASS ||
      process.env.EMAIL_PASS ||
      "",
  ).trim();

  if (!authEmail || !authPassword) {
    throw new Error(
      "Payments mailbox is not configured. Set PAYMENTS_EMAIL and PAYMENTS_PASS.",
    );
  }

  return {
    authEmail,
    from: String(
      process.env.PAYMENTS_FROM ||
        process.env.PAYMENT_FROM ||
        authEmail,
    ).trim(),
    transportConfig: {
      ...(process.env.PAYMENTS_EMAIL_SERVICE || process.env.PAYMENTS_SMTP_HOST
        ? {}
        : baseConfig),
      ...paymentServiceConfig,
      auth: { user: authEmail, pass: authPassword },
    },
  };
};

export const sendPaymentMailboxEmail = async ({
  to,
  subject,
  text,
  attachments,
}) => {
  const recipient = String(to || "").trim();
  if (!recipient) {
    throw new Error("Email recipient is not configured.");
  }

  const { authEmail, from, transportConfig } = getPaymentTransportConfig();
  const transporter = nodemailer.createTransport(transportConfig);

  try {
    await transporter.verify();
  } catch (error) {
    console.error("[PAYMENT SMTP] Connection verification failed:", {
      code: error.code,
      responseCode: error.responseCode,
      command: error.command,
      message: error.message,
    });
    throw new Error(
      "Payments email authentication failed. Check PAYMENTS_EMAIL and PAYMENTS_PASS.",
    );
  }

  const result = await transporter.sendMail({
    from,
    to: recipient,
    subject,
    text,
    attachments,
  });
  return { authEmail, from, result };
};
