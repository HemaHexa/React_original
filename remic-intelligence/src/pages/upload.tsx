import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Database,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Link } from "wouter";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/data-ui";
import {
  getDbInfo,
  extractPdf,
  initDb,
  listCollections,
  loadDb,
} from "@/lib/remic-api";

export default function Upload() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const dbQuery = useQuery({ queryKey: ["db-info"], queryFn: getDbInfo });
  const filesQuery = useQuery({
    queryKey: ["files"],
    queryFn: listCollections,
  });

  const initMutation = useMutation({
    mutationFn: () => initDb(false),
    onSuccess: async () => {
      setMessage("Database initialized.");
      await queryClient.invalidateQueries({ queryKey: ["db-info"] });
    },
    onError: (error) =>
      setMessage(
        error instanceof Error ? error.message : "DB init failed.",
      ),
  });

  const loadMutation = useMutation({
    mutationFn: (mode: "all" | "json" | "extracts") =>
      loadDb({
        jsonOnly: mode === "json",
        extractsOnly: mode === "extracts",
      }),
    onSuccess: async (_data, mode) => {
      setMessage(
        mode === "all"
          ? "Database load completed for JSON + extracts."
          : mode === "json"
            ? "JSON fields load completed."
            : "Extracts load completed.",
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["db-info"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["files"] }),
      ]);
    },
    onError: (error) =>
      setMessage(
        error instanceof Error ? error.message : "DB load failed.",
      ),
  });

  const extractMutation = useMutation({
    mutationFn: (file: File) => extractPdf(file),
    onSuccess: async (_result, file) => {
      setMessage(`Extraction completed for ${file.name}.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["files"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["fields-doc"] }),
        queryClient.invalidateQueries({ queryKey: ["extract"] }),
      ]);
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "PDF extraction failed."),
  });

  const busy =
    initMutation.isPending || loadMutation.isPending || extractMutation.isPending;
  const jsonFiles = filesQuery.data?.json ?? [];
  const extractFiles = filesQuery.data?.extracts ?? [];
  const resultFiles = filesQuery.data?.results ?? [];

  if (dbQuery.isLoading || filesQuery.isLoading) {
    return <LoadingBlock rows={6} />;
  }

  if (dbQuery.isError && filesQuery.isError) {
    return (
      <ErrorBlock
        message="Unable to reach the REMIC API at /api. Is localhost:8000 running?"
        onRetry={() => {
          void dbQuery.refetch();
          void filesQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="animate-rise-in">
        <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">
          Document upload
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
          Extract a new PDF or initialize and reload the files already available
          through the REMIC API.
        </p>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-1">
          <div className="mb-4 flex items-center gap-2">
            <FileUp size={16} className="text-accent" />
            <p className="text-sm font-semibold">Load pipeline</p>
          </div>
          <p className="text-[12px] text-muted-foreground">
            Files are already available under /api/files. Trigger DB init/load to
            refresh deals, extracts, and related tables from those collections.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => initMutation.mutate()}
              data-testid="button-db-init"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-[11px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              {initMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Database size={14} />
              )}
              Init DB
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => loadMutation.mutate("all")}
              data-testid="button-db-load"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {loadMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              Load all
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => loadMutation.mutate("json")}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-[11px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              Load JSON only
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => loadMutation.mutate("extracts")}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-[11px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              Load extracts only
            </button>
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[12px] font-semibold">Extract a PDF</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Choose a PDF and send it to the extraction API. Source documents available from the backend appear in Extract review.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => setPdfFile(event.target.files?.[0] ?? null)}
                disabled={busy}
                data-testid="input-extract-pdf"
                className="min-w-0 flex-1 text-[11px] file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-2 file:text-[11px] file:font-semibold"
              />
              <button
                type="button"
                disabled={!pdfFile || busy}
                onClick={() => pdfFile && extractMutation.mutate(pdfFile)}
                data-testid="button-extract-pdf"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {extractMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <FileUp size={14} />
                )}
                Extract PDF
              </button>
            </div>
          </div>
          {message && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-accent/25 bg-accent/5 px-3 py-2 text-[12px] text-primary">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-accent" />
              <span>{message}</span>
            </div>
          )}
          <div className="mt-5 flex gap-2">
            <Link
              href="/extracts"
              className="rounded-md border border-border px-3 py-2 text-[11px] font-semibold hover:bg-muted"
            >
              Open extract review
            </Link>
            <Link
              href="/"
              className="rounded-md border border-border px-3 py-2 text-[11px] font-semibold hover:bg-muted"
            >
              Open overview
            </Link>
          </div>
        </div>

        <aside className="rounded-lg border border-border bg-card p-5 animate-rise-in stagger-2">
          <p className="text-sm font-semibold">Database status</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {dbQuery.data?.db_path ?? "DB path unavailable"}
          </p>
          <div className="mt-4 space-y-2">
            {Object.entries(dbQuery.data?.tables ?? {})
              .sort((a, b) => b[1] - a[1])
              .slice(0, 10)
              .map(([table, count]) => (
                <div
                  key={table}
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="mono text-muted-foreground">{table}</span>
                  <span className="font-semibold">{count}</span>
                </div>
              ))}
          </div>
        </aside>
      </section>

      <section className="grid gap-5 lg:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "Source PDFs", files: filesQuery.data?.samples ?? [], collection: "samples" },
          { title: "Fields JSON", files: jsonFiles, collection: "json" },
          { title: "Raw extracts", files: extractFiles, collection: "extracts" },
          { title: "Results", files: resultFiles, collection: "results" },
        ].map((group) => (
          <div
            key={group.collection}
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-semibold">{group.title}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                /api/files/{group.collection} · {group.files.length} files
              </p>
            </div>
            {group.files.length === 0 ? (
              <div className="p-4">
                <EmptyBlock
                  title="No files"
                  detail={`No files found in ${group.collection}.`}
                />
              </div>
            ) : (
              <div className="max-h-[320px] overflow-y-auto divide-y divide-border">
                {group.files.map((file) => (
                  <a
                    key={file.name}
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block px-4 py-3 hover:bg-muted/40"
                  >
                    <p className="truncate text-[12px] font-medium">
                      {file.name}
                    </p>
                    <p className="mt-1 mono text-[10px] text-muted-foreground">
                      {(file.size_bytes / 1024).toFixed(1)} KB
                    </p>
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
