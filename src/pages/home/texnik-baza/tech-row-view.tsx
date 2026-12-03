import Image from "@/components/custom/image"
import { TableCell, TableRow } from "@/components/ui/table"
import { useTranslation } from "react-i18next"
import { fmtDate } from "../ombor/utils"
import StatusDot from "./status-dot"
import type { TechKind, TechRow } from "./types"
import { fmtTons } from "./utils"

const pctLabel = (pct: number | null) =>
    pct === null ? "—" : `${Math.round(pct)}%`

export const TechRowView = ({ row, kind, onOpen }: {
    row: TechRow
    kind: TechKind
    onOpen: (row: TechRow) => void
}) => {
    const { t } = useTranslation()
    return (
            <TableRow
                key={row.id}
                className="cursor-pointer"
                onClick={() => onOpen(row)}
            >
                <TableCell>
                    <div className="flex items-center gap-3">
                        <Image
                            src={row.photo ?? undefined}
                            className="size-10 rounded-md object-cover"
                        />
                        <div className="flex flex-col">
                            <span className="font-medium whitespace-nowrap">
                                {row.plate}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {row.type_name ?? "—"}
                            </span>
                        </div>
                    </div>
                </TableCell>
                <TableCell>
                    {row.coupled ?
                        <div className="flex flex-col">
                            <span className="whitespace-nowrap">
                                {row.coupled.plate}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {t("tb.since", {
                                    date: fmtDate(
                                        row.coupled.since,
                                    ),
                                })}
                            </span>
                        </div>
                    :   <span className="text-muted-foreground">
                            {t("tb.not_coupled")}
                        </span>
                    }
                </TableCell>
                {kind === "truck" && (
                    <TableCell>
                        {row.driver_name ?? "—"}
                    </TableCell>
                )}
                {kind === "trailer" && (
                    <TableCell className="tabular-nums">
                        {row.capacity_tons === null ?
                            "—"
                        :   `${fmtTons(row.capacity_tons)} t`}
                    </TableCell>
                )}
                <TableCell>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm tabular-nums">
                            {row.tires.positions}/
                            {row.tires.total}
                        </span>
                        {row.tires.warn > 0 && (
                            <StatusDot
                                status="warn"
                                label={String(
                                    row.tires.warn,
                                )}
                            />
                        )}
                        {row.tires.over > 0 && (
                            <StatusDot
                                status="over"
                                label={String(
                                    row.tires.over,
                                )}
                            />
                        )}
                        {row.tires.warn === 0 &&
                            row.tires.over === 0 && (
                                <StatusDot status="ok" />
                            )}
                    </div>
                </TableCell>
                <TableCell>
                    <StatusDot
                        status={row.oil.status}
                        label={pctLabel(row.oil.pct)}
                    />
                </TableCell>
                <TableCell>
                    <StatusDot
                        status={row.inspection.status}
                        label={
                            row.inspection.lifespan ?
                                fmtDate(
                                    row.inspection.lifespan,
                                )
                            :   "—"
                        }
                    />
                </TableCell>
            </TableRow>
    )
}
