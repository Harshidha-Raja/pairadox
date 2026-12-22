import hi from './hi.json'
import templates from './templates.json'

// The app also receives already-formatted messages from the demo services.
// Match complete messages, never replace words inside names or free-form text.
const labels = new Map(Object.entries(hi))
const folded = new Map([...labels].map(([text, translation]) => [text.toLowerCase(), translation]))
const messages = Object.entries(templates).map(([source, translation]) => {
  const literals = source.split('{}').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return { pattern: new RegExp('^' + literals.join('(.+?)') + '$'), translation }
})

function translateLabel(text) {
  return labels.get(text) ?? folded.get(text.toLowerCase()) ?? text
}

function translateValue(value) {
  if (value.includes(' and ')) {
    const labels = value.split(' and ').map(translateLabel)
    if (labels.every(item => /[\u0900-\u097f]/.test(item))) return labels.join(' और ')
  }
  return translateLabel(value)
}

export function translateHindi(text) {
  if (typeof text !== 'string' || !text) return text
  const key = text.trim()
  if (!key) return text
  let translated = labels.get(key)
  if (translated === undefined && key.length < 800) {
    for (const { pattern, translation } of messages) {
      const match = pattern.exec(key)
      if (!match) continue
      let index = 0
      translated = translation.replaceAll('{}', () => translateValue(match[++index]))
      break
    }
  }
  return translated === undefined ? text : text.replace(key, () => translated)
}
