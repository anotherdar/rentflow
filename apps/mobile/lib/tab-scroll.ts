import { useEffect, useRef } from 'react';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

const scrollers = new Map<string, () => void>();

export function registerTabScroll(name: string, scroll: () => void) {
  scrollers.set(name, scroll);
  return () => {
    if (scrollers.get(name) === scroll) scrollers.delete(name);
  };
}

export function scrollTabToTop(name: string) {
  scrollers.get(name)?.();
}

export function useTabScroll(name?: string) {
  const ref = useRef<KeyboardAwareScrollViewRef>(null);

  useEffect(() => {
    if (!name) return;
    return registerTabScroll(name, () => {
      ref.current?.scrollTo({ y: 0, animated: true });
    });
  }, [name]);

  return ref;
}
