export interface IdleCostInput {
  idleWatts: number;
  ratePerKwh: number;
  hoursPerYear?: number;
  currency?: string;
}

export interface IdleCostResult {
  idleWatts: number;
  ratePerKwh: number;
  hoursPerYear: number;
  currency: string;
  annualEnergyKwh: number;
  annualCost: number;
  message: string;
}

export interface BadgeOptions extends IdleCostInput {
  label?: string;
  color?: BadgeColor;
}

export type BadgeColor = "green" | "blue" | "orange" | "red" | "gray" | `#${string}`;
