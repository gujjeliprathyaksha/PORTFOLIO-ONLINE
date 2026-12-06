import { describe, expect, it } from 'vitest'
import {
  getAccessibleThemePalette,
  getContrastRatio,
  hexToRgbChannels,
  parseRgbChannels,
  rgbChannelsToHex,
} from '../utils/theme.js'

describe('theme color utilities', () => {
  it('accepts and converts the RGB channel format used by settings', () => {
    expect(parseRgbChannels('129 140 248')).toEqual([129, 140, 248])
    expect(rgbChannelsToHex('129 140 248')).toBe('#818cf8')
    expect(hexToRgbChannels('#0055aa')).toBe('0 85 170')
    expect(parseRgbChannels('256 0 0')).toBeNull()
  })

  it.each(['light', 'dark'])('keeps accent and button text at WCAG AA contrast in %s mode', (mode) => {
    const palette = getAccessibleThemePalette('129 140 248', mode)
    const accent = parseRgbChannels(palette.accent)
    const onAccent = parseRgbChannels(palette.onAccent)

    expect(palette.surfaceContrast).toBeGreaterThanOrEqual(4.5)
    expect(getContrastRatio(accent, onAccent)).toBeGreaterThanOrEqual(4.5)
    expect(palette.buttonTextContrast).toBeGreaterThanOrEqual(4.5)
  })

  it('uses the emerald default accent and preserves WCAG AA contrast', () => {
    const darkPalette = getAccessibleThemePalette(undefined, 'dark')
    const lightPalette = getAccessibleThemePalette(undefined, 'light')

    expect(rgbChannelsToHex()).toBe('#10b981')
    expect(darkPalette.surfaceContrast).toBeGreaterThanOrEqual(4.5)
    expect(lightPalette.surfaceContrast).toBeGreaterThanOrEqual(4.5)
    expect(darkPalette.buttonTextContrast).toBeGreaterThanOrEqual(4.5)
    expect(lightPalette.buttonTextContrast).toBeGreaterThanOrEqual(4.5)
  })
})
