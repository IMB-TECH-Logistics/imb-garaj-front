import { Combobox } from "@/components/ui/combobox"
import { DataTable } from "@/components/ui/datatable"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { KassaRequest, KassaTrip, KassaTx } from "./api"
import { paginationProps } from "./table-utils"
import { Head } from "./table-cells"
import { CloseDetailModal, TripExpensesModal } from "./close-detail-modal"
import { TripRowAction } from "./trip-row-action"
import { useTripColumns } from "./use-trip-columns"
import { useTripsTable } from "./use-trips-table"

export const TripsTable = ({ switcher, onPay, onReject, onReverse, actions }: {
    switcher: ReactNode
    onPay: (r: KassaRequest) => void
    onReject: (r: KassaRequest) => void
    onReverse: (r: KassaTx) => void
    actions?: ReactNode | undefined
}) => {
    const { t } = useTranslation()
    const {
        cashier, wideTable, plate, setPlate, plates, tripState, setTripState, tripStates, data, isLoading, trips,
        posting, unreject, detail, expTrip, openDetail,
    } = useTripsTable()
    const columns = useTripColumns()
    return (
        <DataTable
            numeration
            loading={isLoading}
            columns={columns}
            data={trips}
            paginationProps={paginationProps(data?.total_pages)}
            onRowClick={(tr: KassaTrip) => openDetail(tr)}
            stickyActions={wideTable}
            wrapperClassName="md:h-full flex flex-col"
            tableWrapperClassName="flex-1 min-h-0 overflow-auto"
            rowAction={(tr: KassaTrip) => (
                <TripRowAction
                    tr={tr}
                    cashier={cashier}
                    posting={posting}
                    unreject={unreject}
                    onPay={onPay}
                    onReject={onReject}
                    onReverse={onReverse}
                    openDetail={openDetail}
                />
            )}
            head={
                <Head
                    left={switcher}
                    right={<>
                        <Combobox
                            label={t("table.vehicle")}
                            options={plates}
                            value={plate}
                            setValue={(v) => setPlate(v ? String(v) : null)}
                            labelKey="name"
                            valueKey="id"
                            className="h-10 w-44"
                        />
                        <Combobox
                            label={t("fin.kv2.trip_state_label")}
                            options={tripStates}
                            value={tripState}
                            setValue={setTripState}
                            labelKey="name"
                            valueKey="id"
                            className="h-10 w-48"
                        />
                        <CloseDetailModal row={detail} onReject={onReject} />
                        <TripExpensesModal trip={expTrip} />
                        {actions}
                    </>}
                />
            }
        />
    )
}
