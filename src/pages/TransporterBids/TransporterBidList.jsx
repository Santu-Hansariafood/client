import { useCallback, useEffect, useState } from "react";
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
  const [statusFilter, setStatusFilter] = useState("all");
  const [awardingOfferId, setAwardingOfferId] = useState("");
  const itemsPerPage = 10;

  const fetchBids = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/transporter-bids?page=${currentPage}&limit=${itemsPerPage}&status=${statusFilter}`,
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
  }, [currentPage, statusFilter]);

  useEffect(() => {
    fetchBids();
  }, [fetchBids]);

  const awardOffer = async (bidId, transporterId) => {
    const requestKey = `${bidId}:${transporterId}`;
    setAwardingOfferId(requestKey);
    try {
      await api.post(
        `/transporter-bids/${bidId}/award/${transporterId}`,
      );
      toast.success("Transporter selected for this route.");
      await fetchBids();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to select this transporter.",
      );
      await fetchBids();
    } finally {
      setAwardingOfferId("");
    }
  };

  const headers = [
    "Sl No",
    "Source PIN",
    "Source Address",
    "Destination PIN",
    "Destination Address",
    "Total Distance (km)",
    "Freight per km (₹)",
    "Total Value (₹)",
    "Invited Transporters",
    "Transporter Offers",
    "Accepted By",
    "Status",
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
    bid.freightPerKm,
    bid.totalValue?.toFixed(2),
    (bid.invitedTransporters || [])
      .map((transporter) => transporter.name)
      .join(", "),
    <div key={`${bid._id}-offers`} className="min-w-[220px] space-y-3">
      {bid.offers?.length ? (
        bid.offers.map((offer) => {
          const transporter = offer.transporter;
          const requestKey = `${bid._id}:${transporter?._id}`;
          return (
            <div
              key={offer._id}
              className="rounded-lg border border-[#ece4d2] p-2"
            >
              <p className="font-semibold text-lux-ink">
                {transporter?.name || "Transporter"}
              </p>
              <p className="text-xs text-lux-muted">
                ₹ {Number(offer.freightPerKm).toLocaleString("en-IN")} / km
                {" · "}₹ {Number(offer.totalValue).toLocaleString("en-IN")} total
              </p>
              {bid.status !== "accepted" && transporter?._id && (
                <button
                  type="button"
                  disabled={awardingOfferId === requestKey}
                  onClick={() => awardOffer(bid._id, transporter._id)}
                  className="mt-2 rounded-lg bg-lux-emerald px-3 py-1 text-xs font-bold text-white transition hover:bg-lux-deep disabled:opacity-60"
                >
                  {awardingOfferId === requestKey
                    ? "Selecting..."
                    : "Select Winner"}
                </button>
              )}
            </div>
          );
        })
      ) : (
        <span className="text-sm text-lux-muted">No offers received</span>
      )}
    </div>,
    bid.acceptedBy?.name || "—",
    bid.status === "accepted" ? "Accepted" : "Open",
    new Date(bid.createdAt).toLocaleDateString(),
  ]);

  return (
    <AdminPageShell
      title="Transporter Bids"
      subtitle="View routes, distances, freight rates, and calculated total values."
      icon={FaTruckMoving}
    >
      <div className="rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Transporter bid status">
          {[
            { value: "all", label: "All Bids" },
            { value: "open", label: "Open Bids" },
            { value: "accepted", label: "Accepted Bids" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.value}
              onClick={() => {
                setCurrentPage(1);
                setStatusFilter(tab.value);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                statusFilter === tab.value
                  ? "bg-lux-emerald text-white"
                  : "border border-[#e4dbc6] text-lux-muted hover:bg-lux-ivory"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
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
