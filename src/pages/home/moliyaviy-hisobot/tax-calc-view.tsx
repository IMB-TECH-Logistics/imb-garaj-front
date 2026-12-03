import { amountText, num } from "@/pages/home/kontragent/api"
import { addMoney } from "@/lib/money-math"
import { useTranslation } from "react-i18next"
import { MonthlyReport, OverheadItem, OverheadKey } from "./api"
import { Money } from "./index"
import { Items, Row, Section } from "./tax-card-parts"

export const TaxCalcView = ({
    report: r,
    open,
    toggle,
    byLine,
}: {
    report: MonthlyReport
    open: string | null
    toggle: (k: string) => () => void
    byLine: (k: OverheadKey) => OverheadItem[]
}) => {
    const { t } = useTranslation()
    const p = r.tax_params
    const c = r.tax_calc ?? {}
    const rentRows = r.owners
        .flatMap((o) => o.vehicles.map((v) => ({ ...v, owner: o.name })))
        .sort((x, y) => x.plate.localeCompare(y.plate) || x.part.localeCompare(y.part))
    const cashOut =
        num(c.fuel_cash) +
        num(r.trip_salary) +
        num(r.trip_other) +
        num(r.other_expense) +
        num(r.management_total) +
        num(r.rent) +
        num(r.tax)

    return (
        <div className="flex flex-col gap-4">
            <Section
                n={1}
                title={t("fin_report.tf.income")}
            >
                <Row hint={t("fin_report.tf.i.income_total")} label={t("fin_report.tf.income_total")} value={r.income} />
                <Row hint={t("fin_report.tf.i.bank_income")} sub label={t("fin_report.tf.bank_income")} value={c.bank_income} />
                <Row hint={t("fin_report.tf.i.cash_income_gross")} sub label={t("fin_report.tf.cash_income_gross")} value={c.cash_income_gross} />
                <Row hint={t("fin_report.tf.i.cash_fee")}
                    sub
                    label={t("fin_report.tf.cash_fee", { rate: num(p.cash_fee_rate) })}
                    value={-num(c.cash_fee)}
                />
                <Row hint={t("fin_report.tf.i.cash_income")} label={t("fin_report.tf.cash_income")} value={c.cash_income} strong />
            </Section>

            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4 items-start">
                <Section n={2} title={t("fin_report.tf.vat")}>
                    <Row hint={t("fin_report.tf.i.bank_vat")} sub label={t("fin_report.tf.bank_vat")} value={c.bank_vat} />
                    <Row hint={t("fin_report.tf.i.fuel_vat")} sub label={t("fin_report.tf.fuel_vat")} value={-num(c.fuel_vat)} />
                    <Row hint={t("fin_report.tf.i.rent_vat")} sub label={t("fin_report.tf.rent_vat")} value={-num(c.rent_vat)} />
                    <Row hint={t("fin_report.tf.i.vat_pay")} label={t("fin_report.tf.vat_pay")} value={-num(c.vat_pay)} strong />
                </Section>

                <Section n={3} title={t("fin_report.tf.payroll")}>
                    <Row hint={t("fin_report.tf.i.salary_gross")} sub label={t("fin_report.tf.salary_gross")} value={c.salary_gross} />
                    <Row hint={t("fin_report.tf.i.pit")} sub label={t("fin_report.tf.pit")} value={-num(c.pit)} />
                    <Row hint={t("fin_report.tf.i.social")} sub label={t("fin_report.tf.social")} value={-num(c.social)} />
                    <Row hint={t("fin_report.tf.i.payroll_cost")} label={t("fin_report.tf.payroll_cost")} value={-num(c.payroll_cost)} strong />
                </Section>
            </div>

            <Section n={4} title={t("fin_report.tf.profit")}>
                <Row
                    sub
                    label={t("fin_report.tf.after_costs")}
                    value={c.after_costs}
                    hint={t("fin_report.tf.after_costs_hint")}
                />
                <Row hint={t("fin_report.tf.i.payroll_cost")} sub label={t("fin_report.tf.payroll_cost")} value={-num(c.payroll_cost)} />
                <Row hint={t("fin_report.tf.i.bank_service")} sub label={t("fin_report.tf.bank_service")} value={-num(c.bank_service)} />
                <Row
                    hint={t("fin_report.tf.i.salary_fee")}
                    sub
                    label={t("fin_report.tf.salary_fee", { rate: num(p.salary_fee_rate) })}
                    value={-num(c.salary_fee)}
                />
                <Row hint={t("fin_report.tf.i.before_tax")} label={t("fin_report.tf.before_tax")} value={c.before_tax} />
                <Row hint={t("fin_report.tf.i.profit_tax")}
                    sub
                    label={t("fin_report.tf.profit_tax", { rate: num(p.profit_rate) })}
                    value={-num(c.profit_tax)}
                />
                <Row hint={t("fin_report.tf.i.net_profit")} label={t("fin_report.tf.net_profit")} value={c.net_profit} />
                <Row hint={t("fin_report.tf.i.dividend_tax")}
                    sub
                    label={t("fin_report.tf.dividend_tax", { rate: num(p.dividend_rate) })}
                    value={-num(c.dividend_tax)}
                />
                <Row
                    hint={t("fin_report.tf.i.dividend_fee")}
                    sub
                    label={t("fin_report.tf.dividend_fee", { rate: num(p.dividend_fee_rate) })}
                    value={-num(c.dividend_fee)}
                />
                <Row hint={t("fin_report.tf.i.dividend")} label={t("fin_report.tf.dividend")} value={c.dividend} strong />
            </Section>

            <Section n={5} title={t("fin_report.tf.split")} note={t("fin_report.tf.split_note")}>
                <Row
                    sub
                    label={t("fin_report.tf.split_fuel")}
                    value={c.fuel_bank}
                    hint={t("fin_report.tf.split_fuel_hint")}
                />
                <Row
                    sub
                    label={t("fin_report.tf.split_rent")}
                    value={r.vehicle_rent}
                    hint={t("fin_report.tf.split_rent_hint")}
                    open={open === "rent"}
                    onClick={rentRows.length ? toggle("rent") : undefined}
                />
                {open === "rent" &&
                    rentRows.map((v) => (
                        <div
                            key={`${v.vehicle}-${v.part}`}
                            className="flex items-center justify-between gap-3 pl-12 pr-4 py-1 text-xs border-b bg-muted/10"
                        >
                            <span className="text-muted-foreground">
                                {v.plate} · {t(`fin_report.part.${v.part}`)} · ${num(v.rent_usd)} +{" "}
                                {num(v.vat_percent)}% → {v.owner}
                            </span>
                            <Money value={v.rent} />
                        </div>
                    ))}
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
        </div>
    )
}
