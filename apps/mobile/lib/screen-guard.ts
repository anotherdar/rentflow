import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

export function useScreenGuard(): void {
  useEffect(() => {
    void ScreenCapture.preventScreenCaptureAsync();
    return () => {
      void ScreenCapture.allowScreenCaptureAsync();
    };
  }, []);
}
