import { useCallback, useState } from 'react'

export function useApi() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  const run = useCallback(async (request) => {
    setLoading(true)
    setError(null)
    try {
      const result = await request()
      setData(result)
      return result
    } catch (err) {
      setError(err)
      setData(null)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setLoading(false)
    setError(null)
    setData(null)
  }, [])

  return { loading, error, data, setData, run, reset }
}
