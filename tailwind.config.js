// Lets opacity modifiers (bg-primary/10) work with CSS variable colours
const color = (name) =>
  `color-mix(in srgb, var(--color-${name}) calc(<alpha-value> * 100%), transparent)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      opacity: {
        4:  '0.04',
        8:  '0.08',
        12: '0.12',
      },
      colors: {
        primary:               color('primary'),
        'primary-hover':       color('primary-hover'),
        'primary-fg':          color('primary-fg'),
        'primary-subtle':      color('primary-subtle'),
        'primary-subtle-border':color('primary-subtle-border'),
        secondary:             color('secondary'),
        'secondary-hover':     color('secondary-hover'),
        'secondary-fg':        color('secondary-fg'),
        'muted-fg':            color('muted-fg'),
        danger:                color('danger'),
        'danger-border':       color('danger-border'),
        'danger-fg':           color('danger-fg'),
        'danger-solid':        color('danger-solid'),
        'danger-solid-hover':  color('danger-solid-hover'),
        info:                  color('info'),
        'info-fg':             color('info-fg'),

        surface:               color('surface'),
        'surface-raised':      color('surface-raised'),
        'surface-overlay':     color('surface-overlay'),
        border:                color('border'),
        'border-strong':       color('border-strong'),
        muted:                 color('muted'),
        foreground:            color('foreground'),
        'foreground-subtle':   color('foreground-subtle'),

        /* Dark nav */
        'nav-bg':              color('nav-bg'),
        'nav-fg':              color('nav-fg'),
        'nav-fg-active':       color('nav-fg-active'),
        'nav-border':          color('nav-border'),
        'nav-item-active':     color('nav-item-active'),
        'nav-item-hover':      color('nav-item-hover'),

        success:               color('success'),
        'success-fg':          color('success-fg'),
        warning:               color('warning'),
        'warning-fg':          color('warning-fg'),
      },
      keyframes: {
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(0.5rem)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'route-progress': {
          from: { transform: 'translateX(-100%)' },
          to:   { transform: 'translateX(300%)' },
        },
      },
      animation: {
        'toast-in': 'toast-in 180ms ease-out',
        'route-progress': 'route-progress 1.1s ease-in-out infinite',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
        sm:      'var(--radius-sm)',
        lg:      'var(--radius-lg)',
        xl:      'calc(var(--radius) * 2)',
      },
    },
  },
  plugins: [],
}
