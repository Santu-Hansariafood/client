import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaMapMarkerAlt, FaSearch, FaTruckMoving } from "react-icons/fa";
import AdminPageShell from "../../common/AdminPageShell/AdminPageShell";
import Buttons from "../../common/Buttons/Buttons";
import DataInput from "../../common/DataInput/DataInput";
import api, { clearApiCache } from "../../utils/apiClient/apiClient";

const initialFormData = {
  sourcePin: "",
  sourceSellerCompany: "",
  sourceAddress: "",
  destinationPin: "",
  destinationConsignee: "",
  destinationAddress: "",
  totalDistance: "",
};

const AddTransporterBid = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [sourceAddresses, setSourceAddresses] = useState([]);
  const [destinationAddresses, setDestinationAddresses] = useState([]);
  const [loadingLookup, setLoadingLookup] = useState({
    source: false,
    destination: false,
  });
  const [saving, setSaving] = useState(false);
  const lookupIds = useRef({ source: 0, destination: 0 });

  const lookupAddress = async (kind, pinValue) => {
    const pinField = kind === "source" ? "sourcePin" : "destinationPin";
    const pin = (pinValue ?? formData[pinField]).trim();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      toast.error("Enter a valid 6-digit PIN code first.");
      return;
    }

    const requestId = ++lookupIds.current[kind];
    setLoadingLookup((prev) => ({ ...prev, [kind]: true }));
    try {
      const response = await api.get(
        `/transporter-bids/locations/${kind}/${pin}`,
      );
      if (requestId !== lookupIds.current[kind]) return;

      const addresses = response.data.addresses || [];
      const firstAddress = addresses[0];
      if (kind === "source") {
        setSourceAddresses(addresses);
        setFormData((prev) => ({
          ...prev,
          sourceSellerCompany: firstAddress?.id || "",
          sourceAddress: firstAddress?.address || "",
        }));
      } else {
        setDestinationAddresses(addresses);
        setFormData((prev) => ({
          ...prev,
          destinationConsignee: firstAddress?.id || "",
          destinationAddress: firstAddress?.address || "",
        }));
      }
    } catch (error) {
      if (requestId === lookupIds.current[kind]) {
        toast.error(
          error.response?.data?.message || "Could not find an address for this PIN.",
        );
        if (kind === "source") {
          setSourceAddresses([]);
          setFormData((prev) => ({
            ...prev,
            sourceSellerCompany: "",
            sourceAddress: "",
          }));
        } else {
          setDestinationAddresses([]);
          setFormData((prev) => ({
            ...prev,
            destinationConsignee: "",
            destinationAddress: "",
          }));
        }
      }
    } finally {
      if (requestId === lookupIds.current[kind]) {
        setLoadingLookup((prev) => ({ ...prev, [kind]: false }));
      }
    }
  };

  const handlePinChange = (kind, value) => {
    lookupIds.current[kind] += 1;
    setLoadingLookup((prev) => ({ ...prev, [kind]: false }));
    if (kind === "source") {
      setSourceAddresses([]);
      setFormData((prev) => ({
        ...prev,
        sourcePin: value,
        sourceSellerCompany: "",
        sourceAddress: "",
      }));
    } else {
      setDestinationAddresses([]);
      setFormData((prev) => ({
        ...prev,
        destinationPin: value,
        destinationConsignee: "",
        destinationAddress: "",
      }));
    }
    if (/^[1-9]\d{5}$/.test(value.trim())) {
      lookupAddress(kind, value);
    }
  };

  const handleAddressSelect = (kind, recordId) => {
    const addresses =
      kind === "source" ? sourceAddresses : destinationAddresses;
    const selected = addresses.find((address) => address.id === recordId);
    if (kind === "source") {
      setFormData((prev) => ({
        ...prev,
        sourceSellerCompany: selected?.id || "",
        sourceAddress: selected?.address || "",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        destinationConsignee: selected?.id || "",
        destinationAddress: selected?.address || "",
      }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/transporter-bids", {
        sourcePin: formData.sourcePin,
        sourceSellerCompany: formData.sourceSellerCompany,
        destinationPin: formData.destinationPin,
        destinationConsignee: formData.destinationConsignee,
        totalDistance: formData.totalDistance,
      });
      clearApiCache();
      toast.success("Transporter bid created successfully.");
      setFormData(initialFormData);
      setSourceAddresses([]);
      setDestinationAddresses([]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to create transporter bid.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renderLocationFields = (kind) => {
    const isSource = kind === "source";
    const pinField = isSource ? "sourcePin" : "destinationPin";
    const addresses = isSource ? sourceAddresses : destinationAddresses;
    const selectedId = isSource
      ? formData.sourceSellerCompany
      : formData.destinationConsignee;
    const addressValue = isSource
      ? formData.sourceAddress
      : formData.destinationAddress;

    return (
      <section className="space-y-4 rounded-2xl border border-[#ece4d2] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 border-b border-[#ece4d2] pb-3 font-serif text-lg font-semibold text-lux-ink">
          <FaMapMarkerAlt className="text-lux-emerald" />
          {isSource ? "Source" : "Destination"}
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <DataInput
            label={`${isSource ? "Seller" : "Consignee"} PIN Number`}
            name={pinField}
            value={formData[pinField]}
            onChange={(event) => handlePinChange(kind, event.target.value)}
            maxLength={6}
            required
          />
          <button
            type="button"
            onClick={() => lookupAddress(kind)}
            disabled={loadingLookup[kind]}
            className="mb-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-lux-emerald px-4 font-semibold text-lux-emerald transition hover:bg-lux-emerald/10 disabled:cursor-wait disabled:opacity-60"
          >
            <FaSearch />
            {loadingLookup[kind] ? "Looking up..." : "Find Address"}
          </button>
        </div>
        {addresses.length > 1 && (
          <div>
            <label
              htmlFor={`${kind}-registered-address`}
              className="mb-2 block text-xs font-bold uppercase tracking-widest text-lux-muted"
            >
              Matching {isSource ? "Seller Company" : "Consignee"}
            </label>
            <select
              id={`${kind}-registered-address`}
              value={selectedId}
              onChange={(event) =>
                handleAddressSelect(kind, event.target.value)
              }
              className="w-full rounded-xl border-2 border-[#e6dcc4] bg-lux-cream px-4 py-3 font-semibold text-lux-ink outline-none focus:border-lux-gold"
            >
              {addresses.map((address) => (
                <option key={address.id} value={address.id}>
                  {address.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label
            htmlFor={`${kind}-full-address`}
            className="mb-2 block text-xs font-bold uppercase tracking-widest text-lux-muted"
          >
            Full {isSource ? "Source" : "Destination"} Address
          </label>
          <textarea
            id={`${kind}-full-address`}
            value={addressValue}
            readOnly
            rows={3}
            placeholder="Enter the PIN and find the registered address"
            className="w-full rounded-2xl border-2 border-[#e6dcc4] bg-lux-ivory px-4 py-3 font-semibold text-lux-ink outline-none"
          />
        </div>
      </section>
    );
  };

  return (
    <AdminPageShell
      title="Create Transporter Bid"
      subtitle="Set the source and destination route and enter the total distance."
      icon={FaTruckMoving}
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-6 lg:p-8"
      >
        {renderLocationFields("source")}
        {renderLocationFields("destination")}
        <section className="max-w-md">
          <DataInput
            label="Total Distance (km)"
            name="totalDistance"
            inputType="number"
            min="0.1"
            step="any"
            value={formData.totalDistance}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                totalDistance: event.target.value,
              }))
            }
            required
          />
        </section>
        <div className="flex justify-end">
          <Buttons
            type="submit"
            label={saving ? "Creating..." : "Create Transporter Bid"}
            variant="primary"
            disabled={saving}
          />
        </div>
      </form>
    </AdminPageShell>
  );
};

export default AddTransporterBid;
