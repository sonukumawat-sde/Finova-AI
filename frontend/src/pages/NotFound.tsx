import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FinovaLogo } from '@/components/brand/FinovaLogo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-card border border-border p-10 text-center space-y-5">
        <FinovaLogo size="md" className="justify-center" />
        <div className="space-y-1.5">
          <p className="text-5xl font-extrabold text-[#0B70E0] tabular-nums">404</p>
          <h1 className="text-xl font-bold">Page not found</h1>
          <p className="text-sm text-muted-foreground">
            The route you requested does not exist or may have moved.
          </p>
        </div>
        <Link to="/" className="inline-block">
          <Button className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
