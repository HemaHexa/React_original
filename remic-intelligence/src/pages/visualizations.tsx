import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Database,
  LineChart as LineChartIcon,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart as RechartsBarChart,
} from "recharts";
import {
  DocumentSelect,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/data-ui";
import {
  getDealPac,
  getDealTranches,
  getDealWal,
  listDeals,
} from "@/lib/remic-api";

function parseNumeric(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/[$,%\s,]/g, "");
  if (!normalized || !/^-?\d+(?:\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatAxisValue(value: number) {
  if (Math.abs(value) >= 1_000_000)
    return `$${Math.round(value / 1_000_000)}M`;
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return value.toLocaleString();
}

const CHART_COLORS = ["#42bda2", "#d3a24d", "#1f3b5b", "#b66b5b", "#6a8eaa"];

export default function Visualizations() {
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const selectedDeal = useMemo(() => {
    if (!deals.length) return undefined;
    return deals.find((deal) => deal.deal_id === dealId) ?? deals[0];
  }, [dealId, deals]);
  const activeDealId = selectedDeal?.deal_id ?? "";

  const tranchesQuery = useQuery({
    queryKey: ["tranches", activeDealId],
    queryFn: () => getDealTranches(activeDealId),
    enabled: Boolean(activeDealId),
  });
  const walQuery = useQuery({
    queryKey: ["wal", activeDealId],
    queryFn: () => getDealWal(activeDealId),
    enabled: Boolean(activeDealId),
  });
  const pacQuery = useQuery({
    queryKey: ["pac", activeDealId],
    queryFn: () => getDealPac(activeDealId),
    enabled: Boolean(activeDealId),
  });

  const balancePoints = useMemo(() => {
    return (tranchesQuery.data ?? [])
      .map((tranche) => ({
        label: tranche.tranche_name,
        value: parseNumeric(tranche.orig_bal),
      }))
      .filter((point): point is { label: string; value: number } => point.value !== null);
  }, [tranchesQuery.data]);

  const walSeries = useMemo(() => {
    const rows = walQuery.data ?? [];
    const speeds = Array.from(
      new Set(rows.map((row) => String(row.wal_prepay_speed ?? ""))),
    ).filter(Boolean);
    const classes = Array.from(
      new Set(rows.map((row) => row.classes).filter(Boolean)),
    );
    return classes.map((className) => {
      const point: Record<string, string | number> = { label: className };
      speeds.forEach((speed) => {
        const match = rows.find(
          (row) =>
            row.classes === className &&
            String(row.wal_prepay_speed) === speed,
        );
        const value = parseNumeric(match?.wal_value);
        if (value !== null) point[`PSA ${speed}`] = value;
      });
      return point;
    });
  }, [walQuery.data]);

  const walKeys = useMemo(() => {
    const keys = new Set<string>();
    walSeries.forEach((row) => {
      Object.keys(row).forEach((key) => {
        if (key !== "label") keys.add(key);
      });
    });
    return Array.from(keys);
  }, [walSeries]);

  const couponPoints = useMemo(
    () =>
      (tranchesQuery.data ?? [])
        .map((tranche) => ({
          label: tranche.tranche_name,
          value: parseNumeric(tranche.fixed_int_rate_pct),
        }))
        .filter((point): point is { label: string; value: number } => point.value !== null),
    [tranchesQuery.data],
  );

  const principalTypeMix = useMemo(() => {
    const counts = new Map<string, number>();
    (tranchesQuery.data ?? []).forEach((tranche) => {
      const type = tranche.prin_type?.trim();
      if (type) counts.set(type, (counts.get(type) ?? 0) + 1);
    });
    return Array.from(counts, ([name, value]) => ({ name, value }));
  }, [tranchesQuery.data]);

  const pacCount = pacQuery.data?.length ?? 0;
  const isLoading =
    dealsQuery.isLoading ||
    tranchesQuery.isLoading ||
    walQuery.isLoading ||
    pacQuery.isLoading;

  if (dealsQuery.isLoading) return <LoadingBlock rows={5} />;
  if (dealsQuery.isError) {
    return (
      <ErrorBlock
        message={
          dealsQuery.error instanceof Error
            ? dealsQuery.error.message
            : undefined
        }
        onRetry={() => void dealsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        {deals.length ? (
          <DocumentSelect
            value={selectedDeal?.deal_id ?? ""}
            options={deals.map((deal) => ({
              id: deal.deal_id,
              label: deal.deal_name ?? deal.deal_id,
            }))}
            onChange={setDealId}
            testId="select-visualization-document"
          />
        ) : null}
      </section>

      <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-1">
        <span className="flex items-center gap-2 font-semibold text-primary">
          <Database size={14} className="text-accent" />{" "}
          {selectedDeal?.deal_id ?? "No deal"}
        </span>
        <span className="text-muted-foreground">
          {balancePoints.length} tranche balances
        </span>
        <span className="text-muted-foreground">
          {walQuery.data?.length ?? 0} WAL entries
        </span>
        <span className="text-muted-foreground">{pacCount} PAC rows</span>
      </section>

      {isLoading ? <LoadingBlock rows={4} /> : null}

      {!isLoading &&
      !balancePoints.length &&
      !walSeries.length &&
      !couponPoints.length &&
      !principalTypeMix.length ? (
        <section className="rounded-lg border border-border bg-card p-6">
          <EmptyBlock
            title="No chartable data"
            detail="This deal has no tranche balances or WAL entries yet."
          />
        </section>
      ) : null}

      {balancePoints.length > 0 && (
        <section className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Original class balances</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                From /api/db/deals/{activeDealId}/tranches
              </p>
            </div>
            <BarChart3 size={17} className="text-accent" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsBarChart
              data={balancePoints}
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
                tickFormatter={(value) => formatAxisValue(Number(value))}
                width={58}
              />
              <Tooltip
                formatter={(value) => [
                  typeof value === "number"
                    ? `$${value.toLocaleString()}`
                    : value,
                  "Original balance",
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
        </section>
      )}

      {(balancePoints.length > 0 || couponPoints.length > 0 || principalTypeMix.length > 0) && (
        <section className="grid gap-5 xl:grid-cols-3">
          {balancePoints.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2">
              <p className="text-sm font-semibold">Balance allocation</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Share of original balance by class
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={balancePoints}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="48%"
                    outerRadius={86}
                  >
                    {balancePoints.map((point, index) => (
                      <Cell
                        key={point.label}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number" ? `$${value.toLocaleString()}` : value,
                      "Original balance",
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {couponPoints.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-3">
              <p className="text-sm font-semibold">Fixed coupon by class</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Contract rates from tranche records
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <RechartsBarChart
                  data={couponPoints}
                  margin={{ top: 16, right: 8, left: 0, bottom: 8 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="hsl(var(--border))"
                    strokeDasharray="3 3"
                  />
                  <XAxis dataKey="label" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                    width={42}
                  />
                  <Tooltip formatter={(value) => [`${value}%`, "Fixed coupon"]} />
                  <Bar dataKey="value" fill="#d3a24d" radius={[4, 4, 0, 0]} maxBarSize={42} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          )}

          {principalTypeMix.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-3">
              <p className="text-sm font-semibold">Principal type mix</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Class count by principal structure
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={principalTypeMix}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    outerRadius={86}
                  >
                    {principalTypeMix.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}

      {walSeries.length > 0 && (
        <section className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-3">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">
                Weighted average life by class and PSA
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                From /api/db/deals/{activeDealId}/wal
              </p>
            </div>
            <div className="flex items-center gap-2">
              <LineChartIcon size={17} className="text-accent" />
              <TrendingUp size={16} className="text-primary" />
            </div>
          </div>
          <ResponsiveContainer width="100%" height={340}>
            <LineChart
              data={walSeries}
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
                width={42}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 12 }} />
              {walKeys.map((key, index) => {
                const colors = [
                  "#1f3b5b",
                  "#42bda2",
                  "#d3a24d",
                  "#6a8eaa",
                  "#b66b5b",
                ];
                return (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </section>
      )}
    </div>
  );
}
