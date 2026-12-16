import logoutConfirmLabel from "../../language/en/logoutConfirm";

const LogoutConfirmationModal = ({ onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 bg-[#062e25]/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4 animate-modal-backdrop">
      <div className="bg-lux-cream rounded-t-[2rem] sm:rounded-2xl border border-[#e9e2d3] shadow-[0_18px_40px_-28px_rgba(6,95,70,0.35)] p-5 sm:p-6 w-full max-w-sm max-h-[92vh] sm:max-h-[90vh] overflow-y-auto text-center animate-modal-mobile md:animate-modal-desktop">
        <p className="text-lg font-serif font-semibold text-lux-ink mb-4 break-words">
          {logoutConfirmLabel.ask_logout}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            className="px-4 py-2 min-h-[40px] bg-red-600 text-white rounded-lg hover:bg-red-700"
            onClick={onConfirm}
          >
            {logoutConfirmLabel.yes_logout}
          </button>
          <button
            className="px-4 py-2 min-h-[40px] bg-[#f2eee2] text-lux-ink border border-[#e6dcc4] rounded-lg hover:bg-lux-ivory hover:border-[#dccfa8]"
            onClick={onCancel}
          >
            {logoutConfirmLabel.cancel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutConfirmationModal;
