import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaMoneyBillWave } from "react-icons/fa";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import { useAuth } from "../../../context/AuthContext/AuthContext";
import ExpenseRequestsPanel from "../AddExpense/components/ExpenseRequestsPanel";
import useExpenseData from "../AddExpense/hooks/useExpenseData";
import useExpenseDocuments from "../AddExpense/hooks/useExpenseDocuments";
import {
  formatFinancialYear,
  getCurrentFinancialYear,
} from "../AddExpense/utils/financialYear";

const ListExpense = () => {
  const navigate = useNavigate();
  const { userRole, user } = useAuth();
  const isAdmin = userRole === "Admin";
  const expenseApprovalAuthority =
    isAdmin || user?.expenseApprovalAuthority === true;
  const canManageExpenses =
    isAdmin ||
    (user?.allowedPermissions || []).some((permission) =>
      String(permission).replace(/^\/?/, "/") === "/expense/add"
    );
  const canAccessExpenseForm =
    isAdmin ||
    (user?.allowedPermissions || []).length === 0 ||
    (user?.allowedPermissions || []).some(
      (permission) =>
        String(permission).replace(/^\/?/, "/") === "/expense/add",
    );
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    employeeId: "",
    startDate: "",
    endDate: "",
    status: "",
    financialYear: String(getCurrentFinancialYear()),
  });
  const limit = 10;
  const {
    employees,
    financialYears,
    handleRecoveryUpdate,
    handleStatusUpdate,
    requests,
    total,
    trackedAmount,
  } = useExpenseData({
    canManageExpenses: canManageExpenses || expenseApprovalAuthority,
    loadExpenseEntryOptions: false,
    page,
    limit,
    filters,
  });
  const {
    downloadExpenseVoucher,
    exportExcel,
    exportPdf,
    shareExpenseVoucher,
  } = useExpenseDocuments({
    canManageExpenses: canManageExpenses || expenseApprovalAuthority,
    filters,
    employees,
  });

  const handleEdit = (request) => {
    navigate("/expense/add", { state: { expenseRequest: request } });
  };

  return (
    <AdminPageShell title="Expense Requests" icon={FaMoneyBillWave}>
      <ExpenseRequestsPanel
        isAdmin={expenseApprovalAuthority}
        canManageExpenses={canManageExpenses}
        canAccessExpenseForm={canAccessExpenseForm}
        employees={employees}
        financialYears={(Array.isArray(financialYears) ? financialYears : []).map((year) => ({
          value: String(year),
          label: formatFinancialYear(year),
        }))}
        filters={filters}
        setFilters={setFilters}
        requests={requests}
        total={total}
        trackedAmount={trackedAmount}
        page={page}
        limit={limit}
        setPage={setPage}
        onExportExcel={exportExcel}
        onExportPdf={exportPdf}
        onEdit={handleEdit}
        onDownloadVoucher={downloadExpenseVoucher}
        onShareVoucher={shareExpenseVoucher}
        onStatusUpdate={handleStatusUpdate}
        onRecoveryUpdate={handleRecoveryUpdate}
        expenseApprovalAuthority={expenseApprovalAuthority}
      />
    </AdminPageShell>
  );
};

export default ListExpense;
