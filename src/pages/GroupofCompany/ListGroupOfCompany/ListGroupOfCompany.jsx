import {
  useState,
  useEffect,
  lazy,
  Suspense,
  useMemo,
  useCallback,
} from "react";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import { FaBuilding } from "react-icons/fa";
import Loading from "../../../common/Loading/Loading";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";

const Tables = lazy(() => import("../../../common/Tables/Tables"));
const Actions = lazy(() => import("../../../common/Actions/Actions"));
const SearchBox = lazy(() => import("../../../common/SearchBox/SearchBox"));
const PopupBox = lazy(() => import("../../../common/PopupBox/PopupBox"));
const Pagination = lazy(
  () => import("../../../common/Paginations/Paginations"),
);
const EditGroupPopup = lazy(() => import("../EditGroupPopup/EditGroupPopup"));

const toTitleCase = (str) => {
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const ListGroupOfCompany = () => {
  const [groupsData, setGroupsData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isEditPopupOpen, setIsEditPopupOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [itemsPerPage, setItemsPerPage] = useState(20);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await api.get("/groups", {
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
        const normalized = data
          .map((group) => ({
            ...group,
            groupName: toTitleCase(group.groupName || ""),
          }))
          .sort((a, b) => a.groupName.localeCompare(b.groupName));
        const total = hasServerPagination
          ? responseData.total
          : normalized.length;
        const pageData = hasServerPagination
          ? normalized
          : normalized.slice(
              (currentPage - 1) * itemsPerPage,
              currentPage * itemsPerPage,
            );
        setGroupsData(pageData);
        setTotalItems(total);
      } catch (error) {
        toast.error(error?.response?.data?.message || "Failed to fetch groups");
      }
    };
    fetchGroups();
  }, [currentPage, searchQuery, itemsPerPage]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query || "");
    setCurrentPage(1);
  }, []);

  const handleView = useCallback((group) => {
    setSelectedGroup(group);
    setIsPopupOpen(true);
  }, []);

  const handleEdit = useCallback((group) => {
    setSelectedGroup(group);
    setIsEditPopupOpen(true);
  }, []);

  const handleDelete = useCallback(async (groupToDelete) => {
    try {
      await api.delete(`/groups/${groupToDelete._id}`);
      clearApiCache();
      setGroupsData((prevData) =>
        prevData.filter((group) => group._id !== groupToDelete._id),
      );
      setTotalItems((prev) => Math.max(0, prev - 1));
      toast.success("Group deleted successfully");
    } catch (error) {
      toast.error("Failed to delete group", error);
    }
  }, []);

  const handleUpdate = useCallback(
    (updatedGroup) => {
      const formattedGroup = {
        ...updatedGroup,
        groupName: toTitleCase(updatedGroup.groupName),
      };
      const updatedList = groupsData
        .map((group) =>
          group._id === formattedGroup._id ? formattedGroup : group,
        )
        .sort((a, b) => a.groupName.localeCompare(b.groupName));
      setGroupsData(updatedList);
      setIsEditPopupOpen(false);
      toast.success("Group updated successfully");
    },
    [groupsData],
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const rows = useMemo(
    () =>
      groupsData.map((group, index) => [
        startIndex + index + 1,
        group.groupName,
        <Actions
          key={group._id}
          onView={() => handleView(group)}
          onEdit={() => handleEdit(group)}
          onDelete={() => handleDelete(group)}
        />,
      ]),
    [groupsData, startIndex, handleView, handleEdit, handleDelete],
  );

  return (
    <Suspense fallback={<Loading />}>
      <AdminPageShell
        title="Group of Company"
        subtitle="List and manage groups of companies"
        icon={FaBuilding}
        noContentCard
      >
        <div className="mx-auto w-full max-w-6xl">
          <div className="lux-card lux-gold-top w-full overflow-hidden p-4 sm:p-6 lg:p-8">
          <div className="mb-4 w-full max-w-md">
            <SearchBox
              placeholder="Search groups..."
              items={groupsData.map((group) => group.groupName)}
              onSearch={handleSearch}
              returnQuery
            />
          </div>

          <div className="md:overflow-x-auto md:rounded-2xl md:border md:border-[#ece4d2]">
            <Tables headers={["Sl No", "Group Name", "Actions"]} rows={rows} />
          </div>

          <div className="mt-4">
            <Pagination
              currentPage={currentPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
          </div>
        </div>

        {isPopupOpen && (
          <PopupBox
            isOpen={isPopupOpen}
            onClose={() => setIsPopupOpen(false)}
            title={selectedGroup?.groupName || "Group Details"}
          >
            {selectedGroup && (
              <div className="space-y-3 text-sm text-lux-muted">
                <p>
                  <strong>Group Name:</strong> {selectedGroup.groupName}
                </p>
                <p>
                  <strong>Description:</strong>{" "}
                  {selectedGroup.description || "N/A"}
                </p>
              </div>
            )}
          </PopupBox>
        )}

        <EditGroupPopup
          isOpen={isEditPopupOpen}
          group={selectedGroup}
          onClose={() => setIsEditPopupOpen(false)}
          onUpdate={handleUpdate}
        />
      </AdminPageShell>
    </Suspense>
  );
};

export default ListGroupOfCompany;
