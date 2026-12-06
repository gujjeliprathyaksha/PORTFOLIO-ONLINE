export const terminalCommands = [
  'help',
  'about',
  'skills',
  'projects',
  'education',
  'achievements',
  'contact',
  'clear',
]

export function parseTerminalCommand(input) {
  const command = String(input || '').trim().split(/\s+/)[0].toLowerCase()
  if (!command) return null
  return terminalCommands.includes(command) ? command : null
}

export function navigateHistory(history, index, direction) {
  if (!history.length) return { index: -1, value: '' }
  if (direction === 'up') {
    const next = index === -1 ? history.length - 1 : Math.max(0, index - 1)
    return { index: next, value: history[next] }
  }
  if (direction === 'down') {
    const next = index === -1 ? -1 : Math.min(history.length - 1, index + 1)
    if (next >= history.length - 1) {
      return { index: -1, value: '' }
    }
    return { index: next, value: history[next] }
  }
  return { index, value: index === -1 ? '' : history[index] }
}

export function completeTerminalCommand(input) {
  const prefix = String(input || '').trim().toLowerCase()
  if (!prefix) return ''
  const matches = terminalCommands.filter((command) => command.startsWith(prefix))
  return matches.length === 1 ? matches[0] : input
}
