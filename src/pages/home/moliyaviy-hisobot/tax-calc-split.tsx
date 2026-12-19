import { num } from "@/pages/home/kontragent/api"
import { addMoney } from "@/lib/money-math"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"
import { RENT_PARTS, rentOfPart, type MonthlyReport } from "./api"
import { Money } from "./index"
import { Row, Section } from "./tax-card-parts"

export const TaxSplitSection = ({ report: r, open, toggle }: {
    report: MonthlyReport
    open: string | null
    toggle: (k: string) => () => void
}) => {
    const { t } = useTranslation()
    const p = r.tax_params
    const c = r.tax_calc ?? {}
    const rentRows = r.owners
        .flatMap((o) => o.vehicles.map((v) => ({ ...v, owner: o.name })))
        .sort((x, y) => x.plate.localeCompare(y.plate) || x.part.localeCompare(y.part))
    return (
        <Section n={5} title={t("fin_report.tf.split")} note={t("fin_report.tf.split_note")}>
            <Row
                sub
                label={t("fin_report.tf.split_fuel")}
                value={c.fuel_bank}
                hint={t("fin_report.tf.split_fuel_hint")}
            />
            {rentRows.length === 0 && (
                <Row sub label={t("fin_report.tf.split_rent")} value={r.vehicle_rent} hint={t("fin_report.tf.split_rent_hint")} />
            )}
            {RENT_PARTS.map((part) => {
                const rows = rentRows.filter((v) => v.part === part)
                if (!rows.length) return null
                const key = `rent_${part}`
                return (
                    <Fragment key={part}>
                        <Row
                            sub
                            label={`${t("fin_report.tf.split_rent")} — ${t(`fin_report.part.${part}`)}`}
                            value={rentOfPart(r.owners, part)}
                            hint={t("fin_report.tf.split_rent_hint")}
                            open={open === key}
                            onClick={toggle(key)}
                        />
                        {open === key &&
                            rows.map((v) => (
                                <div
                                    key={`${v.vehicle}-${v.part}`}
                                    className="flex items-center justify-between gap-3 pl-12 pr-4 py-1 text-xs border-b bg-muted/10"
                                >
                                    <span className="text-muted-foreground">
                                        {v.plate} · ${num(v.rent_usd)} + {num(v.vat_percent)}% → {v.owner}
                                    </span>
                                    <Money value={v.rent} />
                                </div>
                            ))}
                    </Fragment>
                )
            })}
            <Row hint={t("fin_report.tf.i.cash_salary_back")} sub label={t("fin_report.tf.cash_salary_back")} value={c.cash_salary_back} />
            <Row hint={t("fin_report.tf.i.vat_pay")} sub label={t("fin_report.tf.vat_pay")} value={c.vat_pay} />
            <Row hint={t("fin_report.tf.i.pit")} sub label={t("fin_report.tf.pit")} value={c.pit} />
            <Row hint={t("fin_report.tf.i.social")} sub label={t("fin_report.tf.social")} value={c.social} />
            <Row hint={t("fin_report.tf.i.profit_tax")} sub label={t("fin_report.tf.profit_tax", { rate: num(p.profit_rate) })} value={c.profit_tax} />
            <Row hint={t("fin_report.tf.i.dividend_tax")} sub label={t("fin_report.tf.dividend_tax", { rate: num(p.dividend_rate) })} value={c.dividend_tax} />
            <Row
                hint={t("fin_report.tf.i.bank_fees")}
                sub
                label={t("fin_report.tf.bank_fees")}
                value={addMoney(num(c.bank_fees), num(c.dividend_fee))}
            />
            <Row hint={t("fin_report.tf.i.dividend")} sub label={t("fin_report.tf.dividend")} value={c.dividend} />
            <Row hint={t("fin_report.tf.i.split_total")} label={t("fin_report.tf.split_total")} value={c.bank_income} strong />
        </Section>
    )
}
