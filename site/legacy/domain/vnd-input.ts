export function normalizeVndInput(value: string, allowNegative = false): string {
  const negative = allowNegative && value.trimStart().startsWith('-')
  const digits = value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  return `${negative ? '-' : ''}${digits}`
}

export function formatVndInput(value: string): string {
  const negative = value.startsWith('-')
  const digits = (negative ? value.slice(1) : value).replace(/\D/g, '')
  return `${negative ? '-' : ''}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
}
