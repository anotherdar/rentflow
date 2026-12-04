import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group.js';

export function FilterPills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        const picked = next.find((item) => item !== value);
        if (picked) onChange(picked as T);
      }}
      className="shrink-0 -mx-gutter-lg w-full max-w-full flex-nowrap justify-start gap-gutter-sm overflow-x-auto px-gutter-lg pb-gutter-xs md:mx-0 md:w-auto md:flex-wrap md:overflow-visible md:px-0"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="h-auto shrink-0 rounded-full border border-surface-container-high bg-surface-container px-gutter-md py-gutter-xs font-body text-label-sm text-on-surface-variant shadow-none hover:bg-surface-container-high hover:text-on-surface aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-on-primary"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
