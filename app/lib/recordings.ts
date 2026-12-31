import { requestToPromise, transactionToPromise } from "./indexedDb";
import type { AudioNoteMeta } from "./types";

const AUDIO_NOTES_DB_NAME = "openfurqan_audio_notes";
const AUDIO_NOTES_STORE_NAME = "recitation_notes";
const AUDIO_NOTE_DB_VERSION = 1;
// The last recording, stored beside the saved ones until it is saved or discarded.
export const UNSAVED_RECORDING_ID = "unsaved-recording";

export type PersistedAudioNote = AudioNoteMeta & {
  blob: Blob;
};

function openAudioNotesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(AUDIO_NOTES_DB_NAME, AUDIO_NOTE_DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(AUDIO_NOTES_STORE_NAME)) {
        database.createObjectStore(AUDIO_NOTES_STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open the audio notes database."));
  });
}

export async function listPersistedAudioNotes(): Promise<PersistedAudioNote[]> {
  const database = await openAudioNotesDb();

  try {
    const transaction = database.transaction(AUDIO_NOTES_STORE_NAME, "readonly");
    const records = await requestToPromise(
      transaction.objectStore(AUDIO_NOTES_STORE_NAME).getAll() as IDBRequest<PersistedAudioNote[]>
    );
    await transactionToPromise(transaction);
    return [...records].sort((left, right) => right.updatedAt - left.updatedAt);
  } finally {
    database.close();
  }
}

export async function changePersistedAudioNotes(change: (store: IDBObjectStore) => void): Promise<void> {
  const database = await openAudioNotesDb();

  try {
    const transaction = database.transaction(AUDIO_NOTES_STORE_NAME, "readwrite");
    change(transaction.objectStore(AUDIO_NOTES_STORE_NAME));
    await transactionToPromise(transaction);
  } finally {
    database.close();
  }
}

export function deletePersistedAudioNote(id: string): Promise<void> {
  return changePersistedAudioNotes((store) => store.delete(id));
}
