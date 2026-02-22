import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import type { DelayStatus } from '@/types';
import { delayColor, delayLabel } from '@/lib/progress';

interface Props {
  status: DelayStatus;
  size?: 'sm' | 'md';
}

const icons: Record<DelayStatus, React.ComponentType<{ className?: string }>> = {
  on_track: CheckCircle,
  at_risk:  Clock,
  delayed:  AlertTriangle,
};

export default function DelayBadge({ status, size = 'md' }: Props) {
  const Icon = icons[status];
  const textSize = size === 'sm' ? 'text-xs' : 'text-xs font-semibold';
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${textSize} ${delayColor(status)}`}>
      <Icon className={iconSize} />
      {delayLabel(status)}
    </span>
  );
}
