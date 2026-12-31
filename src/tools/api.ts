import type { ResultNote } from '../globals'
import { Query } from '../search/query'
import type OmnisearchPlugin from '../main'
import { OmnisearchVaultModal } from '../components/modals'

type ResultNoteApi = {
  score: number
  vault: string
  path: string
  basename: string
  foundWords: string[]
  matches: SearchMatchApi[]
  excerpt: string
}

export type SearchMatchApi = {
  match: string
  offset: number
}

let notified = false

/**
 * Callbacks to be called when the search index is ready
 */
let onIndexedCallbacks: Array<() => void> = []

function mapResults(
  plugin: OmnisearchPlugin,
  results: ResultNote[]
): ResultNoteApi[] {
  return results.map(result => {
    const { score, path, basename, foundWords, matches, content } = result

    const excerpt = plugin.textProcessor.makeExcerpt(
      content,
      plugin.textProcessor.getExcerptOffset(content, matches)
    )

    const res: ResultNoteApi = {
      score,
      vault: plugin.app.vault.getName(),
      path,
      basename,
      foundWords,
      matches: matches.map(match => {
        return {
          match: match.match,
          offset: match.offset,
        }
      }),
      excerpt: excerpt,
    }

    return res
  })
}

export function notifyOnIndexed(): void {
  notified = true
  onIndexedCallbacks.forEach(cb => cb())
}

let registed = false

export function registerAPI(plugin: OmnisearchPlugin): void {
  if (registed) {
    return
  }
  registed = true

  const openSearch = (params: Record<string, string>) => {
    new OmnisearchVaultModal(plugin, params.query).open()
  }
  plugin.registerObsidianProtocolHandler(plugin.manifest.id, openSearch)

  const api = getApi(plugin)
  Object.assign(plugin, { api })

  // Preserve existing integrations without taking ownership of another instance.
  const host = window as Window & { omnisearch?: typeof api }
  if (!host.omnisearch) {
    if (plugin.manifest.id !== 'omnisearch') {
      plugin.registerObsidianProtocolHandler('omnisearch', openSearch)
    }
    host.omnisearch = api
    plugin.register(() => {
      if (host.omnisearch === api) delete host.omnisearch
    })
  }
}

export function getApi(plugin: OmnisearchPlugin) {
  return {
    async search(q: string): Promise<ResultNoteApi[]> {
      const query = new Query(q, {
        ignoreDiacritics: plugin.settings.ignoreDiacritics,
        ignoreArabicDiacritics: plugin.settings.ignoreArabicDiacritics,
      })
      const raw = await plugin.searchEngine.getSuggestions(query)
      return mapResults(plugin, raw)
    },
    registerOnIndexed(cb: () => void): void {
      onIndexedCallbacks.push(cb)
      // Immediately call the callback if the indexing is already ready done
      if (notified) {
        cb()
      }
    },
    unregisterOnIndexed(cb: () => void): void {
      onIndexedCallbacks = onIndexedCallbacks.filter(o => o !== cb)
    },
    refreshIndex: () => plugin.notesIndexer.refreshIndex(),
  }
}
