import { useState, useEffect, lazy, Suspense, useMemo } from "react";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import Loading from "../../../common/Loading/Loading";
import ScrollToTop from "../../../common/ScrollToTop/ScrollToTop";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import { FaUsers } from "react-icons/fa";

const Tables = lazy(() => import("../../../common/Tables/Tables"));
const Actions = lazy(() => import("../../../common/Actions/Actions"));
const SearchBox = lazy(() => import("../../../common/SearchBox/SearchBox"));
const Pagination = lazy(
  () => import("../../../common/Paginations/Paginations"),
);
const PopupBox = lazy(() => import("../../../common/PopupBox/PopupBox"));
const EditBuyerPopup = lazy(() => import("../EditBuyerPopup/EditBuyerPopup"));

const toTitleCase = (str) => {
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const BuyerList = () => {
  const [buyersData, setBuyersData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [isEditPopupOpen, setIsEditPopupOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  useEffect(() => {
    const fetchBuyersData = async () => {
      setIsLoading(true);
      try {
        const response = await api.get("/buyers", {
          params: {
            page: currentPage,
            limit: itemsPerPage,
            search: searchQuery,
          },
        });
        const responseData = response.data;
        const data = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.data)
            ? responseData.data
            : [];
        const hasServerPagination =
          !Array.isArray(responseData) &&
          typeof responseData?.total === "number";
        const total = hasServerPagination ? responseData.total : data.length;
        const pageData = hasServerPagination
          ? data
          : data.slice(
              (currentPage - 1) * itemsPerPage,
              currentPage * itemsPerPage,
            );

        setBuyersData(pageData);
        setFilteredData(pageData);
        setTotalItems(total);
      } catch (error) {
        toast.error("Failed to fetch buyers data");
      } finally {
        setIsLoading(false);
      }
    };
    fetchBuyersData();
  }, [currentPage, searchQuery, itemsPerPage]);

  const handleSearchByNames = (query) => {
    setSearchQuery(query || "");
    setCurrentPage(1);
  };

  const handleDelete = async (index) => {
    const buyerToDelete = filteredData[index];
    if (
      !window.confirm(`Are you sure you want to delete ${buyerToDelete.name}?`)
    )
      return;

    try {
      await api.delete(`/buyers/${buyerToDelete._id}`);
      clearApiCache();
      toast.success("Buyer deleted successfully");
      const response = await api.get("/buyers", {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          search: searchQuery,
        },
      });
      const responseData = response.data;
      const data = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.data)
          ? responseData.data
          : [];
      const hasServerPagination =
        !Array.isArray(responseData) &&
        typeof responseData?.total === "number";
      const pageData = hasServerPagination
        ? data
        : data.slice(
            (currentPage - 1) * itemsPerPage,
            currentPage * itemsPerPage,
          );
      setBuyersData(pageData);
      setFilteredData(pageData);
      setTotalItems(hasServerPagination ? responseData.total : data.length);
    } catch (error) {
      toast.error("Failed to delete buyer");
    }
  };

  const handleUpdate = (updatedBuyer) => {
    const updateData = (list) =>
      list.map((buyer) =>
        buyer._id === updatedBuyer._id ? updatedBuyer : buyer,
      );

    setBuyersData(updateData(buyersData));
    setFilteredData(updateData(filteredData));
    setIsEditPopupOpen(false);
    toast.success("Buyer updated successfully");
  };

  const rows = useMemo(() => {
    return filteredData.map((buyer, index) => {
      const slNo = (currentPage - 1) * itemsPerPage + index + 1;

      const commodityDisplay = (buyer.commodityIds || [])
        .map((c) => {
          const cid = c?._id?.toString();
          const name = c?.name || "N/A";
          const brokerage =
            buyer.brokerageByName?.[name] ??
            (buyer.brokerage?.[cid] !== undefined ? buyer.brokerage[cid] : 0);
          return `${toTitleCase(name)} (${brokerage})`;
        })
        .filter(Boolean)
        .join(", ");

      return [
        <span
          key={`sl-${buyer._id || index}`}
          className="font-bold text-lux-muted"
        >
          {slNo}
        </span>,
        toTitleCase(buyer.name || "N/A"),
        buyer.mobile?.join(", ") || "N/A",
        buyer.email?.join(", ").toLowerCase() || "N/A",
        (buyer.companyNames || []).join(", ") || "N/A",
        toTitleCase(buyer.group || "N/A"),
        commodityDisplay || "N/A",
        <div key={`consignee-${buyer._id || index}`} className="space-y-1">
          {buyer.consignee?.map((c) => (
            <div key={c.value} className="text-xs">
              {toTitleCase(c.label)}
            </div>
          )) || "N/A"}
        </div>,
        <span
          key={`status-${buyer._id || index}`}
          className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
            String(buyer.status).toLowerCase() === "active"
              ? "border border-emerald-200 bg-emerald-100 text-emerald-700"
              : "border border-[#e6dcc4] bg-[#f2eee2] text-lux-muted"
          }`}
        >
          {toTitleCase(buyer.status || "N/A")}
        </span>,
        <Actions
          key={`actions-${buyer._id || index}`}
          onView={() => {
            setSelectedBuyer(buyer);
            setIsPopupOpen(true);
          }}
          onEdit={() => {
            setSelectedBuyer(buyer);
            setIsEditPopupOpen(true);
          }}
          onDelete={() => handleDelete(index)}
        />,
      ];
    });
  }, [filteredData, currentPage, itemsPerPage]);

  return (
    <Suspense fallback={<Loading />}>
      <ScrollToTop />
      <AdminPageShell
        title="Buyer List"
        subtitle="Search and manage all buyers"
        icon={FaUsers}
        noContentCard
      >
        <div className="mx-auto w-full max-w-6xl">
          <div className="lux-card lux-gold-top p-4 sm:p-6 lg:p-8 w-full">
            <div className="mb-4">
              <SearchBox
                placeholder="Search buyers by name..."
                items={buyersData.map((b) => b.name || "")}
                onSearch={handleSearchByNames}
                returnQuery
              />
            </div>
            {isLoading ? (
              <Loading />
            ) : (
              <>
                <div className="md:overflow-x-auto md:rounded-2xl md:border md:border-[#ece4d2]">
                  <Tables
                    headers={[
                      "Sl No",
                      "Name",
                      "Mobile",
                      "Email",
                      "Company",
                      "Group Company",
                      "Commodity",
                      "Consignee",
                      "Status",
                      "Actions",
                    ]}
                    rows={rows}
                  />
                </div>
                <div className="mt-4">
                  <Pagination
                    currentPage={currentPage}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                    onPageChange={(page) => setCurrentPage(page)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
        <PopupBox
          isOpen={isPopupOpen}
          onClose={() => setIsPopupOpen(false)}
          title="Buyer Details"
        >
          {selectedBuyer && (
            <div>
              <p>
                <strong>Name:</strong> {toTitleCase(selectedBuyer.name)}
              </p>
              <p>
                <strong>Mobile:</strong> {selectedBuyer.mobile.join(", ")}
              </p>
              <p>
                <strong>Email:</strong>{" "}
                {selectedBuyer.email.join(", ").toLowerCase()}
              </p>
              <p>
                <strong>Company Name:</strong>{" "}
                {toTitleCase(selectedBuyer.companyName)} {/* Single value */}
              </p>
              <p>
                <strong>Group of Company Name:</strong>{" "}
                {toTitleCase(selectedBuyer.group)}
              </p>
              <p>
                <strong>Commodity:</strong>{" "}
                {toTitleCase(selectedBuyer.commodity.join(", "))}
              </p>
              <p>
                <strong>Consignee:</strong>
                <ol>
                  {selectedBuyer.consignee.map((c) => (
                    <li key={c.value}>{toTitleCase(c.label)}</li>
                  ))}
                </ol>
              </p>
              <p>
                <strong>Status:</strong> {toTitleCase(selectedBuyer.status)}
              </p>
            </div>
          )}
        </PopupBox>

        <EditBuyerPopup
          buyer={selectedBuyer}
          isOpen={isEditPopupOpen}
          onClose={() => setIsEditPopupOpen(false)}
          onUpdate={handleUpdate}
        />
      </AdminPageShell>
    </Suspense>
  );
};

export default BuyerList;
