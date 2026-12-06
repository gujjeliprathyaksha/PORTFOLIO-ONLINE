import { useCallback, useState } from 'react'
import { normaliseError } from '../services/http.js'

export function useResource() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(async (request, options = {}) => {
    setLoading(true)
    setError(null)
    try {
      const result = await request()
      if (options.assign !== false) setItems(result.data || [])
      return result
    } catch (requestError) {
      const normalized = normaliseError(requestError)
      setError(normalized)
      throw normalized
    } finally {
      setLoading(false)
    }
  }, [])

  return { items, setItems, loading, error, run }
}
