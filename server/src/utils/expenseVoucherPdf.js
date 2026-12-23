import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const formatAmount = (value) => `Rs. ${Number(value || 0).toFixed(2)}`;

export const createExpenseVoucherPdf = (request) => {
  const doc = new jsPDF();
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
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

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("HANSARIA FOOD PRIVATE LIMITED", margin, 14);
  doc.setFontSize(11);
  doc.text("EXPENSE VOUCHER", pageWidth - margin, 14, { align: "right" });

  autoTable(doc, {
    startY: 20,
    head: [["Voucher No.", "Date", "Status", "Approved By"]],
    body: [[
      request.voucherNumber || "N/A",
      request.createdAt
        ? new Date(request.createdAt).toLocaleDateString("en-IN")
        : "N/A",
      "Approved",
      request.approvedBy?.name || "N/A",
    ]],
    margin: { left: margin, right: margin },
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [238, 232, 217], textColor: [35, 44, 39] },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 4,
    body: [
      ["Employee", request.employee?.name || "N/A"],
      [
        "Seller / Company",
        `${request.sellerName || request.seller?.sellerName || "N/A"} / ${request.sellerCompany || "N/A"}`,
      ],
      ["Consignee", request.consignee?.name || "N/A"],
      ["Received From", request.receivedFrom || "N/A"],
    ],
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.3, fontStyle: "bold" },
      1: { cellWidth: contentWidth * 0.7 },
    },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 3,
    body: [[
      "Expense Description",
      String(request.description || "").trim() || "N/A",
    ]],
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: {
      fontSize: 9,
      cellPadding: 3,
      fontStyle: "bold",
      fillColor: [255, 248, 220],
      textColor: [35, 44, 39],
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.25 },
      1: { cellWidth: contentWidth * 0.75 },
    },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 4,
    head: [["Expense Item", "Quantity", "Rate", "Amount"]],
    body: lineItems.map((item) => [
      item.category,
      String(item.quantity),
      formatAmount(item.amount),
      formatAmount(item.quantity * item.amount),
    ]),
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [238, 232, 217], textColor: [35, 44, 39] },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.46 },
      1: { cellWidth: contentWidth * 0.16, halign: "right" },
      2: { cellWidth: contentWidth * 0.19, halign: "right" },
      3: { cellWidth: contentWidth * 0.19, halign: "right" },
    },
  });

  const total = Number(request.amount) || 0;
  const recoveries =
    (Number(request.receivedFromParty) || 0) +
    (Number(request.receivedFromDriver) || 0);
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 4,
    body: [
      ["Total Amount", formatAmount(total)],
      ["Received from Party", formatAmount(request.receivedFromParty)],
      ["Received from Driver", formatAmount(request.receivedFromDriver)],
      ["Final Amount", formatAmount(Math.max(0, total - recoveries))],
    ],
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.7, fontStyle: "bold" },
      1: { cellWidth: contentWidth * 0.3, halign: "right" },
    },
  });

  return Buffer.from(doc.output("arraybuffer"));
};
