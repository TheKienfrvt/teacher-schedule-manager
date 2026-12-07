import assert from 'node:assert/strict'
import { test } from 'node:test'

// A palette regression can make financial text unreadable even when the CSS builds.
function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

test('all six curated themes keep text, secondary labels and button labels readable', async () => {
  const { THEMES, themeVariables } = await import('../../../src/web/themes.ts')
  assert.deepEqual(THEMES.map(theme => theme.id), ['rose', 'lavender', 'sage', 'sky', 'peach', 'teal'])
  for (const theme of THEMES) {
    const colors = themeVariables(theme.id)
    for (const background of ['--bong-bg', '--bong-surface', '--bong-sidebar', '--bong-soft', '--bong-tint']) {
      for (const foreground of ['--bong-text', '--bong-muted', '--bong-strong']) {
        assert.ok(contrast(colors[foreground], colors[background]) >= 4.5, `${theme.id}: ${foreground} on ${background}`)
      }
    }
    assert.ok(contrast('#ffffff', colors['--bong-accent']) >= 4.5, `${theme.id}: white button label`)
    assert.ok(contrast('#ffffff', colors['--bong-accent-hover']) >= 4.5, `${theme.id}: hovered button label`)
  }
})
