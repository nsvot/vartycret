import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, Share, Shield, Save } from "lucide-react";
import { RichTextEditor } from "./ui/rich-text-editor";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { encryptContent, decryptContent } from "@/lib/crypto";
import type { File } from "@shared/schema";

interface DocumentEditorProps {
  open: boolean;
  file: File & { decryptedTitle?: string; decryptedContent?: string } | null;
  onClose: () => void;
  folderId: string;
  isNewDocument?: boolean;
}

interface SaveStatus {
  status: 'idle' | 'saving' | 'saved' | 'error';
  lastSaved?: Date;
}

export function DocumentEditor({ open, file, onClose, folderId, isNewDocument = false }: DocumentEditorProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ status: 'idle' });
  const [wordCount, setWordCount] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Initialize content when file changes
  useEffect(() => {
    if (file) {
      setTitle(file.decryptedTitle || "Untitled Document");
      setContent(file.decryptedContent || "");
    } else if (isNewDocument) {
      setTitle("Untitled Document");
      setContent("");
    }
  }, [file, isNewDocument]);

  // Update word count when content changes
  useEffect(() => {
    const plainText = content.replace(/<[^>]*>/g, '').trim();
    const words = plainText ? plainText.split(/\s+/).length : 0;
    setWordCount(words);
  }, [content]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; wordCount: number }) => {
      try {
        // Encrypt content
        const titleEncrypted = encryptContent(data.title);
        const contentEncrypted = encryptContent(data.content);

        const payload = {
          titleCiphertext: titleEncrypted.ciphertext,
          contentCiphertext: contentEncrypted.ciphertext,
          iv: contentEncrypted.iv,
          cekEncrypted: contentEncrypted.cekEncrypted,
          wordCount: data.wordCount,
          version: (file?.version || 0) + 1,
        };

        if (isNewDocument || !file) {
          // Create new document
          return await apiRequest("POST", "/api/files", {
            folderId,
            ...payload,
          });
        } else {
          // Update existing document
          return await apiRequest("PATCH", `/api/files/${file.id}`, payload);
        }
      } catch (error) {
        console.error("Save error:", error);
        throw error;
      }
    },
    onMutate: () => {
      setSaveStatus({ status: 'saving' });
    },
    onSuccess: () => {
      setSaveStatus({ status: 'saved', lastSaved: new Date() });
      // Invalidate queries to refresh folder/file lists
      queryClient.invalidateQueries({ queryKey: ['/api/files'] });
      queryClient.invalidateQueries({ queryKey: ['/api/folders'] });
    },
    onError: (error) => {
      setSaveStatus({ status: 'error' });
      toast({
        title: "Save Error",
        description: "Failed to save document. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Debounced auto-save
  const debouncedSave = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          if (title.trim() && content.trim()) {
            saveMutation.mutate({ title: title.trim(), content: content.trim(), wordCount });
          }
        }, 2000); // 2 second debounce
      };
    })(),
    [title, content, wordCount, saveMutation]
  );

  // Auto-save when content changes
  useEffect(() => {
    if ((title.trim() || content.trim()) && saveStatus.status !== 'saving') {
      debouncedSave();
    }
  }, [title, content, debouncedSave, saveStatus.status]);

  const handleSaveAndClose = () => {
    if (title.trim() || content.trim()) {
      saveMutation.mutate(
        { title: title.trim() || "Untitled Document", content: content.trim(), wordCount },
        {
          onSuccess: () => {
            onClose();
          }
        }
      );
    } else {
      onClose();
    }
  };

  const handleExport = () => {
    try {
      const plainTextContent = content.replace(/<[^>]*>/g, '');
      const exportData = {
        title: title,
        content: plainTextContent,
        wordCount: wordCount,
        exportedAt: new Date().toISOString(),
      };
      
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: "Document exported as JSON file.",
      });
    } catch (error) {
      toast({
        title: "Export Error",
        description: "Failed to export document.",
        variant: "destructive",
      });
    }
  };

  const getSaveStatusText = () => {
    switch (saveStatus.status) {
      case 'saving':
        return 'Auto-saving...';
      case 'saved':
        return saveStatus.lastSaved 
          ? `Saved ${saveStatus.lastSaved.toLocaleTimeString()}`
          : 'Saved';
      case 'error':
        return 'Save failed';
      default:
        return 'Unsaved changes';
    }
  };

  const getSaveStatusColor = () => {
    switch (saveStatus.status) {
      case 'saving':
        return 'text-yellow-400';
      case 'saved':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-dark-400';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="fixed inset-4 max-w-none h-auto bg-dark-950 border-border rounded-xl shadow-2xl flex flex-col p-0"
        data-testid="modal-document-editor"
      >
        {/* Editor Header */}
        <header className="flex items-center justify-between p-4 border-b border-border bg-surface flex-shrink-0">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-dark-400 hover:text-dark-50 transition-colors h-8 w-8 p-0"
              data-testid="button-close-editor"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-transparent text-lg font-semibold text-dark-50 border-none outline-none focus:bg-dark-900 px-2 py-1 rounded h-auto"
                placeholder="Untitled Document"
                data-testid="input-document-title"
              />
              <div className="flex items-center space-x-4 text-sm text-dark-400 mt-1">
                <span data-testid="text-word-count">{wordCount} words</span>
                <span className={getSaveStatusColor()} data-testid="text-save-status">
                  {getSaveStatusText()}
                </span>
                {saveStatus.status === 'saving' && (
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                )}
                {saveStatus.status === 'saved' && (
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                )}
                {saveStatus.status === 'error' && (
                  <div className="w-2 h-2 bg-red-500 rounded-full" />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Encryption Status */}
            <Badge variant="outline" className="bg-green-500 bg-opacity-10 text-green-400 border-green-500 border-opacity-30">
              <Shield className="w-3 h-3 mr-1" />
              Encrypted
            </Badge>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExport}
              className="text-dark-400 hover:text-dark-50 transition-colors h-8 w-8 p-0"
              data-testid="button-export"
            >
              <Download className="w-4 h-4" />
            </Button>
            
            <Button
              onClick={handleSaveAndClose}
              className="bg-primary-500 hover:bg-primary-600 text-white"
              disabled={saveMutation.isPending}
              data-testid="button-save-close"
            >
              {saveMutation.isPending ? <Save className="w-4 h-4 mr-2" /> : null}
              Done
            </Button>
          </div>
        </header>

        {/* Rich Text Editor */}
        <div className="flex-1 overflow-hidden">
          <RichTextEditor
            content={content}
            onChange={setContent}
            placeholder="Start writing your encrypted document..."
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
