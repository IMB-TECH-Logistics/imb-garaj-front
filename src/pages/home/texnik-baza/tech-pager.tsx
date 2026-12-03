import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"

export const TechPager = ({ page, totalPages, onPage }: {
    page: number
    totalPages: number
    onPage: (page: number) => void
}) => (
        <div className="flex items-center justify-center gap-3">
            <Button
                variant="outline"
                size="icon"
                disabled={page <= 1}
                onClick={() => onPage(page - 1)}
                icon={<ChevronLeft size={16} />}
            />
            <span className="text-sm tabular-nums">
                {page} / {totalPages}
            </span>
            <Button
                variant="outline"
                size="icon"
                disabled={page >= totalPages}
                onClick={() => onPage(page + 1)}
                icon={<ChevronRight size={16} />}
            />
        </div>
)
