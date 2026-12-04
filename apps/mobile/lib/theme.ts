import { DarkTheme, type Theme } from '@react-navigation/native';

export const NAV_THEME: Record<'dark', Theme> = {
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: '#FFAA00',
      background: '#121212',
      card: '#1E1E1E',
      text: '#FFFFFF',
      border: '#313030',
      notification: '#FF5451',
    },
  },
};
