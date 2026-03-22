import React from 'react';
import { 
  Layout, 
  Plus, 
  Save, 
  Download, 
  Share2, 
  Code, 
  Sparkles, 
  Image as ImageIcon, 
  Mic, 
  Trash2,
  Undo,
  Redo,
  FileJson
} from 'lucide-react';

interface SidebarProps {
  onNew: () => void;
  onSave: () => void;
  onDownload: (format: 'png' | 'pdf') => void;
  onExportJson: () => void;
  onShare: () => void;
  onShowCode: () => void;
  onSuggest: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onTemplateSelect: (template: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  onNew,
  onSave,
  onDownload,
  onExportJson,
  onShare,
  onShowCode,
  onSuggest,
  onUndo,
  onRedo,
  onClear,
  onTemplateSelect,
}) => {
  const templates = [
    { id: 'app-workflow', name: 'App Workflow', icon: <Layout className="w-4 h-4" /> },
    { id: 'system-design', name: 'System Design', icon: <Code className="w-4 h-4" /> },
    { id: 'college-project', name: 'College Project', icon: <Plus className="w-4 h-4" /> },
  ];

  return (
    <div className="w-64 h-full bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col p-4 gap-6 overflow-y-auto">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <Sparkles className="text-white w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Visual Flow AI</h1>
      </div>

      <div className="flex flex-col gap-2">
        <button 
          onClick={onNew}
          className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> New Flowchart
        </button>
        <button 
          onClick={onSave}
          className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" /> Save to Cloud
        </button>
        <button 
          onClick={onShare}
          className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Share2 className="w-4 h-4" /> Share Flow
        </button>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">AI Tools</h2>
        <div className="flex flex-col gap-2">
          <button 
            onClick={onSuggest}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Suggest Steps
          </button>
          <button 
            onClick={onShowCode}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Code className="w-4 h-4" /> Flow to Code
          </button>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Templates</h2>
        <div className="flex flex-col gap-2">
          {templates.map((t) => (
            <button 
              key={t.id}
              onClick={() => onTemplateSelect(t.id)}
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              {t.icon} {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Export</h2>
        <div className="flex flex-col gap-2">
          <button 
            onClick={() => onDownload('png')}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" /> Download PNG
          </button>
          <button 
            onClick={() => onDownload('pdf')}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
          <button 
            onClick={onExportJson}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <FileJson className="w-4 h-4" /> Export JSON
          </button>
        </div>
      </div>

      <div className="mt-auto border-t border-slate-200 dark:border-slate-700 pt-4">
        <div className="flex items-center justify-between gap-2">
          <button onClick={onUndo} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500"><Undo className="w-4 h-4" /></button>
          <button onClick={onRedo} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500"><Redo className="w-4 h-4" /></button>
          <button onClick={onClear} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
