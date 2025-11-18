import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/wordpress/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    screens: {
      sm: '600px',
      md: '782px',
      lg: '960px',
      xl: '1280px',
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [typography],
};
