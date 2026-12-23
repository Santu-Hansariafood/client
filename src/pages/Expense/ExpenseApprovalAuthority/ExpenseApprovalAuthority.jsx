import { lazy, useCallback, useEffect, useState } from "react";
import { FaUserCheck } from "react-icons/fa";
import { toast } from "react-toastify";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
const AdminPageShell = lazy(() => import("../../../common/AdminPageShell/AdminPageShell"));
const Tables = lazy(() => import("../../../common/Tables/Tables"));
const Loading = lazy(() => import("../../../common/Loading/Loading"));
const SearchBox = lazy(() => import("../../../common/SearchBox/SearchBox"));
const Pagination = lazy(() => import("../../../common/Paginations/Paginations"));

const ExpenseApprovalAuthority = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [allEmployeeNames, setAllEmployeeNames] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/employees", {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          search: searchQuery,
        },
      });
      setEmployees(response.data?.data || []);
      setTotalItems(response.data?.total || 0);
    } catch {
      toast.error("Failed to fetch employees");
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, searchQuery]);

  const fetchAllNames = useCallback(async () => {
    try {
      const response = await api.get("/employees", {
        params: { page: 1, limit: 0 },
      });
      const data = response.data?.data || response.data || [];
      setAllEmployeeNames(data.map((employee) => employee.name).filter(Boolean));
    } catch {
      setAllEmployeeNames([]);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchAllNames();
  }, [fetchAllNames]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query || "");
    setCurrentPage(1);
  }, []);

  const handlePageSizeChange = useCallback((size) => {
    setItemsPerPage(size);
    setCurrentPage(1);
  }, []);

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
    (currentPage - 1) * itemsPerPage + index + 1,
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
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${employee.status === "Active"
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
      <div className="mb-6">
        <SearchBox
          items={allEmployeeNames}
          onSearch={handleSearch}
          placeholder="Search by name, email, mobile or employee ID..."
          returnQuery
        />
      </div>
      {loading ? (
        <Loading />
      ) : (
        <>
          <Tables headers={headers} rows={rows} />
          {totalItems > 0 && (
            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalItems={totalItems}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onPageSizeChange={handlePageSizeChange}
              />
            </div>
          )}
        </>
      )}
    </AdminPageShell>
  );
};

export default ExpenseApprovalAuthority;
