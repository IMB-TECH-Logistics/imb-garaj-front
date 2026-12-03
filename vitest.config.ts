import path from "path"
import { defineConfig } from "vitest/config"

// Alohida konfig: TanStack router plagini testda kerak emas.
export default defineConfig({
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
})
