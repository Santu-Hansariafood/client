import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaTruckMoving } from "react-icons/fa";
import AdminPageShell from "../../common/AdminPageShell/AdminPageShell";
import Pagination from "../../common/Paginations/Paginations";
import Tables from "../../common/Tables/Tables";
import api from "../../utils/apiClient/apiClient";

const TransporterBidList = () => {
  const [bids, setBids] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchBids = async () => {
      setLoading(true);
      try {
        const response = await api.get(
          `/transporter-bids?page=${currentPage}&limit=${itemsPerPage}`,
        );
        setBids(response.data.data || []);
        setTotal(response.data.total || 0);
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to fetch transporter bids.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBids();
  }, [currentPage]);

  const headers = [
    "Sl No",
    "Source PIN",
    "Source Address",
    "Destination PIN",
    "Destination Address",
    "Total Distance (km)",
    "Created",
  ];
  const rows = bids.map((bid, index) => [
    (currentPage - 1) * itemsPerPage + index + 1,
    bid.sourcePin,
    <div key={`${bid._id}-source`} className="max-w-xs whitespace-normal">
      {bid.sourceAddress}
    </div>,
    bid.destinationPin,
    <div key={`${bid._id}-destination`} className="max-w-xs whitespace-normal">
      {bid.destinationAddress}
    </div>,
    bid.totalDistance,
    new Date(bid.createdAt).toLocaleDateString(),
  ]);

  return (
    <AdminPageShell
      title="Transporter Bids"
      subtitle="View source-to-destination routes and manually entered distances."
      icon={FaTruckMoving}
    >
      <div className="rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-6">
        {loading ? (
          <p className="py-8 text-center font-semibold text-lux-muted">
            Loading transporter bids...
          </p>
        ) : bids.length ? (
          <Tables headers={headers} rows={rows} />
        ) : (
          <p className="py-8 text-center font-semibold text-lux-muted">
            No transporter bids have been created.
          </p>
        )}
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalItems={total}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </AdminPageShell>
  );
};

export default TransporterBidList;
