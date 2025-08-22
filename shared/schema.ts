import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const folders = pgTable("folders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerHash: varchar("owner_hash").notNull(),
  nameCiphertext: text("name_ciphertext").notNull(),
  ttlDays: integer("ttl_days").notNull().default(30),
  lastActivity: timestamp("last_activity").defaultNow(),
  isSoftDeleted: boolean("is_soft_deleted").default(false),
  softDeletedAt: timestamp("soft_deleted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const files = pgTable("files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerHash: varchar("owner_hash").notNull(),
  folderId: varchar("folder_id").notNull(),
  titleCiphertext: text("title_ciphertext").notNull(),
  contentCiphertext: text("content_ciphertext").notNull(),
  iv: varchar("iv").notNull(),
  cekEncrypted: text("cek_encrypted").notNull(),
  attachments: jsonb("attachments").default([]),
  version: integer("version").default(1),
  wordCount: integer("word_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const attachments = pgTable("attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerHash: varchar("owner_hash").notNull(),
  fileId: varchar("file_id"),
  fileName: varchar("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: varchar("mime_type").notNull(),
  encryptedData: text("encrypted_data").notNull(),
  iv: varchar("iv").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  folders: many(folders),
  files: many(files),
}));

export const foldersRelations = relations(folders, ({ many }) => ({
  files: many(files),
}));

export const filesRelations = relations(files, ({ one, many }) => ({
  folder: one(folders, {
    fields: [files.folderId],
    references: [folders.id],
  }),
  attachments: many(attachments),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  file: one(files, {
    fields: [attachments.fileId],
    references: [files.id],
  }),
}));

// Insert schemas
export const insertFolderSchema = createInsertSchema(folders).pick({
  nameCiphertext: true,
  ttlDays: true,
});

export const insertFileSchema = createInsertSchema(files).pick({
  folderId: true,
  titleCiphertext: true,
  contentCiphertext: true,
  iv: true,
  cekEncrypted: true,
});

export const updateFileSchema = createInsertSchema(files).pick({
  titleCiphertext: true,
  contentCiphertext: true,
  iv: true,
  cekEncrypted: true,
  version: true,
  wordCount: true,
});

export const insertAttachmentSchema = createInsertSchema(attachments).pick({
  fileId: true,
  fileName: true,
  fileSize: true,
  mimeType: true,
  encryptedData: true,
  iv: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Folder = typeof folders.$inferSelect;
export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type File = typeof files.$inferSelect;
export type InsertFile = z.infer<typeof insertFileSchema>;
export type UpdateFile = z.infer<typeof updateFileSchema>;
export type Attachment = typeof attachments.$inferSelect;
export type InsertAttachment = z.infer<typeof insertAttachmentSchema>;
