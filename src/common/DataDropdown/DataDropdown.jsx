import Select from "react-select";
import PropTypes from "prop-types";
import React, { useEffect, useMemo, useState } from "react";
import { FaChevronDown } from "react-icons/fa";

// react-select colours are applied through inline style objects, so they
// cannot be flipped from CSS. Track the OS colour scheme in JS instead.
const usePrefersDark = () => {
  const [isDark, setIsDark] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches,
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => setIsDark(event.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  return isDark;
};

const LIGHT_PALETTE = {
  controlBg: "#fffefb",
  controlBorder: "#e6dcc4",
  controlBorderHover: "#dccfa8",
  focusRing: "0 0 0 4px rgba(201,162,39,0.15)",
  menuBg: "#fffefb",
  menuBorder: "#e9e2d3",
  optionBg: "#fffefb",
  optionText: "#12261f",
  optionFocusBg: "#f2eee2",
  selectedBg: "#065f46",
  selectedText: "#ffffff",
  placeholder: "#8a968f",
  singleValue: "#12261f",
  scrollTrack: "#f2eee2",
  scrollThumb: "#dccfa8",
  clearHoverBg: "#fee2e2",
  clearHoverColor: "#dc2626",
  groupHeading: "#a3873f",
  multiValueText: "#8a6d1f",
  multiValueRemoveHoverBg: "#e6cf86",
  multiValueRemoveHoverText: "#5a4712",
  primary25: "#f7f4ec",
  primary50: "#f2eee2",
  neutral10: "#f7f4ec",
  neutral20: "#e9e2d3",
  shadow: "0 16px 40px -12px rgba(6,95,70,0.22)",
};

const DARK_PALETTE = {
  controlBg: "#11221c",
  controlBorder: "#284238",
  controlBorderHover: "#2e4d3f",
  focusRing: "0 0 0 4px rgba(201,162,39,0.22)",
  menuBg: "#11221c",
  menuBorder: "#22392f",
  optionBg: "#11221c",
  optionText: "#e7f0eb",
  optionFocusBg: "#16291f",
  selectedBg: "#065f46",
  selectedText: "#ffffff",
  placeholder: "#86988f",
  singleValue: "#e7f0eb",
  scrollTrack: "#0e1d18",
  scrollThumb: "#2e4d3f",
  clearHoverBg: "rgba(244,63,94,0.2)",
  clearHoverColor: "#fda4af",
  groupHeading: "#e6cf86",
  multiValueText: "#f0dfa6",
  multiValueRemoveHoverBg: "rgba(201,162,39,0.35)",
  multiValueRemoveHoverText: "#fdf3d0",
  primary25: "#16291f",
  primary50: "#1a2f27",
  neutral10: "#1a2f27",
  neutral20: "#284238",
  shadow: "0 16px 40px -12px rgba(0,0,0,0.7)",
};

// eslint-disable-next-line react/display-name
const DataDropdown = React.memo(({
  options = [],
  selectedOptions,
  onChange,
  placeholder,
  isMulti = false,
  isClearable = false,
  isDisabled = false,
  label,
  required = false,
  name,
  disableSorting = false,
  disabled = false,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const isDark = usePrefersDark();
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  const formattedOptions = useMemo(() => {
    const safeOptions = Array.isArray(options) ? options : [];
    return safeOptions
      .map((option) => ({
        ...option,
        value: option?.value || option?._id || option,
        label: option?.label || option?.name || option?.groupName || option,
      }))
      .sort((a, b) => {
        if (disableSorting) return 0;
        return String(a.label || "").localeCompare(String(b.label || ""));
      });
  }, [options, disableSorting]);

  const selectedValue = useMemo(() => {
    return isMulti
      ? Array.isArray(selectedOptions)
        ? selectedOptions
            .map((so) =>
              formattedOptions.find((fo) => fo.value === (so?.value ?? so)),
            )
            .filter(Boolean)
        : [selectedOptions]
            .filter(Boolean)
            .map((so) =>
              formattedOptions.find((fo) => fo.value === (so?.value ?? so)),
            )
            .filter(Boolean)
      : Array.isArray(selectedOptions)
        ? formattedOptions.find(
            (fo) =>
              fo.value === (selectedOptions[0]?.value ?? selectedOptions[0]),
          )
        : typeof selectedOptions === "string" ||
            typeof selectedOptions === "number"
          ? formattedOptions.find((fo) => fo.value === selectedOptions)
          : formattedOptions.find(
              (fo) => fo.value === (selectedOptions?.value ?? selectedOptions),
            );
  }, [isMulti, selectedOptions, formattedOptions]);

  const hasSelection = isMulti
    ? Array.isArray(selectedValue) && selectedValue.length > 0
    : !!selectedValue;

  return (
    <div className="mb-4 sm:mb-5 w-full animate-fade-in group">
      {label && (
        <label className={`
          block mb-2 transition-all duration-300
          ${isFocused || hasSelection ? "text-lux-gold" : "text-lux-muted"}
          text-xs font-bold uppercase tracking-widest font-serif
        `}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative">
        <div
          className={`
            absolute -inset-px rounded-2xl transition-all duration-400 ease-out pointer-events-none opacity-0 blur-sm
            ${isFocused && !disabled ? "opacity-100 bg-gradient-to-r from-lux-gold/30 via-lux-gold-soft/25 to-lux-emerald/20" : ""}
          `}
        />

        <Select
          name={name}
          options={formattedOptions}
          isMulti={isMulti}
          isClearable={isClearable}
          isDisabled={isDisabled || disabled}
          value={selectedValue}
          onChange={onChange}
          placeholder={placeholder || "Select..."}
          isSearchable
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className="react-select-container"
          classNamePrefix="react-select"
          menuPortalTarget={
            typeof document !== "undefined" ? document.body : null
          }
          theme={(theme) => ({
            ...theme,
            colors: {
              ...theme.colors,
              primary: "#c9a227",
              primary25: palette.primary25,
              primary50: palette.primary50,
              danger: "#dc2626",
              dangerLight: palette.clearHoverBg,
              neutral0: palette.controlBg,
              neutral10: palette.neutral10,
              neutral20: palette.neutral20,
              neutral30: "#8a968f",
            },
            borderRadius: 16,
            spacing: {
              ...theme.spacing,
              controlHeight: 52,
              baseUnit: 6,
            },
          })}
          components={{
            DropdownIndicator: () => (
              <div className={`pr-1 transition-transform duration-300 ${isFocused ? "rotate-180" : "rotate-0"}`}>
                <FaChevronDown className={`text-sm transition-colors duration-300 ${isFocused ? "text-lux-gold" : "text-lux-muted"}`} />
              </div>
            ),
          }}
          styles={{
            control: (provided, state) => ({
              ...provided,
              background: palette.controlBg,
              borderColor: state.isFocused ? "#c9a227" : palette.controlBorder,
              borderWidth: "2px",
              boxShadow: state.isFocused ? palette.focusRing : "none",
              borderRadius: "16px",
              transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
              padding: "2px 10px",
              cursor: disabled ? "not-allowed" : "pointer",
              fontWeight: "600",
              fontSize: "14px",
              letterSpacing: "-0.01em",
              minHeight: "52px",
              opacity: disabled ? 0.6 : 1,
              "&:hover": {
                borderColor: state.isFocused ? "#c9a227" : palette.controlBorderHover,
              },
            }),

            option: (provided, state) => ({
              ...provided,
              backgroundColor: state.isSelected
                ? palette.selectedBg
                : state.isFocused
                  ? palette.optionFocusBg
                  : palette.optionBg,
              color: state.isSelected ? palette.selectedText : palette.optionText,
              padding: "12px 16px",
              fontWeight: state.isSelected ? 700 : 500,
              transition: "all 0.2s ease",
              cursor: "pointer",
              fontSize: "14px",
              transform: state.isFocused && !state.isSelected ? "translateX(4px)" : "translateX(0)",
            }),

            menu: (provided) => ({
              ...provided,
              backgroundColor: palette.menuBg,
              borderRadius: "16px",
              marginTop: "8px",
              overflow: "hidden",
              boxShadow: palette.shadow,
              border: `1px solid ${palette.menuBorder}`,
              zIndex: 9999,
              padding: "4px",
            }),
            menuPortal: (provided) => ({
              ...provided,
              zIndex: 99999,
            }),

            menuList: (provided) => ({
              ...provided,
              padding: "4px",
              "&::-webkit-scrollbar": {
                width: "6px",
              },
              "&::-webkit-scrollbar-track": {
                background: palette.scrollTrack,
                borderRadius: "3px",
              },
              "&::-webkit-scrollbar-thumb": {
                background: palette.scrollThumb,
                borderRadius: "3px",
              },
              maxHeight: isMulti ? "280px" : "320px",
            }),

            placeholder: (provided) => ({
              ...provided,
              color: palette.placeholder,
              fontWeight: 500,
              fontSize: "14px",
            }),

            singleValue: (provided) => ({
              ...provided,
              color: palette.singleValue,
              fontWeight: 600,
              fontSize: "14px",
            }),

            multiValue: (provided) => ({
              ...provided,
              backgroundColor: "rgba(201,162,39,0.16)",
              borderRadius: "10px",
              padding: "3px 8px",
              margin: "3px 4px 3px 0",
              boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
            }),

            multiValueLabel: (provided) => ({
              ...provided,
              color: palette.multiValueText,
              fontWeight: 600,
              fontSize: "13px",
              padding: "0 4px 0 2px",
            }),

            multiValueRemove: (provided) => ({
              ...provided,
              color: palette.multiValueText,
              borderRadius: "6px",
              padding: "2px 4px",
              marginLeft: "2px",
              transition: "all 0.15s ease",
              ":hover": {
                backgroundColor: palette.multiValueRemoveHoverBg,
                color: palette.multiValueRemoveHoverText,
                transform: "scale(1.15)",
              },
            }),

            clearIndicator: (provided) => ({
              ...provided,
              color: palette.placeholder,
              padding: "6px",
              borderRadius: "8px",
              transition: "all 0.15s ease",
              ":hover": {
                color: palette.clearHoverColor,
                backgroundColor: palette.clearHoverBg,
              },
            }),

            indicatorSeparator: () => ({
              display: "none",
            }),

            groupHeading: (provided) => ({
              ...provided,
              color: palette.groupHeading,
              fontWeight: 700,
              fontSize: "11px",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              padding: "10px 14px 6px",
            }),

            noOptionsMessage: (provided) => ({
              ...provided,
              color: palette.placeholder,
              padding: "20px",
              fontSize: "14px",
              textAlign: "center",
            }),
          }}
        />

        <div
          className={`
            absolute inset-x-4 sm:inset-x-5 bottom-0 h-0.5 rounded-full
            transition-all duration-400 ease-out origin-left pointer-events-none
            ${isFocused && !disabled ? "scale-x-100 bg-gradient-to-r from-lux-emerald via-lux-gold to-lux-emerald animate-gradient-border" : "scale-x-0 bg-transparent"}
          `}
        />
      </div>
    </div>
  );
});

DataDropdown.propTypes = {
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ),
  selectedOptions: PropTypes.oneOfType([PropTypes.array, PropTypes.object, PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  isMulti: PropTypes.bool,
  isClearable: PropTypes.bool,
  isDisabled: PropTypes.bool,
  label: PropTypes.string,
  required: PropTypes.bool,
  name: PropTypes.string,
  disableSorting: PropTypes.bool,
  disabled: PropTypes.bool,
};

export default DataDropdown;
