import { MonthlyReport, OverheadItem, OverheadKey } from "./api"
import { TaxCashSection } from "./tax-calc-cash"
import { TaxProfitSection } from "./tax-calc-profit"
import { TaxSplitSection } from "./tax-calc-split"
import { TaxIncomeSection, TaxVatPayrollSections } from "./tax-calc-top"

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
}) => (
    <div className="flex flex-col gap-4">
        <TaxIncomeSection report={r} />
        <TaxVatPayrollSections report={r} />
        <TaxProfitSection report={r} />
        <TaxSplitSection report={r} open={open} toggle={toggle} />
        <TaxCashSection report={r} open={open} toggle={toggle} byLine={byLine} />
    </div>
)
