export interface TransitRoute {
  id: string
  lineLabel: string
  durationMinutes: number
  stops: number
  summary: string
  firstLastLabel: string
  singleFare: number
}

export interface TransitPlannerIntent {
  action: 'swap' | 'select-route' | 'log-trip'
  routeId?: string
}

export interface MonthlyFareEstimate {
  standardTotal: number
  discountedTotal: number
  savings: number
}

export function swapStations(fromStation: string, toStation: string): { fromStation: string, toStation: string } {
  return { fromStation: toStation, toStation: fromStation }
}

export function calculateMonthlySavings(
  singleFare: number,
  monthlyTrips: number,
  discountThreshold = 70,
  discountRate = 0.9,
): MonthlyFareEstimate {
  const safeFare = Math.max(0, singleFare)
  const safeTrips = Math.max(0, Math.floor(monthlyTrips))
  let standardTotal = 0
  let discountedTotal = 0
  for (let i = 0; i < safeTrips; i++) {
    const tripCost = standardTotal >= discountThreshold ? safeFare * discountRate : safeFare
    standardTotal += safeFare
    discountedTotal += tripCost
  }
  const round2 = (n: number) => Math.round(n * 100) / 100
  const std = round2(standardTotal)
  const disc = round2(discountedTotal)
  return {
    standardTotal: std,
    discountedTotal: disc,
    savings: round2(Math.max(0, std - disc)),
  }
}
