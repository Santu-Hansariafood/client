import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import { FaTruck } from "react-icons/fa";
import Loading from "../../../common/Loading/Loading";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";

const Tables = lazy(() => import("../../../common/Tables/Tables"));
const Actions = lazy(() => import("../../../common/Actions/Actions"));
const Pagination = lazy(
  () => import("../../../common/Paginations/Paginations"),
);
const PopupBox = lazy(() => import("../../../common/PopupBox/PopupBox"));
const EditConsigneePopup = lazy(
  () => import("../EditConsigneePopup/EditConsigneePopup"),
);

const ITEMS_PER_PAGE = 10;

const ListConsignee = () => {
  const [consigneeData, setConsigneeData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [selectedConsignee, setSelectedConsignee] = useState(null);

  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isEditPopupOpen, setIsEditPopupOpen] = useState(false);
  const [isViewPopupOpen, setIsViewPopupOpen] = useState(false);

  const cacheRef = useRef(new Map());

  const fetchConsignees = async (signal) => {
    try {
      setLoading(true);

      const key = `${currentPage}|${searchText}`;
      if (cacheRef.current.has(key)) {
        const cached = cacheRef.current.get(key);
        setConsigneeData(cached.items);
        setTotalItems(cached.total);
        return;
      }

      const response = await api.get("/consignees", {
        params: {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          search: searchText,
        },
        signal,
      });

      const data = response?.data?.data || [];
      const total = response?.data?.total || 0;

      const normalized = data.map((c) => ({
        ...c,
        email: c.email?.toLowerCase() || "",
        gst: c.gst?.toUpperCase() || "",
        pan: c.pan?.toUpperCase() || "",
      }));

      setConsigneeData(normalized);
      setTotalItems(total);
      cacheRef.current.set(key, { items: normalized, total });
    } catch (error) {
      console.error("Fetch Consignee Error:", error);

      toast.error(
        error?.response?.data?.message || "Error fetching consignees",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchConsignees(controller.signal);
    return () => controller.abort();
  }, [currentPage, searchText]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setSearchText(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const handleView = (consignee) => {
    setSelectedConsignee(consignee);
    setIsViewPopupOpen(true);
  };

  const handleEdit = (consignee) => {
    setSelectedConsignee(consignee);
    setIsEditPopupOpen(true);
  };

  const handleDelete = (consignee) => {
    setSelectedConsignee(consignee);
    setIsPopupOpen(true);
  };

  const submitEdit = async (updatedData) => {
    try {
      await api.put(`/consignees/${selectedConsignee._id}`, updatedData);
      clearApiCache();
      toast.success("Consignee updated successfully");

      setIsEditPopupOpen(false);
      cacheRef.current.clear();
      fetchConsignees();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Error updating consignee");
    }
  };

  const submitDelete = async () => {
    try {
      await api.delete(`/consignees/${selectedConsignee._id}`);
      clearApiCache();
      toast.success("Consignee deleted successfully");
      setIsPopupOpen(false);
      cacheRef.current.clear();
      fetchConsignees();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Error deleting consignee");
    }
  };

  const formattedRows = useMemo(
    () =>
      consigneeData.map((consignee, index) => [
        (currentPage - 1) * ITEMS_PER_PAGE + index + 1,
        consignee.name,
        consignee.phone,
        consignee.email,
        consignee.gst,
        consignee.pan,
        consignee.state,
        consignee.district,
        consignee.location,
        consignee.pin,
        consignee.contactPerson,
        consignee.mandiLicense,
        consignee.activeStatus === "active" ? "Active" : "Inactive",
        <Actions
          key={consignee._id}
          onView={() => handleView(consignee)}
          onEdit={() => handleEdit(consignee)}
          onDelete={() => handleDelete(consignee)}
        />,
      ]),
    [consigneeData, currentPage],
  );

  return (
    <Suspense fallback={<Loading />}>
      <AdminPageShell
        title="Consignee List"
        subtitle="View and manage all consignees"
        icon={FaTruck}
        noContentCard
      >
        <div className="mx-auto w-full max-w-6xl">
          <div className="lux-card lux-gold-top p-4 sm:p-6 lg:p-8 w-full overflow-hidden">
          <div className="mb-4">
            <div className="flex w-full max-w-md items-center rounded-xl border border-[#e6dcc4] bg-lux-cream px-4 py-2.5 shadow-sm transition focus-within:border-lux-gold focus-within:ring-2 focus-within:ring-lux-gold/40">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name / phone / gst..."
                className="w-full min-w-0 bg-transparent px-3 py-2 text-lux-ink placeholder:text-lux-muted focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : (
            <>
              <div className="md:overflow-x-auto md:rounded-2xl md:border md:border-[#ece4d2]">
                <Tables
                  headers={[
                    "Sl No",
                    "Name",
                    "Phone",
                    "Email",
                    "GST",
                    "PAN",
                    "State",
                    "District",
                    "Location",
                    "Pin",
                    "Contact Person",
                    "Mandi License",
                    "Status",
                    "Actions",
                  ]}
                  rows={formattedRows}
                />
              </div>

              <div className="mt-4">
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={(page) => setCurrentPage(page)}
                />
              </div>
            </>
          )}
          </div>
        </div>
        <PopupBox
          isOpen={isViewPopupOpen}
          onClose={() => setIsViewPopupOpen(false)}
          title={`View Consignee: ${selectedConsignee?.name}`}
        >
          {selectedConsignee && (
            <div className="space-y-2 text-sm">
              <p>
                <strong>Name:</strong> {selectedConsignee.name}
              </p>
              <p>
                <strong>Phone:</strong> {selectedConsignee.phone}
              </p>
              <p>
                <strong>Email:</strong> {selectedConsignee.email}
              </p>
              <p>
                <strong>GST:</strong> {selectedConsignee.gst}
              </p>
              <p>
                <strong>PAN:</strong> {selectedConsignee.pan}
              </p>
              <p>
                <strong>State:</strong> {selectedConsignee.state}
              </p>
              <p>
                <strong>District:</strong> {selectedConsignee.district}
              </p>
              <p>
                <strong>Location:</strong> {selectedConsignee.location}
              </p>
              <p>
                <strong>Pin:</strong> {selectedConsignee.pin}
              </p>
              <p>
                <strong>Contact Person:</strong>{" "}
                {selectedConsignee.contactPerson}
              </p>
              <p>
                <strong>Mandi License:</strong> {selectedConsignee.mandiLicense}
              </p>
              <p>
                <strong>Active Status:</strong>{" "}
                {selectedConsignee.activeStatus === "active"
                  ? "Active"
                  : "Inactive"}
              </p>
            </div>
          )}
        </PopupBox>

        <PopupBox
          isOpen={isEditPopupOpen}
          onClose={() => setIsEditPopupOpen(false)}
          title={`Edit Consignee: ${selectedConsignee?.name}`}
        >
          <EditConsigneePopup
            initialData={selectedConsignee || {}}
            onSubmit={submitEdit}
            onCancel={() => setIsEditPopupOpen(false)}
          />
        </PopupBox>
        <PopupBox
          isOpen={isPopupOpen}
          onClose={() => setIsPopupOpen(false)}
          title={`Delete Consignee: ${selectedConsignee?.name}`}
        >
          <p>Are you sure you want to delete this consignee?</p>

          <button
            type="button"
            onClick={submitDelete}
            className="mt-4 rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.97]"
          >
            Confirm Delete
          </button>
        </PopupBox>
      </AdminPageShell>
    </Suspense>
  );
};

export default ListConsignee;
