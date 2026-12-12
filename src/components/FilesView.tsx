import React, {useEffect, useMemo, useState} from 'react';
import {Check, Copy, FileCode2} from 'lucide-react';
import type {ApkConfig} from '../types/apk';
import {generateAndroidProjectFiles} from '../lib/androidTemplates';

interface FilesViewProps {
  config: ApkConfig;
}

export const FilesView: React.FC<FilesViewProps> = ({config}) => {
  const files = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    if (!files.some((f) => f.path === selectedPath)) {
      setSelectedPath(files[0]?.path ?? '');
    }
  }, [files, selectedPath]);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const lines = useMemo(() => (activeFile ? activeFile.content.split('\n') : []), [activeFile]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard write unavailable in restricted context
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Generated Android Project Files
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Every source file updates live as you change package settings. Plus 11 generated PNG launcher icons in the exported ZIP.
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-500">
          {files.length} source files · {config.packageId}
        </div>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
        {/* File Tree */}
        <aside className="border-b border-slate-200 bg-slate-50/70 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="border-b border-slate-200/80 px-4 py-3 text-xs font-semibold text-slate-700">
            Project Tree
          </div>
          <nav className="max-h-[420px] overflow-y-auto p-2 lg:max-h-[640px]">
            {files.map((file) => {
              const isSelected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs transition-colors ${
                    isSelected
                      ? 'bg-emerald-900/10 font-semibold text-emerald-950'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                  }`}
                >
                  <FileCode2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-800' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Code Viewer */}
        <div className="flex flex-col lg:col-span-8">
          {activeFile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-slate-900">
                    {activeFile.path}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{activeFile.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {copiedPath === activeFile.path ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                      Copy File
                    </>
                  )}
                </button>
              </div>

              <div className="max-h-[600px] overflow-auto bg-[#0f172a] p-4 font-mono text-xs leading-relaxed text-slate-100">
                <table className="w-full border-collapse">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx}>
                        <td className="w-10 select-none pr-4 text-right align-top tabular-nums text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
