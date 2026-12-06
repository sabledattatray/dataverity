/**
 * Opt-in Origin Private File System (OPFS) helper for raw dataset persistence (PRD §10).
 * Raw data remains ephemeral by default; OPFS is used only on explicit user consent.
 */
export function isOpfsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.getDirectory === 'function'
  );
}

async function getProjectDir(projectId: string, create: boolean) {
  const root = await navigator.storage.getDirectory();
  const base = await root.getDirectoryHandle('dataverity_projects', { create });
  return base.getDirectoryHandle(projectId, { create });
}

export async function saveRawFileToOpfs(
  projectId: string,
  filename: string,
  data: string | ArrayBuffer
): Promise<boolean> {
  if (!isOpfsSupported()) return false;
  try {
    const dir = await getProjectDir(projectId, true);
    const fileHandle = await dir.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(data);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function deleteProjectFromOpfs(projectId: string): Promise<void> {
  if (!isOpfsSupported()) return;
  try {
    const root = await navigator.storage.getDirectory();
    const base = await root.getDirectoryHandle('dataverity_projects', { create: false });
    await base.removeEntry(projectId, { recursive: true });
  } catch {
    // Ignore if directory does not exist or OPFS is restricted
  }
}
