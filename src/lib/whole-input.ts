// Butun son maydoni (FormNumberInput decimalScale={0}) uchun yordamchilar (GARAJ G1 / YANGI-1).
// Oldin react-number-format kasr nuqtasini jimgina tashlardi: "1500000.5" -> 15000005 (10 barobar).
// Endi nuqta saqlanadi, noldan farqli kasr rad etiladi va xabar chiqadi; vergul esa minglik ajratgich
// sifatida faqat to'g'ri joyda ("1,500,000") qabul qilinadi.

/** "1500.5", "0.07", ".5" -> true; "1500", "1500.", "1500.00" -> false. */
export function hasFraction(numStr: string): boolean {
    return /\.\d*[1-9]/.test(numStr)
}

export type CommaState = { open: boolean; count: number }
export const COMMA_FRESH: CommaState = { open: false, count: 0 }

/**
 * Vergul bosildi. `digits` — maydondagi hozirgi butun raqamlar (probelsiz).
 * Minglik ajratgich deb faqat birinchi guruhdan keyin (1-3 raqam, nol emas) yoki oldingi guruh aynan 3 raqam
 * bo'lsa qabul qilinadi. Boshqa holat ("1500000,5", "0,07", "1,5,") — kasr urinishi: rad etiladi.
 */
export function commaKey(st: CommaState, digits: string): { accept: boolean; next: CommaState } {
    if (st.open) {
        return st.count === 3 ? { accept: true, next: { open: true, count: 0 } } : { accept: false, next: st }
    }
    const significant = digits.replace(/^0+/, "")
    if (significant === "" || digits.length > 3) return { accept: false, next: st }
    return { accept: true, next: { open: true, count: 0 } }
}

/** Raqam bosildi: vergul ochiq bo'lsa guruh raqamlarini sanaydi; 3 dan oshsa kuzatuv to'xtaydi. */
export function digitKey(st: CommaState): CommaState {
    if (!st.open) return st
    const count = st.count + 1
    return count > 3 ? COMMA_FRESH : { open: true, count }
}

/** Maydondan chiqishda: vergul ochiq va guruh to'liq emas ("1,5", "1,50") — kasr urinishi. */
export function commaIncomplete(st: CommaState): boolean {
    return st.open && st.count > 0 && st.count < 3
}
