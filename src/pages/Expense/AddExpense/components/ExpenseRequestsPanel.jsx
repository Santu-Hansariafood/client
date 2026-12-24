import { useState } from "react";
import { FaCheck, FaChevronDown, FaDownload, FaEdit, FaEye, FaFileExcel, FaFilePdf, FaSave, FaTimes, FaWhatsapp } from "react-icons/fa";
import DataDropdown from "../../../../common/DataDropdown/DataDropdown";
import DataInput from "../../../../common/DataInput/DataInput";
import Paginations from "../../../../common/Paginations/Paginations";
import PopupBox from "../../../../common/PopupBox/PopupBox";
import Tables from "../../../../common/Tables/Tables";
import { calculateLineTotal } from "../utils/expenseCalculations";

const lorryNumberFields = [
  ["Reject Lorry No", "rejectedLorryNo"],
  ["New Lorry No", "newLorryNo"],
];
const additionalDetailFields = [
  ["Loading", "loading"],
  ["Unloading", "unloading"],
  ["Balance", "balance"],
  ["Net Weight", "netWeight"],
  ["New Weight", "newWeight"],
  ["Challan Weight", "challanWeight"],
];

const ExpenseRequestsPanel = ({
  isAdmin,
  canManageExpenses,
  canAccessExpenseForm = false,
  expenseApprovalAuthority = false,
  employees = [],
  financialYears = [],
  filters,
  setFilters,
  requests = [],
  total,
  trackedAmount,
  page,
  limit,
  setPage,
  onExportExcel,
  onExportPdf,
  onEdit,
  onDownloadVoucher,
  onShareVoucher,
  onStatusUpdate,
  onRecoveryUpdate,
}) => {
  const safeEmployees = Array.isArray(employees) ? employees : [];
  const safeFinancialYears = Array.isArray(financialYears) ? financialYears : [];
  const safeRequests = Array.isArray(requests) ? requests : [];
  const [expandedRequests, setExpandedRequests] = useState(() => new Set());
  const [areFiltersExpanded, setAreFiltersExpanded] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [recoveryAmounts, setRecoveryAmounts] = useState({
    party: "0",
    driver: "0",
  });
  const [isSavingRecoveries, setIsSavingRecoveries] = useState(false);
  const employeeOptions = [
    { value: "", label: "All Employees" },
    ...safeEmployees.map((employee) => ({
      value: employee._id,
      label: employee.name,
    })),
  ];
  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];
  const financialYearOptions = [
    { value: "", label: "All financial years" },
    ...(safeFinancialYears.length
      ? safeFinancialYears
      : [
        {
          value: String(new Date().getMonth() >= 3
            ? new Date().getFullYear()
            : new Date().getFullYear() - 1),
          label: "Current financial year",
        },
      ]),
  ];

  const openDetails = (request) => {
    setSelectedRequest(request);
    setRecoveryAmounts({
      party: String(request.receivedFromParty ?? 0),
      driver: String(request.receivedFromDriver ?? 0),
    });
  };

  const totalAmount = Number(selectedRequest?.amount) || 0;
  const partyRecoveryValue = Number(recoveryAmounts.party);
  const driverRecoveryValue = Number(recoveryAmounts.driver);
  const partyRecovery = Number.isFinite(partyRecoveryValue) ? partyRecoveryValue : 0;
  const driverRecovery = Number.isFinite(driverRecoveryValue) ? driverRecoveryValue : 0;
  const partyRecoveryCents = Math.round(partyRecovery * 100);
  const driverRecoveryCents = Math.round(driverRecovery * 100);
  const totalAmountCents = Math.round(totalAmount * 100);
  const recoveryTotalCents = partyRecoveryCents + driverRecoveryCents;
  const recoveryTotal = recoveryTotalCents / 100;
  const finalAmount = Math.max(0, totalAmountCents - recoveryTotalCents) / 100;
  const hasValidRecoveries =
    Number.isFinite(partyRecoveryValue) &&
    Number.isFinite(driverRecoveryValue) &&
    Number.isSafeInteger(partyRecoveryCents) &&
    Number.isSafeInteger(driverRecoveryCents) &&
    partyRecoveryCents >= 0 &&
    driverRecoveryCents >= 0 &&
    recoveryTotalCents <= totalAmountCents;

  const saveRecoveries = async (event) => {
    event.preventDefault();
    if (!selectedRequest || !hasValidRecoveries || !onRecoveryUpdate) return;
    setIsSavingRecoveries(true);
    try {
      const updatedRequest = await onRecoveryUpdate(selectedRequest._id, {
        receivedFromParty: partyRecoveryCents / 100,
        receivedFromDriver: driverRecoveryCents / 100,
      });
      if (updatedRequest) {
        setSelectedRequest((current) => ({
          ...current,
          receivedFromParty: updatedRequest.receivedFromParty,
          receivedFromDriver: updatedRequest.receivedFromDriver,
        }));
      }
    } finally {
      setIsSavingRecoveries(false);
    }
  };

  const renderItems = (request) =>
    (Array.isArray(request.lineItems) ? request.lineItems : []).length > 0
      ? request.lineItems.map((item, index) => (
        <div key={item._id || index} className="break-words">
          <span className="font-medium">{item.category?.name || "Expense"}</span>
          <span className="text-lux-muted">
            {`: ${Number(item.quantity ?? 1)} x Rs. ${Number(item.amount || 0).toFixed(2)} = Rs. ${calculateLineTotal(item)}`}
          </span>
        </div>
      ))
      : request.category?.name
        ? `${request.category.name}: 1 x Rs. ${Number(request.amount || 0).toFixed(2)} = Rs. ${Number(request.amount || 0).toFixed(2)}`
        : "-";

  const renderTransportDetails = (request, fields, className = "") => {
    const availableFields = fields.filter(([, field]) => {
      const value = request.transportDetails?.[field];
      return value !== null && value !== undefined && String(value).trim() !== "";
    });

    if (availableFields.length === 0) {
      return <span className="text-lux-muted">—</span>;
    }

    return (
      <div className={className}>
        {availableFields.map(([label, field]) => (
          <p key={field} className="break-words">
            <span className="font-semibold">{label}:</span>{" "}
            {request.transportDetails[field]}
          </p>
        ))}
      </div>
    );
  };

  const getFinalAmount = (request) =>
    Math.max(
      0,
      Number(request.amount || 0) -
        Number(request.receivedFromParty || 0) -
        Number(request.receivedFromDriver || 0),
    ).toFixed(2);

  const renderStatus = (request) => (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${request.status === "approved"
            ? "border-emerald-200 bg-emerald-100 text-emerald-700"
            : request.status === "rejected"
              ? "border-rose-200 bg-rose-100 text-rose-700"
              : "border-amber-200 bg-amber-100 text-amber-800"
          }`}
      >
        {request.status}
      </span>
      {request.status === "approved" && request.approvedBy?.name && (
        <span className="text-[10px] text-lux-muted">
          <span className="font-semibold">Approved By:</span> {request.approvedBy.name}
          {(request.approvedAt || request.updatedAt) && (
            <span className="block">
              {new Date(request.approvedAt || request.updatedAt).toLocaleDateString()}
              {" "}
              {new Date(request.approvedAt || request.updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
        </span>
      )}
      {request.status === "rejected" && request.rejectedBy?.name && (
        <span className="text-[10px] text-lux-muted">
          Rejected by: {request.rejectedBy.name}
        </span>
      )}
      {request.status === "rejected" && request.rejectionReason && (
        <span className="break-words text-[10px] text-rose-600">
          {request.rejectionReason}
        </span>
      )}
    </div>
  );

  const handleStatusChange = (request, status) => {
    const action = status === "approved" ? "approve" : "reject";
    const label = request.voucherNumber
      ? `voucher ${request.voucherNumber}`
      : "this expense request";
    if (window.confirm(`Are you sure you want to ${action} ${label}?`)) {
      onStatusUpdate(request._id, status);
    }
  };

  const renderActions = (request, mobile = false) => {
    const canEdit =
      canManageExpenses ||
      (canAccessExpenseForm &&
        !expenseApprovalAuthority &&
        request.status === "pending");
    const canApprove = isAdmin || expenseApprovalAuthority;
    const canDownloadVoucher = request.status === "approved";
    const buttonClass =
      "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 transition-colors hover:bg-slate-100";
    return (
      <div className={mobile
        ? "flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-1"
        : "flex w-max flex-nowrap gap-2"}>
        {canEdit && (
          <button
            type="button"
            onClick={() => onEdit(request)}
            className={`${buttonClass} text-sky-700`}
            title="Edit expense"
            aria-label="Edit expense"
          >
            <FaEdit size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={() => openDetails(request)}
          className={`${buttonClass} text-lux-emerald`}
          title="View expense details"
          aria-label="View expense details"
        >
          <FaEye size={14} />
        </button>
        <button
          type="button"
          onClick={() => onDownloadVoucher(request)}
          disabled={!canDownloadVoucher}
          className={`${buttonClass} text-sky-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-slate-50`}
          title={canDownloadVoucher ? "Download expense voucher PDF" : "Available after approval"}
          aria-label="Download expense voucher PDF"
        >
          <FaDownload size={14} />
        </button>
        <button
          type="button"
          onClick={() => onShareVoucher(request)}
          disabled={!canDownloadVoucher}
          className={`${buttonClass} bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-emerald-50`}
          title={canDownloadVoucher ? "Share voucher PDF on WhatsApp" : "Available after approval"}
          aria-label="Share voucher PDF on WhatsApp"
        >
          <FaWhatsapp size={15} />
        </button>
        {canApprove && request.status === "pending" && (
          <>
            <button
              type="button"
              onClick={() => handleStatusChange(request, "approved")}
              className={`${buttonClass} text-emerald-700`}
              title="Approve"
              aria-label="Approve expense"
            >
              <FaCheck size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange(request, "rejected")}
              className={`${buttonClass} bg-rose-50 text-rose-700 hover:bg-rose-100`}
              title="Reject"
              aria-label="Reject expense"
            >
              <FaTimes size={14} />
            </button>
          </>
        )}
      </div>
    );
  };

  const headers = [
    "Date",
    "Voucher No.",
    ...(isAdmin ? ["Employee"] : []),
    "Seller / Company",
    "Consignee",
    "Received From",
    "Lorry Number",
    "Additional Details",
    "Items",
    "Status",
    "Approved By",
    "Final Amount",
    "Actions",
  ];

  const rows = safeRequests.map((request) => [
    new Date(request.createdAt).toLocaleDateString(),
    request.voucherNumber || "-",
    ...(isAdmin
      ? [
        <div key={`employee-${request._id}`} className="flex min-w-32 flex-col">
          <span className="font-bold">{request.employee?.name || "N/A"}</span>
          {request.employee?.email && (
            <span className="text-xs text-lux-muted">{request.employee.email}</span>
          )}
          <span className="text-xs text-lux-muted">
            Added by: {request.createdBy?.name || request.employee?.name || "N/A"}
          </span>
        </div>,
      ]
      : []),
    <div key={`seller-${request._id}`} className="min-w-32">
      <div className="font-medium">
        {request.sellerName || request.seller?.sellerName || "-"}
      </div>
      {request.sellerCompany && (
        <div className="text-xs text-lux-muted">{request.sellerCompany}</div>
      )}
    </div>,
    request.consignee?.name || "-",
    request.receivedFrom || "-",
    renderTransportDetails(request, lorryNumberFields, "min-w-40 space-y-1 text-xs"),
    renderTransportDetails(request, additionalDetailFields, "min-w-48 space-y-1 text-xs"),
    <div key={`items-${request._id}`} className="min-w-40 space-y-2">
      {renderItems(request)}
    </div>,
    renderStatus(request),
    request.status === "approved"
      ? <div key={`approved-by-${request._id}`} className="min-w-32">
        <div className="font-medium text-lux-ink">
          {request.approvedBy?.name || "N/A"}
        </div>
        {(request.approvedAt || request.updatedAt) && (
          <div className="text-xs text-lux-muted">
            {new Date(request.approvedAt || request.updatedAt).toLocaleDateString()}{" "}
            {new Date(request.approvedAt || request.updatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        )}
      </div>
      : <span key={`approved-by-${request._id}`} className="text-lux-muted">—</span>,
    <div key={`amount-${request._id}`} className="whitespace-nowrap">
      <div className="font-bold text-lux-emerald">
        Rs. {getFinalAmount(request)}
      </div>
      {(Number(request.receivedFromParty || 0) > 0 ||
        Number(request.receivedFromDriver || 0) > 0) && (
        <div className="text-xs text-lux-muted">
          Total: Rs. {Number(request.amount || 0).toFixed(2)}
        </div>
      )}
    </div>,
    renderActions(request),
  ]);

  return (
    <>
      <section className="space-y-6 rounded-2xl border border-[#ece4d2] bg-lux-ivory p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="font-serif text-lg font-semibold text-lux-ink">
            {isAdmin ? "Recent Expense Requests" : "Your Expense History"}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter recent expense requests by status"
              value={filters.status || ""}
              onChange={(event) => {
                setPage(1);
                setFilters({ ...filters, status: event.target.value });
              }}
              className="min-h-10 rounded-xl border border-[#e4dbc6] bg-white px-3 text-sm text-lux-ink outline-none focus:border-lux-emerald"
            >
              {statusOptions.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-lux-cream px-4 py-2 text-xs font-bold uppercase tracking-widest text-lux-emerald shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg"
              title="Download Excel"
            >
              <FaFileExcel /> Excel
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-rose-100 hover:shadow-lg"
              title="Generate PDF"
            >
              <FaFilePdf /> PDF
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAreFiltersExpanded((expanded) => !expanded)}
          aria-expanded={areFiltersExpanded}
          aria-controls="expense-request-filters"
          className="flex w-full items-center justify-between rounded-xl border border-[#ece4d2] bg-lux-cream px-4 py-3 text-sm font-semibold text-lux-ink md:hidden"
        >
          <span>{areFiltersExpanded ? "Hide filters" : "Show filters"}</span>
          <FaChevronDown
            size={13}
            className={`transition-transform ${areFiltersExpanded ? "rotate-180" : ""}`}
          />
        </button>
        <div
          id="expense-request-filters"
          className={`${areFiltersExpanded ? "grid" : "hidden"} grid-cols-1 gap-4 rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-5 md:grid lg:grid-cols-4`}
        >
          <DataDropdown
            label="Financial Year (April–March)"
            options={financialYearOptions}
            selectedOptions={financialYearOptions.find(
              (option) => option.value === filters.financialYear,
            )}
            onChange={(option) =>
              setFilters({
                ...filters,
                financialYear: option?.value || "",
              })
            }
          />
          {isAdmin && (
            <DataDropdown
              label="Employee"
              options={employeeOptions}
              selectedOptions={employeeOptions.find(
                (option) => option.value === filters.employeeId,
              )}
              onChange={(option) =>
                setFilters({ ...filters, employeeId: option?.value || "" })
              }
            />
          )}
          <DataInput
            label="From Date"
            type="date"
            value={filters.startDate}
            onChange={(event) =>
              setFilters({ ...filters, startDate: event.target.value })
            }
          />
          <DataInput
            label="To Date"
            type="date"
            value={filters.endDate}
            onChange={(event) =>
              setFilters({ ...filters, endDate: event.target.value })
            }
          />
        </div>

        <div className="flex flex-col gap-1 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-semibold text-lux-ink">
            {isAdmin && filters.employeeId
              ? `Expense tracker: ${safeEmployees.find((employee) => employee._id === filters.employeeId)?.name || "Selected employee"}`
              : isAdmin
                ? "Expense tracker: all employees"
                : "Your expense tracker"}
          </span>
          <span className="text-lg font-bold text-lux-emerald">
            {total} vouchers · Rs. {Number(trackedAmount).toFixed(2)}
          </span>
        </div>

        <div className="space-y-3 md:hidden">
          {safeRequests.length > 0 ? (
            safeRequests.map((request) => {
              const isExpanded = expandedRequests.has(request._id);
              const toggleExpanded = () =>
                setExpandedRequests((current) => {
                  const next = new Set(current);
                  if (next.has(request._id)) next.delete(request._id);
                  else next.add(request._id);
                  return next;
                });

              return (
                <article
                  key={request._id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onClick={toggleExpanded}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggleExpanded();
                    }
                  }}
                  className="cursor-pointer overflow-hidden rounded-2xl border border-[#e9e2d3] bg-lux-cream shadow-sm transition-colors hover:border-[#dccfa8] focus:outline-none focus-visible:ring-2 focus-visible:ring-lux-gold/50"
                >
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-lux-muted">
                          {new Date(request.createdAt).toLocaleDateString()}
                          <span className="px-1.5">·</span>
                          {request.voucherNumber || "No voucher number"}
                        </p>
                        {isAdmin && (
                          <p className="mt-1 truncate text-sm font-bold text-lux-ink">
                            {request.employee?.name || "N/A"}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!isExpanded && (
                          <span className="whitespace-nowrap text-sm font-bold text-lux-emerald">
                            Rs. {getFinalAmount(request)}
                          </span>
                        )}
                        <FaChevronDown
                          size={12}
                          className={`shrink-0 text-lux-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${request.status === "approved"
                            ? "border-emerald-200 bg-emerald-100 text-emerald-700"
                            : request.status === "rejected"
                              ? "border-rose-200 bg-rose-100 text-rose-700"
                              : "border-amber-200 bg-amber-100 text-amber-800"
                          }`}
                      >
                        {request.status}
                      </span>
                      {request.status === "approved" && request.approvedBy?.name && (
                        <span className="text-xs text-lux-muted">
                          <span className="font-semibold">Approved By:</span>{" "}
                          {request.approvedBy.name}
                        </span>
                      )}
                    </div>

                    <div
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      {renderActions(request, true)}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-[#ece4d2] bg-lux-ivory/60 p-4 text-sm">
                      {isAdmin && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Employee</p>
                          <p className="font-medium text-lux-ink">{request.employee?.name || "N/A"}</p>
                          {request.employee?.email && (
                            <p className="text-xs text-lux-muted">{request.employee.email}</p>
                          )}
                          <p className="text-xs text-lux-muted">
                            Added by: {request.createdBy?.name || request.employee?.name || "N/A"}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Seller / Company</p>
                        <p className="font-medium text-lux-ink">
                          {request.sellerName || request.seller?.sellerName || "-"}
                          {request.sellerCompany ? ` · ${request.sellerCompany}` : ""}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Consignee</p>
                        <p className="text-lux-ink">{request.consignee?.name || "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Received From</p>
                        <p className="text-lux-ink">{request.receivedFrom || "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Lorry Number</p>
                        {renderTransportDetails(
                          request,
                          lorryNumberFields,
                          "mt-1 space-y-1 text-lux-ink",
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Additional Details</p>
                        {renderTransportDetails(
                          request,
                          additionalDetailFields,
                          "mt-1 grid grid-cols-2 gap-x-3 gap-y-2 text-lux-ink",
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Items</p>
                        <div className="mt-1 space-y-2 text-lux-ink">{renderItems(request)}</div>
                      </div>
                      {request.status === "rejected" && request.rejectionReason && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Rejection Reason</p>
                          <p className="break-words text-rose-600">{request.rejectionReason}</p>
                        </div>
                      )}
                      <div className="flex items-center justify-between border-t border-[#e6dcc4] pt-3">
                        <span className="text-sm font-bold text-lux-ink">Final Amount</span>
                        <span className="text-base font-black text-lux-emerald">
                          Rs. {getFinalAmount(request)}
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e6dcc4] p-8 text-center text-sm text-lux-muted">
              No expense requests available
            </div>
          )}
        </div>
        <div className="hidden md:block">
          <Tables headers={headers} rows={rows} desktopOnly />
        </div>

        <div className="flex justify-center pt-2">
          <Paginations
            currentPage={page}
            totalItems={total}
            itemsPerPage={limit}
            onPageChange={setPage}
          />
        </div>
      </section>
      <PopupBox
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={`Expense Details${selectedRequest?.voucherNumber ? ` · Voucher ${selectedRequest.voucherNumber}` : ""}`}
        width="w-[96vw] sm:w-[90vw] max-w-3xl"
        height="h-auto max-h-[90vh]"
      >
        {selectedRequest && (
          <form onSubmit={saveRecoveries} className="space-y-6 pb-2">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Employee", selectedRequest.employee?.name || "N/A"],
                ["Added By", selectedRequest.createdBy?.name || selectedRequest.employee?.name || "N/A"],
                ["Seller / Company", [
                  selectedRequest.sellerName || selectedRequest.seller?.sellerName,
                  selectedRequest.sellerCompany,
                ].filter(Boolean).join(" · ") || "-"],
                ["Consignee", selectedRequest.consignee?.name || "-"],
                ["Received From", selectedRequest.receivedFrom || "-"],
                ["Date", new Date(selectedRequest.createdAt).toLocaleDateString()],
                ["Status", selectedRequest.status || "-"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#ece4d2] bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">{label}</p>
                  <p className="mt-1 break-words font-medium text-lux-ink">{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#ece4d2] bg-white p-4">
              <h4 className="font-serif font-semibold text-lux-ink">Expense Items</h4>
              <div className="mt-3 space-y-3">
                {(selectedRequest.lineItems || []).length > 0
                  ? selectedRequest.lineItems.map((item, index) => (
                    <div key={item._id || index} className="border-b border-[#ece4d2] pb-3 last:border-0 last:pb-0">
                      <p className="font-medium text-lux-ink">{item.category?.name || "Expense"}</p>
                      <p className="text-sm text-lux-muted">
                        {Number(item.quantity ?? 1)} × Rs. {Number(item.amount || 0).toFixed(2)} = Rs. {calculateLineTotal(item)}
                      </p>
                    </div>
                  ))
                  : <p className="text-sm text-lux-muted">No item details provided.</p>}
              </div>
            </div>

            <div className="rounded-xl border border-[#ece4d2] bg-white p-4">
              <h4 className="font-serif font-semibold text-lux-ink">Employee Description</h4>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-lux-ink">
                {selectedRequest.description || "No description provided."}
              </p>
            </div>

            <div className="rounded-xl border border-[#ece4d2] bg-white p-4">
              <h4 className="font-serif font-semibold text-lux-ink">Additional Details</h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[
                  ["Reject Lorry No", "rejectedLorryNo"],
                  ["Loading", "loading"],
                  ["Unloading", "unloading"],
                  ["Balance", "balance"],
                  ["Net Weight", "netWeight"],
                  ["New Lorry No", "newLorryNo"],
                  ["New Weight", "newWeight"],
                  ["Challan Weight", "challanWeight"],
                ].map(([label, field]) => (
                  <div key={field}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">{label}</p>
                    <p className="break-words text-sm text-lux-ink">
                      {selectedRequest.transportDetails?.[field] || "-"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {selectedRequest.rejectionReason && (
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                <h4 className="font-semibold text-rose-700">Rejection Reason</h4>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-rose-700">
                  {selectedRequest.rejectionReason}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <h4 className="font-serif font-semibold text-lux-ink">Amount Summary</h4>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <DataInput
                  label="Received from Party (Rs.)"
                  inputType="number"
                  min="0"
                  step="0.01"
                  value={recoveryAmounts.party}
                  onChange={(event) =>
                    setRecoveryAmounts((current) => ({ ...current, party: event.target.value }))
                  }
                  readOnly={!expenseApprovalAuthority}
                />
                <DataInput
                  label="Received from Driver (Rs.)"
                  inputType="number"
                  min="0"
                  step="0.01"
                  value={recoveryAmounts.driver}
                  onChange={(event) =>
                    setRecoveryAmounts((current) => ({ ...current, driver: event.target.value }))
                  }
                  readOnly={!expenseApprovalAuthority}
                />
              </div>
              <div className="mt-2 space-y-1 text-sm">
                <p className="flex justify-between gap-4 text-lux-muted">
                  <span>Total Amount</span><span>Rs. {totalAmount.toFixed(2)}</span>
                </p>
                <p className="flex justify-between gap-4 text-lux-muted">
                  <span>Total Received</span><span>− Rs. {recoveryTotal.toFixed(2)}</span>
                </p>
                <p className="flex justify-between gap-4 border-t border-emerald-200 pt-2 font-bold text-lux-emerald">
                  <span>Final Amount</span><span>Rs. {finalAmount.toFixed(2)}</span>
                </p>
              </div>
              {!hasValidRecoveries && (
                <p className="mt-2 text-xs font-semibold text-rose-600">
                  Received amounts cannot exceed the total amount.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-xl border border-[#e4dbc6] bg-white px-4 py-2 text-sm font-semibold text-lux-muted"
              >
                Close
              </button>
              {expenseApprovalAuthority && (
                <button
                  type="submit"
                  disabled={!hasValidRecoveries || isSavingRecoveries}
                  className="inline-flex items-center gap-2 rounded-xl bg-lux-emerald px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FaSave size={13} />
                  {isSavingRecoveries ? "Saving..." : "Save Received Amounts"}
                </button>
              )}
            </div>
          </form>
        )}
      </PopupBox>
    </>
  );
};

export default ExpenseRequestsPanel;
