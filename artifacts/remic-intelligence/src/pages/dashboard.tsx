import { useMemo } from 'react';
import { ArrowRight, Database, Layers3, TrendingUp } from 'lucide-react';
import { Link } from 'wouter';
import { getGetDealQueryKey, useGetDashboard, useGetDeal, useGetDeals } from '@workspace/api-client-react';
import { ActivityIcon, DealRow, EmptyBlock, ErrorBlock, formatDate, formatMoney, formatPercent, LoadingBlock, MetricCard } from '@/components/data-ui';

function MiniBarChart({ values, labels, color = 'bg-accent' }: { values: number[]; labels: string[]; color?: string }) {
  const max = Math.max(...values, 1);
  return <div className="flex h-[170px] items-end gap-2 pt-5">{values.map((value, index) => <div key={labels[index] ?? index} className="group flex min-w-0 flex-1 flex-col items-center gap-2"><div className="relative flex h-[125px] w-full items-end"><div className={`w-full rounded-t-sm ${color} opacity-80 transition-all group-hover:opacity-100`} style={{ height: `${Math.max(8, (value / max) * 100)}%` }}><span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 mono text-[10px] text-muted-foreground group-hover:block">{value}</span></div></div><span className="mono text-[9px] text-muted-foreground">{labels[index]}</span></div>)}</div>;
}

function Donut({ values, labels }: { values: number[]; labels: string[] }) {
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const colors = ['#1f3b5b', '#42bda2', '#d3a24d', '#6a8eaa'];
  let cursor = 0;
  const stops = values.map((value, index) => { const start = cursor; cursor += (value / total) * 360; return `${colors[index % colors.length]} ${start}deg ${cursor}deg`; }).join(', ');
  return <div className="flex items-center gap-5"><div className="relative h-[126px] w-[126px] shrink-0 rounded-full" style={{ background: `conic-gradient(${stops})` }}><div className="absolute inset-[22px] grid place-items-center rounded-full bg-card"><span className="display text-xl font-semibold">{total}</span></div></div><div className="space-y-2">{labels.map((label, index) => <div key={label} className="flex items-center gap-2 text-[11px]"><span className="h-2 w-2 rounded-full" style={{ background: colors[index % colors.length] }} /><span className="text-muted-foreground">{label}</span><span className="ml-auto mono font-medium">{values[index]}</span></div>)}</div></div>;
}

export default function Dashboard() {
  const dashboardQuery = useGetDashboard();
  const dealsQuery = useGetDeals();
  const dashboard = dashboardQuery.data;
  const deals = dealsQuery.data ?? dashboard?.recentActivity ?? [];
  const selectedDealId = deals[0]?.id ?? '';
  const detailQuery = useGetDeal(selectedDealId, { query: { enabled: Boolean(selectedDealId), queryKey: getGetDealQueryKey(selectedDealId) } });
  const metrics = dashboard?.metrics;
  const volume = dashboard?.monthlyVolume ?? [];
  const volumeValues = volume.length ? volume.map((item) => item.value) : [4, 7, 6, 11, 9, 13, 15, 12, 17, 14, 18, 21];
  const volumeLabels = volume.length ? volume.map((item) => item.label) : ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const activity = useMemo(() => deals.slice(0, 5), [deals]);

  if (dashboardQuery.isLoading || dealsQuery.isLoading) return <div className="space-y-5"><div className="h-28 animate-pulse rounded-lg bg-muted" /><LoadingBlock rows={5} /></div>;
  if (dashboardQuery.isError || dealsQuery.isError) return <ErrorBlock onRetry={() => { void dashboardQuery.refetch(); void dealsQuery.refetch(); }} />;

  return <div className="space-y-6">
    <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mono text-[11px] uppercase tracking-[.16em] text-accent">Portfolio command center</p><h2 className="mt-1 display text-[31px] font-semibold tracking-tight">Good morning, Alex.</h2><p className="mt-1 text-[13px] text-muted-foreground">A precise read on your REMIC research pipeline.</p></div><div className="flex items-center gap-2 text-[11px] text-muted-foreground"><span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> Data refreshed {formatDate(new Date().toISOString())}</div></section>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Tracked deals" value={String(metrics?.totalDeals ?? deals.length)} detail="Across active workspace" trend="up" />
      <MetricCard label="Documents processed" value={String(metrics?.totalDocuments ?? '—')} detail="Offering circulars + exhibits" tone="teal" trend="up" />
      <MetricCard label="Extraction accuracy" value={formatPercent(metrics?.extractionAccuracy)} detail="Weighted across latest run" tone="gold" trend="up" />
      <MetricCard label="Unmapped fields" value={String(metrics?.unmappedFields ?? '—')} detail="Needs analyst review" tone="red" trend="down" />
    </section>
    <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-1"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold">Processing volume</p><p className="mt-1 text-[11px] text-muted-foreground">Documents ingested by month</p></div><div className="flex items-center gap-1 text-[11px] text-[#197a67]"><TrendingUp size={14} /> 18.6% vs prior period</div></div><MiniBarChart values={volumeValues} labels={volumeLabels} /></div>
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2"><div className="mb-5"><p className="text-sm font-semibold">Issuer mix</p><p className="mt-1 text-[11px] text-muted-foreground">Deals by program sponsor</p></div>{dashboard?.issuerMix?.length ? <Donut values={dashboard.issuerMix.map((item) => item.value)} labels={dashboard.issuerMix.map((item) => item.label)} /> : <EmptyBlock title="No issuer mix yet" detail="Analytics will appear after deals are processed." />}</div>
    </section>
    <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
      <div className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-3"><div className="flex items-center justify-between border-b border-border px-4 py-4"><div><p className="text-sm font-semibold">Recent processing</p><p className="mt-1 text-[11px] text-muted-foreground">Latest activity across your coverage</p></div><Link href="/extracts" data-testid="link-view-extracts" className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-accent">Review extracts <ArrowRight size={14} /></Link></div>{activity.length ? <div>{activity.map((deal) => <div key={deal.id} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0"><ActivityIcon status={deal.processingStatus} /><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold">{deal.name}</p><p className="mt-0.5 truncate text-[11px] text-muted-foreground">{deal.documentCount} documents · {formatDate(deal.processedAt)}</p></div><div className="hidden text-right sm:block"><p className="mono text-[12px]">{formatMoney(deal.totalBalance)}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{formatPercent(deal.accuracy)} confidence</p></div></div>)}</div> : <div className="p-4"><EmptyBlock title="No recent activity" detail="Processed deals will appear here." /></div>}</div>
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-4"><div className="mb-5 flex items-center justify-between"><div><p className="text-sm font-semibold">Pool composition</p><p className="mt-1 text-[11px] text-muted-foreground">Collateral by mortgage type</p></div><Database size={17} className="text-muted-foreground" /></div>{dashboard?.mortgageMix?.length ? <div className="space-y-4">{dashboard.mortgageMix.map((item, index) => <div key={item.label}><div className="mb-1.5 flex justify-between text-[11px]"><span>{item.label}</span><span className="mono text-muted-foreground">{item.value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${index === 0 ? 'bg-primary' : index === 1 ? 'bg-accent' : 'bg-[#d3a24d]'}`} style={{ width: `${Math.min(item.value, 100)}%` }} /></div></div>)}</div> : <EmptyBlock title="No collateral mix yet" detail="Collateral distributions appear after ingestion." />}{detailQuery.data?.collateral && <div className="mt-5 border-t border-border pt-4"><div className="flex items-center justify-between text-[11px]"><span className="text-muted-foreground">Latest pool balance</span><span className="mono font-medium">{formatMoney(detailQuery.data.collateral.originalPoolBalance)}</span></div><div className="mt-2 flex items-center justify-between text-[11px]"><span className="text-muted-foreground">Mortgage count</span><span className="mono font-medium">{detailQuery.data.collateral.mortgageCount.toLocaleString()}</span></div></div>}</div>
    </section>
    <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in"><div className="flex items-center justify-between border-b border-border px-4 py-4"><div className="flex items-center gap-2"><Layers3 size={17} className="text-accent" /><p className="text-sm font-semibold">Deal register</p></div><span className="mono text-[10px] text-muted-foreground">{deals.length} records</span></div>{deals.length ? <><div className="hidden grid-cols-[1.35fr_1fr_.8fr_.8fr_auto] gap-3 bg-muted/45 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground sm:grid"><span>Deal</span><span>Status</span><span className="text-right">Balance</span><span className="text-right">Accuracy</span><span className="text-right">Processed</span></div>{deals.slice(0, 8).map((deal) => <DealRow key={deal.id} deal={deal} />)}</> : <div className="p-4"><EmptyBlock title="No REMIC deals found" detail="Once the pipeline receives an offering circular, its record will show here." /></div>}</section>
  </div>;
}