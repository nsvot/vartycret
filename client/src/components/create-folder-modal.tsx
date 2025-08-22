import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, X } from "lucide-react";

interface CreateFolderModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; ttlDays: number }) => void;
  isLoading?: boolean;
}

export function CreateFolderModal({ open, onClose, onSubmit, isLoading = false }: CreateFolderModalProps) {
  const [name, setName] = useState("");
  const [ttlDays, setTtlDays] = useState("30");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSubmit({
      name: name.trim(),
      ttlDays: parseInt(ttlDays)
    });
  };

  const handleClose = () => {
    setName("");
    setTtlDays("30");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-border max-w-md" data-testid="modal-create-folder">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold text-dark-50">
              Create New Folder
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="text-dark-400 hover:text-dark-50 h-6 w-6 p-0"
              data-testid="button-close-modal"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="folder-name" className="text-sm font-medium text-dark-200 mb-2 block">
              Folder Name
            </Label>
            <Input
              id="folder-name"
              type="text"
              placeholder="Enter folder name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-dark-900 border-border text-dark-50 placeholder-dark-400 focus:border-primary-500 focus:ring-primary-500"
              required
              data-testid="input-folder-name"
            />
          </div>

          <div>
            <Label htmlFor="folder-ttl" className="text-sm font-medium text-dark-200 mb-2 block">
              Auto-Delete After (Days)
            </Label>
            <Select value={ttlDays} onValueChange={setTtlDays}>
              <SelectTrigger className="bg-dark-900 border-border text-dark-50" data-testid="select-folder-ttl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-dark-900 border-border">
                <SelectItem value="7" className="text-dark-50">7 days</SelectItem>
                <SelectItem value="30" className="text-dark-50">30 days</SelectItem>
                <SelectItem value="90" className="text-dark-50">90 days</SelectItem>
                <SelectItem value="365" className="text-dark-50">1 year</SelectItem>
                <SelectItem value="-1" className="text-dark-50">Never</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-dark-400 mt-2">
              Folders will be automatically deleted if no files are created or edited within this time period.
            </p>
          </div>

          {/* Warning */}
          <Alert className="bg-orange-500 bg-opacity-10 border-orange-500 border-opacity-30">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <AlertDescription className="text-orange-200">
              <strong>Important Security Notice:</strong>
              <br />
              All documents are encrypted locally before upload. If you lose access to your encryption key or passphrase, 
              your data cannot be recovered.
            </AlertDescription>
          </Alert>

          <div className="flex space-x-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1 bg-dark-800 hover:bg-dark-700 border-border text-dark-200"
              onClick={handleClose}
              disabled={isLoading}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary-500 hover:bg-primary-600 text-white"
              disabled={isLoading || !name.trim()}
              data-testid="button-create"
            >
              {isLoading ? "Creating..." : "Create Folder"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
