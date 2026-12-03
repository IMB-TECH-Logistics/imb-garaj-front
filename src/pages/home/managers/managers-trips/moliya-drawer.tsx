import { cn } from "@/lib/utils"
import { X } from "lucide-react"
import type { TFunction } from "i18next"
import KirimXarajatContent from "./kirim-xarajat-modal"

export const MoliyaDrawer = ({ t, moliyaOpen, setMoliyaOpen }: {
    t: TFunction
    moliyaOpen: boolean
    setMoliyaOpen: (open: boolean) => void
}) => (
    <>
            {moliyaOpen && (
                <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setMoliyaOpen(false)} />
            )}
            <div
                className={cn(
                    "fixed bottom-0 right-0 z-50 transition-transform duration-300 ease-in-out",
                    moliyaOpen ? "translate-y-0" : "translate-y-full",
                )}
                style={{ height: "100vh", left: "var(--sidebar-width, 14rem)" }}
            >
                <button aria-label={t("actions.close")}
                    onClick={() => setMoliyaOpen(false)}
                    className="absolute -left-10 top-2 z-50 bg-gray-500/70 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm hover:bg-gray-500/90"
                >
                    <X size={16} />
                </button>
                <div className="bg-background shadow-2xl h-full flex flex-col overflow-hidden">
                    <div className="h-full flex flex-col overflow-hidden p-4">
                        {moliyaOpen && <KirimXarajatContent />}
                    </div>
                </div>
            </div>
    </>
)
