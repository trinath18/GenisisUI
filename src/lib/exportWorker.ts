// Builds an "Export all" file off the page's thread (lib/backgroundExport.ts starts it).
import { buildFile } from './exportBuild'
import type { BuildRequest } from './exportBuild'

self.onmessage = async (e: MessageEvent<BuildRequest>) => {
  try {
    const bytes = await buildFile(e.data)
    ;(self as unknown as Worker).postMessage({ bytes }, [bytes.buffer])
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ error: err instanceof Error ? err.message : String(err) })
  }
}
