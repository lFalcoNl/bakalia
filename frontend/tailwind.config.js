// tailwind.config.js
// Design tokens follow Apple's Human Interface Guidelines (system colors,
// grouped backgrounds, label hierarchy), tinted with the shop's own brand
// green and gold from the logo.
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"SF Pro Display"',
          'system-ui', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif',
        ],
      },
      colors: {
        // Brand (from the logo)
        primary: '#1E4D2B',
        secondary: {
          DEFAULT: '#F2A900',
          10: '#F2A9001A',
        },
        accent: '#FEF9E7',

        // App tint: the brand green, slightly lifted for interactive text
        tint: {
          DEFAULT: '#1E6B3A',
          pressed: '#17552E',
          soft: 'rgba(30, 107, 58, 0.10)',
        },
        gold: {
          DEFAULT: '#B07A00', // readable on white
          soft: 'rgba(242, 169, 0, 0.14)',
        },

        // iOS system colors
        sys: {
          red: '#FF3B30',
          orange: '#FF9500',
          green: '#34C759',
          blue: '#007AFF',
        },

        // iOS label & background hierarchy (light appearance)
        label: {
          DEFAULT: '#1D1D1F',
          secondary: 'rgba(60, 60, 67, 0.60)',
          tertiary: 'rgba(60, 60, 67, 0.30)',
        },
        fill: {
          DEFAULT: 'rgba(118, 118, 128, 0.12)',
          strong: 'rgba(118, 118, 128, 0.20)',
        },
        separator: 'rgba(60, 60, 67, 0.18)',
        grouped: '#F2F2F7',
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
        '3xl': '22px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04)',
        lift: '0 2px 6px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.08)',
        sheet: '0 -1px 0 rgba(0,0,0,0.04), 0 -8px 32px rgba(0,0,0,0.10)',
      },
      fontSize: {
        // iOS Dynamic Type sizes (Large default)
        'large-title': ['34px', { lineHeight: '41px', letterSpacing: '0.37px', fontWeight: '700' }],
        title1: ['28px', { lineHeight: '34px', letterSpacing: '0.36px', fontWeight: '700' }],
        title2: ['22px', { lineHeight: '28px', letterSpacing: '0.35px', fontWeight: '700' }],
        title3: ['20px', { lineHeight: '25px', letterSpacing: '0.38px', fontWeight: '600' }],
        headline: ['17px', { lineHeight: '22px', letterSpacing: '-0.41px', fontWeight: '600' }],
        body: ['17px', { lineHeight: '22px', letterSpacing: '-0.41px' }],
        callout: ['16px', { lineHeight: '21px', letterSpacing: '-0.32px' }],
        subhead: ['15px', { lineHeight: '20px', letterSpacing: '-0.24px' }],
        footnote: ['13px', { lineHeight: '18px', letterSpacing: '-0.08px' }],
        caption: ['12px', { lineHeight: '16px' }],
      },
      transitionTimingFunction: {
        // Close to UIKit's default ease-in-out curve
        ios: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        'ios-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-slow': {
          '0%,100%': { opacity: '0.1' },
          '50%': { opacity: '0.2' },
        },
        'activity-fade': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0.15' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        'pulse-slow': 'pulse-slow 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
