// This file has been refactored - storage is now organized in server/storage/ directory
// Re-export everything from the new structure for backward compatibility
export { storage, FileStorage, type IStorage, type StorageData } from "./storage/index";
