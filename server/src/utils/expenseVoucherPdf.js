import { readFileSync } from "node:fs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const formatAmount = (value) => `Rs. ${Number(value || 0).toFixed(2)}`;

export const createExpenseVoucherPdf = (request) => {
  const doc = new jsPDF();
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  const logo = `data:image/png;base64,${readFileSync(
    new URL("../../../public/logo/logo.png", import.meta.url),
  ).toString("base64")}`;
  const colors = {
    green: [6, 78, 59],
    gold: [201, 162, 39],
    ink: [35, 44, 39],
    muted: [91, 106, 99],
    cream: [248, 246, 239],
    border: [222, 226, 218],
    white: [255, 255, 255],
  };
  const lineItems = Array.isArray(request.lineItems) && request.lineItems.length
    ? request.lineItems.map((item) => ({
        category: item.category?.name || "Expense",
        quantity: Number(item.quantity ?? 1),
        amount: Number(item.amount || 0),
      }))
    : [{
        category: request.category?.name || "Expense",
        quantity: 1,
        amount: Number(request.amount || 0),
      }];

  doc.setProperties({
    title: `Approved Expense Voucher ${request.voucherNumber || ""}`.trim(),
    subject: "Approved employee expense voucher",
    author: "Hansaria Food Private Limited",
  });

  const drawHeader = () => {
    doc.setFillColor(...colors.green);
    doc.rect(0, 0, pageWidth, 38, "F");
    doc.setFillColor(...colors.white);
    doc.roundedRect(margin, 6, 56, 23, 2, 2, "F");
    doc.addImage(logo, "PNG", margin + 2, 9, 52, 17.68);
    doc.setTextColor(...colors.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("EXPENSE VOUCHER", pageWidth - margin, 15, { align: "right" });
    doc.setTextColor(...colors.gold);
    doc.setFontSize(8);
    doc.text("APPROVED PAYMENT RECORD", pageWidth - margin, 22, {
      align: "right",
    });
    doc.setTextColor(...colors.white);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Voucher No. ${request.voucherNumber || "N/A"}`,
      pageWidth - margin,
      30,
      { align: "right" },
    );
    doc.setFillColor(...colors.gold);
    doc.rect(0, 37, pageWidth, 1.5, "F");
  };

  const tableStyles = {
    font: "helvetica",
    fontSize: 8,
    textColor: colors.ink,
    lineColor: colors.border,
    lineWidth: 0.15,
    cellPadding: 3,
    overflow: "linebreak",
  };
  const tableHeadStyles = {
    fillColor: colors.green,
    textColor: colors.white,
    lineColor: colors.green,
    fontStyle: "bold",
    fontSize: 8,
  };
  const tableDefaults = {
    theme: "grid",
    margin: { left: margin, right: margin, top: 43, bottom: 20 },
    styles: tableStyles,
    headStyles: tableHeadStyles,
    alternateRowStyles: { fillColor: colors.cream },
  };

  drawHeader();
  autoTable(doc, {
    ...tableDefaults,
    startY: 43,
    head: [["VOUCHER NO.", "DATE", "STATUS", "APPROVED BY"]],
    body: [[
      request.voucherNumber || "N/A",
      request.createdAt
        ? new Date(request.createdAt).toLocaleDateString("en-IN")
        : "N/A",
      "Approved",
      request.approvedBy?.name || "N/A",
    ]],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.26 },
      1: { cellWidth: contentWidth * 0.2 },
      2: { cellWidth: contentWidth * 0.16 },
      3: { cellWidth: contentWidth * 0.38 },
    },
  });

  autoTable(doc, {
    ...tableDefaults,
    startY: doc.lastAutoTable.finalY + 4,
    head: [["EMPLOYEE / CLAIMANT", "SELLER / COMPANY", "CONSIGNEE / SOURCE"]],
    body: [[
      `Employee: ${request.employee?.name || "N/A"}\nAdded By: ${request.createdBy?.name || request.employee?.name || "N/A"}`,
      `${request.sellerName || request.seller?.sellerName || "N/A"}\n${request.sellerCompany || "N/A"}`,
      `Consignee: ${request.consignee?.name || "N/A"}\nReceived From: ${request.receivedFrom || "N/A"}`,
    ]],
    columnStyles: {
      0: { cellWidth: contentWidth / 3 },
      1: { cellWidth: contentWidth / 3 },
      2: { cellWidth: contentWidth / 3 },
    },
  });

  autoTable(doc, {
    ...tableDefaults,
    startY: doc.lastAutoTable.finalY + 3,
    head: [["EXPENSE DESCRIPTION"]],
    body: [[String(request.description || "").trim() || "N/A"]],
    styles: {
      ...tableStyles,
      fontSize: 10,
      fontStyle: "bold",
      fillColor: colors.cream,
      cellPadding: 4,
    },
    headStyles: {
      fillColor: colors.gold,
      textColor: colors.ink,
      fontStyle: "bold",
      fontSize: 8,
    },
  });

  autoTable(doc, {
    ...tableDefaults,
    startY: doc.lastAutoTable.finalY + 4,
    head: [["EXPENSE ITEM", "QTY", "RATE", "AMOUNT"]],
    body: lineItems.map((item) => [
      item.category,
      String(item.quantity),
      formatAmount(item.amount),
      formatAmount(item.quantity * item.amount),
    ]),
    columnStyles: {
      0: { cellWidth: contentWidth * 0.46 },
      1: { cellWidth: contentWidth * 0.16, halign: "right" },
      2: { cellWidth: contentWidth * 0.19, halign: "right" },
      3: { cellWidth: contentWidth * 0.19, halign: "right" },
    },
  });

  const total = Number(request.amount) || 0;
  const receivedFromParty = Number(request.receivedFromParty) || 0;
  const receivedFromDriver = Number(request.receivedFromDriver) || 0;
  const recoveries = receivedFromParty + receivedFromDriver;

  const detailFields = [
    ["Reject Lorry No", "rejectedLorryNo"],
    ["Loading", "loading"],
    ["Unloading", "unloading"],
    ["Balance", "balance"],
    ["Net Weight", "netWeight"],
    ["New Lorry No", "newLorryNo"],
    ["New Weight", "newWeight"],
    ["Challan Weight", "challanWeight"],
  ];
  const detailRows = detailFields
    .map(([label, field]) => [label, String(request.transportDetails?.[field] || "").trim()])
    .filter(([, value]) => value);
  if (detailRows.length > 0) {
    autoTable(doc, {
      ...tableDefaults,
      startY: doc.lastAutoTable.finalY + 4,
      head: [["ADDITIONAL DETAILS", "VALUE"]],
      body: detailRows,
      columnStyles: {
        0: { cellWidth: contentWidth * 0.32, fontStyle: "bold" },
        1: { cellWidth: contentWidth * 0.68 },
      },
    });
  }

  autoTable(doc, {
    ...tableDefaults,
    startY: doc.lastAutoTable.finalY + 4,
    head: [["AMOUNT SUMMARY", "AMOUNT (RS.)"]],
    body: [
      ["Total Amount", formatAmount(total)],
      ["Received from Party", formatAmount(receivedFromParty)],
      ["Received from Driver", formatAmount(receivedFromDriver)],
      ["Final Amount", formatAmount(Math.max(0, total - recoveries))],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.68, fontStyle: "bold" },
      1: { cellWidth: contentWidth * 0.32, halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index === 3) {
        data.cell.styles.fillColor = colors.green;
        data.cell.styles.textColor = colors.white;
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fontSize = 9;
      }
    },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawHeader();
    doc.setDrawColor(...colors.border);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...colors.muted);
    doc.text(
      "System-generated approved expense voucher",
      margin,
      pageHeight - 9,
    );
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 9, {
      align: "right",
    });
  }

  return Buffer.from(doc.output("arraybuffer"));
};
