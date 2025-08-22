import { DocumentCard } from "@/components/document-card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Button } from "@/components/ui/button";
import { FileText, Plus } from "lucide-react";
import type { File } from "@shared/schema";

interface DocumentGridProps {
  files: (File & { 
    decryptedTitle?: string;
    decryptedPreview?: string;
    isRecentlyEdited?: boolean;
  })[];
  isLoading: boolean;
  searchQuery: string;
  selectedFolder: any;
  onOpenDocument: (file: File) => void;
  onDeleteDocument: (file: File) => void;
  onCreateDocument: () => void;
}

export function DocumentGrid({
  files,
  isLoading,
  searchQuery,
  selectedFolder,
  onOpenDocument,
  onDeleteDocument,
  onCreateDocument,
}: DocumentGridProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" className="text-primary-500" />
      </div>
    );
  }

  if (files.length > 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="document-grid">
        {files.map((file) => (
          <DocumentCard
            key={file.id}
            file={file}
            onClick={onOpenDocument}
            onDelete={onDeleteDocument}
          />
        ))}
      </div>
    );
  }

  // Empty state - different messages based on context
  if (selectedFolder) {
    return (
      <div className="text-center py-16" data-testid="empty-state-documents">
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
            onClick={onCreateDocument}
            className="bg-primary-500 hover:bg-primary-600 text-white"
            data-testid="button-create-first-document"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create New Document
          </Button>
        )}
      </div>
    );
  }

  // No folder selected state
  return (
    <div className="text-center py-16" data-testid="empty-state-no-folder">
      <FileText className="text-dark-600 text-6xl mb-4 mx-auto w-16 h-16" />
      <h3 className="text-xl font-medium text-dark-300 mb-2">Select a folder</h3>
      <p className="text-dark-400 mb-6">Choose a folder from the sidebar to view documents</p>
    </div>
  );
}
