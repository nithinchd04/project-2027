// Singleton for passing the active document reference to the Editor without relying solely on URL serialization
class DocumentStore {
  currentFile: any = null;
}

export const documentStore = new DocumentStore();
