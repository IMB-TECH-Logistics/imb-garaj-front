import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import type { MonthlyReport, OverheadItem, OverheadKey } from "./api"
import { Items, Row, Section } from "./tax-card-parts"

export const TaxCashSection = ({ report: r, open, toggle, byLine }: {
    report: MonthlyReport
    open: string | null
    toggle: (k: string) => () => void
    byLine: (k: OverheadKey) => OverheadItem[]
}) => {
    const { t } = useTranslation()
    const c = r.tax_calc ?? {}
    const cashOut =
        num(c.fuel_cash) +
        num(r.trip_salary) +
        num(r.trip_other) +
        num(r.other_expense) +
        num(r.management_total) +
        num(r.rent) +
        num(r.tax)

    return (
        <Section n={6} title={t("fin_report.tf.cash")}>
            <Row hint={t("fin_report.tf.i.dividend")} sub label={t("fin_report.tf.dividend")} value={c.dividend} />
            <Row hint={t("fin_report.tf.i.cash_income")} sub label={t("fin_report.tf.cash_income")} value={c.cash_income} />
            <Row hint={t("fin_report.tf.i.cash_salary_back")} sub label={t("fin_report.tf.cash_salary_back")} value={c.cash_salary_back} />
            <Row hint={t("fin_report.tf.i.cash_in")} label={t("fin_report.tf.cash_in")} value={c.cash_in} strong />

            <Row
                sub
                label={t("fin_report.tf.cash_fuel")}
                value={-num(c.fuel_cash)}
                hint={t("fin_report.tf.cash_fuel_hint")}
            />
            {num(c.warehouse_fuel) !== 0 && (
                <Row
                    sub
                    label={t("fin_report.tf.warehouse_fuel")}
                    value={-num(c.warehouse_fuel)}
                    hint={t("fin_report.tf.warehouse_fuel_hint")}
                />
            )}
            <Row
                sub
                label={t("fin_report.tf.cash_salary")}
                value={-num(r.trip_salary)}
                hint={t("fin_report.tf.cash_salary_hint")}
            />
            <Row
                sub
                label={t("fin_report.tf.cash_trip")}
                value={-num(r.trip_other)}
                hint={t("fin_report.tf.cash_trip_hint")}
            />
            <Row
                sub
                label={t("fin_report.tf.cash_other")}
                value={-num(r.other_expense)}
                hint={
                    num(r.recoverable) > 0 ?
                        t("fin_report.recoverable_note", { amount: amountText(r.recoverable) })
                    :   t("fin_report.tf.cash_other_hint")
                }
                open={open === "other"}
                onClick={toggle("other")}
            />
            {open === "other" && (
                <>
                    <Row
                        sub
                        label={t("fin_report.lines.company_vehicle_expense")}
                        value={-num(r.company_vehicle_expense)}
                    />
                    <Row sub label={t("fin_report.lines.other_kassa")} value={-num(r.other)} />
                    <Items items={byLine("other")} />
                </>
            )}
            <Row
                sub
                label={t("fin_report.tf.cash_management")}
                value={-num(r.management_total)}
                hint={t("fin_report.tf.management_hint", {
                    usd: num(r.management_fee_usd),
                    fleet: r.fleet,
                    kassa: amountText(r.management),
                })}
                open={open === "management"}
                onClick={toggle("management")}
            />
            {open === "management" && <Items items={byLine("management")} />}
            {num(r.rent) !== 0 && (
                <>
                    <Row sub label={t("fin_report.lines.rent_kassa")} value={-num(r.rent)} />
                    <Items items={byLine("rent")} />
                </>
            )}
            {num(r.tax) !== 0 && (
                <>
                    <Row sub label={t("fin_report.lines.tax_other")} value={-num(r.tax)} />
                    <Items items={byLine("tax")} />
                </>
            )}
            <Row hint={t("fin_report.tf.i.cash_out")} label={t("fin_report.tf.cash_out")} value={-cashOut} strong />
            <Row
                label={t("fin_report.tf.cash_net")}
                value={r.net}
                strong
                tone="total"
                hint={t("fin_report.tf.cash_net_hint")}
            />
        </Section>
    )
}
