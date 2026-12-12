import { Combobox } from "@/components/ui/combobox"
import { useTranslation } from "react-i18next"

/** Server kategoriyasiz xarajatni shu belgi bilan beradi */
const NO_CATEGORY = "—"

type Props = { names: string[] | undefined; value: string | null; onChange: (v: string | null) => void }

/** Kategoriya filtri: faqat tanlovda kategoriyali yozuv bo'lsa ko'rinadi (tanlangan bo'lsa — doim, tozalash mumkin bo'lsin). */
export const CategoryFilter = ({ names, value, onChange }: Props) => {
    const { t } = useTranslation()
    const list = value && !names?.includes(value) ? [value, ...(names ?? [])] : (names ?? [])
    if (!list.length) return null
    return (
        <Combobox
            label={t("table.category")}
            options={list.map((name) => ({ id: name, name: name === NO_CATEGORY ? t("fin.kv2.no_category") : name }))}
            value={value}
            setValue={(v) => onChange(v ? String(v) : null)}
            labelKey="name"
            valueKey="id"
            className="h-10 w-48"
        />
    )
}
