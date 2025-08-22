import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreVertical, FileText, Lock } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { File } from "@shared/schema";

interface DocumentCardProps {
  file: File & { 
    decryptedTitle?: string;
    decryptedPreview?: string;
    isRecentlyEdited?: boolean;
  };
  onClick: (file: File) => void;
  onDelete: (file: File) => void;
}

export function DocumentCard({ file, onClick, onDelete }: DocumentCardProps) {
  const handleCardClick = () => {
    onClick(file);
  };

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(file);
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffInHours = (now.getTime() - d.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else if (diffInHours < 168) {
      return `${Math.floor(diffInHours / 24)} days ago`;
    } else {
      return `${Math.floor(diffInHours / 168)} weeks ago`;
    }
  };

  return (
    <Card 
      className="group relative bg-surface hover:bg-dark-800 border-border hover:border-primary-500 hover:border-opacity-50 rounded-xl p-4 cursor-pointer transition-all duration-200"
      onClick={handleCardClick}
      data-testid={`card-document-${file.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          <FileText className="w-4 h-4 text-primary-400" />
          {file.isRecentlyEdited && (
            <span className="text-xs text-green-400 bg-green-500 bg-opacity-10 px-2 py-1 rounded-full">
              Recently edited
            </span>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={handleMenuClick}>
            <Button
              variant="ghost"
              size="sm"
              className="opacity-0 group-hover:opacity-100 text-dark-400 hover:text-dark-50 transition-all h-6 w-6 p-0"
              data-testid={`button-menu-${file.id}`}
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-dark-800 border-border" align="end">
            <DropdownMenuItem 
              onClick={handleDeleteClick}
              className="text-red-400 hover:bg-red-500 hover:bg-opacity-10 focus:bg-red-500 focus:bg-opacity-10"
              data-testid={`button-delete-${file.id}`}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <h3 className="font-medium text-dark-50 mb-2 line-clamp-2" data-testid={`text-title-${file.id}`}>
        {file.decryptedTitle || 'Untitled Document'}
      </h3>
      <p className="text-sm text-dark-400 mb-4 line-clamp-3" data-testid={`text-preview-${file.id}`}>
        {file.decryptedPreview || 'No preview available'}
      </p>
      
      <div className="flex items-center justify-between text-xs text-dark-500">
        <span data-testid={`text-date-${file.id}`}>
          {formatDate(file.updatedAt)}
        </span>
        <div className="flex items-center space-x-3">
          <span data-testid={`text-wordcount-${file.id}`}>
            {file.wordCount || 0} words
          </span>
          <Lock className="w-3 h-3 text-green-500" title="Encrypted" />
        </div>
      </div>
    </Card>
  );
}
