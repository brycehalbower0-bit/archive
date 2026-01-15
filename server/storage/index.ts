import { FileStorage } from "./file-storage";

export const storage = new FileStorage();

// Re-export types and interface for convenience
export type { IStorage } from "./interface";
export type { StorageData } from "./types";
export { FileStorage } from "./file-storage";
