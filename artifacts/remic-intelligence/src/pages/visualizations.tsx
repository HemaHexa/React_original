import {
  BarChart3,
  Database,
  LineChart as LineChartIcon,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart as RechartsBarChart,
} from "recharts";
import realExtraction from "@assets/31340YAV1.llm.fields_1789541354807.json";
import { EmptyBlock } from "@/components/data-ui";

type RawField = {
  value: unknown;
  section_hints: string[];
};

type ExtractionPayload = {
  metadata: {
    page_count: number;
    total_chars: number;
    extraction_mode: string;
  };
  fields: Record<string, RawField>;
};

type ValueUnit = "currency" | "percent" | "years" | "number";
type NumericPoint = { label: string; value: number };
type NumericSeries = {
  key: string;
  label: string;
  source: string;
  unit: ValueUnit;
  points: NumericPoint[];
};
type NumericTable = {
  key: string;
  label: string;
  source: string;
  unit: ValueUnit;
  rows: Array<Record<string, string | number>>;
  seriesKeys: string[];
};

const extractionPayload = realExtraction as ExtractionPayload;

function labelize(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
    .replace(/\bPsa\b/g, "PSA");
}

function parseNumeric(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/[$,%\s,]/g, "");
  if (!normalized || !/^-?\d+(?:\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function unitFor(field: string): ValueUnit {
  if (field.includes("balance") || field.includes("amount")) return "currency";
  if (field.includes("coupon") || field.includes("rate")) return "percent";
  if (field.includes("life") || field.includes("term")) return "years";
  return "number";
}

function sourceFor(rawField: RawField) {
  return rawField.section_hints?.[0] ?? "Uploaded extraction JSON";
}

function discoverNumericCollections() {
  const series: NumericSeries[] = [];
  const tables: NumericTable[] = [];

  Object.entries(extractionPayload.fields).forEach(([key, rawField]) => {
    const value = rawField.value;
    const unit = unitFor(key);

    if (
      Array.isArray(value) &&
      value.length >= 2 &&
      value.every(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      )
    ) {
      const records = value as Array<Record<string, unknown>>;
      const seriesKeys = Array.from(
        new Set(records.flatMap((record) => Object.keys(record))),
      ).filter(
        (seriesKey) =>
          records.filter((record) => parseNumeric(record[seriesKey]) !== null)
            .length >= 2,
      );
      if (seriesKeys.length) {
        const rows = records.map((record, index) => {
          const row: Record<string, string | number> = {
            label: String(
              record.classes ??
                record.class ??
                record.label ??
                `Item ${index + 1}`,
            ),
          };
          seriesKeys.forEach((seriesKey) => {
            const parsed = parseNumeric(record[seriesKey]);
            if (parsed !== null) row[seriesKey] = parsed;
          });
          return row;
        });
        tables.push({
          key,
          label: labelize(key),
          source: sourceFor(rawField),
          unit,
          rows,
          seriesKeys,
        });
      }
      return;
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      const points = Object.entries(value as Record<string, unknown>)
        .map(([label, pointValue]) => ({
          label,
          value: parseNumeric(pointValue),
        }))
        .filter((point): point is NumericPoint => point.value !== null);
      if (points.length >= 2) {
        series.push({
          key,
          label: labelize(key),
          source: sourceFor(rawField),
          unit,
          points,
        });
      }
    }
  });

  return { series, tables };
}

const numericCollections = discoverNumericCollections();

function formatChartValue(value: number, unit: ValueUnit) {
  if (unit === "currency") {
    if (Math.abs(value) >= 1_000_000)
      return `$${(value / 1_000_000).toFixed(value >= 100_000_000 ? 0 : 1)}M`;
    if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
    return `$${value.toLocaleString()}`;
  }
  if (unit === "percent") return `${value.toFixed(2)}%`;
  if (unit === "years") return `${value.toFixed(1)} years`;
  return value.toLocaleString();
}

function formatAxisValue(value: number, unit: ValueUnit) {
  if (unit === "currency" && Math.abs(value) >= 1_000_000)
    return `$${Math.round(value / 1_000_000)}M`;
  if (unit === "percent") return `${value}%`;
  if (unit === "years") return `${value}y`;
  return value.toLocaleString();
}

function chartTooltipValue(
  value: number | string | undefined,
  unit: ValueUnit,
) {
  return typeof value === "number" ? formatChartValue(value, unit) : value;
}

function ValueBarChart({ field }: { field: NumericSeries }) {
  return (
    <ResponsiveContainer width="100%" height={270}>
      <RechartsBarChart
        data={field.points}
        margin={{ top: 16, right: 8, left: 8, bottom: 8 }}
      >
        <CartesianGrid
          vertical={false}
          stroke="hsl(var(--border))"
          strokeDasharray="3 3"
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatAxisValue(Number(value), field.unit)}
          width={58}
        />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted) / .55)" }}
          formatter={(value) => [
            chartTooltipValue(value as number | string, field.unit),
            field.label,
          ]}
        />
        <Bar
          dataKey="value"
          fill="#42bda2"
          radius={[4, 4, 0, 0]}
          maxBarSize={54}
        />
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

function ScenarioChart({ field }: { field: NumericTable }) {
  const colors = ["#1f3b5b", "#42bda2", "#d3a24d", "#6a8eaa", "#b66b5b"];
  return (
    <ResponsiveContainer width="100%" height={330}>
      <LineChart
        data={field.rows}
        margin={{ top: 12, right: 20, left: 8, bottom: 8 }}
      >
        <CartesianGrid
          vertical={false}
          stroke="hsl(var(--border))"
          strokeDasharray="3 3"
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatAxisValue(Number(value), field.unit)}
          width={52}
        />
        <Tooltip
          formatter={(value) => [
            chartTooltipValue(value as number | string, field.unit),
          ]}
        />
        <Legend
          formatter={(value) => labelize(value)}
          wrapperStyle={{ fontSize: 10, paddingTop: 12 }}
        />
        {field.seriesKeys.map((seriesKey, index) => (
          <Line
            key={seriesKey}
            type="monotone"
            dataKey={seriesKey}
            name={seriesKey}
            stroke={colors[index % colors.length]}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function Visualizations() {
  const { series, tables } = numericCollections;
  const chartCount = series.length + tables.length;

  return (
    <div className="space-y-6">
      <section className="animate-rise-in">
        <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">
          Visualizations
        </h2>
        <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">
          Explore charts generated from multi-valued numeric fields in the
          uploaded Series 4 extraction, not document-ingestion volume.
        </p>
      </section>

      <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-1">
        <span className="flex items-center gap-2 font-semibold text-primary">
          <Database size={14} className="text-accent" />{" "}
          31340YAV1.llm.fields.json
        </span>
        <span className="text-muted-foreground">
          {extractionPayload.metadata.page_count} source pages
        </span>
        <span className="text-muted-foreground">
          {chartCount} multi-value numeric fields detected
        </span>
        
      </section>

      {chartCount === 0 ? (
        <section className="rounded-lg border border-border bg-card p-6">
          <EmptyBlock
            title="No chartable numeric fields"
            detail="Charts will appear when the extraction contains a field with multiple numeric values."
          />
        </section>
      ) : (
        <>
          <section className="grid gap-5 xl:grid-cols-2">
            {series.map((field, index) => (
              <article
                key={field.key}
                className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2"
              >
                <div className="mb-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{field.label}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {field.points.length} extracted values · {field.source}
                    </p>
                  </div>
                  <BarChart3
                    size={17}
                    className={index % 2 === 0 ? "text-accent" : "text-primary"}
                  />
                </div>
                <ValueBarChart field={field} />
                <div className="mt-2 flex items-center justify-between border-t border-border pt-3 text-[10px] text-muted-foreground">
                  <span>Hover bars for exact values</span>
                  <span className="mono">{field.unit}</span>
                </div>
              </article>
            ))}
          </section>

          {tables.map((field) => (
            <section
              key={field.key}
              className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-3"
            >
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">
                    {field.label} by class and scenario
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {field.rows.length} class values across{" "}
                    {field.seriesKeys.length} numeric scenarios · {field.source}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <LineChartIcon size={17} className="text-accent" />
                  <TrendingUp size={16} className="text-primary" />
                </div>
              </div>
              <ScenarioChart field={field} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
