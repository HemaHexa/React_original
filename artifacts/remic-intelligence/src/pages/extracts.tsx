import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileJson, Filter, Search } from 'lucide-react';
import { useGetDeals, useGetExtracts, useGetMappings } from '@workspace/api-client-react';
import { Confidence, EmptyBlock, ErrorBlock, LoadingBlock, StatusPill } from '@/components/data-ui';

function formatJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export default function Extracts() {
  const dealsQuery = useGetDeals();
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const extractsQuery = useGetExtracts({ dealId: dealId || deals[0]?.id, search: search || undefined });
  const mappingsQuery = useGetMappings();
  const extracts = extractsQuery.data ?? [];
  const mappings = mappingsQuery.data ?? [];
  const categories = useMemo(() => Array.from(new Set(extracts.map((field) => field.category))), [extracts]);
  const visible = extracts.filter((field) => category === 'all' || field.category === category);
  const grouped = useMemo(() => visible.reduce<Record<string, typeof visible>>((groups, field) => {
    (groups[field.category] ??= []).push(field);
    return groups;
  }, {}), [visible]);
  const selectedDeal = deals.find((deal) => deal.id === (dealId || deals[0]?.id));

  useEffect(() => {
    if (categories.length && Object.keys(openSections).length === 0) {
      setOpenSections({ [categories[0]]: true });
    }
  }, [categories, openSections]);

  const toggleSection = (section: string) => {
    setOpenSections((current) => ({ ...current, [section]: !current[section] }));
  };

  return <div className="space-y-6">
    <section className="animate-rise-in">
      <p className="mono text-[11px] uppercase tracking-[.16em] text-accent">Evidence layer</p>
      <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">Extract review</h2>
      <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Compare document content with the normalized JSON representation before it enters downstream coverage.</p>
    </section>

    <section className="rounded-lg border border-border bg-card p-4 animate-rise-in stagger-1">
      <div className="grid gap-3 md:grid-cols-[minmax(210px,.8fr)_minmax(240px,1.4fr)_170px_auto]">
        <label className="relative"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Deal context</span><select value={dealId || deals[0]?.id || ''} onChange={(event) => setDealId(event.target.value)} data-testid="select-extract-deal" className="h-10 w-full appearance-none rounded-md border border-border bg-background px-3 pr-8 text-[12px] outline-none focus:border-accent"><option value="">All available deals</option>{deals.map((deal) => <option key={deal.id} value={deal.id}>{deal.name}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute bottom-3 right-3 text-muted-foreground" /></label>
        <label className="relative"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Search extracted content</span><Search size={15} className="absolute bottom-3 left-3 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} data-testid="input-extract-search" className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-[12px] outline-none focus:border-accent" placeholder="Field name, value, or source..." /></label>
        <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Category</span><select value={category} onChange={(event) => setCategory(event.target.value)} data-testid="select-extract-category" className="h-10 w-full rounded-md border border-border bg-background px-3 text-[12px] outline-none focus:border-accent"><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <button type="button" onClick={() => { setSearch(''); setCategory('all'); }} data-testid="button-clear-extract-filters" className="mt-auto flex h-10 items-center justify-center gap-2 rounded-md border border-border px-3 text-[11px] font-semibold text-muted-foreground hover:bg-muted"><Filter size={14} /> Clear</button>
      </div>
    </section>

    {selectedDeal && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-2"><span className="font-semibold text-primary">{selectedDeal.name}</span><span className="text-muted-foreground">{selectedDeal.documentCount} documents</span><span className="text-muted-foreground">{selectedDeal.classCount} classes</span><span className="ml-auto mono text-[#197a67]">{selectedDeal.accuracy}% aggregate accuracy</span></div>}

    <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-2">
      <div className="border-b border-border px-4 py-4"><p className="text-sm font-semibold">Extraction comparison</p><p className="mt-1 text-[11px] text-muted-foreground">Expand a section to inspect the extracted content on the left and its mapped JSON on the right.</p></div>
      {extractsQuery.isLoading || dealsQuery.isLoading || mappingsQuery.isLoading ? <div className="p-4"><LoadingBlock rows={6} /></div> : extractsQuery.isError || dealsQuery.isError || mappingsQuery.isError ? <div className="p-4"><ErrorBlock onRetry={() => void extractsQuery.refetch()} /></div> : visible.length === 0 ? <div className="p-4"><EmptyBlock title="No extracted fields match" detail="Try a broader search or select a different deal context." /></div> : <div className="divide-y divide-border">
        {Object.entries(grouped).map(([section, fields]) => {
          const isOpen = Boolean(openSections[section]);
          return <div key={section}>
            <button type="button" onClick={() => toggleSection(section)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left hover:bg-muted/30" data-testid={`button-toggle-section-${section.toLowerCase().replaceAll(' ', '-')}`}>
              <span className="flex items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-md bg-accent/10 text-accent">{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span><span className="text-[12px] font-semibold">{section}</span><span className="mono text-[10px] text-muted-foreground">{fields.length} fields</span></span>
              <span className="text-[10px] uppercase tracking-[.1em] text-muted-foreground">{isOpen ? 'Collapse' : 'Expand'}</span>
            </button>
            {isOpen && <div className="border-t border-border bg-muted/10">
              <div className="hidden grid-cols-2 gap-5 border-b border-border px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground lg:grid"><span>Extracted content</span><span>Mapped JSON</span></div>
              {fields.map((field) => {
                const mapping = mappings.find((item) => item.sourceField === field.label);
                const mappedKey = mapping?.targetField ?? field.field;
                const mappedJson = { [mappedKey]: field.value, confidence: field.confidence, source: field.source };
                return <div key={field.id} className="grid gap-4 border-b border-border px-4 py-4 last:border-0 lg:grid-cols-2 lg:gap-5 lg:px-5" data-testid={`row-extract-${field.id}`}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><p className="text-[12px] font-semibold">{field.label}</p><StatusPill status={field.status ?? 'review'} /></div>
                    <p className="mono mt-1 text-[10px] text-muted-foreground">{field.field} · {field.source}</p>
                    <div className="mt-3 rounded-md border border-border bg-background p-3"><p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed">{String(field.value ?? '—')}</p></div>
                    <div className="mt-3 flex items-center gap-3"><Confidence value={field.confidence} /><span className="text-[10px] text-muted-foreground">extracted by {field.method}</span></div>
                  </div>
                  <div className="min-w-0"><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground"><FileJson size={14} className="text-accent" /> Normalized representation</div><pre className="min-h-[96px] overflow-x-auto rounded-md border border-border bg-[#101b28] p-3 text-[11px] leading-relaxed text-[#b9e7d9]">{formatJson(mappedJson)}</pre><p className="mt-2 mono text-[10px] text-muted-foreground">Target field: {mappedKey}</p></div>
                </div>;
              })}
            </div>}
          </div>;
        })}
      </div>}
    </section>
  </div>;
}