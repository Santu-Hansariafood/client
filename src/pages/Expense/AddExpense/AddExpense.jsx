import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import { FaMoneyBillWave } from "react-icons/fa";
import api from "../../../utils/apiClient/apiClient";
import { useAuth } from "../../../context/AuthContext/AuthContext";
import ExpenseEntryForm from "./components/ExpenseEntryForm";
import useExpenseData from "./hooks/useExpenseData";
import { calculateTotalAmount } from "./utils/expenseCalculations";
import { getCurrentFinancialYear } from "./utils/financialYear";

const createEmptyExpense = () => ({
  seller: "",
  sellerCompany: "",
  consignee: "",
  receivedFrom: "",
  description: "",
  rejectedLorryNo: "",
  loading: "",
  unloading: "",
  balance: "",
  netWeight: "",
  newLorryNo: "",
  newWeight: "",
  challanWeight: "",
  employeeId: "",
  createdByName: "",
  receivedFromParty: "0",
  receivedFromDriver: "0",
  items: [{ category: "", quantity: "1", amount: "" }],
});

const AddExpense = () => {
  const location = useLocation();
  const { userRole, user } = useAuth();
  const isAdmin = userRole === "Admin";
  const canManageRecoveryAmounts =
    isAdmin || user?.expenseApprovalAuthority === true;
  const canManageExpenses =
    isAdmin ||
    (userRole === "Employee" &&
      (user?.allowedPermissions || []).some((permission) => {
        if (typeof permission !== "string") return false;
        const normalizedPermission = permission.startsWith("/")
          ? permission
          : `/${permission}`;
        return normalizedPermission === "/expense/add";
      }));
  const page = 1;
  const [filters] = useState({
    employeeId: "",
    startDate: "",
    endDate: "",
    status: "",
    financialYear: String(getCurrentFinancialYear()),
  });
  const [expenseItems, setExpenseItems] = useState([createEmptyExpense()]);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState("");
  const expenseFormRef = useRef(null);
  const limit = 10;

  const {
    categories,
    consignees,
    employees,
    fetchRequests,
    requests,
    sellers,
  } = useExpenseData({ canManageExpenses, page, limit, filters });

  const addExpenseItem = () => {
    setExpenseItems((current) => [...current, createEmptyExpense()]);
  };

  const removeExpenseItem = (index) => {
    setExpenseItems((current) =>
      current.length > 1 ? current.filter((_, itemIndex) => itemIndex !== index) : current,
    );
  };

  const handleExpenseChange = (expenseIndex, field, value) => {
    setExpenseItems((current) =>
      current.map((expense, index) =>
        index === expenseIndex ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const handleLineItemChange = (expenseIndex, itemIndex, field, value) => {
    setExpenseItems((current) =>
      current.map((expense, index) =>
        index === expenseIndex
          ? {
              ...expense,
              items: expense.items.map((item, lineIndex) =>
                lineIndex === itemIndex ? { ...item, [field]: value } : item,
              ),
            }
          : expense,
      ),
    );
  };

  const addLineItem = (expenseIndex) => {
    setExpenseItems((current) =>
      current.map((expense, index) =>
        index === expenseIndex
          ? {
              ...expense,
              items: [
                ...expense.items,
                { category: "", quantity: "1", amount: "" },
              ],
            }
          : expense,
      ),
    );
  };

  const removeLineItem = (expenseIndex, itemIndex) => {
    setExpenseItems((current) =>
      current.map((expense, index) =>
        index === expenseIndex && expense.items.length > 1
          ? {
              ...expense,
              items: expense.items.filter((_, lineIndex) => lineIndex !== itemIndex),
            }
          : expense,
      ),
    );
  };

  const handleRequestSubmit = async (event) => {
    event.preventDefault();
    const isValid = expenseItems.every(
      (expense) =>
        expense.seller &&
        expense.sellerCompany &&
        expense.receivedFrom &&
        typeof expense.description === "string" &&
        expense.description.trim() &&
        (!isAdmin || expense.employeeId) &&
        expense.items.length > 0 &&
        expense.items.every(
          (item) =>
            item.category &&
            Number.isFinite(Number(item.quantity ?? 1)) &&
            Number(item.quantity ?? 1) > 0 &&
            Number.isFinite(Number(item.amount)) &&
            Number(item.amount) > 0,
        ),
    );
    if (!isValid) {
      toast.error(
        isAdmin
          ? "Select an employee and complete the expense description and item fields"
          : "Complete seller details, expense description, and all expense item fields",
      );
      return;
    }

    const hasValidRecoveryAmounts =
      !canManageRecoveryAmounts ||
      expenseItems.every((expense) => {
        const partyAmount = Number(expense.receivedFromParty ?? 0);
        const driverAmount = Number(expense.receivedFromDriver ?? 0);
        const partyCents = Math.round(partyAmount * 100);
        const driverCents = Math.round(driverAmount * 100);
        const totalCents = Math.round(
          calculateTotalAmount(expense.items) * 100,
        );
        return (
          Number.isFinite(partyAmount) &&
          Number.isFinite(driverAmount) &&
          Number.isSafeInteger(partyCents) &&
          Number.isSafeInteger(driverCents) &&
          partyCents >= 0 &&
          driverCents >= 0 &&
          partyCents + driverCents <= totalCents
        );
      });
    if (!hasValidRecoveryAmounts) {
      toast.error(
        "Received amounts cannot be negative or exceed the total expense amount",
      );
      return;
    }

    setIsSubmittingRequest(true);
    try {
      if (editingExpenseId) {
        await api.put(`/expense-requests/${editingExpenseId}`, {
          expense: expenseItems[0],
        });
        toast.success("Expense updated successfully");
        setEditingExpenseId("");
      } else {
        const response = await api.post("/expense-requests", {
          expenses: expenseItems,
        });
        const vouchers = (response.data || [])
          .map((expense) => expense.voucherNumber)
          .filter(Boolean)
          .join(", ");
        toast.success(
          vouchers
            ? `Expense(s) submitted. Voucher No.: ${vouchers}`
            : "Expense(s) submitted successfully",
        );
      }
      setExpenseItems([createEmptyExpense()]);
      await fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to submit request");
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleEditExpense = (request) => {
    const requestSellerId =
      typeof request.seller === "object" ? request.seller?._id : request.seller;
    const items =
      request.lineItems?.length > 0
        ? request.lineItems.map((item) => ({
            category:
              typeof item.category === "object"
                ? item.category?._id
                : item.category || "",
            quantity: String(item.quantity ?? 1),
            amount: String(item.amount ?? ""),
          }))
        : [
            {
              category:
                typeof request.category === "object"
                  ? request.category?._id
                  : request.category || "",
              quantity: "1",
              amount: String(request.amount ?? ""),
            },
          ];

    setExpenseItems([
      {
        seller: requestSellerId || "",
        sellerCompany: request.sellerCompany || "",
        consignee:
          typeof request.consignee === "object"
            ? request.consignee?._id || ""
            : request.consignee || "",
        receivedFrom: request.receivedFrom || "",
        description: request.description || "",
        rejectedLorryNo: request.transportDetails?.rejectedLorryNo || "",
        loading: request.transportDetails?.loading || "",
        unloading: request.transportDetails?.unloading || "",
        balance: request.transportDetails?.balance || "",
        netWeight: request.transportDetails?.netWeight || "",
        newLorryNo: request.transportDetails?.newLorryNo || "",
        newWeight: request.transportDetails?.newWeight || "",
        challanWeight: request.transportDetails?.challanWeight || "",
        createdByName: request.createdBy?.name || request.employee?.name || "",
        receivedFromParty: String(request.receivedFromParty ?? 0),
        receivedFromDriver: String(request.receivedFromDriver ?? 0),
        employeeId:
          request.employee?._id ||
          (typeof request.employee === "string" ? request.employee : ""),
        items,
      },
    ]);
    setEditingExpenseId(request._id);
    requestAnimationFrame(() =>
      expenseFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      }),
    );
  };

  const cancelEdit = () => {
    setEditingExpenseId("");
    setExpenseItems([createEmptyExpense()]);
  };

  useEffect(() => {
    if (location.state?.expenseRequest) {
      handleEditExpense(location.state.expenseRequest);
    }
  }, [location.state]);

  return (
    <AdminPageShell
      title="Expense Management"
      subtitle="Create and submit expense vouchers"
      icon={FaMoneyBillWave}
      noContentCard
      showRefresh={false}
      contentClassName="max-w-6xl"
    >
      <div className="space-y-8">
        <ExpenseEntryForm
          isAdmin={isAdmin}
          canManageRecoveryAmounts={canManageRecoveryAmounts}
          user={user}
          categories={categories}
          consignees={consignees}
          sellers={sellers}
          employees={employees}
          requests={requests}
          expenseItems={expenseItems}
          isSubmittingRequest={isSubmittingRequest}
          editingExpenseId={editingExpenseId}
          expenseFormRef={expenseFormRef}
          onSubmit={handleRequestSubmit}
          onCancelEdit={cancelEdit}
          onAddExpense={addExpenseItem}
          onRemoveExpense={removeExpenseItem}
          onExpenseChange={handleExpenseChange}
          onLineItemChange={handleLineItemChange}
          onAddLineItem={addLineItem}
          onRemoveLineItem={removeLineItem}
        />
      </div>
    </AdminPageShell>
  );
};

export default AddExpense;
