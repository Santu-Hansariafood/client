import { useState, useEffect } from "react";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import DataInput from "../../../common/DataInput/DataInput";
import DataDropdown from "../../../common/DataDropdown/DataDropdown";
import Buttons from "../../../common/Buttons/Buttons";
import { FaPlus, FaTrash } from "react-icons/fa";
import stateCityData from "../../../data/state-city.json";

const EditTransporterPopup = ({ transporter, isOpen, onClose, onUpdate }) => {
  const [formData, setFormData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && transporter?._id) {
      fetchTransporterDetails();
    }
  }, [isOpen, transporter?._id]);

  const fetchTransporterDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/transporters/${transporter._id}`);
      const details = response.data;
      setFormData({
        ...details,
        gstNumber: details.gstNumber ?? "0",
        villageOrTown: details.villageOrTown || "",
        district: details.district || "",
        state: details.state || "",
        pinCode: details.pinCode || "",
        vehicles:
          details.vehicles?.length > 0
            ? details.vehicles
            : [
                details.vehicleDetails || {
                  number: "",
                  type: "Lorry",
                  ownerName: "",
                },
              ],
      });
    } catch (error) {
      toast.error("Failed to fetch transporter details");
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const vehicleTypeOptions = [
    { value: "Lorry", label: "Lorry" },
    { value: "Pickup", label: "Pickup" },
    { value: "Trailer", label: "Trailer" },
    { value: "Other", label: "Other" },
  ];

  const statusOptions = [
    { value: "Active", label: "Active" },
    { value: "Inactive", label: "Inactive" },
  ];
  const stateOptions = stateCityData.map((item) => ({
    value: item.state,
    label: item.state,
  }));
  const districtOptions =
    stateCityData
      .find((item) => item.state === formData?.state)
      ?.district.map((district) => ({ value: district, label: district })) || [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith("vehicles.")) {
      const [, index, field] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((vehicle, vehicleIndex) =>
          vehicleIndex === Number(index)
            ? { ...vehicle, [field]: value }
            : vehicle,
        ),
      }));
    } else if (name.includes(".")) {
      const [parent, child] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleDropdownChange = (selectedOption, actionMeta) => {
    const { name } = actionMeta;
    const value = selectedOption ? selectedOption.value : "";
    if (name === "state") {
      setFormData((prev) => ({ ...prev, state: value, district: "" }));
      return;
    }
    if (name.startsWith("vehicles.")) {
      const [, index, field] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((vehicle, vehicleIndex) =>
          vehicleIndex === Number(index)
            ? { ...vehicle, [field]: value }
            : vehicle,
        ),
      }));
    } else if (name.includes(".")) {
      const [parent, child] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const addVehicle = () => {
    setFormData((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, { number: "", type: "Lorry", ownerName: "" }],
    }));
  };

  const removeVehicle = (indexToRemove) => {
    setFormData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((_, index) => index !== indexToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.state || !formData.district) {
      toast.error("Select a state and district.");
      return;
    }

    try {
      const { password, ...payload } = formData;
      payload.vehicleDetails = formData.vehicles[0] || {};
      const response = await api.put(
        `/transporters/${transporter._id}`,
        payload,
      );
      clearApiCache();
      toast.success("Transporter updated successfully!");
      onUpdate(response.data);
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update transporter",
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#062e25]/70 p-0 backdrop-blur-sm animate-modal-backdrop sm:items-center sm:p-4">
      <div className="relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[2rem] border border-[#e9e2d3] bg-lux-cream lux-pattern shadow-[0_18px_40px_-28px_rgba(6,95,70,0.35)] animate-modal-mobile sm:rounded-[2rem] md:animate-modal-desktop">
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#ece4d2] bg-lux-cream/95 px-4 py-4 backdrop-blur-xl sm:px-6">
          <h2 className="font-serif text-base font-bold uppercase tracking-tight text-lux-ink sm:text-lg md:text-xl">Edit Transporter</h2>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-lux-muted transition hover:bg-[#f2eee2] hover:text-lux-ink active:scale-90"
          >
            ×
          </button>
        </div>

        {loading || !formData ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-lux-emerald mx-auto mb-4"></div>
            <p className="text-lux-muted font-medium">Loading details...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 md:px-8 space-y-8">
            <section>
              <h3 className="mb-4 border-b border-[#ece4d2] pb-2 font-serif text-lg font-semibold text-lux-ink">
                Basic Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DataInput
                  label="Transporter Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
                <DataInput
                  label="Email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <DataInput
                  label="Mobile"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  required
                />
                <DataInput
                  label="PAN Number (Optional)"
                  name="panNumber"
                  value={formData.panNumber}
                  onChange={handleChange}
                />
                <DataInput
                  label="Aadhaar Number (Optional)"
                  name="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={handleChange}
                />
                <DataInput
                  label="GST Number (enter 0 if unavailable)"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleChange}
                />
                <DataInput
                  label="Village / Town"
                  name="villageOrTown"
                  value={formData.villageOrTown}
                  onChange={handleChange}
                  required
                />
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-lux-muted">
                    State
                  </label>
                  <DataDropdown
                    name="state"
                    options={stateOptions}
                    selectedOptions={stateOptions.find(
                      (option) => option.value === formData.state,
                    )}
                    onChange={handleDropdownChange}
                    placeholder="Select state"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-lux-muted">
                    District
                  </label>
                  <DataDropdown
                    name="district"
                    options={districtOptions}
                    selectedOptions={districtOptions.find(
                      (option) => option.value === formData.district,
                    )}
                    onChange={handleDropdownChange}
                    placeholder={
                      formData.state ? "Select district" : "Select state first"
                    }
                    isDisabled={!formData.state}
                  />
                </div>
                <DataInput
                  label="PIN Code"
                  name="pinCode"
                  value={formData.pinCode}
                  onChange={handleChange}
                  maxLength={6}
                  required
                />
                <DataDropdown
                  label="Status"
                  name="status"
                  options={statusOptions}
                  selectedOptions={statusOptions.find(
                    (o) => o.value === formData.status,
                  )}
                  onChange={handleDropdownChange}
                  required
                />
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-center justify-between border-b border-[#ece4d2] pb-2">
                <h3 className="font-serif text-lg font-semibold text-lux-ink">
                  Vehicle Details
                </h3>
                <button
                  type="button"
                  onClick={addVehicle}
                  className="inline-flex items-center gap-2 rounded-xl border border-lux-emerald px-3 py-2 text-sm font-semibold text-lux-emerald transition hover:bg-lux-emerald/10"
                >
                  <FaPlus /> Add Vehicle
                </button>
              </div>
              <div className="space-y-4">
                {formData.vehicles.map((vehicle, index) => (
                  <div
                    key={`vehicle-${index}`}
                    className="rounded-2xl border border-[#ece4d2] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="font-semibold text-lux-ink">
                        Vehicle {index + 1}
                      </h4>
                      {formData.vehicles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVehicle(index)}
                          aria-label={`Remove vehicle ${index + 1}`}
                          className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50"
                        >
                          <FaTrash />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      <DataInput
                        label="Vehicle Number"
                        name={`vehicles.${index}.number`}
                        value={vehicle.number}
                        onChange={handleChange}
                        required
                      />
                      <DataDropdown
                        label="Vehicle Type"
                        name={`vehicles.${index}.type`}
                        options={vehicleTypeOptions}
                        selectedOptions={vehicleTypeOptions.find(
                          (o) => o.value === vehicle.type,
                        )}
                        onChange={handleDropdownChange}
                        required
                      />
                      <DataInput
                        label="Owner Name"
                        name={`vehicles.${index}.ownerName`}
                        value={vehicle.ownerName}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="mb-4 border-b border-[#ece4d2] pb-2 font-serif text-lg font-semibold text-lux-ink">
                Driver Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DataInput
                  label="Driver Name"
                  name="driverDetails.name"
                  value={formData.driverDetails?.name}
                  onChange={handleChange}
                  required
                />
                <DataInput
                  label="License Number"
                  name="driverDetails.licenseNumber"
                  value={formData.driverDetails?.licenseNumber}
                  onChange={handleChange}
                  required
                />
                <DataInput
                  label="Driver Phone"
                  name="driverDetails.phoneNumber"
                  value={formData.driverDetails?.phoneNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </section>

            <section>
              <h3 className="mb-4 border-b border-[#ece4d2] pb-2 font-serif text-lg font-semibold text-lux-ink">
                Bank Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DataInput
                  label="Account Holder"
                  name="bankDetails.accountHolderName"
                  value={formData.bankDetails?.accountHolderName}
                  onChange={handleChange}
                />
                <DataInput
                  label="Account Number"
                  name="bankDetails.accountNumber"
                  value={formData.bankDetails?.accountNumber}
                  onChange={handleChange}
                />
                <DataInput
                  label="IFSC Code"
                  name="bankDetails.ifscCode"
                  value={formData.bankDetails?.ifscCode}
                  onChange={handleChange}
                />
                <DataInput
                  label="Bank Name"
                  name="bankDetails.bankName"
                  value={formData.bankDetails?.bankName}
                  onChange={handleChange}
                />
                <DataInput
                  label="Branch Name"
                  name="bankDetails.branchName"
                  value={formData.bankDetails?.branchName}
                  onChange={handleChange}
                />
              </div>
            </section>

            <div className="flex flex-col gap-3 border-t border-[#ece4d2] pt-4 sm:flex-row sm:justify-end">
              <Buttons
                type="button"
                label="Cancel"
                onClick={onClose}
                variant="secondary"
              />
              <Buttons
                type="submit"
                label="Update Transporter"
                variant="primary"
              />
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EditTransporterPopup;
