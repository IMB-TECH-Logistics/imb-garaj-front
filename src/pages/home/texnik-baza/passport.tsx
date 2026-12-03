import { isForbidden } from "@/lib/forbidden"
import { Skeleton } from "@/components/ui/skeleton"
import { TECH_BASE } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useParams } from "@tanstack/react-router"
import { useState } from "react"
import CoupleDialog, { type CoupleMode } from "./couple-dialog"
import DocumentsCard from "./documents-card"
import FuelCard from "./fuel-card"
import CapacityCard from "./capacity-card"
import OilCard from "./oil-card"
import { PassportCouplings } from "./passport-couplings"
import { PassportHeader } from "./passport-header"
import { PassportPhotos } from "./passport-photos"
import TireSchema from "./tire-schema"
import Timeline from "./timeline"
import type { Passport } from "./types"

const PassportPage = () => {
    const { id } = useParams({ strict: false }) as { id: string }
    const [mode, setMode] = useState<CoupleMode | null>(null)

    const { data, isLoading, error } = useGet<Passport>(`${TECH_BASE}/${id}`)
    if (isForbidden(error)) return null

    if (isLoading || !data) {
        return (
            <div className="flex flex-col gap-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        )
    }

    const isTruck = data.kind === "truck"

    return (
        <div className="flex flex-col gap-4">
            <PassportHeader data={data} onMode={setMode} />

            <PassportPhotos photos={data.photos} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <TireSchema
                    id={data.id}
                    axles={data.axles}
                    tires={data.tires}
                    canControl={data.can_control}
                />
                <div className="flex flex-col gap-4">
                    {!isTruck && (
                        <CapacityCard
                            id={data.id}
                            capacity={data.capacity_tons}
                            canControl={data.can_control}
                        />
                    )}
                    <OilCard
                        id={data.id}
                        oil={data.oil}
                        canControl={data.can_control}
                    />
                    <DocumentsCard documents={data.documents} />
                </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-4">
                    {isTruck && <FuelCard id={data.id} />}

                    <PassportCouplings couplings={data.couplings} />
                </div>
                <Timeline id={data.id} />
            </div>

            <CoupleDialog
                passport={data}
                mode={mode}
                onClose={() => setMode(null)}
            />
        </div>
    )
}

export default PassportPage
