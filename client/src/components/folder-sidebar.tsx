import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Folder, 
  FolderOpen, 
  Plus, 
  Settings, 
  Shield, 
  Download, 
  LogOut, 
  Trash2,
  MoreVertical,
  Clock
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { User, Folder as FolderType } from "@shared/schema";

interface FolderSidebarProps {
  user: User | null;
  folders: (FolderType & { decryptedName?: string; fileCount?: number })[];
  selectedFolder: FolderType | null;
  onFolderSelect: (folder: FolderType) => void;
  onCreateFolder: () => void;
  onSignOut: () => void;
  onExportBackup: () => void;
  onConfigureTTL: (folder: FolderType) => void;
  onDeleteFolder: (folder: FolderType) => void;
}

export function FolderSidebar({
  user,
  folders,
  selectedFolder,
  onFolderSelect,
  onCreateFolder,
  onSignOut,
  onExportBackup,
  onConfigureTTL,
  onDeleteFolder,
}: FolderSidebarProps) {
  const [showTrash, setShowTrash] = useState(false);

  const activeFolders = folders.filter(f => !f.isSoftDeleted);
  const trashedFolders = folders.filter(f => f.isSoftDeleted);

  const formatTTL = (ttlDays: number) => {
    if (ttlDays === -1) return 'Never';
    if (ttlDays === 1) return '1 day';
    if (ttlDays < 30) return `${ttlDays} days`;
    if (ttlDays === 30) return '1 month';
    if (ttlDays < 365) return `${Math.floor(ttlDays / 30)} months`;
    return `${Math.floor(ttlDays / 365)} year${ttlDays >= 730 ? 's' : ''}`;
  };

  return (
    <aside className="w-80 bg-surface border-r border-border flex flex-col" data-testid="sidebar-folders">
      {/* User Profile Section */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary-500 text-white">
              {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="font-medium text-dark-50" data-testid="text-username">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}`
                : user?.email || 'User'
              }
            </h2>
            <p className="text-sm text-dark-400">Encrypted Storage</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-dark-400 hover:text-dark-50 transition-colors h-8 w-8 p-0"
            data-testid="button-user-settings"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Security Status */}
        <div className="mt-4 p-3 bg-dark-900 rounded-lg border border-border">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-green-500" />
            <span className="text-sm text-dark-200">End-to-End Encrypted</span>
          </div>
          <p className="text-xs text-dark-400 mt-1">
            Your documents are encrypted locally before upload
          </p>
        </div>
      </div>

      {/* Folders Section */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-dark-200">Folders</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCreateFolder}
              className="text-primary-500 hover:text-primary-400 transition-colors h-6 w-6 p-0"
              data-testid="button-create-folder"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="space-y-2">
            {activeFolders.map((folder) => {
              const isSelected = selectedFolder?.id === folder.id;
              const Icon = isSelected ? FolderOpen : Folder;
              
              return (
                <div key={folder.id} className="group relative">
                  <div
                    className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-500 bg-opacity-10 border border-primary-500 border-opacity-30'
                        : 'hover:bg-dark-900'
                    }`}
                    onClick={() => onFolderSelect(folder)}
                    data-testid={`folder-item-${folder.id}`}
                  >
                    <Icon className={`w-4 h-4 mr-3 ${isSelected ? 'text-primary-500' : 'text-dark-400'}`} />
                    <div className="flex-1">
                      <h4 className={`font-medium ${isSelected ? 'text-dark-50' : 'text-dark-200'}`}>
                        {folder.decryptedName || 'Untitled Folder'}
                      </h4>
                      <div className="flex items-center space-x-2 text-xs text-dark-400">
                        <span>{folder.fileCount || 0} documents</span>
                        <span>•</span>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>TTL: {formatTTL(folder.ttlDays)}</span>
                        </div>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 text-dark-400 hover:text-dark-50 transition-all h-6 w-6 p-0"
                          onClick={(e) => e.stopPropagation()}
                          data-testid={`button-folder-menu-${folder.id}`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-dark-800 border-border" align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onConfigureTTL(folder);
                          }}
                          className="text-dark-200 hover:bg-dark-700"
                          data-testid={`button-configure-ttl-${folder.id}`}
                        >
                          <Clock className="w-4 h-4 mr-2" />
                          Configure TTL
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFolder(folder);
                          }}
                          className="text-red-400 hover:bg-red-500 hover:bg-opacity-10"
                          data-testid={`button-delete-folder-${folder.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Move to Trash
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              );
            })}

            {activeFolders.length === 0 && (
              <div className="text-center py-8">
                <Folder className="w-12 h-12 text-dark-600 mx-auto mb-2" />
                <p className="text-dark-400 text-sm">No folders yet</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCreateFolder}
                  className="text-primary-500 hover:text-primary-400 mt-2"
                  data-testid="button-create-first-folder"
                >
                  Create your first folder
                </Button>
              </div>
            )}
          </div>

          {/* Trash Section */}
          {trashedFolders.length > 0 && (
            <div className="mt-8">
              <h3 className="font-medium text-dark-400 mb-4">Recently Deleted</h3>
              <div
                className="flex items-center p-3 rounded-lg hover:bg-dark-900 cursor-pointer transition-colors"
                onClick={() => setShowTrash(!showTrash)}
                data-testid="button-toggle-trash"
              >
                <Trash2 className="w-4 h-4 text-red-400 mr-3" />
                <div className="flex-1">
                  <h4 className="font-medium text-dark-300">Trash</h4>
                  <p className="text-xs text-dark-500">
                    {trashedFolders.length} folder{trashedFolders.length !== 1 ? 's' : ''} • Auto-delete in 7 days
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-border space-y-3">
        <Button
          variant="outline"
          className="w-full justify-center space-x-2 bg-dark-900 hover:bg-dark-800 border-border text-dark-200"
          onClick={onExportBackup}
          data-testid="button-export-backup"
        >
          <Download className="w-4 h-4" />
          <span>Export Backup</span>
        </Button>
        
        <Button
          variant="outline"
          className="w-full justify-center space-x-2 text-red-400 border-red-500 border-opacity-30 hover:bg-red-500 hover:bg-opacity-10"
          onClick={onSignOut}
          data-testid="button-sign-out"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </Button>
      </div>
    </aside>
  );
}
