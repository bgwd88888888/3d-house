const store = "songs";
interface StoredSong { name: string; data: Blob }

function accessLibrary(files?: StoredSong[]) {
  return new Promise<StoredSong[]>((resolve, reject) => {
    const request = indexedDB.open("voltkart.music", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction(store, files ? "readwrite" : "readonly");
        const library = transaction.objectStore(store);
        const entry = files ? library.put(files, "playlist") : library.get("playlist");
        transaction.oncomplete = () => resolve(files ?? entry.result ?? []);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export async function loadMusicFiles() {
  const files = await accessLibrary();
  return files.map(({ name, data }) => new File([data], name, { type: data.type }));
}

export function storeMusicFiles(files: File[]) {
  return accessLibrary(files.map(file => ({ name: file.name, data: file })));
}
