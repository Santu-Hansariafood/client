import { useAuth } from "../../../context/AuthContext/AuthContext";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import { FaTags } from "react-icons/fa";
import ExpenseCategoryManager from "../AddExpense/components/ExpenseCategoryManager";
import useExpenseData from "../AddExpense/hooks/useExpenseData";

const ExpenseCategories = () => {
  const { userRole } = useAuth();
  const { categories, fetchCategories } = useExpenseData({
    canManageExpenses: userRole === "Admin",
    page: 1,
    limit: 1,
    filters: {},
  });

  return (
    <AdminPageShell title="Expense Categories" icon={FaTags}>
      <ExpenseCategoryManager
        categories={categories}
        refreshCategories={fetchCategories}
      />
    </AdminPageShell>
  );
};

export default ExpenseCategories;
