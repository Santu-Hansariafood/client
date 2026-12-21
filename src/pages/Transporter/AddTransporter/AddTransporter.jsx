import { useState } from "react";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import { FaTruckMoving } from "react-icons/fa";
import AdminPageShell from "../../../common/AdminPageShell/AdminPageShell";
import DataInput from "../../../common/DataInput/DataInput";
import DataDropdown from "../../../common/DataDropdown/DataDropdown";
import Buttons from "../../../common/Buttons/Buttons";
import { FaPlus, FaTrash } from "react-icons/fa";
import stateCityData from "../../../data/state-city.json";

const createInitialFormData = () => ({
  name: "",
  email: "",
  mobile: "",
  password: "",
  panNumber: "",
  aadhaarNumber: "",
  gstNumber: "0",
  villageOrTown: "",
  district: "",
  state: "",
  pinCode: "",
  vehicles: [{ number: "", type: "Lorry", ownerName: "" }],
  driverDetails: {
    name: "",
    licenseNumber: "",
    phoneNumber: "",
  },
  bankDetails: {
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",
    bankName: "",
    branchName: "",
  },
  status: "Active",
});

const AddTransporter = () => {
  const [formData, setFormData] = useState(createInitialFormData);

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
      .find((item) => item.state === formData.state)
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
      const payload = {
        ...formData,
        vehicleDetails: formData.vehicles[0] || {},
      };
      await api.post("/transporters", payload);
      clearApiCache();
      toast.success("Transporter registered successfully!");
      setFormData(createInitialFormData());
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to register transporter",
      );
    }
  };

  return (
    <AdminPageShell title="Register Transporter" icon={FaTruckMoving}>
      <form
        onSubmit={handleSubmit}
        className="space-y-8 rounded-2xl border border-[#ece4d2] bg-lux-cream p-4 sm:p-6 lg:p-8"
      >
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
            <DataInput
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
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
              value={formData.driverDetails.name}
              onChange={handleChange}
              required
            />
            <DataInput
              label="License Number"
              name="driverDetails.licenseNumber"
              value={formData.driverDetails.licenseNumber}
              onChange={handleChange}
              required
            />
            <DataInput
              label="Driver Phone"
              name="driverDetails.phoneNumber"
              value={formData.driverDetails.phoneNumber}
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
              value={formData.bankDetails.accountHolderName}
              onChange={handleChange}
            />
            <DataInput
              label="Account Number"
              name="bankDetails.accountNumber"
              value={formData.bankDetails.accountNumber}
              onChange={handleChange}
            />
            <DataInput
              label="IFSC Code"
              name="bankDetails.ifscCode"
              value={formData.bankDetails.ifscCode}
              onChange={handleChange}
            />
            <DataInput
              label="Bank Name"
              name="bankDetails.bankName"
              value={formData.bankDetails.bankName}
              onChange={handleChange}
            />
            <DataInput
              label="Branch Name"
              name="bankDetails.branchName"
              value={formData.bankDetails.branchName}
              onChange={handleChange}
            />
          </div>
        </section>

        <div className="flex justify-end pt-4">
          <Buttons
            type="submit"
            label="Register Transporter"
            variant="primary"
          />
        </div>
      </form>
    </AdminPageShell>
  );
};

export default AddTransporter;
