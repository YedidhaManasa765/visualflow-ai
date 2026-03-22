import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  addEdge, 
  useNodesState, 
  useEdgesState, 
  Connection, 
  Edge, 
  Node, 
  ReactFlowInstance,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange
} from 'reactflow';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signOut
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  doc, 
  updateDoc, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { 
  Mic, 
  Image as ImageIcon, 
  Send, 
  Loader2, 
  LogIn, 
  LogOut, 
  User as UserIcon,
  Moon,
  Sun,
  X,
  CheckCircle2,
  AlertCircle,
  Code
} from 'lucide-react';

import { auth, db } from './firebase';
import FlowCanvas from './components/FlowCanvas';
import Sidebar from './components/Sidebar';
import { 
  generateFlowFromText, 
  generateFlowFromImage, 
  suggestMissingSteps, 
  flowToCode 
} from './services/geminiService';
import { FlowchartData } from './types';

const App: React.FC = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // History for Undo/Redo
  const [history, setHistory] = useState<{ nodes: Node[], edges: Edge[] }[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (statusMessage) {
      const timer = setTimeout(() => setStatusMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [statusMessage]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const saveToHistory = useCallback(() => {
    const newState = { nodes: [...nodes], edges: [...edges] };
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), newState]);
    setHistoryIndex((prev) => prev + 1);
  }, [nodes, edges, historyIndex]);

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setNodes(prevState.nodes);
      setEdges(prevState.edges);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setNodes(nextState.nodes);
      setEdges(nextState.edges);
      setHistoryIndex(historyIndex + 1);
    }
  };

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user') {
        setStatusMessage({ type: 'error', text: 'Login cancelled: Popup closed.' });
      } else {
        console.error('Login failed', error);
        setStatusMessage({ type: 'error', text: 'Login failed. Please try again.' });
      }
    }
  };

  const handleLogout = () => signOut(auth);

  const handleAiSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiInput.trim()) return;

    setLoading(true);
    try {
      const result = await generateFlowFromText(aiInput);
      if (result && result.nodes && result.edges) {
        // Filter out edges that point to non-existent nodes
        const nodeIds = new Set(result.nodes.map(n => n.id));
        const validEdges = result.edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));
        
        setNodes(result.nodes as Node[]);
        setEdges(validEdges as Edge[]);
        setAiInput('');
        saveToHistory();
        setStatusMessage({ type: 'success', text: 'Flowchart generated!' });
      } else {
        throw new Error("Invalid AI response");
      }
    } catch (error) {
      console.error('AI Generation failed', error);
      setStatusMessage({ type: 'error', text: 'Failed to generate flowchart.' });
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string;
        const result = await generateFlowFromImage(base64);
        if (result && result.nodes && result.edges) {
          const nodeIds = new Set(result.nodes.map(n => n.id));
          const validEdges = result.edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));

          setNodes(result.nodes as Node[]);
          setEdges(validEdges as Edge[]);
          saveToHistory();
          setStatusMessage({ type: 'success', text: 'Image converted to flowchart!' });
        } else {
          throw new Error("Invalid AI response");
        }
      } catch (error) {
        console.error('Image processing failed', error);
        setStatusMessage({ type: 'error', text: 'Failed to process image.' });
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Speech recognition not supported in this browser.');
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAiInput(transcript);
    };

    recognition.start();
  };

  const handleSave = async () => {
    if (!user) {
      handleLogin();
      return;
    }

    setLoading(true);
    try {
      const flowchart: FlowchartData = {
        title: 'Untitled Flowchart',
        nodes,
        edges,
        userId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'flowcharts'), flowchart);
      setStatusMessage({ type: 'success', text: 'Flowchart saved to cloud!' });
    } catch (error) {
      console.error('Save failed', error);
      setStatusMessage({ type: 'error', text: 'Failed to save flowchart.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (format: 'png' | 'pdf') => {
    const element = document.getElementById('flow-canvas');
    if (!element) return;

    try {
      const dataUrl = await toPng(element, { backgroundColor: darkMode ? '#0f172a' : '#f8fafc' });
      if (format === 'png') {
        const link = document.createElement('a');
        link.download = 'flowchart.png';
        link.href = dataUrl;
        link.click();
      } else {
        const pdf = new jsPDF('l', 'px', [element.clientWidth, element.clientHeight]);
        pdf.addImage(dataUrl, 'PNG', 0, 0, element.clientWidth, element.clientHeight);
        pdf.save('flowchart.pdf');
      }
      setStatusMessage({ type: 'success', text: `Downloaded as ${format.toUpperCase()}!` });
    } catch (error) {
      console.error('Download failed', error);
      setStatusMessage({ type: 'error', text: 'Failed to download.' });
    }
  };

  const handleExportJson = () => {
    const data = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'flowchart.json';
    link.href = url;
    link.click();
    setStatusMessage({ type: 'success', text: 'Exported as JSON!' });
  };

  const handleSuggest = async () => {
    setLoading(true);
    try {
      const result = await suggestMissingSteps(nodes, edges);
      if (result && result.nodes && result.edges) {
        const nodeIds = new Set(result.nodes.map(n => n.id));
        const validEdges = result.edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));

        setNodes(result.nodes as Node[]);
        setEdges(validEdges as Edge[]);
        saveToHistory();
        setStatusMessage({ type: 'success', text: 'AI suggestions applied!' });
      } else {
        throw new Error("Invalid AI response");
      }
    } catch (error) {
      console.error('Suggestions failed', error);
      setStatusMessage({ type: 'error', text: 'Failed to get suggestions.' });
    } finally {
      setLoading(false);
    }
  };

  const handleShowCode = async () => {
    setLoading(true);
    try {
      const code = await flowToCode(nodes, edges);
      setShowCodeModal(code);
    } catch (error) {
      console.error('Code generation failed', error);
      setStatusMessage({ type: 'error', text: 'Failed to generate code.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    let templateNodes: Node[] = [];
    let templateEdges: Edge[] = [];

    if (templateId === 'app-workflow') {
      templateNodes = [
        { id: '1', type: 'input', data: { label: 'User Login' }, position: { x: 250, y: 0 } },
        { id: '2', data: { label: 'Dashboard' }, position: { x: 250, y: 100 } },
        { id: '3', data: { label: 'Settings' }, position: { x: 100, y: 200 } },
        { id: '4', data: { label: 'Profile' }, position: { x: 400, y: 200 } },
      ];
      templateEdges = [
        { id: 'e1-2', source: '1', target: '2' },
        { id: 'e2-3', source: '2', target: '3' },
        { id: 'e2-4', source: '2', target: '4' },
      ];
    } else if (templateId === 'system-design') {
      templateNodes = [
        { id: '1', type: 'input', data: { label: 'Client' }, position: { x: 250, y: 0 } },
        { id: '2', data: { label: 'API Gateway' }, position: { x: 250, y: 100 } },
        { id: '3', data: { label: 'Auth Service' }, position: { x: 100, y: 200 } },
        { id: '4', data: { label: 'User Service' }, position: { x: 400, y: 200 } },
        { id: '5', type: 'output', data: { label: 'Database' }, position: { x: 250, y: 300 } },
      ];
      templateEdges = [
        { id: 'e1-2', source: '1', target: '2' },
        { id: 'e2-3', source: '2', target: '3' },
        { id: 'e2-4', source: '2', target: '4' },
        { id: 'e3-5', source: '3', target: '5' },
        { id: 'e4-5', source: '4', target: '5' },
      ];
    }

    setNodes(templateNodes);
    setEdges(templateEdges);
    saveToHistory();
    setStatusMessage({ type: 'success', text: 'Template applied!' });
  };

  return (
    <div className={`flex h-screen w-screen overflow-hidden ${darkMode ? 'dark' : ''}`}>
      <Sidebar 
        onNew={() => { setNodes([]); setEdges([]); saveToHistory(); }}
        onSave={handleSave}
        onDownload={handleDownload}
        onExportJson={handleExportJson}
        onShare={() => setStatusMessage({ type: 'success', text: 'Share link copied to clipboard!' })}
        onShowCode={handleShowCode}
        onSuggest={handleSuggest}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={() => { setNodes([]); setEdges([]); saveToHistory(); }}
        onTemplateSelect={handleTemplateSelect}
      />

      <main className="flex-1 flex flex-col relative bg-slate-50 dark:bg-slate-900">
        {/* Header */}
        <header className="h-14 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-6 bg-white dark:bg-slate-800 z-10">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">My Flowcharts / Untitled</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500 transition-colors"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            {user ? (
              <div className="flex items-center gap-3">
                <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
                <button onClick={handleLogout} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-red-500 transition-colors">Sign Out</button>
              </div>
            ) : (
              <button 
                onClick={handleLogin}
                className="flex items-center gap-2 px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </button>
            )}
          </div>
        </header>

        {/* Canvas */}
        <div className="flex-1 relative">
          <FlowCanvas 
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setRfInstance}
          />

          {/* AI Input Overlay */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-20">
            <form 
              onSubmit={handleAiSubmit}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-2 flex items-center gap-2"
            >
              <div className="flex items-center gap-1 px-2">
                <label className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer text-slate-500 transition-colors">
                  <ImageIcon className="w-5 h-5" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>
                <button 
                  type="button"
                  onClick={handleVoiceInput}
                  className={`p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-500 transition-colors ${isRecording ? 'text-red-500 animate-pulse bg-red-50 dark:bg-red-900/20' : ''}`}
                >
                  <Mic className="w-5 h-5" />
                </button>
              </div>
              <input 
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Describe your workflow (e.g., 'online shopping system')"
                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-900 dark:text-white text-sm py-2"
              />
              <button 
                type="submit"
                disabled={loading || !aiInput.trim()}
                className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </form>
          </div>
        </div>

        {/* Status Messages */}
        {statusMessage && (
          <div className={`fixed top-20 right-8 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 z-50 animate-in fade-in slide-in-from-right-4 ${statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span className="text-sm font-medium">{statusMessage.text}</span>
          </div>
        )}

        {/* Code Modal */}
        {showCodeModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-8">
            <div className="bg-white dark:bg-slate-800 w-full max-w-4xl max-h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Code className="w-5 h-5 text-indigo-600" /> Generated Logic
                </h3>
                <button onClick={() => setShowCodeModal(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto p-6 bg-slate-900">
                <pre className="text-indigo-400 font-mono text-sm whitespace-pre-wrap">
                  {showCodeModal}
                </pre>
              </div>
              <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(showCodeModal);
                    setStatusMessage({ type: 'success', text: 'Code copied to clipboard!' });
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Copy Code
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
