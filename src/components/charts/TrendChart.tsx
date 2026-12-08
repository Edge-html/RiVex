import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "./ChartBits";

interface YearlyAverage {
  year: number;
  average: number | null;
  count: number;
}

interface TrendChartProps {
  data: YearlyAverage[];
  guideline?: number | null;
  guidelineLabel?: string;
  unit?: string;
  valueLabel?: string;
  height?: number;
  showGuidelineLabel?: boolean;
}

export function TrendChart({
  data,
  guideline = 80,
  guidelineLabel,
  unit = "mg/L",
  valueLabel = "Average TSS",
  height = 190,
  showGuidelineLabel = true,
}: TrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="year"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10.5, fill: "#708699" }}
          dy={4}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10, fill: "#8a9bab" }}
          width={44}
          domain={[0, "auto"]}
        />
        <Tooltip
          content={
            <ChartTooltip
              unit={unit}
              digits={2}
              valueLabel={valueLabel}
              extra={(payload) => (
                <p className="text-[9.5px] text-slate-400">
                  {payload.count as number} observation{payload.count === 1 ? "" : "s"}
                </p>
              )}
            />
          }
          cursor={{ stroke: "#2E78AE", strokeOpacity: 0.2, strokeWidth: 1 }}
        />
        {guideline !== null && guideline !== undefined && (
          <ReferenceLine
            y={guideline}
            stroke="#E11D48"
            strokeDasharray="5 4"
            strokeWidth={1.2}
            label={
              showGuidelineLabel
                ? {
                    value: guidelineLabel ?? `Guideline ${guideline} ${unit}`,
                    position: "insideBottomRight",
                    fill: "#be123c",
                    fontSize: 9,
                    fontWeight: 600,
                  }
                : undefined
            }
          />
        )}
        <Line
          type="linear"
          dataKey="average"
          name={valueLabel}
          stroke="#2E78AE"
          strokeWidth={2.4}
          connectNulls={false}
          dot={{ r: 3.6, fill: "#ffffff", stroke: "#2E78AE", strokeWidth: 2 }}
          activeDot={{ r: 5.5, fill: "#2E78AE", stroke: "#ffffff", strokeWidth: 2.5 }}
          isAnimationActive
          animationDuration={700}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
