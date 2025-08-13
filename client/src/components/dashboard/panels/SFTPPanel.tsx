import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

interface SFTPFile {
  name: string;
  size: number;
  modified: string;
  type: 'file' | 'directory';
  permissions: string;
}

export default function SFTPPanel() {
  const [path, setPath] = useState('/');
  const [files, setFiles] = useState<SFTPFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [connected, setConnected] = useState(false);

  const handleConnect = async () => {
    // TODO: Implement SFTP connection
    setConnected(true);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    setUploading(true);
    // TODO: Implement actual SFTP file upload
    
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

  const handleNavigate = (newPath: string) => {
    setPath(newPath);
    // TODO: Load files from new path
  };

  return (
    <Card className="bg-black/50 border-white/10 text-white p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">SFTP</h2>
        {!connected && (
          <Button variant="outline" onClick={handleConnect}>
            Connect
          </Button>
        )}
      </div>

      {connected && (
        <>
          <div className="flex gap-4 mb-6">
            <Input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              className="bg-black/30"
            />
            <Button variant="outline" onClick={() => handleNavigate(path)}>
              Go
            </Button>
            <Button
              variant="outline"
              onClick={() => document.getElementById('sftp-file-upload')?.click()}
            >
              Upload
            </Button>
            <input
              type="file"
              id="sftp-file-upload"
              multiple
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>

          {uploading && (
            <div className="mb-4">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-sm text-gray-400 mt-2">
                Uploading... {uploadProgress}%
              </p>
            </div>
          )}

          <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 font-mono text-sm">
            <div className="contents text-gray-400">
              <span>Type</span>
              <span>Name</span>
              <span>Size</span>
              <span>Permissions</span>
            </div>
            
            {files.length === 0 ? (
              <div className="col-span-4 text-center py-8 text-gray-500">
                Directory empty
              </div>
            ) : (
              files.map((file, i) => (
                <div key={i} className="contents">
                  <span>{file.type}</span>
                  <span
                    className={file.type === 'directory' ? 'cursor-pointer hover:underline' : ''}
                    onClick={() => file.type === 'directory' && handleNavigate(`${path}/${file.name}`)}
                  >
                    {file.name}
                  </span>
                  <span>{file.size}</span>
                  <span>{file.permissions}</span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </Card>
  );
}
