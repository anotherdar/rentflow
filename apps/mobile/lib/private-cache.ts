import { Directory, File, Paths } from 'expo-file-system';

export async function clearPrivateCache(): Promise<void> {
  const cache = new Directory(Paths.cache);
  if (!cache.exists) return;
  for (const entry of cache.list()) {
    if (entry instanceof File && entry.name.startsWith('contract-')) {
      entry.delete();
    }
  }
  const manipulator = new Directory(Paths.cache, 'ImageManipulator');
  if (manipulator.exists) manipulator.delete();
}
