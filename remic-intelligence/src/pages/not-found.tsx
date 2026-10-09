import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'wouter';

export default function NotFound() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-xl bg-primary text-primary-foreground"><Compass size={25} /></div>
        <p className="mono text-[11px] uppercase tracking-[.18em] text-accent">Workspace boundary</p>
        <h1 className="mt-2 display text-3xl font-semibold">This view is not indexed.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The requested workspace path does not exist in this analysis surface.</p>
        <Link href="/" data-testid="link-return-overview" className="mx-auto mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"><ArrowLeft size={14} /> Return to overview</Link>
      </div>
    </div>
  );
}
