import { ReactNode } from 'react';
import { Sparkles, Wallet, Cpu, BarChart3 } from 'lucide-react';
import { FinovaLogo } from '@/components/brand/FinovaLogo';

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground grid grid-cols-1 lg:grid-cols-12">
      {/* Left Calm Unstop Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 p-12 xl:p-16 flex-col justify-between">
        <div className="flex items-center justify-between">
          <FinovaLogo size="lg" />
          <span className="unstop-status-pill rounded-full px-3.5 py-1 text-xs font-semibold">
            AI Expense Intelligence
          </span>
        </div>

        <div className="space-y-8 max-w-xl">
          <div className="space-y-3">
            <h2 className="text-4xl xl:text-[46px] font-bold tracking-[-0.03em] leading-[1.12] text-foreground">
              Simple, smart
              <span className="block text-[#0B70E0]">expense tracking.</span>
            </h2>
            <p className="text-[15px] text-muted-foreground leading-relaxed">
              Log expenses in plain English or Hinglish, monitor live monthly budgets, and visualize
              spending patterns inside one clean, distraction-free workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="unstop-feed-card p-5 space-y-3">
              <div>
                <p className="text-sm font-semibold text-foreground">AI Parser</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Groq LLM extracts amount, currency, category &amp; date instantly.
                </p>
              </div>
              <div className="pt-2 border-t border-border/70">
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#0B70E0]" /> English &amp; Hinglish
                </span>
              </div>
            </div>

            <div className="unstop-feed-card p-5 space-y-3">
              <div>
                <p className="text-sm font-semibold text-foreground">ML Classifier</p>
                <p className="text-xs text-muted-foreground mt-1">
                  FastAPI TF-IDF + Naive Bayes microservice across 12 categories.
                </p>
              </div>
              <div className="pt-2 border-t border-border/70">
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-[#0B70E0]" /> Confidence &amp; fallback
                </span>
              </div>
            </div>

            <div className="unstop-feed-card p-5 space-y-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Monthly Budgets</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Currency-aware limits with 80% warning &amp; overspend alerts.
                </p>
              </div>
              <div className="pt-2 border-t border-border/70">
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-[#0B70E0]" /> 5 currencies
                </span>
              </div>
            </div>

            <div className="unstop-feed-card p-5 space-y-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Analytics &amp; Export</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Interactive charts, category splits &amp; formula-safe CSV exports.
                </p>
              </div>
              <div className="pt-2 border-t border-border/70">
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-[#0B70E0]" /> Real-time aggregations
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Protected with httpOnly JWT cookies, refresh-token rotation &amp; CSRF origin checks
        </p>
      </div>

      {/* Right White Rounded Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 bg-card lg:rounded-l-[28px] lg:border-l border-[#DDE6F3] dark:border-border flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="lg:hidden mb-8">
          <FinovaLogo size="lg" />
        </div>
        <div className="w-full max-w-md animate-fadeIn">{children}</div>
      </div>
    </div>
  );
}
