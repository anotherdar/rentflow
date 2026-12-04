import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group.js';

export function SearchField({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
}) {
  return (
    <InputGroup className="h-auto w-full shrink-0 bg-surface-container sm:w-80">
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="py-gutter-sm font-body text-body-md"
      />
    </InputGroup>
  );
}

export function ListToolbar({
  search,
  children,
}: {
  search: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 flex-col gap-gutter-lg lg:flex-row lg:items-center lg:justify-between">
      {search}
      {children}
    </div>
  );
}
