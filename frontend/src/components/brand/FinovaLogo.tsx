import { cn } from '@/lib/utils';

interface FinovaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { full: 'text-[21px]', compact: 'text-[17px]' },
  md: { full: 'text-[24px]', compact: 'text-[19px]' },
  lg: { full: 'text-[30px]', compact: 'text-[22px]' },
  xl: { full: 'text-[38px]', compact: 'text-[28px]' },
};

/**
 * Pure typographic FinovaAI wordmark logo — matching Unstop's clean icon-free brandmark.
 */
export function FinovaLogo({
  size = 'md',
  showWordmark = true,
  className,
}: FinovaLogoProps) {
  const s = SIZE_MAP[size];

  if (!showWordmark) {
    return (
      <span
        className={cn(
          s.compact,
          'inline-flex items-center justify-center font-extrabold tracking-[-0.045em] leading-none select-none'
        )}
      >
        <span className="text-[#1C4980] dark:text-white">F</span>
        <span className="text-[#0B70E0]">A</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        s.full,
        'inline-flex items-baseline font-extrabold tracking-[-0.045em] leading-none select-none',
        className
      )}
    >
      <span className="text-[#1C4980] dark:text-white">Finova</span>
      <span className="text-[#0B70E0]">AI</span>
    </span>
  );
}

export default FinovaLogo;
