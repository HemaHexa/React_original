import { FormEvent, KeyboardEvent, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Bot,
  BookOpen,
  CornerDownLeft,
  FileText,
  Lightbulb,
  RotateCcw,
  Send,
} from "lucide-react";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  formatDate,
} from "@/components/data-ui";
import { listDeals, postChat } from "@/lib/remic-api";

type Message = {
  role: "user" | "assistant";
  text: string;
  dealIds?: string[];
  model?: string;
};

const suggested = [
  "What is the deal size and settlement date?",
  "What are the top investor risk considerations flagged in this supplement?",
  "List the classes and their original balances.",
];

export default function Assistant() {
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const chat = useMutation({
    mutationFn: ({ query, dealId }: { query: string; dealId?: string }) =>
      postChat(query, dealId),
  });

  const selectedDeal = useMemo(
    () => deals.find((deal) => deal.deal_id === dealId),
    [dealId, deals],
  );

  const dealOptions = useMemo(
    () => deals.map((deal) => ({
      id: deal.deal_id,
      label: deal.deal_name ?? deal.deal_id,
    })),
    [deals],
  );

  function ask(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || chat.isPending) return;
    setMessages((current) => [...current, { role: "user", text: trimmed }]);
    setQuestion("");
    chat.mutate(
      { query: trimmed, dealId: dealId || undefined },
      {
        onSuccess: (response) =>
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text: response.answer,
              dealIds: response.deal_ids,
              model: response.model,
            },
          ]),
        onError: (error) =>
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text:
                error instanceof Error
                  ? `Chat failed: ${error.message}`
                  : "Chat failed.",
            },
          ]),
      },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      ask();
    }
  }

  if (dealsQuery.isLoading) return <LoadingBlock rows={4} />;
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
    <div className="h-[calc(100dvh-76px-3rem)] lg:h-[calc(100dvh-76px-4rem)]">
      <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground">
              <Bot size={18} />
            </div>
            <div>
              <p className="text-[13px] font-semibold">
                REMIC assistant
              </p>
              <p className="text-[11px] text-muted-foreground">
                {selectedDeal
                  ? `Scoped to ${selectedDeal.deal_name ?? selectedDeal.deal_id}`
                  : "Scoped to all indexed transactions"}
              </p>
              
            </div>
          </div>
          <button
          type="button"
          onClick={() => setMessages([])}
          data-testid="button-clear-chat"
          className="flex items-center gap-2 self-start rounded-md border border-border bg-card px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
        >
          <RotateCcw size={14} /> New thread
        </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 scrollbar-thin">
          {messages.length === 0 ? (
            <div className="grid min-h-[360px] place-items-center">
              <div className="max-w-md text-center">
                <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                  <Lightbulb size={22} />
                </div>
                <p className="display text-xl font-semibold">
                  Start with a deal question
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                  Choose a deal context in the composer below, then ask about
                  classes, collateral, or payment rules.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {suggested.map((item, index) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setQuestion(item)}
                      data-testid={`button-suggestion-${index}`}
                      className="rounded-md border border-border bg-background px-3 py-2 text-left text-[11px] text-muted-foreground hover:border-accent hover:text-foreground"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-3 ${message.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-muted/45"}`}
                >
                  <p className="whitespace-pre-wrap text-[12px] leading-relaxed">
                    {message.text}
                  </p>
                  {message.role === "assistant" && message.dealIds?.length ? (
                    <div className="mt-4 border-t border-border/70 pt-3">
                      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground">
                        <BookOpen size={12} /> Retrieved deals
                      </p>
                      {message.dealIds.map((id) => (
                        <p
                          key={id}
                          className="flex items-start gap-1.5 text-[11px] text-foreground/75"
                        >
                          <FileText
                            size={12}
                            className="mt-0.5 shrink-0 text-accent"
                          />
                          {id}
                        </p>
                      ))}
                      {message.model ? (
                        <p className="mt-2 mono text-[10px] text-muted-foreground">
                          model: {message.model}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
          {chat.isPending && (
            <div className="flex gap-3">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-accent/15 text-accent">
                <Bot size={15} />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/45 px-4 py-3">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:240ms]" />
              </div>
            </div>
          )}
          {!deals.length && (
            <EmptyBlock
              title="No deals loaded"
              detail="Load the database before chatting."
            />
          )}
        </div>

        <form onSubmit={ask} className="shrink-0 border-t border-border p-4">
          <div className="rounded-md border border-border bg-background focus-within:border-accent">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
                Deal context
              </span>
              <select
                value={dealId}
                onChange={(event) => setDealId(event.target.value)}
                data-testid="select-assistant-deal"
                className="h-8 min-w-[220px] flex-1 rounded-md border border-border bg-card px-2.5 text-[11px] outline-none focus:border-accent"
              >
                <option value="">All indexed transactions</option>
                {dealOptions.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.label}
                  </option>
                ))}
              </select>
              {selectedDeal && (
                <span className="mono text-[9px] text-muted-foreground">
                  {selectedDeal.tranche_count ?? 0} classes ·{" "}
                  {formatDate(selectedDeal.loaded_at ?? undefined)}
                </span>
              )}
            </div>
            <div className="flex items-end gap-2 p-2">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={onKeyDown}
                data-testid="input-assistant-question"
                rows={2}
                className="min-h-[52px] flex-1 resize-none bg-transparent px-2 py-1 text-[12px] outline-none placeholder:text-muted-foreground"
                placeholder="Ask about classes, collateral, distributions, or payment rules..."
              />
              <button
                type="submit"
                disabled={!question.trim() || chat.isPending}
                data-testid="button-send-question"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 hover:bg-primary/90"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
          {/* <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <CornerDownLeft size={12} /> Enter to ask · Shift+Enter for new line
            </span>
          </div> */}
        </form>
      </section>
    </div>
  );
}
