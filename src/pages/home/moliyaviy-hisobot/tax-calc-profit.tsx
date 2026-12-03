import { num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import type { MonthlyReport } from "./api"
import { Row, Section } from "./tax-card-parts"

export const TaxProfitSection = ({ report: r }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const p = r.tax_params
    const c = r.tax_calc ?? {}
    return (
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
    )
}
