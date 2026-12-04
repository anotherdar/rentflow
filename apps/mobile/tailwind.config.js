const { hairlineWidth } = require('nativewind/theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: '#FFB952',
          container: '#452B00',
        },
        'on-primary': '#121212',
        'on-primary-container': '#FFDDB4',
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        surface: '#121212',
        'on-surface': '#FFFFFF',
        'surface-container': '#1E1E1E',
        'on-surface-container': '#FFFFFF',
        'surface-container-high': '#2A2A2A',
        'on-surface-variant': '#ADABAA',
        outline: '#5F5E5E',
        'outline-variant': '#313030',
        'signature-canvas': '#FFFFFF',
        'on-signature-canvas': '#121212',
        success: '#21C45D',
        'on-success': '#002109',
        'success-container': '#003915',
        'on-success-container': '#6BFF8F',
        error: '#FF5451',
        'on-error': '#410004',
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '16px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        section: '32px',
        'page-margin': '20px',
      },
      fontFamily: {
        display: ['SpaceGrotesk-Bold'],
        headline: ['SpaceGrotesk-Bold'],
        title: ['SpaceGrotesk-Semi'],
        body: ['Geist'],
        label: ['Geist-Medium'],
        mono: ['SpaceMono'],
      },
      fontSize: {
        'display-lg': [
          '36px',
          { lineHeight: '40px', letterSpacing: '-0.75px' },
        ],
        'display-lg-mobile': [
          '28px',
          { lineHeight: '34px', letterSpacing: '-0.5px' },
        ],
        'headline-lg': [
          '24px',
          { lineHeight: '30px', letterSpacing: '-0.3px' },
        ],
        'headline-md': [
          '20px',
          { lineHeight: '26px', letterSpacing: '-0.2px' },
        ],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.1px' }],
        'label-lg': ['15px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'label-md': ['13px', { lineHeight: '18px', letterSpacing: '0.1px' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.4px' }],
        'mono-md': ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
      },
      borderWidth: {
        hairline: hairlineWidth(),
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [require('tailwindcss-animate')],
};
