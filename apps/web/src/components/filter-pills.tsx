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
      className="-mx-gutter-lg flex gap-gutter-sm overflow-x-auto px-gutter-lg pb-gutter-xs md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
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
                ? 'shrink-0 rounded-full bg-primary px-gutter-md py-gutter-xs font-body text-label-sm text-on-primary shadow-none'
                : 'shrink-0 rounded-full border border-surface-container-high bg-surface-container px-gutter-md py-gutter-xs font-body text-label-sm text-on-surface-variant shadow-none hover:bg-surface-container-high hover:text-on-surface'
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
