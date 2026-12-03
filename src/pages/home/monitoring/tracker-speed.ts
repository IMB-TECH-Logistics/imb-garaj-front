

export const SPEED_STOPS: [number, [number, number, number]][] = [
    [55, [16, 185, 129]],
    [70, [250, 204, 21]],
    [85, [239, 68, 68]],
]

export function speedColor(speed: number) {
    const first = SPEED_STOPS[0]!
    if (speed <= first[0]) return `rgb(${first[1].join(",")})`
    for (let i = 1; i < SPEED_STOPS.length; i++) {
        const [toSpeed, to] = SPEED_STOPS[i]!
        if (speed <= toSpeed) {
            const [fromSpeed, from] = SPEED_STOPS[i - 1]!
            const k = (speed - fromSpeed) / (toSpeed - fromSpeed)
            return `rgb(${from.map((c, j) => Math.round(c + (to[j]! - c) * k)).join(",")})`
        }
    }
    return `rgb(${SPEED_STOPS[SPEED_STOPS.length - 1]![1].join(",")})`
}

export const SPEED_LEGEND = `linear-gradient(to right, ${SPEED_STOPS.map(([, c], i) => `rgb(${c.join(",")}) ${(i / (SPEED_STOPS.length - 1)) * 100}%`).join(", ")})`
