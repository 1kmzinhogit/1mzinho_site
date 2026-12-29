'use client'

import { useEffect, useId, useState } from 'react'

export function useTeamSuggestions(event: string, search: string) {
  const id = useId()
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    setNames([])
    const term = search.trim()
    if (!event || term.length < 2 || term.length > 64 || /[@]|\d{5}/.test(term)) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ nomeEvento: event, busca: term })
      try {
        const response = await fetch('/api/catalogo/equipes?' + params, { signal: controller.signal })
        const options = response.ok ? await response.json() : []
        if (!controller.signal.aborted && Array.isArray(options)) setNames(options)
      } catch {
        // A inscrição continua disponível mesmo sem sugestões.
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [event, search])
  return { id, options: <datalist id={id}>{names.map(name => <option key={name} value={name} />)}</datalist> }
}
