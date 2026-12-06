const defaultAccent = [16, 185, 129]
const contrastThreshold = 4.5
const lightSurfaces = [[246, 248, 252], [255, 255, 255]]
const darkSurfaces = [[8, 13, 11], [17, 28, 22]]

export function parseRgbChannels(value) {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/)
  if (!match) return null
  const channels = match.slice(1).map(Number)
  return channels.every((channel) => channel >= 0 && channel <= 255) ? channels : null
}

export function rgbChannelsToHex(value) {
  const channels = parseRgbChannels(value) || defaultAccent
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

export function hexToRgbChannels(value) {
  if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) return null
  return value.slice(1).match(/.{2}/g).map((channel) => Number.parseInt(channel, 16)).join(' ')
}

function linearChannel(channel) {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(channels) {
  const [red, green, blue] = channels.map(linearChannel)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function getContrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function minimumSurfaceContrast(color, surfaces) {
  return Math.min(...surfaces.map((surface) => getContrastRatio(color, surface)))
}

function mixChannels(from, to, amount) {
  return from.map((channel, index) => Math.round(channel + ((to[index] - channel) * amount)))
}

export function getAccessibleThemePalette(accentColor, mode = 'dark') {
  const normalizedMode = mode === 'light' ? 'light' : 'dark'
  const surfaces = normalizedMode === 'light' ? lightSurfaces : darkSurfaces
  const source = parseRgbChannels(accentColor) || defaultAccent
  const target = normalizedMode === 'light' ? [0, 0, 0] : [255, 255, 255]
  let accent = source

  if (minimumSurfaceContrast(accent, surfaces) < contrastThreshold) {
    let low = 0
    let high = 1
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const amount = (low + high) / 2
      const candidate = mixChannels(source, target, amount)
      if (minimumSurfaceContrast(candidate, surfaces) >= contrastThreshold) high = amount
      else low = amount
    }
    accent = mixChannels(source, target, high)
  }

  const onAccent = normalizedMode === 'light' ? [255, 255, 255] : [8, 13, 11]
  return {
    accent: accent.join(' '),
    onAccent: onAccent.join(' '),
    surfaceContrast: minimumSurfaceContrast(accent, surfaces),
    buttonTextContrast: getContrastRatio(onAccent, accent),
  }
}
