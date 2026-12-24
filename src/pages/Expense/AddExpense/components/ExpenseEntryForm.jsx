import { FaPaperPlane, FaPlus, FaTimes } from "react-icons/fa";
import Buttons from "../../../../common/Buttons/Buttons";
import DataDropdown from "../../../../common/DataDropdown/DataDropdown";
import DataInput from "../../../../common/DataInput/DataInput";
import {
  calculateLineTotal,
  calculateTotalAmount,
} from "../utils/expenseCalculations";

const ExpenseEntryForm = ({
  isAdmin,
  canManageRecoveryAmounts = false,
  user,
  categories = [],
  descriptions = [],
  sellers = [],
  consignees = [],
  employees = [],
  requests = [],
  expenseItems = [],
  isSubmittingRequest,
  editingExpenseId,
  expenseFormRef,
  onSubmit,
  onCancelEdit,
  onAddExpense,
  onRemoveExpense,
  onExpenseChange,
  onLineItemChange,
  onAddLineItem,
  onRemoveLineItem,
}) => {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeDescriptions = Array.isArray(descriptions) ? descriptions : [];
  const safeSellers = Array.isArray(sellers) ? sellers : [];
  const safeConsignees = Array.isArray(consignees) ? consignees : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];
  const safeRequests = Array.isArray(requests) ? requests : [];
  const safeExpenseItems = Array.isArray(expenseItems) ? expenseItems : [];
  const categoryOptions = safeCategories.map((category) => ({
    value: category._id,
    label: category.name,
  }));
  const descriptionOptions = safeDescriptions.map((description) => ({
    value: description.name,
    label: description.name,
  }));
  const sellerOptions = safeSellers.map((seller) => ({
    value: seller._id,
    label: seller.sellerName,
  }));
  const consigneeOptions = safeConsignees.map((consignee) => ({
    value: consignee._id,
    label: consignee.name,
  }));
  const receivedFromOptions = [
    { value: "Buyer", label: "Buyer" },
    { value: "Seller", label: "Seller" },
    { value: "Driver", label: "Driver" },
  ];
  const assignableEmployeeOptions = safeEmployees
    .filter((employee) => employee.status === "Active")
    .map((employee) => ({
      value: employee._id,
      label: `${employee.name}${employee.employeeId ? ` (${employee.employeeId})` : ""}`,
    }));
  const allExpensesTotal = calculateTotalAmount(
    safeExpenseItems.flatMap((expense) =>
      Array.isArray(expense.items) ? expense.items : [],
    ),
  );
  const allExpensesFinalTotal = safeExpenseItems.reduce((total, expense) => {
    const totalCents = Math.round(
      calculateTotalAmount(expense.items) * 100,
    );
    const partyCents = Math.round(
      (Number(expense.receivedFromParty ?? 0) || 0) * 100,
    );
    const driverCents = Math.round(
      (Number(expense.receivedFromDriver ?? 0) || 0) * 100,
    );
    return total + Math.max(0, totalCents - partyCents - driverCents) / 100;
  }, 0);

  return (
    <section className="overflow-hidden rounded-[1.5rem] border border-[#e7dec9] bg-white lux-pattern shadow-[0_18px_45px_rgba(41,77,65,0.08)]">
      <div className="flex flex-col justify-between gap-3 border-b border-[#eee6d4] bg-gradient-to-r from-lux-ivory to-lux-cream px-4 py-5 sm:flex-row sm:items-center sm:px-6">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-lux-ink">
          <FaPaperPlane className="text-sm text-lux-emerald" />{" "}
          {editingExpenseId ? "Edit Expense Voucher" : "Create Expenses"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {editingExpenseId ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-lux-muted"
            >
              Cancel Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-lux-cream px-4 py-2 text-xs font-bold uppercase tracking-widest text-lux-emerald shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg"
            >
              <FaPlus size={12} /> Add Expense
            </button>
          )}
        </div>
      </div>

      <form
        ref={expenseFormRef}
        onSubmit={onSubmit}
        className="space-y-5 p-4 sm:p-6"
      >
        {safeExpenseItems.map((expense, index) => {
          const expenseReceivedFromOptions =
            expense.receivedFrom === "Office"
              ? [...receivedFromOptions, { value: "Office", label: "Office" }]
              : receivedFromOptions;
          const expenseLineItems = Array.isArray(expense.items)
            ? expense.items
            : [];
          const selectedSeller = safeSellers.find(
            (seller) => seller._id === expense.seller,
          );
          const companyOptions = (selectedSeller?.companies || []).map(
            (company) => ({ value: company, label: company }),
          );
          const expenseTotal = calculateTotalAmount(expenseLineItems);
          const expenseTotalCents = Math.round(expenseTotal * 100);
          const partyAmount = Number(expense.receivedFromParty ?? 0);
          const driverAmount = Number(expense.receivedFromDriver ?? 0);
          const partyAmountCents = Math.round(
            (Number.isFinite(partyAmount) ? partyAmount : 0) * 100,
          );
          const driverAmountCents = Math.round(
            (Number.isFinite(driverAmount) ? driverAmount : 0) * 100,
          );
          const hasInvalidRecoveryAmounts =
            !Number.isFinite(partyAmount) ||
            !Number.isFinite(driverAmount) ||
            partyAmount < 0 ||
            driverAmount < 0 ||
            partyAmountCents + driverAmountCents > expenseTotalCents;
          const expenseFinalAmount = Math.max(
            0,
            expenseTotalCents - partyAmountCents - driverAmountCents,
          ) / 100;

          return (
            <section
              key={index}
              className="relative space-y-5 rounded-2xl border border-[#e7dfcd] bg-[#fdfbf6] p-4 sm:p-5"
            >
              {safeExpenseItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveExpense(index)}
                  className="absolute right-3 top-3 rounded-full border border-rose-100 bg-rose-50 p-1.5 text-rose-500 shadow-sm transition-colors hover:bg-rose-100"
                  aria-label={`Remove expense ${index + 1}`}
                >
                  <FaTimes size={10} />
                </button>
              )}
              <div className="flex items-center gap-3 pr-10">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lux-emerald text-sm font-black text-white shadow-md shadow-lux-emerald/15">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-serif text-base font-semibold text-lux-ink">
                    Expense Details
                  </h3>
                  <p className="text-xs text-lux-muted">Seller, source and basic voucher information</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#eee6d4] bg-white p-3 md:grid-cols-2 lg:grid-cols-3 sm:p-4">
                <div className="md:col-span-2 lg:col-span-3">
                  <p className="mb-1 text-sm font-medium text-lux-ink">
                    Expense Description <span className="text-rose-600">*</span>
                  </p>
                  <DataDropdown
                    options={[
                      ...descriptionOptions,
                      ...(expense.description &&
                      !descriptionOptions.some(
                        (option) => option.value === expense.description,
                      )
                        ? [
                            {
                              value: expense.description,
                              label: `${expense.description} (existing)`,
                            },
                          ]
                        : []),
                    ]}
                    selectedOptions={expense.description}
                    onChange={(option) =>
                      onExpenseChange(index, "description", option?.value || "")
                    }
                    required
                    placeholder="Select expense description..."
                  />
                </div>
                <DataDropdown
                  label="Seller Name"
                  options={sellerOptions}
                  selectedOptions={sellerOptions.find(
                    (option) => option.value === expense.seller,
                  )}
                  onChange={(option) => {
                    onExpenseChange(index, "seller", option?.value || "");
                    onExpenseChange(index, "sellerCompany", "");
                  }}
                  required
                  placeholder="Select seller..."
                />
                <DataDropdown
                  label="Seller Company"
                  options={companyOptions}
                  selectedOptions={companyOptions.find(
                    (option) => option.value === expense.sellerCompany,
                  )}
                  onChange={(option) =>
                    onExpenseChange(
                      index,
                      "sellerCompany",
                      option?.value || "",
                    )
                  }
                  required
                  disabled={!expense.seller}
                  placeholder="Select company..."
                />
                <DataDropdown
                  label="Received From"
                  options={expenseReceivedFromOptions}
                  selectedOptions={expenseReceivedFromOptions.find(
                    (option) => option.value === expense.receivedFrom,
                  )}
                  onChange={(option) =>
                    onExpenseChange(
                      index,
                      "receivedFrom",
                      option?.value || "",
                    )
                  }
                  required
                />
                <DataInput
                  label="Added By"
                  value={
                    editingExpenseId
                      ? expense.createdByName || user?.name || "Current user"
                      : user?.name || "Current user"
                  }
                  readOnly
                />
                {isAdmin && (
                  <DataDropdown
                    label="Assign to Employee"
                    options={assignableEmployeeOptions}
                    selectedOptions={assignableEmployeeOptions.find(
                      (option) => option.value === expense.employeeId,
                    )}
                    onChange={(option) =>
                      onExpenseChange(
                        index,
                        "employeeId",
                        option?.value || "",
                      )
                    }
                    required
                    placeholder="Select employee..."
                  />
                )}
                <DataInput
                  label="Voucher No."
                  value={
                    editingExpenseId
                      ? safeRequests.find(
                        (request) => request._id === editingExpenseId,
                      )?.voucherNumber || "Existing voucher"
                      : "Assigned automatically in serial order"
                  }
                  readOnly
                />
              </div>

              <div className="space-y-3 rounded-xl border border-[#eee6d4] bg-white p-3 sm:p-4">
                <div>
                  <h4 className="font-serif text-sm font-semibold text-lux-ink">Additional Details</h4>
                  <p className="mt-0.5 text-xs text-lux-muted">Optional transport and weight information</p>
                </div>
                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["rejectedLorryNo", "Reject Lorry No"],
                    ["loading", "Loading"],
                    ["unloading", "Unloading"],
                    ["balance", "Balance"],
                    ["netWeight", "Net Weight"],
                    ["newLorryNo", "New Lorry No"],
                    ["newWeight", "New Weight"],
                    ["challanWeight", "Challan Weight"],
                  ].map(([field, label]) => (
                    <DataInput
                      key={field}
                      label={label}
                      value={expense[field] || ""}
                      onChange={(event) =>
                        onExpenseChange(index, field, event.target.value)
                      }
                      placeholder={`Enter ${label.toLowerCase()}...`}
                      maxLength={100}
                    />
                  ))}
                  <DataDropdown
                    label="Consignee"
                    options={consigneeOptions}
                    selectedOptions={consigneeOptions.find(
                      (option) => option.value === expense.consignee,
                    )}
                    onChange={(option) =>
                      onExpenseChange(index, "consignee", option?.value || "")
                    }
                    placeholder="Select consignee..."
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[#eee6d4] bg-white p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-serif text-sm font-semibold text-lux-ink">Expense Items</h4>
                    <p className="mt-0.5 text-xs text-lux-muted">Category, quantity and amount</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddLineItem(index)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-lux-emerald/20 bg-lux-emerald/5 px-3 py-2 text-xs font-bold uppercase tracking-widest text-lux-emerald transition hover:bg-lux-emerald/10"
                  >
                    <FaPlus size={10} /> Add Item
                  </button>
                </div>
                {expenseLineItems.map((item, itemIndex) => (
                  <div
                    key={itemIndex}
                    className="relative grid grid-cols-1 items-end gap-3 rounded-xl border border-[#eee6d4] bg-lux-ivory/40 p-3 pt-10 sm:grid-cols-2 sm:pt-3 lg:grid-cols-4"
                  >
                    <span className="absolute left-3 top-3 text-[10px] font-black uppercase tracking-widest text-lux-muted sm:hidden">
                      Item {itemIndex + 1}
                    </span>
                    {expenseLineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveLineItem(index, itemIndex)}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-rose-100 bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                        aria-label={`Remove item ${itemIndex + 1}`}
                      >
                        <FaTimes size={12} />
                      </button>
                    )}
                    <DataDropdown
                      label="Expense Category"
                      options={categoryOptions}
                      selectedOptions={categoryOptions.find(
                        (option) => option.value === item.category,
                      )}
                      onChange={(option) =>
                        onLineItemChange(
                          index,
                          itemIndex,
                          "category",
                          option?.value || "",
                        )
                      }
                      required
                    />
                    <DataInput
                      label="Quantity"
                      inputType="number"
                      min="0.01"
                      step="any"
                      value={item.quantity ?? "1"}
                      onChange={(event) =>
                        onLineItemChange(
                          index,
                          itemIndex,
                          "quantity",
                          event.target.value,
                        )
                      }
                      required
                    />
                    <DataInput
                      label="Amount per Unit (Rs.)"
                      inputType="number"
                      min="0.01"
                      step="0.01"
                      value={item.amount}
                      onChange={(event) =>
                        onLineItemChange(
                          index,
                          itemIndex,
                          "amount",
                          event.target.value,
                        )
                      }
                      required
                    />
                    <DataInput
                      label="Line Total (Rs.)"
                      inputType="number"
                      value={calculateLineTotal(item)}
                      readOnly
                    />
                  </div>
                ))}
              </div>
              <div className={`grid grid-cols-1 gap-3 ${canManageRecoveryAmounts ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-1"}`}>
                <div>
                  <DataInput
                    label="Total Amount (Rs.)"
                    inputType="number"
                    value={expenseTotal.toFixed(2)}
                    readOnly
                  />
                </div>
                {canManageRecoveryAmounts && (
                  <>
                    <DataInput
                      label="Received from Party (Rs.)"
                      inputType="number"
                      min="0"
                      step="0.01"
                      value={expense.receivedFromParty ?? "0"}
                      onChange={(event) =>
                        onExpenseChange(index, "receivedFromParty", event.target.value)
                      }
                    />
                    <DataInput
                      label="Received from Driver (Rs.)"
                      inputType="number"
                      min="0"
                      step="0.01"
                      value={expense.receivedFromDriver ?? "0"}
                      onChange={(event) =>
                        onExpenseChange(index, "receivedFromDriver", event.target.value)
                      }
                    />
                    <div>
                      <DataInput
                        label="Final Amount (Rs.)"
                        inputType="number"
                        value={expenseFinalAmount.toFixed(2)}
                        readOnly
                      />
                      {hasInvalidRecoveryAmounts && (
                        <p className="-mt-3 mb-4 text-xs font-semibold text-rose-600">
                          Received amounts cannot exceed the total amount.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </section>
          );
        })}

        <div className="sticky bottom-3 z-10 flex flex-col items-stretch gap-3 rounded-2xl border border-[#e7dfcd] bg-white/95 p-3 shadow-[0_12px_30px_rgba(41,77,65,0.12)] backdrop-blur sm:flex-row sm:items-end sm:justify-end">
          <div className="w-full sm:w-56">
            <DataInput
              label="Overall Total Amount (Rs.)"
              inputType="number"
              value={allExpensesTotal.toFixed(2)}
              readOnly
            />
          </div>
          {canManageRecoveryAmounts && (
            <div className="w-full sm:w-56">
              <DataInput
                label="Overall Final Amount (Rs.)"
                inputType="number"
                value={allExpensesFinalTotal.toFixed(2)}
                readOnly
              />
            </div>
          )}
          <Buttons
            type="submit"
            label={
              isSubmittingRequest
                ? editingExpenseId
                  ? "Saving..."
                  : "Submitting..."
                : editingExpenseId
                  ? "Save Changes"
                  : "Send for Approval"
            }
            variant="primary"
            disabled={isSubmittingRequest}
          />
        </div>
      </form>
    </section>
  );
};

export default ExpenseEntryForm;
