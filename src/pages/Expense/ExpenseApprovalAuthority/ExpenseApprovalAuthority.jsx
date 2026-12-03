import { useCallback, useEffect, useState } from "react";
import { FaUserCheck } from "react-icons/fa";
import { toast } from "react-toastify";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import Tables from "../../../common/Tables/Tables";
import Loading from "../../../common/Loading/Loading";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";

const ExpenseApprovalAuthority = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/employees", {
        params: { page: 1, limit: 1000 },
      });
      setEmployees(response.data?.data || []);
    } catch {
      toast.error("Failed to fetch employees");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const updateAuthority = async (employee, isAuthorized) => {
    setUpdatingId(employee._id);
    try {
      await api.put(`/employees/${employee._id}`, {
        expenseApprovalAuthority: isAuthorized,
      });
      clearApiCache();
      setEmployees((current) =>
        current.map((item) =>
          item._id === employee._id
            ? { ...item, expenseApprovalAuthority: isAuthorized }
            : item,
        ),
      );
      toast.success(
        isAuthorized
          ? `${employee.name} assigned as approval authority`
          : `${employee.name} approval authority removed`,
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to update approval authority",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const headers = [
    "Sl No",
    "Employee",
    "Employee ID",
    "Email",
    "Status",
    "Approval Authority",
  ];
  const rows = employees.map((employee, index) => [
    index + 1,
    <div key={`name-${employee._id}`}>
      <div className="font-bold text-lux-ink">{employee.name}</div>
      {employee.mobile && (
        <div className="text-xs text-lux-muted">{employee.mobile}</div>
      )}
    </div>,
    employee.employeeId || "-",
    employee.email || "-",
    <span
      key={`status-${employee._id}`}
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
        employee.status === "Active"
          ? "border-emerald-200 bg-emerald-100 text-emerald-700"
          : "border-[#e6dcc4] bg-[#f2eee2] text-lux-muted"
      }`}
    >
      {employee.status || "Inactive"}
    </span>,
    <div
      key={`authority-${employee._id}`}
      className="flex items-center gap-2"
    >
      <button
        type="button"
        onClick={() => updateAuthority(employee, true)}
        disabled={
          updatingId === employee._id ||
          employee.expenseApprovalAuthority === true
        }
        className="rounded-lg border border-lux-emerald/20 bg-lux-emerald/5 px-3 py-2 text-xs font-bold text-lux-emerald transition hover:bg-lux-emerald/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Assign
      </button>
      {employee.expenseApprovalAuthority === true && (
        <button
          type="button"
          onClick={() => updateAuthority(employee, false)}
          disabled={updatingId === employee._id}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Remove
        </button>
      )}
    </div>,
  ]);

  return (
    <AdminPageShell
      title="Expense Approval Authority"
      subtitle="Assign employees who can approve or reject expense vouchers"
      icon={FaUserCheck}
      onRefresh={fetchEmployees}
      showRefresh
      showBack
    >
      {loading ? (
        <Loading />
      ) : (
        <Tables headers={headers} rows={rows} />
      )}
    </AdminPageShell>
  );
};

export default ExpenseApprovalAuthority;
