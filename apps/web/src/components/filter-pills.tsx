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
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-gutter-sm"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={
              selected
                ? 'rounded-full bg-primary px-gutter-lg py-gutter-sm font-headline text-label-md text-on-primary shadow-none'
                : 'rounded-full border border-surface-container-high bg-surface-container px-gutter-lg py-gutter-sm font-body text-label-md text-on-surface-variant shadow-none hover:bg-surface-container-high hover:text-on-surface'
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
