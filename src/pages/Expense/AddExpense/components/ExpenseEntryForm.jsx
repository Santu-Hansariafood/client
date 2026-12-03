import { useId, useState } from "react";
import { toast } from "react-toastify";
import {
  FaPaperPlane,
  FaPlus,
  FaSpinner,
  FaTimes,
} from "react-icons/fa";
import api from "../../../../utils/apiClient/apiClient";
import {
  calculateLineTotal,
  calculateTotalAmount,
} from "../utils/expenseCalculations";

const controlClassName =
  "block min-h-12 w-full rounded-xl border border-[#e6dcc4] bg-white px-3.5 py-3 text-sm font-medium text-lux-ink outline-none transition duration-200 placeholder:text-lux-muted/80 hover:border-[#dccfa8] focus:border-lux-gold focus:ring-4 focus:ring-lux-gold/15 disabled:cursor-not-allowed disabled:bg-lux-ivory disabled:opacity-60 read-only:bg-lux-ivory/70 read-only:text-lux-muted";

const sortOptions = (options) =>
  options.sort((left, right) =>
    String(left.label || "").localeCompare(String(right.label || "")),
  );

const ExpenseField = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  disabled = false,
  readOnly = false,
  min,
  max,
  step,
  maxLength,
}) => {
  const id = useId();

  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-lux-muted"
      >
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        className={controlClassName}
      />
    </div>
  );
};

const ExpenseSelect = ({
  label,
  value,
  options,
  onChange,
  placeholder = "Select...",
  required = false,
  disabled = false,
}) => {
  const id = useId();

  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-lux-muted"
      >
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      <select
        id={id}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
        className={controlClassName}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

const ExpenseCategoryField = ({
  options,
  value,
  onChange,
  onRefreshCategories,
  canCreateCategory,
}) => {
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [createdCategory, setCreatedCategory] = useState(null);
  const selectOptions =
    createdCategory &&
    !options.some((option) => option.value === createdCategory._id)
      ? sortOptions([
          ...options,
          { value: createdCategory._id, label: createdCategory.name },
        ])
      : options;

  const addCategory = async () => {
    const name = categoryName.trim();
    if (!name || isSavingCategory) return;

    setIsSavingCategory(true);
    try {
      const response = await api.post("/expense-categories", { name });
      const refreshedCategories = await onRefreshCategories?.();
      setCreatedCategory(refreshedCategories ? null : response.data);
      if (response.data?._id) onChange(response.data._id);
      setCategoryName("");
      setIsAddingCategory(false);
      toast.success("Category added and selected");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add category");
    } finally {
      setIsSavingCategory(false);
    }
  };

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <ExpenseSelect
            label="Expense Category"
            options={selectOptions}
            value={value}
            onChange={onChange}
            required
          />
        </div>
        {canCreateCategory && (
          <button
            type="button"
            onClick={() => setIsAddingCategory((current) => !current)}
            aria-expanded={isAddingCategory}
            aria-label={isAddingCategory ? "Cancel adding category" : "Add a category"}
            className="mb-0.5 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-lux-emerald/20 bg-lux-emerald/5 px-3 text-xs font-bold text-lux-emerald transition duration-200 hover:bg-lux-emerald/10 focus:outline-none focus:ring-4 focus:ring-lux-gold/15"
          >
            {isAddingCategory ? <FaTimes size={12} /> : <FaPlus size={12} />}
            <span className="sm:hidden">{isAddingCategory ? "Cancel" : "Add"}</span>
            <span className="hidden sm:inline">
              {isAddingCategory ? "Cancel" : "Add category"}
            </span>
          </button>
        )}
      </div>
      {isAddingCategory && (
        <div
          className="animate-fade-in rounded-xl border border-lux-emerald/15 bg-white p-3"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCategory();
            }
          }}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <ExpenseField
                label="New category name"
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="e.g. Fuel"
                maxLength={60}
              />
            </div>
            <button
              type="button"
              onClick={addCategory}
              disabled={!categoryName.trim() || isSavingCategory}
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-lux-emerald px-4 text-xs font-bold uppercase tracking-wider text-white transition duration-200 hover:bg-lux-deep focus:outline-none focus:ring-4 focus:ring-lux-gold/20 disabled:cursor-not-allowed disabled:opacity-50 sm:mb-0.5 sm:w-auto"
            >
              {isSavingCategory ? (
                <FaSpinner className="animate-spin" />
              ) : (
                <FaPlus size={12} />
              )}
              Add Category
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const ExpenseEntryForm = ({
  isAdmin,
  user,
  categories = [],
  onRefreshCategories,
  sellers = [],
  employees = [],
  approvers = [],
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
  const safeSellers = Array.isArray(sellers) ? sellers : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];
  const safeApprovers = Array.isArray(approvers) ? approvers : [];
  const safeRequests = Array.isArray(requests) ? requests : [];
  const safeExpenseItems = Array.isArray(expenseItems) ? expenseItems : [];
  const categoryOptions = sortOptions(
    safeCategories.map((category) => ({
      value: category._id,
      label: category.name,
    })),
  );
  const sellerOptions = sortOptions(
    safeSellers.map((seller) => ({
      value: seller._id,
      label: seller.sellerName,
    })),
  );
  const receivedFromOptions = sortOptions([
    { value: "Seller", label: "Seller" },
    { value: "Office", label: "Office" },
  ]);
  const assignableEmployeeOptions = sortOptions(
    safeEmployees
      .filter((employee) => employee.status === "Active")
      .map((employee) => ({
        value: employee._id,
        label: `${employee.name}${employee.employeeId ? ` (${employee.employeeId})` : ""}`,
      })),
  );
  const approverOptions = sortOptions(
    safeApprovers.map((approver) => ({
      value: approver._id,
      label: `${approver.name}${approver.email ? ` (${approver.email})` : ""}`,
    })),
  );
  const allExpensesTotal = calculateTotalAmount(
    safeExpenseItems.flatMap((expense) =>
      Array.isArray(expense.items) ? expense.items : [],
    ),
  );

  return (
    <section className="space-y-5 rounded-2xl border border-[#ece4d2] bg-lux-ivory p-3.5 sm:space-y-6 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-lux-ink sm:text-xl">
          <FaPaperPlane className="text-sm text-lux-emerald" />{" "}
          {editingExpenseId ? "Edit Expense Voucher" : "Create Expense"}
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          {editingExpenseId ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-lux-muted transition duration-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-4 focus:ring-rose-500/15"
            >
              Cancel Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-lux-cream px-4 py-2 text-xs font-bold uppercase tracking-widest text-lux-emerald shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-lux-gold/15"
            >
              <FaPlus size={12} /> Add Another Expense
            </button>
          )}
        </div>
      </div>

      <form
        ref={expenseFormRef}
        onSubmit={onSubmit}
        className="space-y-4 sm:space-y-6"
      >
        {safeExpenseItems.map((expense, index) => {
          const expenseLineItems = Array.isArray(expense.items)
            ? expense.items
            : [];
          const selectedSeller = safeSellers.find(
            (seller) => seller._id === expense.seller,
          );
          const companyOptions = sortOptions(
            (selectedSeller?.companies || []).map((company) => ({
              value: company,
              label: company,
            })),
          );
          const expenseTotal = calculateTotalAmount(expenseLineItems);

          return (
            <section
              key={index}
              className="animate-fade-in relative space-y-4 rounded-2xl border border-[#ece4d2] bg-lux-cream p-3.5 transition-shadow duration-300 hover:shadow-md sm:space-y-5 sm:p-5"
            >
              {safeExpenseItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveExpense(index)}
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-rose-100 bg-rose-50 text-rose-500 shadow-sm transition duration-200 hover:rotate-90 hover:bg-rose-100 focus:outline-none focus:ring-4 focus:ring-rose-500/15"
                  aria-label={`Remove expense ${index + 1}`}
                >
                  <FaTimes size={10} />
                </button>
              )}
              <h3 className="font-serif font-semibold text-lux-ink">
                Expense {index + 1}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <ExpenseSelect
                  label="Seller Name"
                  options={sellerOptions}
                  value={expense.seller}
                  onChange={(value) => {
                    onExpenseChange(index, "seller", value);
                    onExpenseChange(index, "sellerCompany", "");
                  }}
                  required
                  placeholder="Select seller..."
                />
                <ExpenseSelect
                  label="Seller Company"
                  options={companyOptions}
                  value={expense.sellerCompany}
                  onChange={(value) =>
                    onExpenseChange(
                      index,
                      "sellerCompany",
                      value,
                    )
                  }
                  required
                  disabled={!expense.seller}
                  placeholder="Select company..."
                />
                <ExpenseSelect
                  label="Received From"
                  options={receivedFromOptions}
                  value={expense.receivedFrom}
                  onChange={(value) =>
                    onExpenseChange(
                      index,
                      "receivedFrom",
                      value,
                    )
                  }
                  required
                />
                <ExpenseField
                  label="Added By"
                  value={
                    editingExpenseId
                      ? expense.createdByName || user?.name || "Current user"
                      : user?.name || "Current user"
                  }
                  readOnly
                />
                {isAdmin && (
                  <ExpenseSelect
                    label="Assign to Employee"
                    options={assignableEmployeeOptions}
                    value={expense.employeeId}
                    onChange={(value) =>
                      onExpenseChange(
                        index,
                        "employeeId",
                        value,
                      )
                    }
                    required
                    placeholder="Select employee..."
                  />
                )}
                {isAdmin && (
                  <ExpenseSelect
                    label="Approving Admin"
                    options={approverOptions}
                    value={expense.assignedApproverId}
                    onChange={(value) =>
                      onExpenseChange(
                        index,
                        "assignedApproverId",
                        value,
                      )
                    }
                    required
                    placeholder="Select approving Admin..."
                  />
                )}
                <ExpenseField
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
                <ExpenseField
                  label="Expense Description"
                  value={expense.description}
                  onChange={(event) =>
                    onExpenseChange(index, "description", event.target.value)
                  }
                  placeholder="Enter a description..."
                />
              </div>

              <div className="space-y-3">
                <h4 className="font-serif text-sm font-semibold text-lux-ink">
                  Additional Details <span className="font-normal text-lux-muted">(Optional)</span>
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                    <ExpenseField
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
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h4 className="font-serif text-sm font-semibold text-lux-ink">
                    Expense Items
                  </h4>
                  <button
                    type="button"
                    onClick={() => onAddLineItem(index)}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#e4dbc6] bg-white px-3 py-2 text-xs font-bold uppercase tracking-widest text-lux-emerald transition duration-200 hover:border-lux-emerald/30 hover:bg-lux-emerald/5 focus:outline-none focus:ring-4 focus:ring-lux-gold/15 sm:w-auto"
                  >
                    <FaPlus size={10} /> Add Item
                  </button>
                </div>
                {expenseLineItems.map((item, itemIndex) => (
                  <div
                    key={itemIndex}
                    className="space-y-3 rounded-xl border border-[#ece4d2] bg-white p-3 transition-shadow duration-200 hover:shadow-sm sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
                        Item {itemIndex + 1}
                      </p>
                      {expenseLineItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveLineItem(index, itemIndex)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-rose-600 transition duration-200 hover:bg-rose-50 focus:outline-none focus:ring-4 focus:ring-rose-500/15"
                          aria-label={`Remove item ${itemIndex + 1}`}
                        >
                          <FaTimes size={12} />
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                      <ExpenseCategoryField
                        options={categoryOptions}
                        value={item.category}
                        onChange={(value) =>
                          onLineItemChange(index, itemIndex, "category", value)
                        }
                        onRefreshCategories={onRefreshCategories}
                        canCreateCategory={isAdmin}
                      />
                      <ExpenseField
                        label="Quantity"
                        type="number"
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
                      <ExpenseField
                        label="Amount per Unit (Rs.)"
                        type="number"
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
                      <div className="xl:col-span-2">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ExpenseField
                            label="Item Description"
                            value={item.description}
                            onChange={(event) =>
                              onLineItemChange(
                                index,
                                itemIndex,
                                "description",
                                event.target.value,
                              )
                            }
                            placeholder="Optional item details..."
                          />
                          <ExpenseField
                            label="Line Total (Rs.)"
                            value={calculateLineTotal(item)}
                            readOnly
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <div className="w-full sm:max-w-xs">
                  <ExpenseField
                    label="Total Amount (Rs.)"
                    value={expenseTotal.toFixed(2)}
                    readOnly
                  />
                </div>
              </div>
            </section>
          );
        })}

        <div className="flex flex-col gap-3 border-t border-[#ece4d2] pt-4 sm:items-end">
          <div className="w-full sm:max-w-xs">
            <ExpenseField
              label="Overall Total Amount (Rs.)"
              value={allExpensesTotal.toFixed(2)}
              readOnly
            />
          </div>
          <button
            type="submit"
            disabled={isSubmittingRequest}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-lux-emerald to-lux-deep px-5 py-3 text-sm font-bold text-lux-cream shadow-[0_10px_24px_-10px_rgba(6,95,70,0.5)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-lux-gold/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-52"
          >
            {isSubmittingRequest ? (
              <FaSpinner className="animate-spin" />
            ) : (
              <FaPaperPlane />
            )}
            <span>
              {isSubmittingRequest
                ? editingExpenseId
                  ? "Saving..."
                  : "Submitting..."
                : editingExpenseId
                  ? "Save Changes"
                  : "Send for Approval"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
};

export default ExpenseEntryForm;
