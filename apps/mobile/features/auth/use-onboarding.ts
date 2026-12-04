import { useState } from 'react';

const slides = ['fleet', 'booking', 'contract'] as const;

export type OnboardingSlide = (typeof slides)[number];

export function useOnboarding() {
  const [index, setIndex] = useState(0);
  const slide = slides[index] ?? 'fleet';
  const last = index === slides.length - 1;

  return {
    index,
    slide,
    last,
    count: slides.length,
    next: () => {
      if (last) return;
      setIndex((current) => current + 1);
    },
  };
}
