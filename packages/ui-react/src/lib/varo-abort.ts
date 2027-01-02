// Generated from registry/utils/react-task/abort.ts; edit the Registry source.
// Retire ownership before calling this helper. Transport cleanup can fail or
// report late progress; neither should reopen an already canceled operation.
export async function abortTask(task: { abort: () => void | Promise<void> }): Promise<void> {
  try { await task.abort() }
  catch { console.error('[Varo] Could not abort the retired transport task') }
}
