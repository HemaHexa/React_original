import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileText,
  Filter,
  Grip,
  Maximize2,
  Minus,
  Search,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useGetDeals, useGetExtracts, useGetMappings } from '@workspace/api-client-react';
import { Confidence, EmptyBlock, ErrorBlock, LoadingBlock, StatusPill } from '@/components/data-ui';

function formatJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function sourceDocumentTitle(source: string) {
  return source.split(' — ')[0] ?? source;
}

function DocumentPage({ selectedDeal }: { selectedDeal?: { name: string; issuer: string; totalBalance: number } }) {
  return (
    <div className="relative mx-auto w-[min(100%,430px)] bg-white px-8 py-8 text-[#20252a] shadow-[0_2px_12px_rgba(24,39,56,.14)] sm:px-10">
      <div className="border-b-2 border-[#20252a] pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="font-serif text-[8px] leading-[1.35]">
            <p className="font-bold uppercase">Offering Circular Supplement</p>
            <p>(The Offering Circular Dated February 24, 1988)</p>
            <p className="mt-2 text-[15px] font-bold leading-[1.05]">$400,000,000</p>
            <p className="text-[12px] font-bold leading-[1.05]">Federal Home Loan</p>
            <p className="text-[12px] font-bold leading-[1.05]">Mortgage Corporation</p>
            <p className="mt-1 text-[7px]">Multiclass Mortgage Participation Certificates (Guaranteed), Series 177</p>
          </div>
          <div className="text-right">
            <div className="font-serif text-[18px] font-bold tracking-[-.12em]">Freddie</div>
            <div className="font-serif text-[14px] font-bold tracking-[-.08em]">Mac</div>
            <div className="mt-2 border-t border-[#20252a] pt-1 text-[5px] uppercase leading-tight">Federal Home Loan<br />Mortgage Corporation</div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-x-2 border-b border-[#60666b] pb-2 font-mono text-[6px] leading-[1.35]">
        <div><p className="font-bold">Class</p><p>177-A</p><p>177-B</p><p>177-C</p><p>177-D</p></div>
        <div><p className="font-bold">Original Balance</p><p>$82,300,000</p><p>$68,900,000</p><p>$63,100,000</p><p>$58,700,000</p></div>
        <div><p className="font-bold">Coupon</p><p>8.50%</p><p>8.75%</p><p>9.00%</p><p>9.25%</p></div>
        <div><p className="font-bold">Final Payment</p><p>May 15, 2017</p><p>May 15, 2019</p><p>May 15, 2021</p><p>May 15, 2024</p></div>
      </div>

      <div className="mt-4 space-y-2 font-serif text-[8px] leading-[1.38]">
        <p className="font-bold">THE CERTIFICATES</p>
        <p>
          The Multiclass Mortgage Participation Certificates (Guaranteed), Series 177 (the
          “Multiclass PCs”) represent beneficial ownership interests in a pool of mortgage
          participation certificates guaranteed by the Federal Home Loan Mortgage Corporation.
        </p>
        <p>
          The Certificates will be issued in the classes described below. Principal and interest
          distributions are made monthly from collections on the underlying mortgage loans.
        </p>
        <p>
          The certificates are offered subject to the terms and conditions set forth in this
          Offering Circular Supplement and the related Offering Circular.
        </p>
        <p className="font-bold">GENERAL CHARACTERISTICS OF THE CERTIFICATES</p>
        <p>
          The principal balance of the certificates and the interest payable on each class are
          described in the following table. The aggregate offering amount for this series is
          <span className="font-bold"> $400,000,000</span>.
        </p>
        <p>
          Distribution dates are the 15th day of each month, commencing August 15, 1990. The
          classes have different principal payment priorities and prepayment sensitivities.
        </p>
      </div>

      <div className="mt-5 border-y border-[#60666b] py-2 font-mono text-[6px] leading-[1.4]">
        <div className="grid grid-cols-4 gap-2 font-bold"><span>Class</span><span>Type</span><span>Interest</span><span>CUSIP</span></div>
        {['177-A  SEQ  FIX  31392HAY0', '177-B  SEQ  FIX  31392HAZ7', '177-C  TAC  FIX  31392HAW4', '177-D  SUP  FIX  31392HBA1', '177-R  NPR  NPR  31392HBG8'].map((row) => <p key={row} className="mt-1">{row}</p>)}
      </div>

      <div className="mt-5 border-t border-[#20252a] pt-2 font-mono text-[6px] text-[#626970]">
        <p>{selectedDeal?.name ?? 'Freddie Mac REMIC Trust 2025-K80'}</p>
        <p>{selectedDeal?.issuer ?? 'Federal Home Loan Mortgage Corporation'} · Page 1 of 18</p>
      </div>
    </div>
  );
}

export default function Extracts() {
  const dealsQuery = useGetDeals();
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedFieldId, setSelectedFieldId] = useState('');
  const extractsQuery = useGetExtracts({ dealId: dealId || deals[0]?.id, search: search || undefined });
  const mappingsQuery = useGetMappings();
  const extracts = extractsQuery.data ?? [];
  const mappings = mappingsQuery.data ?? [];
  const categories = useMemo(() => Array.from(new Set(extracts.map((field) => field.category))), [extracts]);
  const visible = extracts.filter((field) => category === 'all' || field.category === category);
  const selectedDeal = deals.find((deal) => deal.id === (dealId || deals[0]?.id));

  useEffect(() => {
    if (visible.length && !visible.some((field) => field.id === selectedFieldId)) {
      setSelectedFieldId(visible[0].id);
    }
  }, [selectedFieldId, visible]);

  const activeField = visible.find((field) => field.id === selectedFieldId) ?? visible[0];
  const activeMapping = mappings.find((item) => item.sourceField === activeField?.label);
  const activeMappedKey = activeMapping?.targetField ?? activeField?.field ?? 'unmapped_field';
  const activeMappedJson = activeField
    ? { [activeMappedKey]: activeField.value, confidence: activeField.confidence, source: activeField.source }
    : {};

  const extractedText = visible.map((field) => ({
    ...field,
    mapping: mappings.find((item) => item.sourceField === field.label),
  }));

  return (
    <div className="space-y-5">
      <section className="animate-rise-in">
        <p className="mono text-[11px] uppercase tracking-[.16em] text-accent">Evidence layer</p>
        <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">Extract review</h2>
        <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">
          Compare the source document with extracted text, then validate how each extracted value maps into the normalized JSON field layer.
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card p-4 animate-rise-in stagger-1">
        <div className="grid gap-3 md:grid-cols-[minmax(220px,.85fr)_minmax(260px,1.4fr)_170px_auto]">
          <label className="relative">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Deal context</span>
            <select value={dealId || deals[0]?.id || ''} onChange={(event) => setDealId(event.target.value)} data-testid="select-extract-deal" className="h-10 w-full appearance-none rounded-md border border-border bg-background px-3 pr-8 text-[12px] outline-none focus:border-accent">
              <option value="">All available deals</option>
              {deals.map((deal) => <option key={deal.id} value={deal.id}>{deal.name}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute bottom-3 right-3 text-muted-foreground" />
          </label>
          <label className="relative">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Search extracted content</span>
            <Search size={15} className="absolute bottom-3 left-3 text-muted-foreground" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} data-testid="input-extract-search" className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-[12px] outline-none focus:border-accent" placeholder="Field name, value, or source..." />
          </label>
          <label>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} data-testid="select-extract-category" className="h-10 w-full rounded-md border border-border bg-background px-3 text-[12px] outline-none focus:border-accent">
              <option value="all">All categories</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => { setSearch(''); setCategory('all'); }} className="mt-[21px] flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-[11px] font-semibold text-muted-foreground hover:bg-muted/50" data-testid="button-clear-extract-filters">
            <Filter size={14} /> Clear
          </button>
        </div>
      </section>

      {selectedDeal && (
        <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-2">
          <span className="font-semibold text-primary">{selectedDeal.name}</span>
          <span className="text-muted-foreground">{selectedDeal.documentCount} documents</span>
          <span className="text-muted-foreground">{selectedDeal.classCount} classes</span>
          <span className="ml-auto mono text-[#197a67]">{selectedDeal.accuracy}% aggregate accuracy</span>
        </section>
      )}

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[0_10px_30px_rgba(28,44,62,.05)] animate-rise-in stagger-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-accent" />
              <p className="text-sm font-semibold">Document review workbench</p>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Source document → extracted content → normalized JSON field mapping</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-accent" /> {visible.length} visible fields
          </div>
        </div>

        {extractsQuery.isLoading || dealsQuery.isLoading || mappingsQuery.isLoading ? (
          <div className="p-4"><LoadingBlock rows={8} /></div>
        ) : extractsQuery.isError || dealsQuery.isError || mappingsQuery.isError ? (
          <div className="p-4"><ErrorBlock onRetry={() => void extractsQuery.refetch()} /></div>
        ) : visible.length === 0 ? (
          <div className="p-4"><EmptyBlock title="No extracted fields match" detail="Try a broader search or select a different deal context." /></div>
        ) : (
          <div className="grid min-h-[720px] xl:grid-cols-[minmax(310px,.92fr)_minmax(360px,1.12fr)_minmax(340px,.95fr)]">
            <div className="min-w-0 border-b border-border bg-[#e7ebee] xl:border-b-0 xl:border-r">
              <div className="flex h-12 items-center justify-between border-b border-[#d2d8dd] bg-[#f7f8f9] px-3 text-[#5c6873]">
                <div className="flex items-center gap-1">
                  <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Thumbnail view"><Grip size={15} /></button>
                  <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Document view"><FileText size={15} /></button>
                  <span className="mx-1 h-5 w-px bg-[#d2d8dd]" />
                  <span className="rounded border border-[#d2d8dd] bg-white px-2 py-1 font-mono text-[10px] text-[#303941]">1 / 18</span>
                  <ChevronDown size={14} />
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Zoom out"><ZoomOut size={15} /></button>
                  <span className="font-mono text-[10px]">80%</span>
                  <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Zoom in"><ZoomIn size={15} /></button>
                  <button type="button" className="ml-1 grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Download document"><Download size={15} /></button>
                  <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Maximize document"><Maximize2 size={15} /></button>
                </div>
              </div>
              <div className="flex h-[668px] overflow-hidden">
                <div className="hidden w-10 shrink-0 border-r border-[#d2d8dd] bg-[#f3f5f6] py-3 sm:block">
                  <div className="mx-auto h-7 w-6 border border-[#9aa5ad] bg-white" />
                  <div className="mx-auto mt-3 h-7 w-6 rounded border border-[#d2d8dd] bg-white" />
                  <div className="mx-auto mt-3 h-7 w-6 rounded border border-[#d2d8dd] bg-white" />
                </div>
                <div className="scrollbar-thin flex-1 overflow-auto px-4 py-7">
                  <DocumentPage selectedDeal={selectedDeal} />
                </div>
              </div>
              <div className="border-t border-[#d2d8dd] bg-[#f7f8f9] px-3 py-2">
                <p className="truncate font-mono text-[9px] text-[#68747e]">{sourceDocumentTitle(activeField?.source ?? 'offering-circular.pdf')} · source page 1</p>
              </div>
            </div>

            <div className="min-w-0 border-b border-border xl:border-b-0 xl:border-r">
              <div className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
                <div className="flex items-center gap-2">
                  <FileText size={15} className="text-accent" />
                  <div><p className="text-[12px] font-semibold">Extracted Text</p><p className="text-[10px] text-muted-foreground">OCR and LLM extraction output</p></div>
                </div>
                <Grip size={15} className="text-muted-foreground" />
              </div>
              <div className="scrollbar-thin h-[668px] overflow-y-auto bg-[#fbfcfd] px-5 py-7">
                <div className="mx-auto max-w-[620px] font-mono text-[11px] leading-[1.8] text-[#27313a]">
                  <p className="mb-6 text-[10px] uppercase tracking-[.14em] text-[#89949c]">Offering Circular Supplement</p>
                  <p className="mb-6 text-[13px] font-semibold">Multiclass Mortgage Participation Certificates (Guaranteed), Series 177</p>
                  <p className="mb-6 text-[12px] font-semibold">$400,000,000</p>
                  <p className="mb-6">Federal Home Loan Mortgage Corporation</p>
                  <p className="mb-8 text-[#68747e]">Source page 1 · Cover and REMIC class table</p>
                  <div className="space-y-5">
                    {extractedText.map((field) => {
                      const isActive = field.id === activeField?.id;
                      return (
                        <button key={field.id} type="button" onClick={() => setSelectedFieldId(field.id)} className={`block w-full rounded-md border-l-2 px-3 py-2 text-left transition ${isActive ? 'border-accent bg-accent/10 text-[#142d34]' : 'border-transparent hover:border-border hover:bg-muted/40'}`} data-testid={`button-source-field-${field.id}`}>
                          <span className="block text-[9px] uppercase tracking-[.12em] text-[#87919a]">{field.label} · {field.source}</span>
                          <span className="mt-1 block whitespace-pre-wrap break-words">{String(field.value ?? '—')}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-8 space-y-5 text-[#53606a]">
                    <p>The Multiclass Mortgage Participation Certificates represent beneficial ownership interests in a pool of mortgage participation certificates guaranteed by the Federal Home Loan Mortgage Corporation.</p>
                    <p>Distribution dates are the 15th day of each month, commencing August 15, 1990. Principal payments are allocated according to the priorities described for each class.</p>
                    <p>Investors should review the prepayment assumptions, weighted average life scenarios, and risk factors before relying on the extracted fields.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 bg-card">
              <div className="flex h-12 items-center justify-between border-b border-border px-4">
                <div className="flex items-center gap-2">
                  <FileJson size={15} className="text-accent" />
                  <div><p className="text-[12px] font-semibold">JSON Field Mapping</p><p className="text-[10px] text-muted-foreground">Extracted content → normalized schema</p></div>
                </div>
                <button type="button" className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-muted" aria-label="Mapping options"><Minus size={15} /></button>
              </div>
              <div className="scrollbar-thin h-[668px] overflow-y-auto">
                <div className="border-b border-border bg-muted/20 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Selected field</span>
                    <StatusPill status={activeField?.status ?? 'review'} />
                  </div>
                  <p className="mt-2 text-[13px] font-semibold">{activeField?.label ?? 'No field selected'}</p>
                  <p className="mono mt-1 break-all text-[10px] text-muted-foreground">{activeField?.field ?? '—'} → {activeMappedKey}</p>
                  <div className="mt-3"><Confidence value={activeField?.confidence ?? 0} /></div>
                </div>
                <div className="border-b border-border p-4">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Mapped JSON</p>
                  <pre className="overflow-x-auto rounded-md border border-[#263747] bg-[#101b28] p-3 text-[10px] leading-[1.65] text-[#b9e7d9]">{formatJson(activeMappedJson)}</pre>
                  <p className="mt-2 text-[10px] text-muted-foreground">Mapping confidence: {Math.round((activeMapping?.confidence ?? activeField?.confidence ?? 0) * 100)}%</p>
                </div>
                <div className="p-3">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Field review queue</p>
                    <span className="mono text-[10px] text-muted-foreground">{visible.length}</span>
                  </div>
                  <div className="space-y-1">
                    {extractedText.map((field) => {
                      const isActive = field.id === activeField?.id;
                      const target = field.mapping?.targetField ?? field.field;
                      return (
                        <button key={field.id} type="button" onClick={() => setSelectedFieldId(field.id)} className={`w-full rounded-md border px-3 py-2.5 text-left transition ${isActive ? 'border-accent/50 bg-accent/10' : 'border-transparent hover:border-border hover:bg-muted/40'}`} data-testid={`button-map-field-${field.id}`}>
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0 truncate text-[11px] font-semibold">{field.label}</span>
                            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] ${field.status === 'validated' ? 'bg-[#dff2ed] text-[#175d50]' : 'bg-[#f4e8d3] text-[#775724]'}`}>{field.status === 'validated' ? 'mapped' : 'review'}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                            <span className="min-w-0 truncate">{field.field}</span>
                            <ChevronRight size={11} className="shrink-0 text-accent" />
                            <span className="min-w-0 truncate text-[#197a67]">{target}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 px-1 text-[10px] text-muted-foreground">
        <ChevronLeft size={13} /> Select a field in the extracted text or mapping queue to compare its source context and normalized JSON representation.
      </div>
    </div>
  );
}