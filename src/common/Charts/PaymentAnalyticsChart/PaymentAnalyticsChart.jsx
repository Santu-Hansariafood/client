import { useState, useEffect, useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";

import {
  BarGradientDefs,
  BAR_SERIES_THEMES,
  MODERN_ACTIVE_DOT,
  MODERN_AXIS_TICK,
  MODERN_BAR_ANIMATION,
  MODERN_BAR_CURSOR,
  MODERN_CHART_MARGIN,
  MODERN_GRID_PROPS,
  MODERN_AREA_ANIMATION,
  RoundedBarShape,
  modernActiveBar,
} from "../modernBarChartShared";
import {
  CHART_STAGE_CLASS,
  CHART_STAGE_INNER_CLASS,
  CHART_LOADING_CLASS,
  ChartPanelHeader,
  ChartSpinner,
  RESPONSIVE_X_AXIS_PROPS,
} from "../chartLayoutShared";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-lux-cream/95 backdrop-blur-xl p-4 shadow-2xl border border-[#e9e2d3] rounded-2xl min-w-[180px]">
        <p className="text-[10px] font-black text-lux-gold uppercase tracking-widest mb-2 border-b border-[#ece4d2] pb-2">
          {label}
        </p>
        <div className="space-y-2">
          {payload.map((entry, index) => (
            <p
              key={index}
              className="text-sm font-black text-lux-ink flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shadow-sm"
                  style={{ backgroundColor: entry.color }}
                ></span>
                <span className="text-lux-muted">{entry.name}:</span>
              </span>
              <span style={{ color: entry.color }}>
                Rs. {entry.value.toLocaleString("en-IN")}
              </span>
            </p>
          ))}
          <div className="pt-2 mt-2 border-t border-[#ece4d2]">
            <p className="text-[10px] font-bold text-lux-ink flex items-center justify-between">
              <span>Total:</span>
              <span>
                Rs.{" "}
                {(payload[0].value + payload[1].value).toLocaleString("en-IN")}
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

const createDailyChartData = (monthlyStats, month, year) => {
  const statsByDate = new Map(
    monthlyStats.map((item) => {
      const dateKey = String(item?._id || "").slice(0, 10);
      const pending = Number(item?.pending ?? 0);
      const received = Number(item?.received ?? 0);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        throw new Error("Payment analytics returned an invalid date");
      }
      if (!Number.isFinite(pending) || !Number.isFinite(received)) {
        throw new Error("Payment analytics returned invalid amounts");
      }
      return [dateKey, { pending, received }];
    }),
  );
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const stats = statsByDate.get(dateKey) || { pending: 0, received: 0 };
    return {
      date: new Date(year, month, day).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      }),
      pending: stats.pending,
      received: stats.received,
      rawDate: dateKey,
    };
  });
};

const formatAxisAmount = (value) =>
  value >= 1000
    ? `₹${(value / 1000).toLocaleString("en-IN")}k`
    : `₹${Number(value).toLocaleString("en-IN")}`;

const PaymentAnalyticsChart = ({ chartType = "line" }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0-11
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const monthOptions = useMemo(() => {
    const options = [];
    const currentDate = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - i,
        1,
      );
      options.push({
        value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: d.toLocaleString("default", { month: "long", year: "numeric" }),
        month: d.getMonth(),
        year: d.getFullYear(),
      });
    }
    return options;
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setLoadError("");
      try {
        clearApiCache();
        const response = await api.get("/payments/analytics", {
          params: {
            month: selectedMonth + 1, // backend expects 1-12
            year: selectedYear,
          },
        });
        if (!Array.isArray(response.data)) {
          throw new Error("Payment analytics response is not a list");
        }
        setData(
          createDailyChartData(response.data, selectedMonth, selectedYear),
        );
      } catch (error) {
        console.error("Failed to fetch payment analytics", error);
        setData([]);
        setLoadError("Payment graph could not be loaded. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [selectedMonth, selectedYear]);

  const handleMonthChange = (e) => {
    const [year, month] = e.target.value.split("-").map(Number);
    setSelectedYear(year);
    setSelectedMonth(month - 1);
  };

  const currentMonthLabel = useMemo(() => {
    const option = monthOptions.find(
      (opt) => opt.month === selectedMonth && opt.year === selectedYear,
    );
    return option ? option.label : "";
  }, [selectedMonth, selectedYear, monthOptions]);

  const hasPaymentData = data.some(
    (item) => item.pending > 0 || item.received > 0,
  );

  if (loading)
    return (
      <div className={CHART_LOADING_CLASS}>
        <ChartSpinner colorClass="border-lux-emerald" />
      </div>
    );

  const legend = (
    <div className="flex flex-wrap gap-3 sm:gap-4">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-lux-gold shadow-sm" />
        <span className="text-[9px] sm:text-[10px] font-black text-lux-muted uppercase tracking-widest">
          Pending
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-lux-emerald shadow-sm" />
        <span className="text-[9px] sm:text-[10px] font-black text-lux-muted uppercase tracking-widest">
          Received
        </span>
      </div>
    </div>
  );

  return (
    <div className="w-full min-w-0">
      <ChartPanelHeader
        accentClass="bg-gradient-to-b from-lux-gold to-lux-emerald"
        title="Payment"
        highlight={{ text: "Settlement", className: "text-lux-gold" }}
        subtitle={
          loadError
            ? loadError
            : hasPaymentData
              ? `Pending vs received • ${currentMonthLabel}`
              : `No transactions • showing daily zero values • ${currentMonthLabel}`
        }
      >
        {/* Month selector integrated into header */}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="month-select" className="sr-only">
            Select month
          </label>
          <select
            id="month-select"
            value={`${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`}
            onChange={handleMonthChange}
            className="
              appearance-none
              bg-lux-cream backdrop-blur-sm
              border border-[#e6dcc4]
              rounded-xl
              px-4 py-2
              text-xs sm:text-sm
              font-semibold
              text-lux-ink
              cursor-pointer
              shadow-sm
              hover:bg-[#f7f4ec]
              transition-all
              focus:outline-none
              focus:ring-2 focus:ring-lux-gold/40
              focus:border-transparent
              pr-8
              relative
            "
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%235f6f68' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 0.75rem center",
              backgroundSize: "0.75rem",
            }}
          >
            {monthOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {legend}
        </div>
      </ChartPanelHeader>

      <div className={CHART_STAGE_CLASS}>
        {loadError ? (
          <div
            className="flex h-full items-center justify-center px-4 text-center text-sm font-semibold text-rose-700"
            role="alert"
          >
            {loadError}
          </div>
        ) : (
          <div className={CHART_STAGE_INNER_CLASS}>
            <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
            <BarChart
              data={data}
              margin={MODERN_CHART_MARGIN}
              barCategoryGap="22%"
              barGap={6}
              maxBarSize={36}
            >
              <BarGradientDefs
                gradientId={BAR_SERIES_THEMES.pending.gradientId}
                shadowId="paymentPendingShadow"
                glossId="paymentPendingGloss"
                topColor={BAR_SERIES_THEMES.pending.top}
                midColor={BAR_SERIES_THEMES.pending.mid}
                bottomColor={BAR_SERIES_THEMES.pending.bottom}
              />
              <BarGradientDefs
                gradientId={BAR_SERIES_THEMES.received.gradientId}
                shadowId="paymentReceivedShadow"
                topColor={BAR_SERIES_THEMES.received.top}
                midColor={BAR_SERIES_THEMES.received.mid}
                bottomColor={BAR_SERIES_THEMES.received.bottom}
              />
              <CartesianGrid {...MODERN_GRID_PROPS} />
              <ReferenceLine y={0} stroke="#8a968f" strokeDasharray="4 4" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={MODERN_AXIS_TICK}
                dy={10}
                {...RESPONSIVE_X_AXIS_PROPS}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={MODERN_AXIS_TICK}
                tickFormatter={formatAxisAmount}
                width={44}
                domain={[
                  0,
                  (dataMax) => Math.max(1000, Math.ceil(dataMax * 1.1)),
                ]}
              />
              <Tooltip content={<CustomTooltip />} cursor={MODERN_BAR_CURSOR} />
              <Bar
                dataKey="pending"
                name="Pending"
                fill={`url(#${BAR_SERIES_THEMES.pending.gradientId})`}
                shape={<RoundedBarShape />}
                filter="url(#paymentPendingShadow)"
                {...MODERN_BAR_ANIMATION}
                activeBar={modernActiveBar(
                  `url(#${BAR_SERIES_THEMES.pending.gradientId})`,
                )}
              />
              <Bar
                dataKey="received"
                name="Received"
                fill={`url(#${BAR_SERIES_THEMES.received.gradientId})`}
                shape={<RoundedBarShape />}
                filter="url(#paymentReceivedShadow)"
                {...MODERN_BAR_ANIMATION}
                activeBar={modernActiveBar(
                  `url(#${BAR_SERIES_THEMES.received.gradientId})`,
                )}
              />
            </BarChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c9a227" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#c9a227" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorReceived" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#065f46" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#065f46" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...MODERN_GRID_PROPS} />
              <ReferenceLine y={0} stroke="#8a968f" strokeDasharray="4 4" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={MODERN_AXIS_TICK}
                dy={10}
                {...RESPONSIVE_X_AXIS_PROPS}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={MODERN_AXIS_TICK}
                tickFormatter={formatAxisAmount}
                width={44}
                domain={[
                  0,
                  (dataMax) => Math.max(1000, Math.ceil(dataMax * 1.1)),
                ]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="pending"
                name="Pending"
                stroke="#c9a227"
                strokeWidth={4}
                fillOpacity={1}
                fill="url(#colorPending)"
                dot={false}
                activeDot={MODERN_ACTIVE_DOT}
                {...MODERN_AREA_ANIMATION}
              />
              <Area
                type="monotone"
                dataKey="received"
                name="Received"
                stroke="#065f46"
                strokeWidth={4}
                fillOpacity={1}
                fill="url(#colorReceived)"
                dot={false}
                activeDot={MODERN_ACTIVE_DOT}
                {...MODERN_AREA_ANIMATION}
              />
            </AreaChart>
          )}
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentAnalyticsChart;
