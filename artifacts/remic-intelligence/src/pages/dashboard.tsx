import { useMemo } from "react";
import { ArrowRight, Layers3 } from "lucide-react";
import { Link } from "wouter";
import { useGetDashboard, useGetDeals } from "@workspace/api-client-react";
import {
  ActivityIcon,
  DealRow,
  EmptyBlock,
  ErrorBlock,
  formatDate,
  formatMoney,
  formatPercent,
  LoadingBlock,
  MetricCard,
} from "@/components/data-ui";

export default function Dashboard() {
  const dashboardQuery = useGetDashboard();
  const dealsQuery = useGetDeals();
  const dashboard = dashboardQuery.data;
  const deals = dealsQuery.data ?? dashboard?.recentActivity ?? [];
  const metrics = dashboard?.metrics;
  const activity = useMemo(() => deals.slice(0, 5), [deals]);

  if (dashboardQuery.isLoading || dealsQuery.isLoading)
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
        <LoadingBlock rows={5} />
      </div>
    );
  if (dashboardQuery.isError || dealsQuery.isError)
    return (
      <ErrorBlock
        onRetry={() => {
          void dashboardQuery.refetch();
          void dealsQuery.refetch();
        }}
      />
    );

  return (
    <div className="space-y-6">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="mt-1 display text-[31px] font-semibold tracking-tight">
            REMIC coverage
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            A concise view of processed transactions and review readiness.
          </p>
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
          value={String(metrics?.totalDeals ?? deals.length)}
          detail="Active coverage"
          trend="up"
        />
        <MetricCard
          label="Documents processed"
          value={String(metrics?.totalDocuments ?? "—")}
          detail="Offering circulars + exhibits"
          tone="teal"
          trend="up"
        />
        <MetricCard
          label="Extraction accuracy"
          value={formatPercent(metrics?.extractionAccuracy)}
          detail="Weighted latest run"
          tone="gold"
          trend="up"
        />
        <MetricCard
          label="Unmapped fields"
          value={String(metrics?.unmappedFields ?? "—")}
          detail="Requires review"
          tone="red"
          trend="down"
        />
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
          <div className="flex items-center justify-between border-b border-border px-4 py-4">
            <div>
              <p className="text-sm font-semibold">Recent processing</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Latest activity across the coverage set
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
                  key={deal.id}
                  className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0"
                >
                  <ActivityIcon status={deal.processingStatus} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold">
                      {deal.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {deal.documentCount} documents ·{" "}
                      {formatDate(deal.processedAt)}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="mono text-[12px]">
                      {formatMoney(deal.totalBalance)}
                    </p>
                   
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4">
              <EmptyBlock
                title="No recent activity"
                detail="Processed deals will appear here."
              />
            </div>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Review focus</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Current normalization workload
              </p>
            </div>
            <Layers3 size={17} className="text-accent" />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-[12px] text-muted-foreground">
                Pending field mappings
              </span>
              <span className="mono text-lg font-semibold text-destructive">
                {metrics?.unmappedFields ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-[12px] text-muted-foreground">
                Deals requiring review
              </span>
              <span className="mono text-lg font-semibold">
                {
                  deals.filter((deal) => deal.processingStatus === "In review")
                    .length
                }
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground">
                Average extraction confidence
              </span>
              <span className="mono text-lg font-semibold text-primary">
                {formatPercent(metrics?.extractionAccuracy)}
              </span>
            </div>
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
              <span className="text-right">Balance</span>
              <span className="text-right">Accuracy</span>
              <span className="text-right">Processed</span>
            </div>
            {deals.slice(0, 8).map((deal) => (
              <DealRow key={deal.id} deal={deal} />
            ))}
          </>
        ) : (
          <div className="p-4">
            <EmptyBlock
              title="No REMIC deals found"
              detail="Processed deal records will appear here."
            />
          </div>
        )}
      </section>
    </div>
  );
}
