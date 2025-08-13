import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface StorageFile {
  name: string;
  size: number;
  modified: string;
  type: string;
}

export default function StoragePanel() {
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    setUploading(true);
    // TODO: Implement actual file upload to Hetzner Storage Box
    // This will use their S3-compatible API or WebDAV interface
    
    // Simulate upload progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setUploading(false);
        setUploadProgress(0);
      }
    }, 500);
  };

  return (
    <Card className="bg-black/50 border-white/10 text-white p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Storage Box</h2>
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            Upload Files
          </Button>
          <input
            type="file"
            id="file-upload"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      </div>

      {uploading && (
        <div className="mb-4">
          <Progress value={uploadProgress} className="h-2" />
          <p className="text-sm text-gray-400 mt-2">Uploading... {uploadProgress}%</p>
        </div>
      )}

      <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 font-mono text-sm">
        <div className="contents text-gray-400">
          <span>Type</span>
          <span>Name</span>
          <span>Size</span>
          <span>Modified</span>
        </div>
        
        {files.length === 0 ? (
          <div className="col-span-4 text-center py-8 text-gray-500">
            No files uploaded yet
          </div>
        ) : (
          files.map((file, i) => (
            <div key={i} className="contents">
              <span>{file.type}</span>
              <span>{file.name}</span>
              <span>{file.size}</span>
              <span>{file.modified}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
