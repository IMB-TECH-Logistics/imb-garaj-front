import { Combobox } from "@/components/ui/combobox"
import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { DatePickerWithRange } from "@/components/form/date-range-picker"
import { MANAGERS_RUNS } from "@/constants/api-endpoints"
import { useRunFilterOptions } from "./loading-options"
import { useModal } from "@/hooks/useModal"
import { useGet } from "@/hooks/useGet"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { backgroundExcelJobs } from "@/lib/background-excel"
import { useSearch } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { format } from "date-fns"
import { DateRange } from "react-day-picker"
import { Download } from "lucide-react"
import { useTranslation } from "react-i18next"
import { type UrlSearch } from "@/lib/router-search"

const EXCEL_MODAL_KEY = "buxgalteriya-excel"

export const useBuxgalteriyaExcelModal = () => useModal(EXCEL_MODAL_KEY)

const toStr = (v: unknown) =>
    v === undefined || v === null || v === "" ? "" : String(v)

const BuxgalteriyaExcelModal = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as UrlSearch
    const { isOpen, closeModal } = useModal(EXCEL_MODAL_KEY)

    const [client, setClient] = useState<string>("")
    const [loading, setLoading] = useState<string>("")
    const [unloading, setUnloading] = useState<string>("")
    const [cargoType, setCargoType] = useState<string>("")
    const [paymentType, setPaymentType] = useState<string>("")
    const [searchText, setSearchText] = useState<string>("")
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined)

    useEffect(() => {
        if (!isOpen) return
        setClient(toStr(search?.client))
        setLoading(toStr(search?.loading))
        setUnloading(toStr(search?.unloading))
        setCargoType(toStr(search?.cargo_type))
        setPaymentType(toStr(search?.payment_type))
        setSearchText(toStr(search?.search))
        setDateRange({
            from: search?.from_date ? new Date(search.from_date) : undefined,
            to: search?.to_date ? new Date(search.to_date) : undefined,
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- modal ochilgan paytdagi URL filtrlari nusxalanadi; search qo'shilsa ochiq modaldagi foydalanuvchi tahriri qayta yoziladi
    }, [isOpen])

    const { data: vehicles } = useGet<{ results?: { id: number; truck_number: string }[] | undefined } | { id: number; truck_number: string }[]>("vehicles", {
        params: { page_size: 10000 },
        enabled: !!isOpen,
    })
    const vehicleList = Array.isArray(vehicles) ? vehicles : vehicles?.results ?? []

    const params = {
        client: client || undefined,
        loading: loading || undefined,
        unloading: unloading || undefined,
        cargo_type: cargoType || undefined,
        payment_type: paymentType || undefined,
        search: searchText || undefined,
        from_date: dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined,
        to_date: dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined,
    }

    const {
        loadingOptions,
        unloadingOptions,
        clientOptions,
        cargoTypeOptions,
        paymentTypeOptions,
    } = useRunFilterOptions({
        from_date: params.from_date,
        to_date: params.to_date,
        search: params.search,
        enabled: !!isOpen,
    })

    const { trigger, isFetching } = useDownloadAsExcel({
        url: `${MANAGERS_RUNS}/excel`,
        name: t("fin.buxgalteriya.excel_file_name"),
        params,
        asyncJobs: backgroundExcelJobs(`${MANAGERS_RUNS}/excel`),
    })

    const handleDownload = async () => {
        await trigger()
        closeModal()
    }

    return (
        <Modal
            modalKey={EXCEL_MODAL_KEY}
            title={`Excel ${t("actions.download")}`}
            size="max-w-2xl"
        >
            <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                    <Combobox
                        label={t("form.company_name")}
                        options={clientOptions}
                        value={client}
                        setValue={(v: unknown) => setClient(toStr(v))}
                        labelKey="name"
                        valueKey="id"
                    />
                    <Combobox
                        label={t("form.cargo_type")}
                        options={cargoTypeOptions}
                        value={cargoType}
                        setValue={(v: unknown) => setCargoType(toStr(v))}
                        labelKey="name"
                        valueKey="id"
                    />
                    <Combobox
                        label={t("form.loading_location")}
                        options={loadingOptions}
                        value={loading}
                        setValue={(v: unknown) => setLoading(toStr(v))}
                        labelKey="name"
                        valueKey="id"
                    />
                    <Combobox
                        label={t("form.unloading_location")}
                        options={unloadingOptions}
                        value={unloading}
                        setValue={(v: unknown) => setUnloading(toStr(v))}
                        labelKey="name"
                        valueKey="id"
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <Combobox
                        label={t("vst.vehicle_short")}
                        options={vehicleList}
                        value={searchText}
                        setValue={(v: unknown) => setSearchText(toStr(v))}
                        labelKey="truck_number"
                        valueKey="truck_number"
                    />
                    <Combobox
                        label={t("form.payment_type")}
                        options={paymentTypeOptions}
                        value={paymentType}
                        setValue={(v: unknown) => setPaymentType(toStr(v))}
                        labelKey="name"
                        valueKey="id"
                    />
                    <DatePickerWithRange
                        date={dateRange}
                        setDate={setDateRange}
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={closeModal} type="button">
                        {t("actions.cancel")}
                    </Button>
                    <Button
                        onClick={handleDownload}
                        loading={isFetching}
                        icon={<Download width={16} />}
                    >
                        {t("actions.download")}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}

export default BuxgalteriyaExcelModal
