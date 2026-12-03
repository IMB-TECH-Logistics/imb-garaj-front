import axios from "axios"
import { describe, expect, it } from "vitest"

// axios 1.18.1 -> 1.22.0: undefined/null params URL ga qanday tushishi o'zgarmaganini qotiradi.
// Kutilgan qiymatlar eski axios (1.18.1) getUri() natijasidan olingan.
const uri = (params: unknown) =>
    axios.create({ baseURL: "http://h/api/v1" }).getUri({ url: "/x/", method: "get", params })

describe("axios params serializatsiyasi (getUri)", () => {
    it("undefined kalitlar URL ga qo'shilmaydi, null ham, bo'sh satr qoladi", () => {
        expect(uri({ a: 1, b: undefined, c: null, d: "" })).toBe("http://h/api/v1/x/?a=1&d=")
    })
    it("params undefined / bo'sh obyekt — query yo'q", () => {
        expect(uri(undefined)).toBe("http://h/api/v1/x/")
        expect(uri({})).toBe("http://h/api/v1/x/")
    })
    it("massiv va ichma-ich obyekt", () => {
        expect(uri({ page: 2, search: undefined, ids: [1, 2, 3], f: { x: 1, y: undefined } })).toBe(
            "http://h/api/v1/x/?page=2&ids%5B%5D=1&ids%5B%5D=2&ids%5B%5D=3&f%5Bx%5D=1",
        )
    })
    it("async va password (Excel yuklash)", () => {
        expect(uri({ async: 1, password: "p@ss w" })).toBe("http://h/api/v1/x/?async=1&password=p%40ss+w")
    })
})
