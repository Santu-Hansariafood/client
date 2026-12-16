import { useEffect, useId, useMemo, useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import PropTypes from "prop-types";
import { FaChartLine, FaChartBar } from "react-icons/fa";

import {
  MODERN_GRID_PROPS,
  MODERN_BAR_CURSOR,
  MODERN_BAR_ANIMATION,
  MODERN_AREA_ANIMATION,
  MODERN_LINE_ANIMATION,
  MODERN_ACTIVE_DOT,
  MODERN_LINE_DOT,
  useResponsiveChartConfig,
  RoundedBarShape,
  modernActiveBar,
  darkenHexColor,
  lightenHexColor,
} from "../modernBarChartShared";
import {
  CHART_STAGE_CLASS,
  CHART_STAGE_INNER_CLASS,
  ChartPanelHeader,
  ChartEmptyState,
  ChartPeriodToggle,
  RESPONSIVE_X_AXIS_PROPS,
} from "../chartLayoutShared";

const DEFAULT_COLORS = [
  "#065f46",
  "#c9a227",
  "#0d7a68",
  "#e6cf86",
  "#12a594",
  "#b8860b",
  "#04392c",
  "#0f8a6c",
];

const formatValue = (value) =>
  typeof value === "number" ? value.toLocaleString("en-IN") : value;

const ChartTooltip = ({ active, payload, label, colorMap, valueFormatter, showTotal }) => {
  if (!active || !payload || !payload.length) return null;
  const total = payload.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);

  return (
    <div className="relative bg-lux-cream/95 backdrop-blur-xl p-3.5 sm:p-4 shadow-2xl border border-[#e9e2d3] rounded-2xl min-w-[160px] animate-pop-in">
      <div className="absolute -top-1.5 left-6 w-3 h-3 rotate-45 bg-lux-cream border-t border-l border-[#e9e2d3]" />
      {label != null && (
        <p className="text-[10px] font-black text-lux-gold uppercase tracking-widest mb-2 border-b border-[#ece4d2] pb-2">
          {label}
        </p>
      )}
      <div className="space-y-1.5">
        {payload.map((entry) => {
          const color = colorMap[entry.dataKey] || entry.color || entry.stroke;
          return (
            <p
              key={entry.dataKey}
              className="text-xs sm:text-sm font-black text-lux-ink flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shadow-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="text-lux-muted">{entry.name}</span>
              </span>
              <span className="tabular-nums" style={{ color }}>
                {valueFormatter(entry.value, entry.name)}
              </span>
            </p>
          );
        })}
      </div>
      {showTotal && payload.length > 1 && (
        <div className="pt-2 mt-2 border-t border-[#ece4d2]">
          <p className="text-[10px] font-bold text-lux-ink flex items-center justify-between">
            <span>Total</span>
            <span className="tabular-nums">{valueFormatter(total)}</span>
          </p>
        </div>
      )}
    </div>
  );
};

const ModernChart = ({
  data = [],
  xKey = "name",
  series,
  chartType = "line",
  typeOptions,
  onTypeChange,
  layout = "horizontal",
  title,
  subtitle,
  icon,
  headerExtra,
  showHeader = true,
  showLegend = true,
  showTotal = true,
  valueFormatter = formatValue,
  yTickFormatter,
  rightAxisTickFormatter,
  yAxisWidth = 44,
  height,
  className = "",
  emptyTitle = "No data to display",
  emptySubtitle = "Pass a data array and series to render this chart.",
}) => {
  const responsiveCfg = useResponsiveChartConfig();
  const rawId = useId();
  const uid = useMemo(() => `mc${rawId.replace(/[^a-zA-Z0-9]/g, "")}`, [rawId]);
  const isVertical = layout === "vertical";

  const [activeType, setActiveType] = useState(chartType);
  useEffect(() => setActiveType(chartType), [chartType]);

  const resolvedSeries = useMemo(() => {
    const base = Array.isArray(series) && series.length
      ? series.map((item, index) => ({
          ...item,
          name: item.name ?? item.key,
          color: item.color ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length],
          type: item.type ?? activeType,
        }))
      : !data.length
        ? []
        : Object.keys(data[0])
            .filter((key) => key !== xKey)
            .map((key, index) => ({
              key,
              name: key,
              color: DEFAULT_COLORS[index % DEFAULT_COLORS.length],
              type: activeType,
            }));

    return base.map((item) => ({
      ...item,
      axis: isVertical || item.axis !== "right" ? "left" : "right",
    }));
  }, [series, data, xKey, activeType, isVertical]);

  const colorMap = useMemo(
    () => Object.fromEntries(resolvedSeries.map((item) => [item.key, item.color])),
    [resolvedSeries],
  );

  const hasData = data.length > 0 && resolvedSeries.length > 0;
  const hasBar = resolvedSeries.some((item) => item.type === "bar");
  const onlyBars = hasBar && resolvedSeries.every((item) => item.type === "bar");
  const showRightAxis = resolvedSeries.some((item) => item.axis === "right");
  const showTypeToggle = Array.isArray(typeOptions) && typeOptions.length > 1;
  const Icon = icon || (hasBar ? FaChartBar : FaChartLine);
  const leftDomain = isVertical
    ? undefined
    : onlyBars
      ? [0, (dataMax) => Math.ceil((dataMax || 0) * 1.15) || 1]
      : ["auto", "auto"];

  const handleTypeChange = (next) => {
    setActiveType(next);
    onTypeChange?.(next);
  };

  const hasHeader = showHeader && (title || subtitle || showTypeToggle || headerExtra);

  return (
    <div className={`w-full min-w-0 animate-fade-in ${className}`}>
      {hasHeader && (
        <ChartPanelHeader
          accentClass="bg-gradient-to-b from-lux-gold to-lux-emerald"
          title={title}
          subtitle={subtitle}
          icon={title ? Icon : undefined}
        >
          {showTypeToggle ? (
            <ChartPeriodToggle
              options={typeOptions}
              value={activeType}
              onChange={handleTypeChange}
              activeClass="bg-gradient-to-br from-lux-emerald to-lux-deep text-lux-gold-soft shadow-md ring-1 ring-lux-gold/30"
            />
          ) : (
            headerExtra
          )}
        </ChartPanelHeader>
      )}

      <div className={CHART_STAGE_CLASS} style={height ? { height } : undefined}>
        {!hasData ? (
          <ChartEmptyState title={emptyTitle} subtitle={emptySubtitle} Icon={Icon} />
        ) : (
          <div className={CHART_STAGE_INNER_CLASS}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data}
                layout={layout}
                margin={responsiveCfg.margin}
                barCategoryGap={responsiveCfg.barCategoryGap}
                className="animate-fade-in"
              >
                <defs>
                  {resolvedSeries.map((item, index) =>
                    item.type === "bar" ? (
                      <linearGradient
                        key={`bar-${item.key}`}
                        id={`${uid}-bar-${index}`}
                        x1={isVertical ? "0" : "0"}
                        y1={isVertical ? "0" : "0"}
                        x2={isVertical ? "1" : "0"}
                        y2={isVertical ? "0" : "1"}
                      >
                        <stop
                          offset="0%"
                          stopColor={
                            isVertical
                              ? darkenHexColor(item.color, 0.74)
                              : lightenHexColor(item.color, 1.42)
                          }
                        />
                        <stop offset="45%" stopColor={item.color} />
                        <stop
                          offset="100%"
                          stopColor={
                            isVertical
                              ? lightenHexColor(item.color, 1.42)
                              : darkenHexColor(item.color, 0.74)
                          }
                        />
                      </linearGradient>
                    ) : (
                      <linearGradient
                        key={`area-${item.key}`}
                        id={`${uid}-area-${index}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor={item.color} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={item.color} stopOpacity={0.02} />
                      </linearGradient>
                    ),
                  )}
                  <filter id={`${uid}-shadow`} x="-40%" y="-30%" width="180%" height="170%">
                    <feDropShadow
                      dx="0"
                      dy="8"
                      stdDeviation="6"
                      floodColor={resolvedSeries[0]?.color || "#065f46"}
                      floodOpacity="0.24"
                    />
                  </filter>
                </defs>

                <CartesianGrid {...MODERN_GRID_PROPS} vertical={isVertical} horizontal={!isVertical} />
                <XAxis
                  dataKey={isVertical ? undefined : xKey}
                  type={isVertical ? "number" : "category"}
                  axisLine={false}
                  tickLine={false}
                  tick={responsiveCfg.tick}
                  dy={10}
                  {...RESPONSIVE_X_AXIS_PROPS}
                />
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  dataKey={isVertical ? xKey : undefined}
                  type={isVertical ? "category" : "number"}
                  axisLine={false}
                  tickLine={false}
                  tick={responsiveCfg.tick}
                  tickFormatter={isVertical ? undefined : yTickFormatter}
                  width={yAxisWidth}
                  domain={leftDomain}
                />
                {showRightAxis && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={responsiveCfg.tick}
                    tickFormatter={rightAxisTickFormatter}
                    width={yAxisWidth}
                  />
                )}
                <Tooltip
                  content={
                    <ChartTooltip
                      colorMap={colorMap}
                      valueFormatter={valueFormatter}
                      showTotal={showTotal}
                    />
                  }
                  cursor={
                    hasBar
                      ? MODERN_BAR_CURSOR
                      : { stroke: "#065f46", strokeWidth: 1.5, strokeDasharray: "4 4" }
                  }
                />
                {showLegend && resolvedSeries.length > 1 && (
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={9}
                    formatter={(value) => (
                      <span className="font-serif font-semibold text-lux-muted text-[10px]">
                        {value}
                      </span>
                    )}
                    wrapperStyle={{ paddingBottom: "12px" }}
                  />
                )}

                {resolvedSeries.map((item, index) => {
                  if (item.type === "bar") {
                    return (
                      <Bar
                        key={item.key}
                        yAxisId={item.axis}
                        dataKey={item.key}
                        name={item.name}
                        fill={`url(#${uid}-bar-${index})`}
                        maxBarSize={responsiveCfg.maxBarSize}
                        shape={<RoundedBarShape />}
                        filter={`url(#${uid}-shadow)`}
                        activeBar={modernActiveBar(`url(#${uid}-bar-${index})`)}
                        {...MODERN_BAR_ANIMATION}
                      />
                    );
                  }
                  if (item.type === "area") {
                    return (
                      <Area
                        key={item.key}
                        yAxisId={item.axis}
                        type="monotone"
                        dataKey={item.key}
                        name={item.name}
                        stroke={item.color}
                        strokeWidth={responsiveCfg.areaStrokeWidth}
                        fill={`url(#${uid}-area-${index})`}
                        fillOpacity={1}
                        dot={false}
                        activeDot={{ ...MODERN_ACTIVE_DOT, fill: item.color }}
                        {...MODERN_AREA_ANIMATION}
                      />
                    );
                  }
                  return (
                    <Line
                      key={item.key}
                      yAxisId={item.axis}
                      type="monotone"
                      dataKey={item.key}
                      name={item.name}
                      stroke={item.color}
                      strokeWidth={3}
                      dot={MODERN_LINE_DOT}
                      activeDot={{ ...MODERN_ACTIVE_DOT, fill: item.color }}
                      {...MODERN_LINE_ANIMATION}
                    />
                  );
                })}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

ModernChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.object),
  xKey: PropTypes.string,
  series: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      name: PropTypes.string,
      color: PropTypes.string,
      type: PropTypes.oneOf(["bar", "line", "area"]),
      axis: PropTypes.oneOf(["left", "right"]),
    }),
  ),
  chartType: PropTypes.oneOf(["bar", "line", "area"]),
  typeOptions: PropTypes.arrayOf(PropTypes.string),
  onTypeChange: PropTypes.func,
  layout: PropTypes.oneOf(["horizontal", "vertical"]),
  title: PropTypes.string,
  subtitle: PropTypes.string,
  icon: PropTypes.elementType,
  headerExtra: PropTypes.node,
  showHeader: PropTypes.bool,
  showLegend: PropTypes.bool,
  showTotal: PropTypes.bool,
  valueFormatter: PropTypes.func,
  yTickFormatter: PropTypes.func,
  rightAxisTickFormatter: PropTypes.func,
  yAxisWidth: PropTypes.number,
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  emptyTitle: PropTypes.string,
  emptySubtitle: PropTypes.string,
};

export default ModernChart;
