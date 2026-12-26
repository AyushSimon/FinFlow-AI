import { SavingsGoal } from '../types';
import { addDays } from '../calculations/dates';

export interface WhatIfInputs {
  currentFoodMinor: number;
  currentShoppingMinor: number;
  currentSubscriptionsMinor: number;
  currentTransportMinor: number;
  currentOtherExpenseMinor: number;
  currentIncomeMinor: number;
  /** Sliders: percentage reduction (0 to 80%) or direct savings delta */
  foodReductionMinor: number;
  shoppingReductionMinor: number;
  subscriptionsReductionMinor: number;
  transportReductionMinor: number;
  extraMonthlySavingsMinor: number;
}

export interface WhatIfResult {
  currentTotalExpenseMinor: number;
  hypotheticalTotalExpenseMinor: number;
  monthlyReductionMinor: number;
  currentMonthlySavingsMinor: number;
  hypotheticalMonthlySavingsMinor: number;
  annualDifferenceMinor: number;
  projectedGoalDate: string | null;
  monthsToGoalCurrent: number | null;
  monthsToGoalHypothetical: number | null;
}

export function runWhatIfSimulation(
  inputs: WhatIfInputs,
  todayStr: string,
  primaryGoal?: SavingsGoal | null
): WhatIfResult {
  const currentTotalExpenseMinor =
    inputs.currentFoodMinor +
    inputs.currentShoppingMinor +
    inputs.currentSubscriptionsMinor +
    inputs.currentTransportMinor +
    inputs.currentOtherExpenseMinor;

  const totalCutMinor =
    Math.min(inputs.foodReductionMinor, inputs.currentFoodMinor) +
    Math.min(inputs.shoppingReductionMinor, inputs.currentShoppingMinor) +
    Math.min(inputs.subscriptionsReductionMinor, inputs.currentSubscriptionsMinor) +
    Math.min(inputs.transportReductionMinor, inputs.currentTransportMinor);

  const hypotheticalTotalExpenseMinor = Math.max(0, currentTotalExpenseMinor - totalCutMinor);
  const currentMonthlySavingsMinor = inputs.currentIncomeMinor - currentTotalExpenseMinor;
  const hypotheticalMonthlySavingsMinor =
    currentMonthlySavingsMinor + totalCutMinor + inputs.extraMonthlySavingsMinor;

  const monthlyReductionMinor = totalCutMinor;
  const annualDifferenceMinor = (totalCutMinor + inputs.extraMonthlySavingsMinor) * 12;

  let monthsToGoalCurrent: number | null = null;
  let monthsToGoalHypothetical: number | null = null;
  let projectedGoalDate: string | null = null;

  if (primaryGoal && !primaryGoal.isCompleted) {
    const remaining = Math.max(0, primaryGoal.targetMinor - primaryGoal.allocatedMinor);
    if (remaining === 0) {
      monthsToGoalCurrent = 0;
      monthsToGoalHypothetical = 0;
      projectedGoalDate = todayStr;
    } else {
      if (currentMonthlySavingsMinor > 0) {
        monthsToGoalCurrent = Math.ceil(remaining / currentMonthlySavingsMinor);
      }
      if (hypotheticalMonthlySavingsMinor > 0) {
        monthsToGoalHypothetical = Math.ceil(remaining / hypotheticalMonthlySavingsMinor);
        projectedGoalDate = addDays(todayStr, monthsToGoalHypothetical * 30);
      }
    }
  }

  return {
    currentTotalExpenseMinor,
    hypotheticalTotalExpenseMinor,
    monthlyReductionMinor,
    currentMonthlySavingsMinor,
    hypotheticalMonthlySavingsMinor,
    annualDifferenceMinor,
    projectedGoalDate,
    monthsToGoalCurrent,
    monthsToGoalHypothetical,
  };
}
