import { usePatch } from "@/hooks/usePatch"
import { OverheadItem, OverheadKey } from "./api"

export type SaveFn = ReturnType<typeof usePatch>["mutate"]
export type ByLine = (k: OverheadKey) => OverheadItem[]
