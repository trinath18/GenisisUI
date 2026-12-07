import { useSyncExternalStore } from 'react'
import { exportJobsSnapshot, formatBytes, subscribeExportJobs } from '../lib/backgroundExport'

/** The top bar's chips of the "Export all" jobs running in the background: what is exported, how far, and Cancel. */
export function ExportJobs() {
  const jobs = useSyncExternalStore(subscribeExportJobs, exportJobsSnapshot)
  if (jobs.length === 0) return null
  return (
    <span className="export-jobs" aria-live="polite">
      {jobs.map((j) => (
        <span key={j.id} className="export-job" title="The file downloads when it is ready. Closing or reloading this browser tab stops the export.">
          <span className="export-job-spinner" aria-hidden="true" />
          <span>
            Exporting {j.title}
            {j.phase === 'fetching' ? (j.received > 0 ? ` · fetching ${formatBytes(j.received)}` : ' · fetching rows') : ` · ${j.percent}%`}
          </span>
          <button type="button" className="export-job-cancel" onClick={j.cancel} aria-label={`Cancel the export of ${j.title}`} title="Cancel">
            ✕
          </button>
        </span>
      ))}
    </span>
  )
}
