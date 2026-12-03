import { Sheet, SheetContent } from "@/components/ui/sheet"
import { TECH_INSPECTION_CODE } from "./types"
import type { VehicleExpenseRow } from "./cols"
import { ItemsSection } from "./detail-sheet-items"
import { ServicesSection } from "./detail-sheet-services"
import { DetailActions, DetailHeader, DetailInfo, GrandTotal, SimpleAmount } from "./detail-sheet-sections"

type Props = {
    row: VehicleExpenseRow | null
    onClose: () => void
    onEdit?: ((row: VehicleExpenseRow) => void) | undefined
    onDelete?: ((row: VehicleExpenseRow) => void) | undefined
}

const ExpenseDetailSheet = ({ row, onClose, onEdit, onDelete }: Props) => {
    const isWarehouse = row?.category_code === TECH_INSPECTION_CODE
    const items = row?.items ?? []
    const services = row?.services ?? []

    return (
        <Sheet open={!!row} onOpenChange={(open) => !open && onClose()}>
            <SheetContent
                side="right"
                className="w-full sm:max-w-4xl overflow-y-auto"
            >
                {row && (
                    <>
                        <DetailHeader row={row} isWarehouse={isWarehouse} />
                        <DetailInfo row={row} />

                        {isWarehouse ?
                            <>
                                <ItemsSection row={row} />
                                {!!services.length && <ServicesSection row={row} />}
                                {!!items.length && !!services.length && <GrandTotal row={row} />}
                            </>
                        :   <SimpleAmount row={row} />
                        }

                        <DetailActions row={row} onClose={onClose} onEdit={onEdit} onDelete={onDelete} />
                    </>
                )}
            </SheetContent>
        </Sheet>
    )
}

export default ExpenseDetailSheet
