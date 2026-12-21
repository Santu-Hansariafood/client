import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaMapMarkerAlt, FaTruckMoving } from "react-icons/fa";
import AdminPageShell from "../../common/AdminPageShell/AdminPageShell";
import Buttons from "../../common/Buttons/Buttons";
import DataDropdown from "../../common/DataDropdown/DataDropdown";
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
  freightPerKm: "",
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
  const [transporterOptions, setTransporterOptions] = useState([]);
  const [selectedTransporters, setSelectedTransporters] = useState([]);
  const lookupIds = useRef({ source: 0, destination: 0 });
  const totalValue = Math.round(
    (Number(formData.totalDistance) || 0) *
      (Number(formData.freightPerKm) || 0) *
      100,
  ) / 100;
  const allTransportersSelected =
    transporterOptions.length > 0 &&
    selectedTransporters.length === transporterOptions.length;

  useEffect(() => {
    const fetchTransporters = async () => {
      try {
        const response = await api.get("/transporters", {
          params: { limit: 0 },
        });
        const transporters = response.data.data || [];
        setTransporterOptions(
          transporters
            .filter((transporter) => transporter.status === "Active")
            .map((transporter) => ({
              value: transporter._id,
              label: `${transporter.name} - ${transporter.mobile}`,
            })),
        );
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            "Failed to load active transporters.",
        );
      }
    };

    fetchTransporters();
  }, []);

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
    if (selectedTransporters.length === 0) {
      toast.error("Select at least one transporter for this bid.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/transporter-bids", {
        sourcePin: formData.sourcePin,
        sourceSellerCompany: formData.sourceSellerCompany,
        destinationPin: formData.destinationPin,
        destinationConsignee: formData.destinationConsignee,
        totalDistance: formData.totalDistance,
        freightPerKm: formData.freightPerKm,
        transporterIds: selectedTransporters.map(
          (transporter) => transporter.value,
        ),
      });
      clearApiCache();
      toast.success("Transporter bid created successfully.");
      setFormData(initialFormData);
      setSelectedTransporters([]);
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
        <div>
          <DataInput
            label={`${isSource ? "Seller" : "Consignee"} PIN Number`}
            name={pinField}
            value={formData[pinField]}
            onChange={(event) => handlePinChange(kind, event.target.value)}
            maxLength={6}
            required
          />
          <p className="-mt-3 text-xs font-medium text-lux-muted" aria-live="polite">
            {loadingLookup[kind]
              ? "Searching for a registered address..."
              : addresses.length
                ? "Address found and filled automatically."
                : /^[1-9]\d{5}$/.test(formData[pinField])
                  ? "No registered address found for this PIN."
                  : "The address will be searched automatically when you enter all 6 digits."}
          </p>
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
            placeholder="The registered address will appear after PIN lookup"
            className="w-full rounded-2xl border-2 border-[#e6dcc4] bg-lux-ivory px-4 py-3 font-semibold text-lux-ink outline-none"
          />
        </div>
      </section>
    );
  };

  return (
    <AdminPageShell
      title="Create Transporter Bid"
      subtitle="Set the route, distance, and freight rate to calculate the total value."
      icon={FaTruckMoving}
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-6 lg:p-8"
      >
        {renderLocationFields("source")}
        {renderLocationFields("destination")}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
          <DataInput
            label="Freight per km (₹)"
            name="freightPerKm"
            inputType="number"
            min="0.01"
            step="any"
            value={formData.freightPerKm}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                freightPerKm: event.target.value,
              }))
            }
            required
          />
          <DataInput
            label="Total Value (₹)"
            name="totalValue"
            value={totalValue ? totalValue.toFixed(2) : ""}
            readOnly
          />
        </section>
        <section className="max-w-3xl rounded-2xl border border-[#ece4d2] p-4 sm:p-6">
          <h3 className="mb-3 border-b border-[#ece4d2] pb-3 font-serif text-lg font-semibold text-lux-ink">
            Offer this bid to transporters
          </h3>
          <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-lux-muted">
            Select one or more active transporters
          </label>
          <button
            type="button"
            onClick={() =>
              setSelectedTransporters(
                allTransportersSelected ? [] : transporterOptions,
              )
            }
            disabled={transporterOptions.length === 0}
            className="mb-3 rounded-lg border border-lux-emerald px-3 py-2 text-xs font-bold text-lux-emerald transition hover:bg-lux-emerald/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {allTransportersSelected
              ? "Clear Selection"
              : "Select All Active Transporters"}
          </button>
          <DataDropdown
            options={transporterOptions}
            selectedOptions={selectedTransporters}
            onChange={(options) => setSelectedTransporters(options || [])}
            isMulti
            placeholder="Choose transporters"
          />
          <p className="-mt-2 text-xs text-lux-muted">
            Each selected transporter can submit an offer. Admin will select
            the winner.
          </p>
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
