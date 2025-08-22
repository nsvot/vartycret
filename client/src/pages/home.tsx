import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { 
  initializeMasterKey, 
  isMasterKeyAvailable, 
  encryptFolderName, 
  decryptFolderName, 
  decryptContent,
  exportEncryptedBackup,
  clearStoredKey
} from "@/lib/crypto";
import { FolderSidebar } from "@/components/folder-sidebar";
import { DocumentCard } from "@/components/document-card";
import { CreateFolderModal } from "@/components/create-folder-modal";
import { DocumentEditor } from "@/components/document-editor";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Plus, Search, AlertTriangle } from "lucide-react";
import type { Folder, File } from "@shared/schema";

export default function Home() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showDocumentEditor, setShowDocumentEditor] = useState(false);
  const [editingFile, setEditingFile] = useState<File | null>(null);
  const [isNewDocument, setIsNewDocument] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPassphraseModal, setShowPassphraseModal] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [keyInitialized, setKeyInitialized] = useState(false);

  // Initialize encryption key on mount
  useEffect(() => {
    const initKey = async () => {
      try {
        const initialized = await initializeMasterKey();
        if (initialized) {
          setKeyInitialized(true);
        } else {
          // Show passphrase modal for first time users
          setShowPassphraseModal(true);
        }
      } catch (error) {
        console.error("Failed to initialize encryption key:", error);
        setShowPassphraseModal(true);
      }
    };

    if (!isAuthLoading && user) {
      initKey();
    }
  }, [isAuthLoading, user]);

  // Handle passphrase submission
  const handlePassphraseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase.trim()) return;

    try {
      await initializeMasterKey(passphrase);
      if (isMasterKeyAvailable()) {
        setKeyInitialized(true);
        setShowPassphraseModal(false);
        setPassphrase("");
        toast({
          title: "Encryption Initialized",
          description: "Your local encryption key has been set up.",
        });
      } else {
        throw new Error("Failed to initialize encryption key");
      }
    } catch (error) {
      toast({
        title: "Encryption Error",
        description: "Failed to initialize encryption. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Fetch folders
  const { data: folders = [], isLoading: isFoldersLoading } = useQuery<Folder[]>({
    queryKey: ['/api/folders'],
    enabled: keyInitialized && !!user,
    retry: false,
  });

  // Fetch files for selected folder
  const { data: files = [], isLoading: isFilesLoading } = useQuery<File[]>({
    queryKey: ['/api/files', selectedFolder?.id],
    enabled: keyInitialized && !!selectedFolder,
    retry: false,
  });

  // Process folders with decryption
  const processedFolders = folders.map((folder: Folder) => {
    try {
      const decryptedName = keyInitialized ? decryptFolderName(folder.nameCiphertext) : 'Encrypted Folder';
      return { ...folder, decryptedName };
    } catch (error) {
      return { ...folder, decryptedName: 'Decryption Failed' };
    }
  });

  // Process files with decryption
  const processedFiles = files.map((file: File) => {
    try {
      if (!keyInitialized) {
        return { ...file, decryptedTitle: 'Encrypted Document', decryptedPreview: 'Encrypted content' };
      }

      const decryptedTitle = decryptContent({
        ciphertext: file.titleCiphertext,
        iv: file.iv,
        cekEncrypted: file.cekEncrypted
      });

      const decryptedContent = decryptContent({
        ciphertext: file.contentCiphertext,
        iv: file.iv,
        cekEncrypted: file.cekEncrypted
      });

      // Generate preview from content
      const plainText = decryptedContent.replace(/<[^>]*>/g, '').trim();
      const decryptedPreview = plainText.length > 150 
        ? plainText.substring(0, 150) + '...'
        : plainText || 'No content';

      // Check if recently edited (within 24 hours)
      const isRecentlyEdited = file.updatedAt ? new Date().getTime() - new Date(file.updatedAt).getTime() < 24 * 60 * 60 * 1000 : false;

      return { 
        ...file, 
        decryptedTitle, 
        decryptedContent, 
        decryptedPreview,
        isRecentlyEdited
      };
    } catch (error) {
      return { 
        ...file, 
        decryptedTitle: 'Decryption Failed', 
        decryptedPreview: 'Failed to decrypt content'
      };
    }
  });

  // Filter files based on search query
  const filteredFiles = processedFiles.filter((file: any) => 
    file.decryptedTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    file.decryptedPreview?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Auto-select first folder
  useEffect(() => {
    if (processedFolders.length > 0 && !selectedFolder) {
      setSelectedFolder(processedFolders[0]);
    }
  }, [processedFolders, selectedFolder]);

  // Create folder mutation
  const createFolderMutation = useMutation({
    mutationFn: async (data: { name: string; ttlDays: number }) => {
      if (!keyInitialized) throw new Error("Encryption not initialized");
      
      const encryptedName = encryptFolderName(data.name);
      return await apiRequest("POST", "/api/folders", {
        nameCiphertext: encryptedName,
        ttlDays: data.ttlDays,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/folders'] });
      setShowCreateFolder(false);
      toast({
        title: "Folder Created",
        description: "Your new encrypted folder has been created.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create folder. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete file mutation
  const deleteFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      await apiRequest("DELETE", `/api/files/${fileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/files'] });
      toast({
        title: "Document Deleted",
        description: "The document has been deleted.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSignOut = () => {
    clearStoredKey();
    window.location.href = "/api/logout";
  };

  const handleExportBackup = async () => {
    try {
      if (!keyInitialized) {
        toast({
          title: "Error",
          description: "Encryption not initialized. Cannot export backup.",
          variant: "destructive",
        });
        return;
      }

      const backupData = {
        folders: folders,
        files: files,
        exportedAt: new Date().toISOString(),
        version: "1.0"
      };

      const encryptedBackup = exportEncryptedBackup(backupData);
      
      const blob = new Blob([encryptedBackup], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `vartycret-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      toast({
        title: "Backup Exported",
        description: "Your encrypted backup has been downloaded.",
      });
    } catch (error) {
      toast({
        title: "Export Error",
        description: "Failed to export backup. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCreateDocument = () => {
    if (!selectedFolder) {
      toast({
        title: "No Folder Selected",
        description: "Please select a folder to create a document.",
        variant: "destructive",
      });
      return;
    }
    
    setEditingFile(null);
    setIsNewDocument(true);
    setShowDocumentEditor(true);
  };

  const handleOpenDocument = (file: File) => {
    setEditingFile(file);
    setIsNewDocument(false);
    setShowDocumentEditor(true);
  };

  const handleDeleteDocument = (file: File) => {
    deleteFileMutation.mutate(file.id);
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <LoadingSpinner size="lg" className="text-primary-500" />
      </div>
    );
  }

  if (!keyInitialized) {
    return (
      <Dialog open={showPassphraseModal} onOpenChange={() => {}}>
        <DialogContent className="bg-surface border-border max-w-md" data-testid="modal-passphrase">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-dark-50">
              Initialize Encryption
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handlePassphraseSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Enter a passphrase to encrypt your documents
              </label>
              <Input
                type="password"
                placeholder="Enter a strong passphrase"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                className="bg-dark-900 border-border text-dark-50 placeholder-dark-400"
                required
                data-testid="input-passphrase"
              />
            </div>

            <Alert className="bg-orange-500 bg-opacity-10 border-orange-500 border-opacity-30">
              <AlertTriangle className="w-4 h-4 text-orange-400" />
              <AlertDescription className="text-orange-200">
                <strong>Warning:</strong> If you lose this passphrase, your documents cannot be recovered. 
                Please store it securely.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              className="w-full bg-primary-500 hover:bg-primary-600 text-white"
              disabled={!passphrase.trim()}
              data-testid="button-initialize"
            >
              Initialize Encryption
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-dark-950" data-testid="page-home">
      {/* Sidebar */}
      <FolderSidebar
        user={user as any}
        folders={processedFolders}
        selectedFolder={selectedFolder}
        onFolderSelect={setSelectedFolder}
        onCreateFolder={() => setShowCreateFolder(true)}
        onSignOut={handleSignOut}
        onExportBackup={handleExportBackup}
        onConfigureTTL={(folder) => {
          // TODO: Implement TTL configuration modal
          toast({
            title: "Feature Coming Soon",
            description: "TTL configuration will be available soon.",
          });
        }}
        onDeleteFolder={(folder) => {
          // TODO: Implement folder deletion
          toast({
            title: "Feature Coming Soon",
            description: "Folder deletion will be available soon.",
          });
        }}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-surface border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <h1 className="text-xl font-semibold text-dark-50" data-testid="text-folder-name">
                  {(selectedFolder as any)?.decryptedName || 'No Folder Selected'}
                </h1>
                <p className="text-sm text-dark-400">
                  {processedFiles.length} document{processedFiles.length !== 1 ? 's' : ''} • 
                  Last updated {processedFiles.length > 0 ? 'recently' : 'never'}
                </p>
              </div>
              
              {selectedFolder && (
                <div className="flex items-center space-x-2 bg-dark-900 px-3 py-1 rounded-full">
                  <span className="text-xs text-dark-300">
                    TTL: {selectedFolder.ttlDays === -1 ? 'Never' : `${selectedFolder.ttlDays} days`}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3">
              {/* Search */}
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-dark-900 border-border pl-10 pr-4 py-2 text-sm text-dark-50 placeholder-dark-400 w-64"
                  data-testid="input-search"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400 w-4 h-4" />
              </div>

              {/* New Document Button */}
              <Button
                onClick={handleCreateDocument}
                className="bg-primary-500 hover:bg-primary-600 text-white"
                disabled={!selectedFolder}
                data-testid="button-new-document"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Document
              </Button>
            </div>
          </div>
        </header>

        {/* Documents Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          {isFilesLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" className="text-primary-500" />
            </div>
          ) : filteredFiles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredFiles.map((file: any) => (
                <DocumentCard
                  key={file.id}
                  file={file}
                  onClick={handleOpenDocument}
                  onDelete={handleDeleteDocument}
                />
              ))}
            </div>
          ) : selectedFolder ? (
            <div className="text-center py-16">
              <FileText className="text-dark-600 text-6xl mb-4 mx-auto w-16 h-16" />
              <h3 className="text-xl font-medium text-dark-300 mb-2">
                {searchQuery ? 'No documents found' : 'No documents yet'}
              </h3>
              <p className="text-dark-400 mb-6">
                {searchQuery 
                  ? 'Try adjusting your search terms'
                  : 'Create your first encrypted document to get started'
                }
              </p>
              {!searchQuery && (
                <Button
                  onClick={handleCreateDocument}
                  className="bg-primary-500 hover:bg-primary-600 text-white"
                  data-testid="button-create-first-document"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Document
                </Button>
              )}
            </div>
          ) : (
            <div className="text-center py-16">
              <FileText className="text-dark-600 text-6xl mb-4 mx-auto w-16 h-16" />
              <h3 className="text-xl font-medium text-dark-300 mb-2">Select a folder</h3>
              <p className="text-dark-400 mb-6">Choose a folder from the sidebar to view documents</p>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      <CreateFolderModal
        open={showCreateFolder}
        onClose={() => setShowCreateFolder(false)}
        onSubmit={(data) => createFolderMutation.mutate(data)}
        isLoading={createFolderMutation.isPending}
      />

      <DocumentEditor
        open={showDocumentEditor}
        file={editingFile}
        onClose={() => {
          setShowDocumentEditor(false);
          setEditingFile(null);
          setIsNewDocument(false);
        }}
        folderId={selectedFolder?.id || ''}
        isNewDocument={isNewDocument}
      />
    </div>
  );
}
