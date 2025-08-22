import {
  users,
  folders,
  files,
  attachments,
  type User,
  type UpsertUser,
  type Folder,
  type InsertFolder,
  type File,
  type InsertFile,
  type UpdateFile,
  type Attachment,
  type InsertAttachment,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";
import { createHash } from "crypto";

// Interface for storage operations
export interface IStorage {
  // User operations (IMPORTANT - mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Folder operations
  getFoldersByOwnerHash(ownerHash: string): Promise<Folder[]>;
  createFolder(ownerHash: string, folder: InsertFolder): Promise<Folder>;
  updateFolderTTL(id: string, ownerHash: string, ttlDays: number): Promise<Folder | undefined>;
  updateFolderActivity(id: string): Promise<void>;
  softDeleteFolder(id: string, ownerHash: string): Promise<void>;
  restoreFolder(id: string, ownerHash: string): Promise<void>;
  
  // File operations
  getFilesByFolderId(folderId: string, ownerHash: string): Promise<File[]>;
  getFileById(id: string, ownerHash: string): Promise<File | undefined>;
  createFile(ownerHash: string, file: InsertFile): Promise<File>;
  updateFile(id: string, ownerHash: string, updates: UpdateFile): Promise<File | undefined>;
  deleteFile(id: string, ownerHash: string): Promise<void>;
  
  // Attachment operations
  createAttachment(ownerHash: string, attachment: InsertAttachment): Promise<Attachment>;
  getAttachmentsByFileId(fileId: string, ownerHash: string): Promise<Attachment[]>;
}

export class DatabaseStorage implements IStorage {
  // Helper method to hash user ID
  private hashUserId(userId: string): string {
    return createHash('sha256').update(userId).digest('hex');
  }

  // User operations (IMPORTANT - mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Folder operations
  async getFoldersByOwnerHash(ownerHash: string): Promise<Folder[]> {
    return await db
      .select()
      .from(folders)
      .where(and(eq(folders.ownerHash, ownerHash), eq(folders.isSoftDeleted, false)))
      .orderBy(desc(folders.lastActivity));
  }

  async createFolder(ownerHash: string, folder: InsertFolder): Promise<Folder> {
    const [newFolder] = await db
      .insert(folders)
      .values({
        ...folder,
        ownerHash,
      })
      .returning();
    return newFolder;
  }

  async updateFolderTTL(id: string, ownerHash: string, ttlDays: number): Promise<Folder | undefined> {
    const [folder] = await db
      .update(folders)
      .set({ ttlDays, updatedAt: new Date() })
      .where(and(eq(folders.id, id), eq(folders.ownerHash, ownerHash)))
      .returning();
    return folder;
  }

  async updateFolderActivity(id: string): Promise<void> {
    await db
      .update(folders)
      .set({ lastActivity: new Date() })
      .where(eq(folders.id, id));
  }

  async softDeleteFolder(id: string, ownerHash: string): Promise<void> {
    await db
      .update(folders)
      .set({ isSoftDeleted: true, softDeletedAt: new Date() })
      .where(and(eq(folders.id, id), eq(folders.ownerHash, ownerHash)));
  }

  async restoreFolder(id: string, ownerHash: string): Promise<void> {
    await db
      .update(folders)
      .set({ isSoftDeleted: false, softDeletedAt: null })
      .where(and(eq(folders.id, id), eq(folders.ownerHash, ownerHash)));
  }

  // File operations
  async getFilesByFolderId(folderId: string, ownerHash: string): Promise<File[]> {
    return await db
      .select()
      .from(files)
      .where(and(eq(files.folderId, folderId), eq(files.ownerHash, ownerHash)))
      .orderBy(desc(files.updatedAt));
  }

  async getFileById(id: string, ownerHash: string): Promise<File | undefined> {
    const [file] = await db
      .select()
      .from(files)
      .where(and(eq(files.id, id), eq(files.ownerHash, ownerHash)));
    return file;
  }

  async createFile(ownerHash: string, file: InsertFile): Promise<File> {
    const [newFile] = await db
      .insert(files)
      .values({
        ...file,
        ownerHash,
      })
      .returning();

    // Update folder activity
    await this.updateFolderActivity(file.folderId);
    
    return newFile;
  }

  async updateFile(id: string, ownerHash: string, updates: UpdateFile): Promise<File | undefined> {
    const [file] = await db
      .update(files)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(files.id, id), eq(files.ownerHash, ownerHash)))
      .returning();

    if (file) {
      // Update folder activity
      await this.updateFolderActivity(file.folderId);
    }

    return file;
  }

  async deleteFile(id: string, ownerHash: string): Promise<void> {
    const [file] = await db
      .delete(files)
      .where(and(eq(files.id, id), eq(files.ownerHash, ownerHash)))
      .returning();

    if (file) {
      // Update folder activity
      await this.updateFolderActivity(file.folderId);
    }
  }

  // Attachment operations
  async createAttachment(ownerHash: string, attachment: InsertAttachment): Promise<Attachment> {
    const [newAttachment] = await db
      .insert(attachments)
      .values({
        ...attachment,
        ownerHash,
      })
      .returning();
    return newAttachment;
  }

  async getAttachmentsByFileId(fileId: string, ownerHash: string): Promise<Attachment[]> {
    return await db
      .select()
      .from(attachments)
      .where(and(eq(attachments.fileId, fileId), eq(attachments.ownerHash, ownerHash)));
  }
}

export const storage = new DatabaseStorage();
