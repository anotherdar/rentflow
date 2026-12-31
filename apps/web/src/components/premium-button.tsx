import { Gem } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button.js';

export function PremiumButton({
  locked,
  onClick,
  type = 'button',
  children,
}: {
  locked: boolean;
  onClick: () => void;
  type?: 'button' | 'submit';
  children: ReactNode;
}) {
  if (!locked) {
    return (
      <Button type={type} onClick={onClick}>
        {children}
      </Button>
    );
  }
  return (
    <Button
      type={type}
      onClick={onClick}
      className="bg-on-primary-container text-primary-container hover:opacity-90"
    >
      <Gem className="size-4" aria-hidden="true" />
      {children}
    </Button>
  );
}
