import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../../../utils/apiClient/apiClient";
import { fetchAllPages } from "../../../../utils/apiClient/fetchAllPages";

const useExpenseData = ({
  canManageExpenses,
  loadExpenseEntryOptions = true,
  page,
  limit,
  filters,
}) => {
  const [categories, setCategories] = useState([]);
  const [descriptions, setDescriptions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [consignees, setConsignees] = useState([]);
  const [total, setTotal] = useState(0);
  const [trackedAmount, setTrackedAmount] = useState(0);
  const [financialYears, setFinancialYears] = useState([]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get("/expense-categories");
      if (!Array.isArray(response.data)) {
        throw new Error("Expense categories response is not a list");
      }
      setCategories(response.data);
    } catch {
      toast.error("Failed to fetch categories");
    }
  }, []);

  const fetchDescriptions = useCallback(async () => {
    try {
      const response = await api.get("/expense-descriptions");
      if (!Array.isArray(response.data)) {
        throw new Error("Expense descriptions response is not a list");
      }
      setDescriptions(response.data);
    } catch (error) {
      console.error("Failed to fetch expense descriptions:", error);
      toast.error(
        error.response?.data?.message || "Failed to fetch expense descriptions",
      );
    }
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      const response = await api.get("/expense-requests/employees");
      if (!Array.isArray(response.data)) {
        throw new Error("Employee response is not a list");
      }
      setEmployees(response.data || []);
    } catch {
      toast.error("Failed to fetch employees");
    }
  }, []);

  const fetchSellers = useCallback(async () => {
    try {
      const response = await api.get("/sellers?status=active&limit=1000");
      const sellerList = Array.isArray(response.data)
        ? response.data
        : response.data?.data;
      if (!Array.isArray(sellerList)) {
        throw new Error("Sellers response is not a list");
      }
      setSellers(sellerList);
    } catch {
      toast.error("Failed to fetch sellers");
    }
  }, []);

  const fetchConsignees = useCallback(async () => {
    try {
      const consigneeList = await fetchAllPages("/consignees", { limit: 200 });
      setConsignees(consigneeList);
    } catch (error) {
      console.error("Failed to fetch consignees:", error);
      toast.error(
        error.response?.data?.message || "Failed to fetch consignees",
      );
    }
  }, []);

  const fetchRequests = useCallback(async () => {
    try {
      const queryParams = new URLSearchParams({
        page,
        limit,
        ...filters,
      }).toString();
      const response = await api.get(`/expense-requests?${queryParams}`);
      if (!Array.isArray(response.data.requests)) {
        throw new Error("Expense requests response is not a list");
      }
      setRequests(response.data.requests);
      setTotal(response.data.total);
      setTrackedAmount(response.data.totalAmount || 0);
      setFinancialYears(response.data.financialYears || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch expense requests",
      );
    }
  }, [filters, limit, page]);

  const handleStatusUpdate = useCallback(
    async (id, status) => {
      const previousRequest = requests.find((request) => request._id === id);
      if (previousRequest) {
        setRequests((current) =>
          current.map((request) =>
            request._id === id
              ? { ...request, status, updatedAt: new Date().toISOString() }
              : request,
          ),
        );
      }

      try {
        const response = await api.put(`/expense-requests/${id}/status`, {
          status,
        });
        if (status === "approved") {
          if (response.data.emailSent === true) {
            toast.success("Expense approved and voucher emailed to employee.");
          } else {
            toast.error(
              response.data.emailError ||
                "Expense approved, but the voucher email could not be sent.",
            );
          }
        } else {
          toast.success(`Request ${status} successfully`);
        }
        void fetchRequests();
      } catch (error) {
        if (previousRequest) {
          setRequests((current) =>
            current.map((request) =>
              request._id === id ? previousRequest : request,
            ),
          );
        }
        toast.error(error.response?.data?.message || "Failed to update status");
        void fetchRequests();
      }
    },
    [fetchRequests, requests],
  );

  const handleRecoveryUpdate = useCallback(
    async (id, recoveries) => {
      try {
        const response = await api.put(
          `/expense-requests/${id}/recoveries`,
          recoveries,
        );
        toast.success("Received amounts updated successfully");
        await fetchRequests();
        return response.data;
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to update received amounts",
        );
        return null;
      }
    },
    [fetchRequests],
  );

  useEffect(() => {
    if (loadExpenseEntryOptions) {
      fetchCategories();
      fetchDescriptions();
      fetchSellers();
      fetchConsignees();
    }
  }, [
    fetchCategories,
    fetchConsignees,
    fetchDescriptions,
    fetchSellers,
    loadExpenseEntryOptions,
  ]);

  useEffect(() => {
    if (canManageExpenses) {
      fetchEmployees();
    }
  }, [canManageExpenses, fetchEmployees]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return {
    categories,
    consignees,
    descriptions,
    employees,
    fetchDescriptions,
    fetchCategories,
    fetchRequests,
    financialYears,
    handleStatusUpdate,
    handleRecoveryUpdate,
    requests,
    sellers,
    total,
    trackedAmount,
  };
};

export default useExpenseData;
