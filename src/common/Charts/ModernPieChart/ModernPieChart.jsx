import { useId, useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Label,
  Sector,
} from "recharts";
import PropTypes from "prop-types";
import { FaChartPie } from "react-icons/fa";

import {
  PieGradientDefs,
  MODERN_PIE_ANIMATION,
  PIE_COLORS,
  useResponsiveChartConfig,
} from "../modernBarChartShared";
import {
  CHART_STAGE_CLASS,
  CHART_STAGE_INNER_CLASS,
  ChartPanelHeader,
  ChartEmptyState,
  PieCenterLabel,
} from "../chartLayoutShared";

const formatValue = (value) =>
  typeof value === "number" ? value.toLocaleString("en-IN") : value;

const PieTooltip = ({ active, payload, valueFormatter, unit }) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="relative bg-lux-cream/95 backdrop-blur-xl p-3.5 sm:p-4 shadow-2xl border border-[#e9e2d3] rounded-2xl min-w-[150px] animate-pop-in">
      <div className="absolute -top-1.5 left-6 w-3 h-3 rotate-45 bg-lux-cream border-t border-l border-[#e9e2d3]" />
      <p className="text-[10px] font-black text-lux-gold uppercase tracking-widest mb-2 border-b border-[#ece4d2] pb-2">
        {row._name}
      </p>
      <p className="text-sm font-black text-lux-ink flex items-center justify-between gap-4">
        <span className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shadow-sm"
            style={{ backgroundColor: row._color }}
          />
          <span className="text-lux-muted">Value</span>
        </span>
        <span className="font-serif text-base font-semibold tabular-nums" style={{ color: row._color }}>
          {valueFormatter(row._value)}
          {unit ? <span className="text-[10px] font-bold ml-1 opacity-70">{unit}</span> : null}
        </span>
      </p>
      <div className="pt-2 mt-2 border-t border-[#ece4d2]">
        <div className="flex items-center justify-between text-[10px] font-bold text-lux-muted">
          <span>Share</span>
          <span className="text-lux-emerald bg-lux-emerald/10 px-2 py-0.5 rounded-md tabular-nums font-black">
            {row._pct.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Modern, reusable donut / pie chart.
 * Purely presentational — pass `data` as props (array of objects with a name + value field).
 */
const ModernPieChart = ({
  data = [],
  nameKey = "name",
  valueKey = "value",
  colors = PIE_COLORS,
  donut = true,
  title,
  subtitle,
  icon,
  headerExtra,
  showHeader = true,
  showLegend = true,
  centerLabel = true,
  centerCaption = "Total",
  unit,
  valueFormatter = formatValue,
  height,
  className = "",
  emptyTitle = "No data to display",
  emptySubtitle = "Pass a data array to render this chart.",
}) => {
  const responsiveCfg = useResponsiveChartConfig();
  const rawId = useId();
  const uid = useMemo(() => `mp${rawId.replace(/[^a-zA-Z0-9]/g, "")}`, [rawId]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { rows, total } = useMemo(() => {
    const sum = data.reduce((acc, item) => acc + (Number(item[valueKey]) || 0), 0);
    const mapped = data.map((item, index) => {
      const value = Number(item[valueKey]) || 0;
      const color = item.color || colors[index % colors.length];
      return {
        ...item,
        _name: item[nameKey],
        _value: value,
        _pct: sum > 0 ? (value / sum) * 100 : 0,
        _color: color,
      };
    });
    return { rows: mapped, total: sum };
  }, [data, nameKey, valueKey, colors]);

  const hasData = rows.length > 0;
  const Icon = icon || FaChartPie;
  const radius = responsiveCfg.showFullLegend
    ? { inner: donut ? "54%" : "0%", outer: "80%" }
    : { inner: donut ? "48%" : "0%", outer: "72%" };
  const hasHeader = showHeader && (title || subtitle || headerExtra);

  const renderActiveShape = (props) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle } = props;
    const color = rows[props.index]?._color || props.fill;
    return (
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + (responsiveCfg.showFullLegend ? 6 : 4)}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={color}
        filter={`url(#${uid}-shadow)`}
      />
    );
  };

  return (
    <div className={`w-full min-w-0 animate-fade-in ${className}`}>
      {hasHeader && (
        <ChartPanelHeader
          accentClass="bg-gradient-to-b from-lux-gold to-lux-emerald"
          title={title}
          subtitle={subtitle}
          icon={title ? Icon : undefined}
        >
          {headerExtra}
        </ChartPanelHeader>
      )}

      <div className={CHART_STAGE_CLASS} style={height ? { height } : undefined}>
        {!hasData ? (
          <ChartEmptyState title={emptyTitle} subtitle={emptySubtitle} Icon={Icon} />
        ) : (
          <div className={CHART_STAGE_INNER_CLASS}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart className="animate-fade-in">
                <PieGradientDefs idPrefix={uid} colors={colors} />
                <Pie
                  data={rows}
                  dataKey="_value"
                  nameKey="_name"
                  cx="50%"
                  cy="50%"
                  innerRadius={radius.inner}
                  outerRadius={radius.outer}
                  paddingAngle={rows.length > 6 ? 3 : 5}
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth={1.5}
                  filter={`url(#${uid}-shadow)`}
                  activeIndex={activeIndex}
                  activeShape={renderActiveShape}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(-1)}
                  {...MODERN_PIE_ANIMATION}
                >
                  {rows.map((row, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={`url(#${uid}-g-${index % colors.length})`}
                    />
                  ))}
                  {centerLabel && (
                    <Label
                      position="center"
                      content={
                        <PieCenterLabel
                          value={valueFormatter(total)}
                          caption={centerCaption}
                        />
                      }
                    />
                  )}
                </Pie>
                <Tooltip
                  content={
                    <PieTooltip valueFormatter={valueFormatter} unit={unit} />
                  }
                  cursor={{ stroke: "#065f46", strokeWidth: 1.5, strokeDasharray: "4 4" }}
                />
                {showLegend && (
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    iconSize={responsiveCfg.showFullLegend ? 9 : 7}
                    formatter={(value) => (
                      <span
                        className={`font-serif font-semibold text-lux-muted ${
                          responsiveCfg.showFullLegend ? "text-[10px]" : "text-[9px]"
                        }`}
                      >
                        {value}
                      </span>
                    )}
                    wrapperStyle={{ paddingTop: responsiveCfg.showFullLegend ? "16px" : "8px" }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

ModernPieChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.object),
  nameKey: PropTypes.string,
  valueKey: PropTypes.string,
  colors: PropTypes.arrayOf(PropTypes.string),
  donut: PropTypes.bool,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  icon: PropTypes.elementType,
  headerExtra: PropTypes.node,
  showHeader: PropTypes.bool,
  showLegend: PropTypes.bool,
  centerLabel: PropTypes.bool,
  centerCaption: PropTypes.string,
  unit: PropTypes.string,
  valueFormatter: PropTypes.func,
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  emptyTitle: PropTypes.string,
  emptySubtitle: PropTypes.string,
};

export default ModernPieChart;
