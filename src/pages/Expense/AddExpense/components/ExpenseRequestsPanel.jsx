import { useState } from "react";
import { FaCheck, FaChevronDown, FaDownload, FaEdit, FaFileExcel, FaFilePdf, FaTimes, FaWhatsapp } from "react-icons/fa";
import DataDropdown from "../../../../common/DataDropdown/DataDropdown";
import DataInput from "../../../../common/DataInput/DataInput";
import Paginations from "../../../../common/Paginations/Paginations";
import Tables from "../../../../common/Tables/Tables";
import { calculateLineTotal } from "../utils/expenseCalculations";

const ExpenseRequestsPanel = ({
  isAdmin,
  canManageExpenses,
  canAccessExpenseForm = false,
  expenseApprovalAuthority = false,
  currentUserId,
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
}) => {
  const safeEmployees = Array.isArray(employees) ? employees : [];
  const safeFinancialYears = Array.isArray(financialYears) ? financialYears : [];
  const safeRequests = Array.isArray(requests) ? requests : [];
  const [expandedRequests, setExpandedRequests] = useState(() => new Set());
  const employeeOptions = [
    { value: "", label: "All Employees" },
    ...safeEmployees.map((employee) => ({
      value: employee._id,
      label: employee.name,
    })),
  ];
  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "pending", label: "Pending" },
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

  const renderItems = (request) =>
    (Array.isArray(request.lineItems) ? request.lineItems : []).length > 0
      ? request.lineItems.map((item, index) => (
          <div key={item._id || index} className="break-words">
            <span className="font-medium">{item.category?.name || "Expense"}</span>
            <span className="text-lux-muted">
              {`: ${Number(item.quantity ?? 1)} x Rs. ${Number(item.amount || 0).toFixed(2)} = Rs. ${calculateLineTotal(item)}`}
            </span>
            {item.description && (
              <span className="block text-xs text-lux-muted">{item.description}</span>
            )}
          </div>
        ))
      : request.category?.name
        ? `${request.category.name}: 1 x Rs. ${Number(request.amount || 0).toFixed(2)} = Rs. ${Number(request.amount || 0).toFixed(2)}`
        : "-";

  const renderStatus = (request) => (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
          request.status === "approved"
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

  const renderActions = (request, mobile = false) => {
    const canEdit =
      canManageExpenses ||
      (canAccessExpenseForm &&
        !expenseApprovalAuthority &&
        request.status === "pending");
    const canApprove = isAdmin || expenseApprovalAuthority;
    const buttonClass =
      "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 transition-colors hover:bg-slate-100";
    return (
      <div className={mobile
        ? "flex w-full flex-nowrap justify-start gap-2"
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
          onClick={() => onDownloadVoucher(request)}
          className={`${buttonClass} text-sky-700`}
          title="Download expense voucher PDF"
          aria-label="Download expense voucher PDF"
        >
          <FaDownload size={14} />
        </button>
        <button
          type="button"
          onClick={() => onShareVoucher(request)}
          className={`${buttonClass} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
          title="Share voucher PDF on WhatsApp"
          aria-label="Share voucher PDF on WhatsApp"
        >
          <FaWhatsapp size={15} />
        </button>
        {canApprove && request.status === "pending" && (
          <>
            <button
              type="button"
              onClick={() => onStatusUpdate(request._id, "approved")}
              className={`${buttonClass} text-emerald-700`}
              title="Approve"
              aria-label="Approve expense"
            >
              <FaCheck size={14} />
            </button>
            <button
              type="button"
              onClick={() => onStatusUpdate(request._id, "rejected")}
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
    "Received From",
    "Items",
    "Total Amount",
    "Description",
    "Status",
    "Approved By",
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
    request.receivedFrom || "-",
    <div key={`items-${request._id}`} className="min-w-40 space-y-2">
      {renderItems(request)}
    </div>,
    <span
      key={`amount-${request._id}`}
      className="whitespace-nowrap font-bold text-lux-emerald"
    >
      Rs. {Number(request.amount || 0).toFixed(2)}
    </span>,
    request.description || "-",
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
    renderActions(request),
  ]);

  return (
    <section className="space-y-6 rounded-2xl border border-[#ece4d2] bg-lux-ivory p-4 sm:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="font-serif text-lg font-semibold text-lux-ink">
          {isAdmin ? "Recent Expense Requests" : "Your Expense History"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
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

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-5 md:grid-cols-2 lg:grid-cols-5">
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
        <DataDropdown
          label="Status"
          options={statusOptions}
          selectedOptions={statusOptions.find(
            (option) => option.value === filters.status,
          )}
          onChange={(option) =>
            setFilters({ ...filters, status: option?.value || "" })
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
                className="overflow-hidden rounded-2xl border border-[#e9e2d3] bg-lux-cream shadow-sm"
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
                    <span className="whitespace-nowrap text-sm font-bold text-lux-emerald">
                      Rs. {Number(request.amount || 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                        request.status === "approved"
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

                  {renderActions(request, true)}

                  <button
                    type="button"
                    onClick={toggleExpanded}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between border-t border-[#ece4d2] pt-3 text-xs font-semibold text-lux-emerald"
                  >
                    {isExpanded ? "Hide details" : "View details"}
                    <FaChevronDown
                      size={13}
                      className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-[#ece4d2] bg-white/50 p-4 text-sm">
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
                      <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Received From</p>
                      <p className="text-lux-ink">{request.receivedFrom || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Items</p>
                      <div className="mt-1 space-y-2 text-lux-ink">{renderItems(request)}</div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Description</p>
                      <p className="break-words text-lux-ink">{request.description || "-"}</p>
                    </div>
                    {request.status === "rejected" && request.rejectionReason && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-lux-muted">Rejection Reason</p>
                        <p className="break-words text-rose-600">{request.rejectionReason}</p>
                      </div>
                    )}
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
  );
};

export default ExpenseRequestsPanel;
