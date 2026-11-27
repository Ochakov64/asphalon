/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        dark_bg_1: "#111B21",
        dark_bg_2: "#202C33",
        dark_bg_3: "#182229",
        dark_bg_4: "#222E35",
        dark_bg_5: "#233138",
        dark_bg_6: "#101A20",
        dark_border_1: "#222D34",
        dark_border_2: "#313D45",
        dark_hover_1: "#2A3942",
        dark_svg_1: "#AEBAC1",
        dark_svg_2: "#8696A0",
        blue_1: "#53BDEB",
        blue_2: "#3E7B96",
        blue_3: "#1E4E5F",
        dark_text_1: "#E9EDEF",
        dark_text_2: "#8696A0",
        dark_text_3: "#8696a0",
        dark_text_4: "#D1D6D8",
        dark_text_5: "#99BEB7",
        dark_scrollbar: "#374045",
        // Asphalon blue palette
        green_1: "#808CC2",
        green_2: "#6A75A8",
        green_3: "#3A4170",
        green_4: "#2D3460",
        // Asphalon blue tints for subtle hover/focus
        asphalon: {
          50: "#F0F1F8",
          100: "#E0E3F0",
          200: "#C1C7E1",
          300: "#A2ABD2",
          400: "#808CC2",
          500: "#6A75A8",
          600: "#3A4170",
          700: "#2D3460",
          800: "#1E2340",
          900: "#111520",
        },
      },
      ringColor: {
        asphalon: "#808CC2",
      },
      animation: {
        slideDown: "slideDown 0.3s ease-out",
        slideUp: "slideUp 0.3s ease-out",
        fadeIn: "fadeIn 0.4s ease-out",
        fadeInUp: "fadeInUp 0.3s ease-out",
        scaleIn: "scaleIn 0.2s ease-out",
        dropdownIn: "dropdownIn 0.15s ease-out",
        pulseGlow: "pulseGlow 2s ease-in-out infinite",
      },
      keyframes: {
        slideDown: {
          "0%": { transform: "translateX(-50%) translateY(-100%)", opacity: "0" },
          "100%": { transform: "translateX(-50%) translateY(0)", opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        dropdownIn: {
          "0%": { opacity: "0", transform: "translateY(-4px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
      },
      transitionDuration: {
        "150": "150ms",
        "200": "200ms",
      },
      boxShadow: {
        "dropdown": "0 4px 24px rgba(0, 0, 0, 0.2), 0 1px 4px rgba(0, 0, 0, 0.1)",
        "dropdown-light": "0 4px 24px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04)",
        "message": "0 1px 2px rgba(0, 0, 0, 0.08)",
        "message-dark": "0 1px 3px rgba(0, 0, 0, 0.15)",
      },
    },
  },
  plugins: [],
};
