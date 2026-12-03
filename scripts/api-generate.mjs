// OpenAPI (drf-spectacular) sxemadan TS tiplar yaratadi -> src/api/generated/schema.d.ts
// Ishlatish: pnpm api:generate            (OPENAPI_SCHEMA=http://localhost:8000/schema/ dan)
//            OPENAPI_SCHEMA=./schema.yml pnpm api:generate   (fayldan)
import { execFileSync } from "node:child_process"
import { mkdirSync } from "node:fs"

const src = process.env.OPENAPI_SCHEMA || "http://localhost:8000/schema/"
mkdirSync("src/api/generated", { recursive: true })
execFileSync(
    "pnpm",
    ["exec", "openapi-typescript", src, "-o", "src/api/generated/schema.d.ts"],
    { stdio: "inherit" },
)
