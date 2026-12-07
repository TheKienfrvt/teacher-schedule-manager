import type { ThemeId } from '../business/domain/teacher-settings.ts'

type Palette = {
  bg: string, sidebar: string, soft: string, tint: string, border: string,
  borderStrong: string, accent: string, accentHover: string, text: string,
  muted: string, strong: string, decor: string, shadow: string,
}
export type ThemeVariables = Record<`--bong-${string}`, string>

function theme(id: ThemeId, name: string, description: string, palette: Palette) {
  const variables: ThemeVariables = { '--bong-surface': '#ffffff' }
  for (const [key, value] of Object.entries(palette)) {
    variables[`--bong-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`] = value
  }
  return { id, name, description, variables }
}

export const THEMES = [
  theme('rose', 'Hồng phấn', 'Dịu dàng và ấm áp', {
    bg: '#fff7fa', sidebar: '#fff0f6', soft: '#f8dce8', tint: '#fff0f6',
    border: '#eed8e2', borderStrong: '#c882a2', accent: '#a04368', accentHover: '#8c315a',
    text: '#3d2d37', muted: '#744e60', strong: '#883052', decor: '#d4a7b9', shadow: 'rgba(114, 45, 79, .04)',
  }),
  theme('lavender', 'Tím lavender', 'Nhẹ nhàng và thanh lịch', {
    bg: '#faf8ff', sidebar: '#f4effb', soft: '#e9def6', tint: '#f3eefb',
    border: '#e2d8ee', borderStrong: '#ab8cc8', accent: '#74509a', accentHover: '#603c86',
    text: '#342c46', muted: '#675779', strong: '#634080', decor: '#b8a2cd', shadow: 'rgba(90, 59, 120, .04)',
  }),
  theme('sage', 'Xanh sage', 'Tươi mát và thư thái', {
    bg: '#f5faf7', sidebar: '#edf5f0', soft: '#dcece1', tint: '#edf5f0',
    border: '#d3e4d9', borderStrong: '#85ad95', accent: '#376c54', accentHover: '#28563f',
    text: '#263e33', muted: '#496352', strong: '#2d5942', decor: '#9bbca7', shadow: 'rgba(44, 86, 61, .04)',
  }),
  theme('sky', 'Xanh biển', 'Trong trẻo và yên bình', {
    bg: '#f5f9fe', sidebar: '#edf3fc', soft: '#dce8f6', tint: '#edf3fc',
    border: '#d4e1f0', borderStrong: '#89a8cb', accent: '#3b6899', accentHover: '#2b527f',
    text: '#293950', muted: '#4c6079', strong: '#305781', decor: '#9ab5d4', shadow: 'rgba(44, 77, 118, .04)',
  }),
  theme('peach', 'Cam đào', 'Ấm áp và rạng rỡ', {
    bg: '#fff8f4', sidebar: '#fff0e8', soft: '#f9e1d4', tint: '#fff0e8',
    border: '#f0d9cc', borderStrong: '#cd9a7c', accent: '#a34f32', accentHover: '#893d25',
    text: '#46342d', muted: '#725345', strong: '#874127', decor: '#d4ad94', shadow: 'rgba(123, 67, 39, .04)',
  }),
  theme('teal', 'Xanh ngọc', 'Nhẹ mát và cân bằng', {
    bg: '#f3fbfa', sidebar: '#eaf6f3', soft: '#d5ece7', tint: '#eaf6f3',
    border: '#cfe4df', borderStrong: '#7bad9f', accent: '#28746d', accentHover: '#1b5b55',
    text: '#263e3d', muted: '#48635f', strong: '#255f59', decor: '#96bdb2', shadow: 'rgba(35, 92, 82, .04)',
  }),
] as const

export function themeVariables(themeId: ThemeId): ThemeVariables {
  return (THEMES.find(theme => theme.id === themeId) ?? THEMES[0]).variables
}
