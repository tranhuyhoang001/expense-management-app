/** Maps a budget usage percentage to a status tone (colors + i18n key). */
export function budgetTone(percentage: number): {
  bar: string
  text: string
  badge: 'success' | 'warning' | 'destructive'
  labelKey: string
} {
  if (percentage >= 100) {
    return { bar: 'bg-destructive', text: 'text-destructive', badge: 'destructive', labelKey: 'budgets.overBudget' }
  }
  if (percentage >= 80) {
    return { bar: 'bg-warning', text: 'text-warning', badge: 'warning', labelKey: 'budgets.nearLimit' }
  }
  return { bar: 'bg-success', text: 'text-success', badge: 'success', labelKey: 'budgets.onTrack' }
}
