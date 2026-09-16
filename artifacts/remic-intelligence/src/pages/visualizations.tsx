import { useGetDashboard } from '@workspace/api-client-react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '@/components/data-ui';

function BarChart({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1);
  return <div className="flex h-[240px] items-end gap-3 border-b border-border px-2 pt-8">{values.map((value, index) => <div key={labels[index] ?? index} className="group flex min-w-0 flex-1 flex-col items-center gap-2"><div className="relative flex h-[180px] w-full items-end"><div className="w-full rounded-t-sm bg-accent/80 transition-all group-hover:bg-accent" style={{ height: `${Math.max(8, (value / max) * 100)}%` }}><span className="absolute -top-6 left-1/2 hidden -translate-x-1/2 mono text-[10px] text-muted-foreground group-hover:block">{value}</span></div></div><span className="mono text-[9px] text-muted-foreground">{labels[index]}</span></div>)}</div>;
}

function Donut({ values, labels }: { values: number[]; labels: string[] }) {
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const colors = ['#1f3b5b', '#42bda2', '#d3a24d', '#6a8eaa'];
  let cursor = 0;
  const stops = values.map((value, index) => { const start = cursor; cursor += (value / total) * 360; return `${colors[index % colors.length]} ${start}deg ${cursor}deg`; }).join(', ');
  return <div className="flex items-center gap-6"><div className="relative h-[150px] w-[150px] shrink-0 rounded-full" style={{ background: `conic-gradient(${stops})` }}><div className="absolute inset-[26px] grid place-items-center rounded-full bg-card"><span className="display text-2xl font-semibold">{total}</span></div></div><div className="space-y-3">{labels.map((label, index) => <div key={label} className="flex items-center gap-2 text-[11px]"><span className="h-2 w-2 rounded-full" style={{ background: colors[index % colors.length] }} /><span className="text-muted-foreground">{label}</span><span className="ml-auto mono font-medium">{values[index]}</span></div>)}</div></div>;
}

export default function Visualizations() {
  const query = useGetDashboard();
  const dashboard = query.data;
  if (query.isLoading) return <div className="space-y-5"><div className="h-24 animate-pulse rounded-lg bg-muted" /><LoadingBlock rows={5} /></div>;
  if (query.isError || !dashboard) return <ErrorBlock onRetry={() => void query.refetch()} />;
  const volume = dashboard.monthlyVolume;
  return <div className="space-y-6">
    <section className="animate-rise-in"><p className="mono text-[11px] uppercase tracking-[.16em] text-accent">Portfolio analytics</p><h2 className="mt-1 display text-[30px] font-semibold tracking-tight">Visualizations</h2><p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Explore processing volume, issuer composition, pool size distribution, and collateral mix across the current REMIC coverage set.</p></section>
    <section className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-1"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold">Processing volume</p><p className="mt-1 text-[11px] text-muted-foreground">Documents ingested by month</p></div><TrendingUp size={17} className="text-accent" /></div><BarChart values={volume.map((item) => item.value)} labels={volume.map((item) => item.label)} /></div>
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2"><div className="mb-6 flex items-start justify-between"><div><p className="text-sm font-semibold">Issuer mix</p><p className="mt-1 text-[11px] text-muted-foreground">Deals by program sponsor</p></div><PieChart size={17} className="text-accent" /></div>{dashboard.issuerMix.length ? <Donut values={dashboard.issuerMix.map((item) => item.value)} labels={dashboard.issuerMix.map((item) => item.label)} /> : <EmptyBlock title="No issuer data" detail="Issuer composition will appear after processing." />}</div>
    </section>
    <section className="grid gap-5 xl:grid-cols-2">
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-3"><div className="mb-6 flex items-start justify-between"><div><p className="text-sm font-semibold">Pool balance distribution</p><p className="mt-1 text-[11px] text-muted-foreground">Deals grouped by original balance</p></div><BarChart3 size={17} className="text-accent" /></div><div className="space-y-4">{dashboard.poolDistribution.map((item, index) => <div key={item.label}><div className="mb-1.5 flex justify-between text-[11px]"><span>{item.label}</span><span className="mono text-muted-foreground">{item.value} deals</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${index % 2 === 0 ? 'bg-primary' : 'bg-accent'}`} style={{ width: `${Math.max(item.value * 22, 8)}%` }} /></div></div>)}</div></div>
      <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-4"><div className="mb-6 flex items-start justify-between"><div><p className="text-sm font-semibold">Collateral mix</p><p className="mt-1 text-[11px] text-muted-foreground">Mortgage type across tracked deals</p></div><PieChart size={17} className="text-accent" /></div><div className="space-y-4">{dashboard.mortgageMix.map((item, index) => <div key={item.label}><div className="mb-1.5 flex justify-between text-[11px]"><span>{item.label}</span><span className="mono text-muted-foreground">{item.value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${index === 0 ? 'bg-primary' : 'bg-accent'}`} style={{ width: `${Math.min(item.value, 100)}%` }} /></div></div>)}</div></div>
    </section>
  </div>;
}