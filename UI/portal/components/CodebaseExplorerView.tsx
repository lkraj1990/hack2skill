import { Check, Copy, FileCode2, FolderTree, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authorizedFetch } from '../services/apiClient';

interface WorkspaceFileNode {
  path: string;
  group: 'Service' | 'UI' | 'Mobile';
  language: string;
  content: string;
}

export function CodebaseExplorerView() {
  const [files, setFiles] = useState<WorkspaceFileNode[]>([]);
  const [activeGroup, setActiveGroup] = useState<'ALL' | 'Service' | 'UI' | 'Mobile'>('ALL');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    authorizedFetch('/api/workspace/files')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const list: WorkspaceFileNode[] = data.files ?? [];
        setFiles(list);
        if (list.length > 0) {
          setSelectedPath(list[0].path);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load workspace tree.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = files.filter((f) =>
    activeGroup === 'ALL' ? true : f.group === activeGroup
  );

  const selectedFile =
    filtered.find((f) => f.path === selectedPath) ?? filtered[0] ?? null;

  const handleCopy = async () => {
    if (!selectedFile) return;
    await navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Monorepo Architecture Explorer (Service / UI / Mobile)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Inspect generated .NET 10 Minimal API + EF Core Code-First Clean Architecture, React
            Bootstrap + Redux UI, and React Native Expo Mobile files.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(['ALL', 'Service', 'UI', 'Mobile'] as const).map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setActiveGroup(group)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeGroup === group
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {group === 'ALL'
                ? `All (${files.length})`
                : `${group} (${files.filter((f) => f.group === group).length})`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading Service, UI, and Mobile repository tree...</span>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-sm text-rose-800">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* File Tree */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden self-start">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FolderTree className="w-4 h-4" />
              <span>Workspace Files</span>
            </div>
            <div className="max-h-[580px] overflow-y-auto divide-y divide-slate-100">
              {filtered.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-2.5 text-xs font-mono transition-colors flex items-center justify-between gap-2 ${
                    selectedFile?.path === file.path
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{file.path}</span>
                  <span
                    className={`shrink-0 text-[11px] ${
                      selectedFile?.path === file.path ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {file.group}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Code Viewer */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            {selectedFile && (
              <>
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-800 truncate">
                    <FileCode2 className="w-4 h-4 text-slate-600 shrink-0" />
                    <span className="truncate">{selectedFile.path}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy File</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono text-slate-800 bg-white overflow-x-auto max-h-[580px] leading-relaxed">
                  <code>{selectedFile.content}</code>
                </pre>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
