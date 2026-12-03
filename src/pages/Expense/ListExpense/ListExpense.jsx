import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import { FaMoneyBillWave } from "react-icons/fa";
import { useAuth } from "../../../context/AuthContext/AuthContext";
import ExpenseRequestsPanel from "../AddExpense/components/ExpenseRequestsPanel";
import useExpenseData from "../AddExpense/hooks/useExpenseData";
import useExpenseDocuments from "../AddExpense/hooks/useExpenseDocuments";
import {
  formatFinancialYear,
  getCurrentFinancialYear,
} from "../AddExpense/utils/financialYear";

const ListExpense = () => {
  const { userRole, user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = userRole === "Admin";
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
    handleStatusUpdate,
    requests,
    total,
    trackedAmount,
  } = useExpenseData({ canManageExpenses, page, limit, filters });
  const {
    downloadExpenseVoucher,
    exportExcel,
    exportPdf,
    shareExpenseVoucher,
  } = useExpenseDocuments({ canManageExpenses, filters, employees });

  return (
    <AdminPageShell title="Expense List" icon={FaMoneyBillWave}>
      <ExpenseRequestsPanel
        isAdmin={isAdmin}
        canManageExpenses={canManageExpenses}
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
        onEdit={(request) =>
          navigate("/expense/add", { state: { expenseRequest: request } })
        }
        onDownloadVoucher={downloadExpenseVoucher}
        onShareVoucher={shareExpenseVoucher}
        onStatusUpdate={handleStatusUpdate}
        currentUserId={user?._id || user?.id}
      />
    </AdminPageShell>
  );
};

export default ListExpense;
