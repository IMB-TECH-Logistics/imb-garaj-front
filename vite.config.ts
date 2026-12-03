import { TanStackRouterVite } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import path from "path"
import { defineConfig } from "vite"

export default defineConfig({
    plugins: [TanStackRouterVite({}), react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    build: {
        rolldownOptions: {
            output: {
                // Barqaror vendor chunklar: ilova kodi o'zgarganda (har deploy) React/router/query qayta yuklanmasin.
                // Faqat har sahifada kerak bo'ladigan yadro kutubxonalar; maplibre/recharts va b. og'ir paketlar tegilmaydi (lazy qoladi).
                codeSplitting: {
                    groups: [
                        {
                            name: "vendor-react",
                            test: /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(react|react-dom|scheduler)[\\/]/,
                            priority: 30,
                        },
                        {
                            name: "vendor-core",
                            test: /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(@tanstack[\\/](react-router|router-core|history|react-query|query-core|react-store|store)|axios|i18next|react-i18next|i18next-browser-languagedetector|zustand)[\\/]/,
                            priority: 20,
                        },
                        {
                            name: "vendor-ui",
                            test: /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(@radix-ui|@floating-ui|class-variance-authority|clsx|tailwind-merge|sonner|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|use-callback-ref|use-sidecar|aria-hidden|get-nonce|tslib)[\\/]/,
                            priority: 10,
                        },
                        {
                            name: "app-ui",
                            // Yengil primitivlar (button, input, dialog...) bitta chunkda; jadval/kalendar/combobox/sidebar (table-core, date-fns,
                            // react-day-picker, cmdk) kiritilmaydi — ular login sahifasini og'irlatmasin, faqat kerakli sahifada yuklansin.
                            test: /[\\/]src[\\/]components[\\/]ui[\\/](?!(calendar|combobox|multi-combobox|command|datepicker|datatable|sidebar|pagination|__tests__))/,
                            priority: 5,
                        },
                    ],
                },
            },
        },
    },
    server: {
        host: true,
        port: 3001,
        strictPort: true,
        allowedHosts: true,
    },
})


