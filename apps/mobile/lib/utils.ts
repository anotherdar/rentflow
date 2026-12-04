import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-lg',
            'display-lg-mobile',
            'headline-lg',
            'headline-md',
            'title-md',
            'body-lg',
            'body-md',
            'body-sm',
            'label-lg',
            'label-md',
            'label-sm',
            'mono-md',
          ],
        },
      ],
      'text-color': [
        {
          text: [
            'primary',
            'on-primary',
            'primary-hover',
            'on-primary-container',
            'on-surface',
            'on-surface-variant',
            'success',
            'on-success',
            'on-success-container',
            'error',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
