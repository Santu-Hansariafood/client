import { useState } from "react";
import api from "../../utils/apiClient/apiClient";
import { toast } from "react-toastify";
import {
  AiOutlineClose,
  AiOutlineEye,
  AiOutlineEyeInvisible,
} from "react-icons/ai";
import DataInput from "../DataInput/DataInput";
import { useAuth } from "../../context/AuthContext/AuthContext";
import { useNavigate } from "react-router-dom";

const ChangePasswordModal = ({ isOpen, onClose }) => {
  const { userRole, mobile, logout, updateTokens, token } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmLogoutAllDevices, setConfirmLogoutAllDevices] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    setLoading(true);
    try {
      const response = await api.post("/change-password-otp", {
        mobile,
        role: userRole,
      });
      if (response.data?.delivery === "partial") {
        toast.warning(response.data.message);
      } else {
        toast.success(
          response.data?.message ||
            "OTP sent to your registered email and mobile number.",
        );
      }
      setStep(2);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/verify-otp", { mobile, role: userRole, otp });
      toast.success("OTP verified successfully.");
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!confirmLogoutAllDevices) {
      toast.error("Please confirm by checking the checkbox.");
      return;
    }

    setLoading(true);
    try {
      const keepThisSession = Boolean(token);
      const response = await api.post("/reset-password", {
        mobile,
        role: userRole,
        otp,
        newPassword,
        keepSession: keepThisSession,
      });
      const data = response?.data || response;

      if (keepThisSession && data?.token) {
        updateTokens({
          token: data.token,
          refreshToken: data.refreshToken || undefined,
        });
        toast.success(
          "Password updated successfully. Your session is kept alive.",
        );
        onClose();
        resetForm();
      } else {
        toast.success(
          "Password updated successfully. All logged-in devices have been logged out.",
        );
        onClose();
        resetForm();
        logout();
        navigate("/login", { replace: true });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update password.",
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setConfirmLogoutAllDevices(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm p-0 sm:items-center sm:p-4 animate-modal-backdrop">
      <div className="bg-lux-cream rounded-t-[2rem] sm:rounded-2xl shadow-[0_24px_50px_-30px_rgba(6,95,70,0.45)] border border-[#e9e2d3] w-full max-w-md max-h-[92vh] sm:max-h-[90vh] overflow-y-auto animate-modal-mobile md:animate-modal-desktop">
        <div className="sm:hidden flex justify-center pt-3">
          <div className="h-1.5 w-12 rounded-full bg-gradient-to-r from-[#e6dcc4] via-[#dccfa8] to-[#e6dcc4]" />
        </div>
        <div className="p-6 border-b border-[#ece4d2] flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-lux-ink">Change Password</h2>
          <button
            onClick={() => {
              onClose();
              resetForm();
            }}
            className="-m-2 p-2 rounded-xl text-lux-muted hover:text-lux-ink transition-colors"
          >
            <AiOutlineClose size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-lux-muted">
            {step === 1 &&
              "An OTP will be sent to your registered email address to verify your identity."}
            {step === 2 && "Enter the 6-digit OTP sent to your email."}
            {step === 3 &&
              "Create a new secure password. Other devices will be signed out, but this device will stay signed in."}
          </p>

          {step === 1 && (
            <button
              onClick={handleSendOTP}
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-lux-cream bg-lux-emerald hover:bg-lux-deep transition disabled:opacity-50"
            >
              {loading ? "Sending OTP..." : "Send OTP to Email"}
            </button>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <DataInput
                label="Enter OTP"
                placeholder="6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength="6"
                required
              />
              <button
                onClick={handleVerifyOTP}
                disabled={loading}
                className="w-full py-3 rounded-xl font-semibold text-lux-cream bg-lux-emerald hover:bg-lux-deep transition disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
              <button
                onClick={handleSendOTP}
                className="w-full text-sm text-lux-emerald hover:text-lux-deep hover:underline text-center"
              >
                Resend OTP
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <DataInput
                label="New Password"
                placeholder="Enter new password"
                inputType={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                trailing={
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    title={showPassword ? "Hide password" : "Show password"}
                    className="p-1 text-lux-muted transition hover:text-lux-emerald"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible size={20} />
                    ) : (
                      <AiOutlineEye size={20} />
                    )}
                  </button>
                }
              />
              <DataInput
                label="Confirm Password"
                placeholder="Confirm new password"
                inputType={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <label className="flex items-start gap-3 rounded-2xl border border-[#e6dcc4] bg-lux-ivory px-4 py-3 text-sm text-lux-ink">
                <input
                  type="checkbox"
                  checked={confirmLogoutAllDevices}
                  onChange={(e) => setConfirmLogoutAllDevices(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#dccfa8] text-lux-gold focus:ring-lux-gold"
                />
                <span>
                  I understand that changing this password will sign this
                  account out from all other devices. This device will remain
                  signed in.
                </span>
              </label>
              <button
                onClick={handleResetPassword}
                disabled={loading}
                className="w-full py-3 rounded-xl font-semibold text-lux-cream bg-lux-emerald hover:bg-lux-deep transition disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
