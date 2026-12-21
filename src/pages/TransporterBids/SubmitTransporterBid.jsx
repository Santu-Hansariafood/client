import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaArrowLeft, FaTruckMoving } from "react-icons/fa";
import Buttons from "../../common/Buttons/Buttons";
import DataInput from "../../common/DataInput/DataInput";
import api from "../../utils/apiClient/apiClient";

const SubmitTransporterBid = () => {
  const { bidId } = useParams();
  const navigate = useNavigate();
  const [routeBid, setRouteBid] = useState(null);
  const [offer, setOffer] = useState(null);
  const [freightPerKm, setFreightPerKm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchRouteBid = async () => {
      try {
        const response = await api.get(
          `/transporter-bids/${bidId}/respond`,
        );
        setRouteBid(response.data.bid);
        setOffer(response.data.offer);
        setFreightPerKm(response.data.offer?.freightPerKm?.toString() || "");
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Could not load this transporter bid.",
        );
        navigate("/transporter/dashboard", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchRouteBid();
  }, [bidId, navigate]);

  const totalValue =
    Math.round(
      (Number(routeBid?.totalDistance) || 0) *
        (Number(freightPerKm) || 0) *
        100,
    ) / 100;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post(`/transporter-bids/${bidId}/offers`, { freightPerKm });
      toast.success(offer ? "Your transporter bid was updated." : "Your transporter bid was submitted.");
      navigate("/transporter/dashboard");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to submit your transporter bid.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center font-semibold text-lux-muted">
        Loading route details...
      </div>
    );
  }
  if (!routeBid) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <button
        type="button"
        onClick={() => navigate("/transporter/dashboard")}
        className="inline-flex items-center gap-2 text-sm font-bold text-lux-emerald hover:text-lux-deep"
      >
        <FaArrowLeft /> Back to Dashboard
      </button>
      <section className="rounded-2xl border border-[#ece4d2] bg-lux-cream p-5 sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-[#ece4d2] pb-4">
          <FaTruckMoving className="text-2xl text-lux-emerald" />
          <div>
            <h1 className="font-serif text-xl font-bold text-lux-ink">
              {offer ? "Update Your Bid" : "Submit Your Bid"}
            </h1>
            <p className="text-sm text-lux-muted">
              Enter your own freight rate for this route.
            </p>
          </div>
        </div>

        <div className="mb-6 grid gap-5 sm:grid-cols-2">
          <RouteDetail label="Source" pin={routeBid.sourcePin} address={routeBid.sourceAddress} />
          <RouteDetail
            label="Destination"
            pin={routeBid.destinationPin}
            address={routeBid.destinationAddress}
          />
          <RouteDetail
            label="Total Distance"
            value={`${routeBid.totalDistance} km`}
          />
          <RouteDetail
            label="Posted Reference Rate"
            value={`₹ ${Number(routeBid.freightPerKm).toLocaleString("en-IN")} per km`}
          />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <DataInput
              label="Your Freight per km (₹)"
              name="freightPerKm"
              inputType="number"
              min="0.01"
              step="any"
              value={freightPerKm}
              onChange={(event) => setFreightPerKm(event.target.value)}
              required
            />
            <DataInput
              label="Your Total Bid Value (₹)"
              name="totalValue"
              value={totalValue ? totalValue.toFixed(2) : ""}
              readOnly
            />
          </div>
          <p className="-mt-2 mb-5 text-xs text-lux-muted">
            Total bid value is calculated from the route distance and your rate.
          </p>
          <div className="flex justify-end">
            <Buttons
              type="submit"
              label={
                saving
                  ? "Submitting..."
                  : offer
                    ? "Update Bid"
                    : "Submit Bid"
              }
              disabled={saving}
              variant="primary"
            />
          </div>
        </form>
      </section>
    </div>
  );
};

const RouteDetail = ({ label, pin, address, value }) => (
  <div className="rounded-xl border border-[#ece4d2] bg-white/60 p-4">
    <p className="text-xs font-bold uppercase tracking-wider text-lux-muted">
      {label}
    </p>
    <p className="mt-1 font-semibold text-lux-ink">
      {pin ? `${pin}${address ? " · " : ""}` : ""}
      {address || value}
    </p>
  </div>
);

export default SubmitTransporterBid;
