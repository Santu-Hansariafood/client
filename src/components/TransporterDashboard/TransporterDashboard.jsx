import { useCallback, useEffect, useState } from "react";
import {
  FaTruck,
  FaClock,
  FaCalendarCheck,
  FaCreditCard,
  FaUser,
  FaRoute,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext/AuthContext";
import UserProfileCard from "../UserProfileCard/UserProfileCard";
import DashboardBlogSection from "../../pages/Blog/components/DashboardBlogSection";
import Buttons from "../../common/Buttons/Buttons";
import api from "../../utils/apiClient/apiClient";

const TransporterDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [transporterBids, setTransporterBids] = useState({
    open: [],
    accepted: [],
  });
  const [bidsLoading, setBidsLoading] = useState(true);

  const fetchTransporterBids = useCallback(async () => {
    try {
      const response = await api.get("/transporter-bids/my");
      setTransporterBids({
        open: response.data.open || [],
        accepted: response.data.accepted || [],
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load transporter bids.",
      );
    } finally {
      setBidsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransporterBids();
  }, [fetchTransporterBids]);

  return (
    <div className="p-6 space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-lux-ink">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-lux-muted">Here is your Transporter Dashboard.</p>
        </div>
        <div className="flex items-center gap-2 bg-lux-ivory text-lux-gold px-4 py-2 rounded-lg border border-[#e9e2d3]">
          <FaClock />
          <span className="font-medium">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<FaTruck className="text-lux-emerald" />}
          label="Total Trips"
          value="48"
          color="bg-lux-ivory"
        />
        <StatCard
          icon={<FaCalendarCheck className="text-lux-emerald" />}
          label="Pending Deliveries"
          value="5"
          color="bg-[#f2eee2]"
        />
        <StatCard
          icon={<FaCreditCard className="text-lux-gold" />}
          label="Pending Payments"
          value="₹12,500"
          color="bg-lux-ivory"
        />
        <StatCard
          icon={<FaUser className="text-lux-emerald" />}
          label="Status"
          value={user?.status || "Active"}
          color="bg-[#f2eee2]"
        />
      </div>

      <UserProfileCard user={user} />

      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <FaRoute className="text-xl text-lux-emerald" />
          <h2 className="font-serif text-xl font-bold text-lux-ink">
            Transporter Bids
          </h2>
        </div>
        {bidsLoading ? (
          <p className="text-sm font-medium text-lux-muted">
            Loading your bids...
          </p>
        ) : (
          <>
            <div className="space-y-4">
              <h3 className="font-semibold text-lux-ink">
                Open Bids ({transporterBids.open.length})
              </h3>
              {transporterBids.open.length ? (
                transporterBids.open.map((bid) => (
                  <TransporterBidCard
                    key={bid._id}
                    bid={bid}
                    onRespond={() =>
                      navigate(`/transporter-bids/respond/${bid._id}`)
                    }
                  />
                ))
              ) : (
                <p className="rounded-xl border border-[#ece4d2] bg-lux-cream p-4 text-sm text-lux-muted">
                  There are no open bids assigned to you.
                </p>
              )}
            </div>
            <div className="space-y-4">
              <h3 className="font-semibold text-lux-ink">
                Accepted Bids ({transporterBids.accepted.length})
              </h3>
              {transporterBids.accepted.length ? (
                transporterBids.accepted.map((bid) => (
                  <TransporterBidCard key={bid._id} bid={bid} accepted />
                ))
              ) : (
                <p className="rounded-xl border border-[#ece4d2] bg-lux-cream p-4 text-sm text-lux-muted">
                  You have not accepted any bids yet.
                </p>
              )}
            </div>
          </>
        )}
      </section>

      <DashboardBlogSection />
    </div>
  );
};

const TransporterBidCard = ({ bid, onRespond, accepted = false }) => (
  <article className="rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 shadow-sm sm:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="font-serif text-lg font-bold text-lux-ink">
        {bid.sourcePin} <span className="text-lux-gold">to</span>{" "}
        {bid.destinationPin}
      </p>
      {accepted && (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-700">
          Accepted
        </span>
      )}
    </div>
    <div className="grid gap-4 text-sm sm:grid-cols-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
          Source Address
        </p>
        <p className="mt-1 font-medium text-lux-ink">{bid.sourceAddress}</p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
          Destination Address
        </p>
        <p className="mt-1 font-medium text-lux-ink">
          {bid.destinationAddress}
        </p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
          Distance
        </p>
        <p className="mt-1 font-semibold text-lux-ink">
          {bid.totalDistance} km
        </p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
          Posted Freight per km
        </p>
        <p className="mt-1 font-semibold text-lux-ink">
          ₹ {Number(bid.freightPerKm).toLocaleString("en-IN")}
        </p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
          Posted Total Value
        </p>
        <p className="mt-1 font-semibold text-lux-ink">
          ₹ {Number(bid.totalValue).toLocaleString("en-IN")}
        </p>
      </div>
    </div>
    {bid.myOffer && (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Your offer
        </p>
        <p className="mt-1 font-semibold text-emerald-900">
          ₹ {Number(bid.myOffer.freightPerKm).toLocaleString("en-IN")} per km
          {" · "}₹ {Number(bid.myOffer.totalValue).toLocaleString("en-IN")} total
        </p>
      </div>
    )}
    {!accepted && (
      <div className="mt-5 flex justify-end">
        <Buttons
          type="button"
          label={bid.myOffer ? "Update Bid" : "Submit Bid"}
          onClick={onRespond}
          variant="primary"
          size="sm"
        />
      </div>
    )}
  </article>
);

const StatCard = ({ icon, label, value, color }) => (
  <div className="lux-card lux-card-hover p-6 flex items-center gap-4">
    <div className={`p-4 rounded-xl ${color}`}>{icon}</div>
    <div>
      <p className="text-sm font-medium text-lux-muted">{label}</p>
      <p className="text-xl font-bold text-lux-ink">{value}</p>
    </div>
  </div>
);

const DetailItem = ({ label, value }) => (
  <div className="space-y-1">
    <p className="text-xs font-semibold text-lux-muted uppercase tracking-wider">
      {label}
    </p>
    <p className="text-base font-medium text-lux-ink">
      {value || "Not Provided"}
    </p>
  </div>
);

export default TransporterDashboard;
