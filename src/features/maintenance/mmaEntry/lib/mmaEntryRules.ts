// Maintenance > MMA (legacy frmMMAEntry, "Procedures/OPCS"): putting a picked OPCS code on a line.

/** The line a picked code goes on: the first empty one (legacy frmSearchCPT fills txtProcCode1..6 in turn), or -1 when all six are taken. */
export function nextFreeLine(codes: string[]): number {
  return codes.findIndex((c) => c.trim() === '')
}
