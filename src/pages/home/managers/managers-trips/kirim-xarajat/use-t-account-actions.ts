import { MANAGERS_EXPENSES, MANAGERS_INCOMES } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
    ADVANCE_ACTION, ADVANCE_DELETE_MODAL, ADVANCE_EDIT_MODAL, ADVANCE_RETURN_MODAL, SALARY_REQUEST_MODAL,
} from "../row-extras"
import { SectionAccess, sectionOfRow } from "./t-account-access"
import { FinanceRow } from "./types"
import { useReturnRows } from "./use-return-rows"

export type AddPreset = { category?: string | undefined; method?: number | undefined; advance?: number | undefined }

// Qator tahrirlash/o'chirish/qo'shish holati va handlerlari (T hisob tab)
export function useTAccountActions({ tripId, hideToggle, access }: { tripId?: number | undefined; hideToggle?: boolean | undefined; access: SectionAccess }) {
    const { t } = useTranslation()
    const { setData, clearKey } = useGlobalStore()
    const { openModal: openDeleteIncomeModal } = useModal(`${MANAGERS_INCOMES}-thisob-delete`)
    const { openModal: openDeleteExpenseModal } = useModal(`${MANAGERS_EXPENSES}-thisob-delete`)
    const { openModal: openAdvEdit } = useModal(ADVANCE_EDIT_MODAL)
    const { openModal: openAdvDelete } = useModal(ADVANCE_DELETE_MODAL)
    const { openModal: openRowEdit } = useModal("t-hisob-edit")
    const [advRow, setAdvRow] = useState<FinanceRow | null>(null)
    const [editRow, setEditRow] = useState<FinanceRow | null>(null)
    const [salaryEditRow, setSalaryEditRow] = useState<FinanceRow | null>(null)
    const [addType, setAddType] = useState<"tushum" | "xarajat">("tushum")
    const [addPreset, setAddPreset] = useState<AddPreset>({})
    const { openModal: openAdd } = useModal("t-hisob-add")
    const { openModal: openSalaryRequest } = useModal(SALARY_REQUEST_MODAL)
    const { openModal: openReturn } = useModal(ADVANCE_RETURN_MODAL)
    const startAdd = (type: "tushum" | "xarajat", preset: AddPreset = {}) => {
        clearKey(MANAGERS_EXPENSES)
        setAddType(type)
        setAddPreset(preset)
        openAdd()
    }
    const canControlRow = (row: FinanceRow) => access[sectionOfRow(row)].control
    const { returnRowsOf, returnRowAction } = useReturnRows({ tripId, hideToggle })
    const startEdit = (row: FinanceRow) => {
        if (!canControlRow(row)) {
            toast.error(t("trips.kirim.no_section_permission"))
            return
        }
        if (row.return_id) {
            returnRowAction(row, "edit")
            return
        }
        if (row.action === ADVANCE_ACTION) {
            setAdvRow(row)
            openAdvEdit()
            return
        }
        // Qo'shimcha oylik (buyurtmasiz, to'lov turisiz) — qo'shilgan oynaning o'zida tahrirlanadi
        if (row.category_code === "salary" && !row.order && !row.payment_type) {
            setSalaryEditRow(row)
            openSalaryRequest()
            return
        }
        setData(MANAGERS_EXPENSES, row)
        setEditRow(row)
        openRowEdit()
    }
    const handleDeleteIncome = (row: FinanceRow) => {
        setData(MANAGERS_INCOMES, row)
        openDeleteIncomeModal()
    }
    const handleDeleteExpense = (row: FinanceRow) => {
        setData(MANAGERS_EXPENSES, row)
        openDeleteExpenseModal()
    }
    return {
        advRow, setAdvRow, editRow, salaryEditRow, setSalaryEditRow, addType, addPreset, startAdd, startEdit,
        canControlRow, returnRowsOf, returnRowAction, openAdvDelete, openSalaryRequest, openReturn,
        handleDeleteIncome, handleDeleteExpense,
    }
}
