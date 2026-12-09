import path from "path"
import { defineConfig } from "vitest/config"

// Snapshotlar Toshkent vaqtida yozilgan; CI (UTC) da ham shu zona ishlatilsin.
process.env.TZ = "Asia/Tashkent"

// Alohida konfig: TanStack router plagini testda kerak emas.
export default defineConfig({
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    test: { environment: "node", env: { TZ: "Asia/Tashkent" }, include: ["src/**/*.test.{ts,tsx}"] },
})
