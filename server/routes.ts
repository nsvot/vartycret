import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertFolderSchema, insertFileSchema, updateFileSchema } from "@shared/schema";
import { createHash } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Helper function to hash user ID
  const hashUserId = (userId: string): string => {
    return createHash('sha256').update(userId).digest('hex');
  };

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Folder routes
  app.get("/api/folders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const folders = await storage.getFoldersByOwnerHash(ownerHash);
      res.json(folders);
    } catch (error) {
      console.error("Error fetching folders:", error);
      res.status(500).json({ message: "Failed to fetch folders" });
    }
  });

  app.post("/api/folders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      
      const validatedData = insertFolderSchema.parse(req.body);
      const folder = await storage.createFolder(ownerHash, validatedData);
      
      res.status(201).json(folder);
    } catch (error) {
      console.error("Error creating folder:", error);
      res.status(500).json({ message: "Failed to create folder" });
    }
  });

  app.patch("/api/folders/:id/ttl", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;
      const { ttlDays } = req.body;

      if (typeof ttlDays !== 'number' || ttlDays < -1) {
        return res.status(400).json({ message: "Invalid ttlDays value" });
      }

      const folder = await storage.updateFolderTTL(id, ownerHash, ttlDays);
      if (!folder) {
        return res.status(404).json({ message: "Folder not found" });
      }

      res.json(folder);
    } catch (error) {
      console.error("Error updating folder TTL:", error);
      res.status(500).json({ message: "Failed to update folder TTL" });
    }
  });

  app.post("/api/folders/:id/trash", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;

      await storage.softDeleteFolder(id, ownerHash);
      res.json({ message: "Folder moved to trash" });
    } catch (error) {
      console.error("Error trashing folder:", error);
      res.status(500).json({ message: "Failed to move folder to trash" });
    }
  });

  app.post("/api/folders/:id/restore", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;

      await storage.restoreFolder(id, ownerHash);
      res.json({ message: "Folder restored" });
    } catch (error) {
      console.error("Error restoring folder:", error);
      res.status(500).json({ message: "Failed to restore folder" });
    }
  });

  // File routes
  app.get("/api/files", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { folderId } = req.query;

      if (!folderId) {
        return res.status(400).json({ message: "folderId is required" });
      }

      const files = await storage.getFilesByFolderId(folderId as string, ownerHash);
      res.json(files);
    } catch (error) {
      console.error("Error fetching files:", error);
      res.status(500).json({ message: "Failed to fetch files" });
    }
  });

  app.get("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;

      const file = await storage.getFileById(id, ownerHash);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      res.json(file);
    } catch (error) {
      console.error("Error fetching file:", error);
      res.status(500).json({ message: "Failed to fetch file" });
    }
  });

  app.post("/api/files", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      
      const validatedData = insertFileSchema.parse(req.body);
      const file = await storage.createFile(ownerHash, validatedData);
      
      res.status(201).json(file);
    } catch (error) {
      console.error("Error creating file:", error);
      res.status(500).json({ message: "Failed to create file" });
    }
  });

  app.patch("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;
      
      const validatedData = updateFileSchema.parse(req.body);
      const file = await storage.updateFile(id, ownerHash, validatedData);
      
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      res.json(file);
    } catch (error) {
      console.error("Error updating file:", error);
      res.status(500).json({ message: "Failed to update file" });
    }
  });

  app.delete("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      const { id } = req.params;

      await storage.deleteFile(id, ownerHash);
      res.json({ message: "File deleted" });
    } catch (error) {
      console.error("Error deleting file:", error);
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  // Attachment routes
  app.post("/api/attachments", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ownerHash = hashUserId(userId);
      
      // This endpoint would handle file uploads and encryption
      // For now, return a placeholder
      res.status(501).json({ message: "Attachment upload not yet implemented" });
    } catch (error) {
      console.error("Error uploading attachment:", error);
      res.status(500).json({ message: "Failed to upload attachment" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
