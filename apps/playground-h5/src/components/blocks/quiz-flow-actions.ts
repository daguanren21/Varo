export interface QuizOption {
  id: string
  keyLabel: string
  label: string
}

export interface QuizFlowIntent {
  action: 'select' | 'prev' | 'next'
  optionId?: string
}

export function calculateQuizProgress(currentIndex: number, total: number): number {
  if (total <= 0) { return 0 }
  const clamped = Math.min(total, Math.max(0, currentIndex + 1))
  return Math.round((clamped / total) * 100)
}

export function canNavigateQuiz(
  currentIndex: number,
  total: number,
  hasAnswer: boolean,
  direction: 'prev' | 'next',
  blocked: boolean,
): boolean {
  if (blocked || total <= 0) { return false }
  if (direction === 'prev') { return currentIndex > 0 }
  return hasAnswer && currentIndex < total
}
