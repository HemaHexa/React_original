import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Layers3 } from "lucide-react";
import { Link } from "wouter";
import {
  ActivityIcon,
  DealRow,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  MetricCard,
} from "@/components/data-ui";
import { formatDate, formatMoney } from "@/lib/formatters";
import {
  getDbInfo,
  listDeals,
  parseDealSize,
} from "@/lib/remic-api";

export default function Dashboard() {
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const dbQuery = useQuery({ queryKey: ["db-info"], queryFn: getDbInfo });

  const deals = dealsQuery.data ?? [];
  const activity = useMemo(() => deals.slice(0, 5), [deals]);
  const totalBalance = useMemo(
    () =>
      deals.reduce((sum, deal) => sum + (parseDealSize(deal.deal_size) ?? 0), 0),
    [deals],
  );
  const totalTranches = useMemo(
    () => deals.reduce((sum, deal) => sum + (deal.tranche_count ?? 0), 0),
    [deals],
  );
  const totalFields = dbQuery.data?.tables
    ? Object.values(dbQuery.data.tables).reduce((sum, count) => sum + count, 0)
    : undefined;
  const extractCount = dbQuery.data?.tables?.extracts ?? deals.length;

  if (dealsQuery.isLoading || dbQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
        <LoadingBlock rows={5} />
      </div>
    );
  }

  if (dealsQuery.isError || dbQuery.isError) {
    return (
      <ErrorBlock
        message={
          dealsQuery.error instanceof Error
            ? dealsQuery.error.message
            : dbQuery.error instanceof Error
              ? dbQuery.error.message
              : undefined
        }
        onRetry={() => {
          void dealsQuery.refetch();
          void dbQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="mt-1 display text-[31px] font-semibold tracking-tight">
            REMIC coverage
          </h2>
          
        </div>
        <Link
          href="/visualizations"
          className="flex items-center gap-2 self-start rounded-md border border-border bg-card px-3 py-2 text-[11px] font-semibold hover:bg-muted sm:self-auto"
        >
          Open visualizations <ArrowRight size={14} />
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-4 xl:grid-cols-4">
        <MetricCard
          label="Tracked deals"
          value={String(deals.length)}
          detail="Total deals"
          tone="navy"
          trend="up"
        />
        <MetricCard
          label="Documents processed"
          value={String(extractCount)}
          detail="Loaded extracts"
          tone="teal"
          trend="up"
        />
        <MetricCard
          label="Total classes"
          value={String(totalTranches)}
          detail={totalBalance ? `${formatMoney(totalBalance)} notional` : "Across loaded deals"}
          tone="gold"
          trend="up"
        />
        <MetricCard
          label="Total fields"
          value={String(totalFields ?? "—")}
          detail="Rows across DB tables"
          tone="red"
          trend="up"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
          <div className="flex items-center justify-between border-b border-border px-4 py-4">
            <div>
              <p className="text-sm font-semibold">Recent processing</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Latest loaded deals from the database
              </p>
            </div>
            <Link
              href="/extracts"
              className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-accent"
            >
              Review extracts <ArrowRight size={14} />
            </Link>
          </div>
          {activity.length ? (
            <div>
              {activity.map((deal) => (
                <div
                  key={deal.deal_id}
                  className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0"
                >
                  <ActivityIcon status="Loaded" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold">
                      {deal.deal_name ?? deal.deal_id}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {deal.tranche_count ?? 0} classes ·{" "}
                      {formatDate(deal.loaded_at ?? undefined)}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="mono text-[12px]">
                      {deal.deal_size ?? "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4">
              <EmptyBlock
                title="No recent activity"
                detail="Load deals via Document upload / DB load."
              />
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Database snapshot</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Table row counts from /api/db
              </p>
            </div>
            <Layers3 size={17} className="text-accent" />
          </div>
          <div className="space-y-4">
            {[
              ["Deals", dbQuery.data?.tables?.deals],
              ["Tranches", dbQuery.data?.tables?.tranches],
              ["WAL entries", dbQuery.data?.tables?.wal_entries],
              ["Extracts", dbQuery.data?.tables?.extracts],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between border-b border-border pb-3 last:border-0 last:pb-0"
              >
                <span className="text-[12px] text-muted-foreground">{label}</span>
                <span className="mono text-lg font-semibold text-primary">
                  {value ?? 0}
                </span>
              </div>
            ))}
          </div>
          <Link
            href="/mappings"
            className="mt-6 flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2.5 text-[11px] font-semibold hover:bg-muted"
          >
            Review mappings <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-3">
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <div className="flex items-center gap-2">
            <Layers3 size={17} className="text-accent" />
            <p className="text-sm font-semibold">Deal register</p>
          </div>
          <span className="mono text-[10px] text-muted-foreground">
            {deals.length} records
          </span>
        </div>
        {deals.length ? (
          <>
            <div className="hidden grid-cols-[1.35fr_1fr_.8fr_.8fr_auto] gap-3 bg-muted/45 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground sm:grid">
              <span>Deal</span>
              <span>Status</span>
              <span className="text-right">Size</span>
              <span className="text-right">Classes</span>
              <span className="text-right">Loaded</span>
            </div>
            {deals.map((deal) => (
              <DealRow key={deal.deal_id} deal={deal} />
            ))}
          </>
        ) : (
          <div className="p-4">
            <EmptyBlock
              title="No REMIC deals found"
              detail="Run DB load to populate deals from extraction JSON."
            />
          </div>
        )}
      </section>
    </div>
  );
}
