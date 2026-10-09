import { AlertCircle, ArrowDownRight, ArrowUpRight, Check, Clock3, FileText, Minus, RefreshCw } from 'lucide-react';
import type { RemicDeal } from '@/lib/remic-api';
import { parseDealSize } from '@/lib/remic-api';

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return <div className="space-y-3 animate-pulse">{Array.from({ length: rows }).map((_, index) => <div key={index} className="h-12 rounded-md bg-muted" />)}</div>;
}

export function ErrorBlock({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return <div className="flex items-center justify-between rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive" data-testid="status-error"><span className="flex items-center gap-2"><AlertCircle size={16} /> {message ?? 'Unable to load this workspace data.'}</span>{onRetry && <button type="button" onClick={onRetry} className="flex items-center gap-1 font-medium hover:underline" data-testid="button-retry"><RefreshCw size={14} /> Retry</button>}</div>;
}

export function EmptyBlock({ title, detail }: { title: string; detail: string }) {
  return <div className="grid min-h-[180px] place-items-center rounded-lg border border-dashed border-border bg-card/50 p-6 text-center" data-testid="status-empty"><div><div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground"><FileText size={18} /></div><p className="text-sm font-semibold">{title}</p><p className="mt-1 max-w-sm text-xs text-muted-foreground">{detail}</p></div></div>;
}

export function StatusPill({ status }: { status?: string }) {
  const normalized = (status ?? '').toLowerCase();
  const style = normalized.includes('complete') || normalized.includes('published') || normalized.includes('mapped') || normalized === 'pass' || normalized.includes('loaded')
    ? 'bg-accent/12 text-[#16715f] border-accent/25'
    : normalized.includes('process') || normalized.includes('review') || normalized.includes('pending')
      ? 'bg-[#f5e8cf] text-[#866127] border-[#e7c995]'
      : normalized.includes('error') || normalized.includes('fail') || normalized.includes('unmapped')
        ? 'bg-destructive/10 text-destructive border-destructive/25'
        : 'bg-muted text-muted-foreground border-border';
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[.08em] ${style}`} data-testid={`status-${normalized || 'unknown'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status || 'Unknown'}</span>;
}

export function Confidence({ value }: { value?: number }) {
  const percent = Math.round((value ?? 0) <= 1 ? (value ?? 0) * 100 : (value ?? 0));
  const color = percent >= 90 ? 'text-[#197a67]' : percent >= 75 ? 'text-[#9a712b]' : 'text-destructive';
  return <div className="flex items-center gap-2" data-testid={`confidence-${percent}`}><div className="h-1.5 w-14 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${percent >= 90 ? 'bg-accent' : percent >= 75 ? 'bg-[#d3a24d]' : 'bg-destructive'}`} style={{ width: `${percent}%` }} /></div><span className={`mono text-[11px] font-medium ${color}`}>{percent}%</span></div>;
}

export function MetricCard({ label, value, detail, trend, tone = 'navy' }: { label: string; value: string; detail: string; trend?: 'up' | 'down' | 'flat'; tone?: 'navy' | 'teal' | 'gold' | 'red' }) {
  const toneMap = { navy: 'bg-primary text-primary-foreground', teal: 'bg-[#dff2ed] text-[#175d50]', gold: 'bg-[#f4e8d3] text-[#775724]', red: 'bg-[#f6e1df] text-[#8c302b]' };
  return <div className={`relative overflow-hidden rounded-lg p-4 ${toneMap[tone]}`} data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`}><div className="absolute -right-7 -top-9 h-24 w-24 rounded-full border-[12px] border-current opacity-[.08]" /><p className="text-[11px] font-medium opacity-70">{label}</p><p className="mt-2 display text-[27px] font-semibold tracking-tight">{value}</p><div className="mt-3 flex items-center gap-1.5 text-[11px] opacity-75">{trend === 'up' ? <ArrowUpRight size={14} /> : trend === 'down' ? <ArrowDownRight size={14} /> : <Minus size={13} />}{detail}</div></div>;
}

export function DealRow({ deal, onClick }: { deal: RemicDeal; onClick?: () => void }) {
  const balance = parseDealSize(deal.deal_size);
  const trancheCount = deal.tranche_count ?? deal.counts?.tranches;
  return <button type="button" onClick={onClick} className="group grid w-full grid-cols-[1fr_auto] gap-3 border-b border-border px-4 py-3.5 text-left last:border-0 hover:bg-muted/50 sm:grid-cols-[1.35fr_1fr_.8fr_.8fr_auto] sm:items-center" data-testid={`row-deal-${deal.deal_id}`}>
    <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary">{deal.deal_name ?? deal.deal_id}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{deal.series_name ?? deal.deal_id} · {deal.issuer_name ?? 'Issuer n/a'}</p></div>
    <StatusPill status="Loaded" />
    <p className="hidden text-right mono text-[12px] text-muted-foreground sm:block">{balance !== undefined ? formatMoney(balance) : (deal.deal_size ?? '—')}</p>
    <p className="hidden text-right mono text-[12px] font-medium sm:block">{trancheCount ?? '—'} classes</p>
    <p className="hidden text-right text-[11px] text-muted-foreground sm:block">{formatDate(deal.loaded_at ?? deal.settle_date ?? undefined)}</p>
  </button>;
}

export function formatMoney(value?: number) {
  if (value === undefined || Number.isNaN(value)) return '—';
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}
export function formatPercent(value?: number) {
  if (value === undefined) return '—';
  return `${((value <= 1 ? value : value / 100) * 100).toFixed(1)}%`;
}
export function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
export function ActivityIcon({ status }: { status?: string }) {
  const okay = (status ?? '').toLowerCase().includes('complete') || (status ?? '').toLowerCase().includes('loaded');
  return okay ? <span className="grid h-6 w-6 place-items-center rounded-full bg-accent/15 text-[#16715f]"><Check size={13} /></span> : <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f5e8cf] text-[#866127]"><Clock3 size={13} /></span>;
}

export function DocumentSelect({
  label = "Document",
  value,
  options,
  onChange,
  testId,
}: {
  label?: string;
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (value: string) => void;
  testId?: string;
}) {
  return (
    <label className="w-full max-w-sm sm:w-auto">
      {label ? (
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
          {label}
        </span>
      ) : null}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        className="h-10 w-full rounded-md border border-border bg-card px-3 text-[12px] outline-none focus:border-accent"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
