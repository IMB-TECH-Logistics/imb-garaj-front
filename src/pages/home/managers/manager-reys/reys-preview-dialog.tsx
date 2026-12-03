import {
    Dialog,
    DialogContent,
} from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslation } from "react-i18next"

export const ReysPreviewDialog = ({
    previewImages,
    previewIndex,
    setPreviewIndex,
}: {
    previewImages: { id: number; image: string }[]
    previewIndex: number | null
    setPreviewIndex: (i: number | null) => void
}) => {
    const { t } = useTranslation()
    return (
        <Dialog
            open={previewIndex !== null}
            onOpenChange={() => setPreviewIndex(null)}
        >
            <DialogContent className="max-w-3xl p-2">
                {previewIndex !== null && previewImages[previewIndex] && (
                    <div className="relative flex items-center justify-center">
                        {previewImages.length > 1 && (
                            <button
                                type="button"
                                aria-label={t("trips.common.previous")}
                                onClick={() =>
                                    setPreviewIndex(
                                        (previewIndex - 1 + previewImages.length) %
                                            previewImages.length,
                                    )
                                }
                                className="absolute left-2 z-10 bg-background/80 backdrop-blur-sm rounded-full p-2 hover:bg-accent transition-colors"
                            >
                                <ChevronLeft size={20} />
                            </button>
                        )}
                        <img
                            src={previewImages[previewIndex].image.replace("http://", "https://")}
                            alt={t("trips.common.preview")}
                            className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
                        />
                        {previewImages.length > 1 && (
                            <button
                                type="button"
                                aria-label={t("trips.common.next")}
                                onClick={() =>
                                    setPreviewIndex(
                                        (previewIndex + 1) % previewImages.length,
                                    )
                                }
                                className="absolute right-2 z-10 bg-background/80 backdrop-blur-sm rounded-full p-2 hover:bg-accent transition-colors"
                            >
                                <ChevronRight size={20} />
                            </button>
                        )}
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur-sm text-sm px-3 py-1 rounded-full">
                            {previewIndex + 1} / {previewImages.length}
                        </span>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
