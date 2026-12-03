import { InlineBreadcrumb } from "@/components/header/breadcrumbs"
import AdvanceBadge from "../managers-trips/advance-badge"
import ReysFilters from "./reys-filters"
import { ReysHeadActions } from "./reys-row-actions"
import TripFuelSummary, { type TripFuel } from "./trip-fuel-summary"

type Trip = {
    pending_advance?: number | null | undefined
    rejected_advance?: { amount: number; reason: string | null } | null | undefined
}

export function ReysHead({ counts, tripLabel, showActions, trip, fuel, canReorder, locked, lockedTitle, openGpsSequence, openGpsRebuild, openLogisticsImport, handleAdd }: {
    counts: (number | undefined)[]
    tripLabel: string
    showActions: boolean
    trip: Trip | undefined
    fuel: TripFuel | undefined
    canReorder: boolean
    locked: boolean
    lockedTitle: string | undefined
    openGpsSequence: () => void
    openGpsRebuild: () => void
    openLogisticsImport: () => void
    handleAdd: () => void
}) {
    return (
        <div className="mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <InlineBreadcrumb counts={counts} trailing={<span>{tripLabel}</span>} />
                <ReysFilters
                    trailing={
                        showActions ? (
                            <ReysHeadActions
                                canReorder={canReorder}
                                locked={locked}
                                lockedTitle={lockedTitle}
                                openGpsSequence={openGpsSequence}
                                openGpsRebuild={openGpsRebuild}
                                openLogisticsImport={openLogisticsImport}
                                handleAdd={handleAdd}
                            />
                        ) : null
                    }
                />
            </div>
            {fuel && <TripFuelSummary fuel={fuel} />}
            {(trip?.pending_advance || trip?.rejected_advance) && (
                <div className="mt-2">
                    <AdvanceBadge pending={trip?.pending_advance} rejected={trip?.rejected_advance} />
                </div>
            )}
        </div>
    )
}
