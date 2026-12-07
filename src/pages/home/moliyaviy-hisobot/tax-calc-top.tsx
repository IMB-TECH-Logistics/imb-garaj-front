import { num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import type { MonthlyReport } from "./api"
import { Row, Section } from "./tax-card-parts"

export const TaxIncomeSection = ({ report: r }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const p = r.tax_params
    const c = r.tax_calc ?? {}
    return (
        <Section
            n={1}
            title={t("fin_report.tf.income")}
        >
            <Row hint={t("fin_report.tf.i.income_total")} label={t("fin_report.tf.income_total")} value={r.income} />
            <Row hint={t("fin_report.tf.i.bank_income")} sub label={t("fin_report.tf.bank_income")} value={c.bank_income} />
            {num(c.cash_orders ?? "0") > 0 && (
                <Row hint={t("fin_report.tf.i.cash_orders")} sub label={t("fin_report.tf.cash_orders")} value={c.cash_orders} />
            )}
            <Row hint={t("fin_report.tf.i.cash_income_gross")} sub label={t("fin_report.tf.cash_income_gross")} value={c.cash_income_gross} />
            <Row hint={t("fin_report.tf.i.cash_fee")}
                sub
                label={t("fin_report.tf.cash_fee", { rate: num(p.cash_fee_rate) })}
                value={-num(c.cash_fee)}
            />
            <Row hint={t("fin_report.tf.i.cash_income")} label={t("fin_report.tf.cash_income")} value={c.cash_income} strong />
        </Section>
    )
}

export const TaxVatPayrollSections = ({ report: r }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const c = r.tax_calc ?? {}
    return (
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
    )
}
