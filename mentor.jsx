import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  Activity, 
  Code2, 
  Download, 
  Cpu, 
  BookOpen, 
  MessageSquare, 
  Play, 
  Copy, 
  Check, 
  AlertTriangle,
  FileJson,
  GraduationCap,
  History,
  Zap,
  ArrowRightLeft,
  Stethoscope,
  Wand2,
  BrainCircuit,
  FileText,
  Search,
  Mic, 
  MicOff,
  Volume2,
  Square,
  ChevronRight,
  Sparkles,
  Github,
  Twitter,
  Coffee,
  Heart,
  Home,
  Info,
  FileCode,
  PanelLeft,
  Sun,
  Moon,
  Plus,
  Loader2,
  Trash2,
  X
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  doc, 
  getDoc, 
  serverTimestamp,
  query,
  orderBy,
  limit,
  onSnapshot,
  deleteDoc
} from 'firebase/firestore';

// --- Firebase Configuration & Initialization ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- Gemini API Configuration ---
const apiKey = ""; // Injected by runtime
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

// --- Modes Definition ---
const MODES = [
  { id: 'fixer', label: 'The Fixer', icon: Stethoscope, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', desc: 'Debug errors & explain logic' },
  { id: 'translator', label: 'The Translator', icon: ArrowRightLeft, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', desc: 'Legacy (C++) to Modern (Python)' },
  { id: 'generator', label: 'The Generator', icon: Wand2, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20', desc: 'Natural language to code' },
  { id: 'complexity', label: 'Complexity', icon: Activity, color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', desc: 'Big-O Analysis' },
  { id: 'docs', label: 'Auto-Docs', icon: FileText, color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20', desc: 'Generate Docstrings' },
  { id: 'critic', label: 'The Critic', icon: Search, color: 'text-pink-500', bg: 'bg-pink-500/10', border: 'border-pink-500/20', desc: 'Code Review & Rating' },
  { id: 'quiz', label: 'Quiz Me', icon: GraduationCap, color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20', desc: 'Test understanding' },
];

// --- Helper: Robust Clipboard Copy ---
const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (fallbackErr) {
      console.error('Fallback copy failed', fallbackErr);
      return false;
    }
  }
};

// --- Helper: Simple Markdown Renderer ---
const MarkdownRenderer = ({ content, isDarkMode }) => {
  if (!content || typeof content !== 'string') return null;

  const parseInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className={`font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={index} className={`${isDarkMode ? 'bg-gray-800 text-blue-300 border-gray-700' : 'bg-gray-200 text-blue-600 border-gray-300'} px-1.5 py-0.5 rounded font-mono text-xs border`}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  const renderTextContent = (textBlock) => {
    const lines = textBlock.split('\n');
    const elements = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        elements.push(<div key={`spacer-${i}`} className="h-2" />);
        i++;
        continue;
      }

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const nextLine = lines[i + 1]?.trim();
        if (nextLine && nextLine.startsWith('|') && nextLine.includes('-')) {
            const headers = trimmed.split('|').filter(c => c.trim() !== '').map(c => c.trim());
            i += 2; 
            const rows = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                const rowCells = lines[i].trim().split('|').filter(c => c.trim() !== '').map(c => c.trim());
                rows.push(rowCells);
                i++;
            }
            elements.push(
                <div key={`table-${i}`} className={`my-4 overflow-x-auto rounded-lg border ${isDarkMode ? 'border-gray-700 bg-[#161b22]' : 'border-gray-200 bg-white'} max-w-full`}>
                    <table className={`w-full text-left text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} border-collapse`}>
                        <thead className={`${isDarkMode ? 'bg-[#21262d] text-gray-100' : 'bg-gray-100 text-gray-900'} font-semibold uppercase text-xs`}>
                            <tr>
                                {headers.map((h, idx) => (
                                    <th key={idx} className={`px-4 py-3 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} whitespace-nowrap`}>
                                        {parseInline(h)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
                            {rows.map((row, rIdx) => (
                                <tr key={rIdx} className={`${isDarkMode ? 'hover:bg-gray-800/50' : 'hover:bg-gray-50'} transition-colors`}>
                                    {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="px-4 py-3 whitespace-pre-wrap">
                                            {parseInline(cell)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
            continue;
        }
      }

      if (line.startsWith('### ')) {
        elements.push(<h3 key={`h3-${i}`} className="text-lg font-bold text-blue-500 mt-6 mb-3 flex items-center gap-2"><Zap size={16}/> {parseInline(line.slice(4))}</h3>);
        i++; continue;
      }
      if (line.startsWith('## ')) {
        elements.push(<h2 key={`h2-${i}`} className={`text-xl font-bold ${isDarkMode ? 'text-gray-100 border-gray-800' : 'text-gray-900 border-gray-200'} mt-8 mb-4 border-b pb-2`}>{parseInline(line.slice(3))}</h2>);
        i++; continue;
      }
      if (line.startsWith('# ')) {
        elements.push(<h1 key={`h1-${i}`} className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-black'} mt-6 mb-4`}>{parseInline(line.slice(2))}</h1>);
        i++; continue;
      }
      if (trimmed === '---') {
        elements.push(<hr key={`hr-${i}`} className={`my-6 ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`} />);
        i++; continue;
      }
      if (trimmed.startsWith('- ')) {
        elements.push(
          <div key={`list-${i}`} className="flex gap-3 ml-2 mb-2 items-start">
            <span className={`mt-1.5 block w-1.5 h-1.5 rounded-full ${isDarkMode ? 'bg-gray-600' : 'bg-gray-400'} shrink-0`}></span>
            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-700'} leading-relaxed`}>{parseInline(trimmed.slice(2))}</span>
          </div>
        );
        i++; continue;
      }
      if (/^\d+\./.test(trimmed)) {
         const dotIndex = trimmed.indexOf('.');
         elements.push(
          <div key={`nlist-${i}`} className="flex gap-3 ml-2 mb-2 items-start">
            <span className="text-blue-500 font-mono text-xs mt-1 shrink-0">{trimmed.slice(0, dotIndex+1)}</span>
            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-700'} leading-relaxed`}>{parseInline(trimmed.slice(dotIndex + 1))}</span>
          </div>
         );
         i++; continue;
      }
      if (trimmed.startsWith('> ')) {
        elements.push(
             <div key={`quote-${i}`} className={`border-l-4 ${isDarkMode ? 'border-gray-700 text-gray-400' : 'border-gray-300 text-gray-600'} pl-4 py-1 my-2 italic`}>
                 {parseInline(trimmed.slice(2))}
             </div>
        );
        i++; continue;
      }

      elements.push(<p key={`p-${i}`} className={`${isDarkMode ? 'text-gray-300' : 'text-gray-700'} leading-7 mb-1`}>{parseInline(line)}</p>);
      i++;
    }
    return elements;
  };

  const parts = content.split(/(```[\w-]*\n[\s\S]*?```)/g);

  return (
    <div className={`markdown-body text-sm space-y-4 font-sans break-words w-full max-w-full ${isDarkMode ? 'text-gray-300' : 'text-gray-800'}`}>
      {parts.map((part, index) => {
        if (part.startsWith('```')) {
          const match = part.match(/```([\w-]*)\n([\s\S]*?)```/);
          const lang = match?.[1] || 'text';
          const code = match?.[2] || part.slice(3, -3);
          
          return (
            <div key={index} className={`relative group my-4 rounded-lg overflow-hidden border ${isDarkMode ? 'border-gray-700 bg-[#161b22]' : 'border-gray-200 bg-gray-50'} max-w-full`}>
              <div className={`flex items-center justify-between px-4 py-2 border-b ${isDarkMode ? 'bg-[#0d1117] border-gray-700' : 'bg-white border-gray-200'}`}>
                <span className="text-xs font-mono text-gray-500 uppercase">{lang || 'Code'}</span>
                <button 
                  onClick={async () => {
                      const success = await copyToClipboard(code);
                      if (!success) alert("Failed to copy");
                  }}
                  className="text-gray-500 hover:text-blue-500 transition-colors"
                  title="Copy Code"
                >
                  <Copy size={14} />
                </button>
              </div>
              <pre className={`p-4 overflow-x-auto font-mono text-sm leading-relaxed custom-scrollbar max-w-full ${isDarkMode ? 'text-gray-300' : 'text-gray-800'}`}>
                {code}
              </pre>
            </div>
          );
        }
        return <div key={index}>{renderTextContent(part)}</div>;
      })}
    </div>
  );
};

// --- Component: Documentation Page ---
const DocumentationPage = ({ onGoHome, onGetStarted, isDarkMode, toggleTheme }) => {
  const bg = isDarkMode ? 'bg-[#0d1117]' : 'bg-white';
  const text = isDarkMode ? 'text-white' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const border = isDarkMode ? 'border-gray-800' : 'border-gray-200';
  const cardBg = isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50';

  return (
    <div className={`flex flex-col min-h-full ${bg} ${isDarkMode ? 'text-gray-100' : 'text-gray-800'} font-sans overflow-hidden transition-colors duration-300`}>
       <nav className={`w-full p-6 flex justify-between items-center z-10 max-w-7xl mx-auto border-b ${border}`}>
         <div className="flex items-center gap-2 font-bold text-xl tracking-tight cursor-pointer" onClick={onGoHome}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Terminal size={18} className="text-white" />
            </div>
            <span className={text}>Code-Mentor</span>
         </div>
         <div className="flex items-center gap-4">
             <button onClick={toggleTheme} className={`p-2 rounded-full ${isDarkMode ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-200 text-gray-600'}`}>
               {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
             </button>
             <button onClick={onGoHome} className={`flex items-center gap-2 px-4 py-2 rounded-lg ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'} transition-colors text-sm font-medium`}>
                <Home size={16} /> Back to Home
             </button>
         </div>
      </nav>

      <main className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto px-6 py-12 pb-24">
          <h1 className={`text-4xl md:text-5xl font-extrabold mb-8 ${text}`}>Documentation</h1>
          
          <div className={`space-y-12 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} leading-relaxed`}>
            {MODES.map(mode => (
                 <section key={mode.id}>
                  <h2 className={`text-2xl font-bold ${mode.color} mb-4 flex items-center gap-2`}><mode.icon size={24}/> {mode.label}</h2>
                  <p className="mb-4">{mode.desc}. Detailed analysis provided by Gemini.</p>
                </section>
            ))}
          </div>

          <div className={`mt-20 p-8 rounded-2xl border text-center shadow-xl ${cardBg} ${border}`}>
            <h3 className={`text-2xl font-bold mb-2 ${text}`}>Ready to start coding?</h3>
            <p className={`${subText} mb-8`}>Jump right into the action with our powerful tools.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
               <button 
                  onClick={() => onGetStarted('fixer')}
                  className="group relative flex items-center justify-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold text-lg transition-all shadow-lg shadow-blue-900/20"
                >
                  Start Fixing Code
                  <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button 
                  onClick={() => onGetStarted('generator')}
                  className={`flex items-center justify-center gap-2 px-8 py-3 ${isDarkMode ? 'bg-[#0d1117] text-white border-gray-700 hover:border-gray-500 hover:bg-[#21262d]' : 'bg-white text-gray-900 border-gray-300 hover:border-gray-400 hover:bg-gray-50'} border rounded-full font-bold text-lg transition-all`}
                >
                  <Wand2 size={20} /> Generate Code
                </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// --- Component: About Page ---
const AboutPage = ({ onGoHome, onGetStarted, isDarkMode, toggleTheme }) => {
  const bg = isDarkMode ? 'bg-[#0d1117]' : 'bg-white';
  const text = isDarkMode ? 'text-white' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const border = isDarkMode ? 'border-gray-800' : 'border-gray-200';
  const cardBg = isDarkMode ? 'bg-[#1c2128]' : 'bg-gray-50';

  return (
    <div className={`flex flex-col min-h-full ${bg} ${isDarkMode ? 'text-gray-100' : 'text-gray-800'} font-sans overflow-hidden transition-colors duration-300`}>
       <nav className={`w-full p-6 flex justify-between items-center z-10 max-w-7xl mx-auto border-b ${border}`}>
         <div className="flex items-center gap-2 font-bold text-xl tracking-tight cursor-pointer" onClick={onGoHome}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Terminal size={18} className="text-white" />
            </div>
            <span className={text}>Code-Mentor</span>
         </div>
         <div className="flex items-center gap-4">
            <button onClick={toggleTheme} className={`p-2 rounded-full ${isDarkMode ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-200 text-gray-600'}`}>
               {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
             </button>
             <button onClick={onGoHome} className={`flex items-center gap-2 px-4 py-2 rounded-lg ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'} transition-colors text-sm font-medium`}>
                <Home size={16} /> Back to Home
             </button>
         </div>
      </nav>

      <main className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto px-6 py-12 pb-24">
          <h1 className={`text-4xl md:text-5xl font-extrabold mb-8 ${text}`}>About Us</h1>
          
          <div className={`space-y-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} leading-relaxed text-lg`}>
            <p>
              <strong>Code-Mentor</strong> was born from a simple idea: coding shouldn't be a solitary struggle. We believe that every developer, whether a beginner writing their first "Hello World" or a seasoned engineer architecting complex systems, deserves an intelligent companion.
            </p>
            <p>
              Powered by the cutting-edge <strong>Gemini 1.5 Pro</strong> model, Code-Mentor goes beyond simple autocomplete. It understands context, logic, and intent. It doesn't just give you code; it teaches you <em>why</em> the code works, helping you become a better developer with every interaction.
            </p>
            <p>
              Our mission is to democratize software engineering expertise. By combining powerful AI analysis with an intuitive, developer-centric interface, we aim to reduce debugging time, improve code quality, and make learning new languages frictionless.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-12">
                <div className={`p-6 rounded-xl border ${border} ${cardBg}`}>
                    <Heart className="text-pink-500 mb-4" size={32} />
                    <h3 className={`text-xl font-bold mb-2 ${text}`}>Built for Developers</h3>
                    <p className={`text-sm ${subText}`}>Designed with the workflow of real programmers in mind. Fast, native, and keyboard accessible.</p>
                </div>
                <div className={`p-6 rounded-xl border ${border} ${cardBg}`}>
                    <Sparkles className="text-yellow-500 mb-4" size={32} />
                    <h3 className={`text-xl font-bold mb-2 ${text}`}>AI First</h3>
                    <p className={`text-sm ${subText}`}>Leveraging the latest advancements in Large Language Models to provide accurate, context-aware assistance.</p>
                </div>
            </div>
          </div>

          <div className={`mt-20 p-8 rounded-2xl border text-center shadow-xl ${isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50'} ${border}`}>
            <h3 className={`text-2xl font-bold mb-2 ${text}`}>Join the journey</h3>
            <p className={`${subText} mb-8`}>Experience the power of AI-assisted coding today.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
               <button 
                  onClick={() => onGetStarted('fixer')}
                  className="group relative flex items-center justify-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold text-lg transition-all shadow-lg shadow-blue-900/20"
                >
                  Start Fixing Code
                  <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button 
                  onClick={() => onGetStarted('generator')}
                  className={`flex items-center justify-center gap-2 px-8 py-3 ${isDarkMode ? 'bg-[#0d1117] text-white border-gray-700 hover:border-gray-500 hover:bg-[#21262d]' : 'bg-white text-gray-900 border-gray-300 hover:border-gray-400 hover:bg-gray-50'} border rounded-full font-bold text-lg transition-all`}
                >
                  <Wand2 size={20} /> Generate Code
                </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// --- Component: Landing Page (Corrected) ---
const LandingPage = ({ onGetStarted, onNavigate, isDarkMode, toggleTheme }) => {
  const bg = isDarkMode ? 'bg-[#0d1117]' : 'bg-white';
  const text = isDarkMode ? 'text-white' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const cardBg = isDarkMode ? 'bg-[#161b22]/50' : 'bg-white';
  const cardBorder = isDarkMode ? 'border-gray-800' : 'border-gray-200';

  return (
    <div className={`flex flex-col min-h-full ${bg} ${isDarkMode ? 'text-gray-100' : 'text-gray-800'} font-sans relative overflow-hidden transition-colors duration-300`}>
      
      {/* Background Ambient Glow */}
      <div className={`absolute top-[-20%] left-[-10%] w-[50%] h-[50%] ${isDarkMode ? 'bg-blue-600/10' : 'bg-blue-400/10'} rounded-full blur-[120px] pointer-events-none`}></div>
      <div className={`absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] ${isDarkMode ? 'bg-purple-600/10' : 'bg-purple-400/10'} rounded-full blur-[120px] pointer-events-none`}></div>

      {/* Navbar */}
      <nav className="w-full p-6 flex justify-between items-center z-10 max-w-7xl mx-auto">
         <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Terminal size={18} className="text-white" />
            </div>
            <span className={text}>Code-Mentor</span>
         </div>
         <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('docs')} className={`${subText} hover:${text} transition-colors text-sm font-medium`}>Documentation</button>
            <button onClick={() => onNavigate('about')} className={`${subText} hover:${text} transition-colors text-sm font-medium`}>About</button>
            <button onClick={toggleTheme} className={`p-2 rounded-full ${isDarkMode ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-100 text-gray-600'}`}>
               {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
         </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center z-10 pb-20">
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/20 border border-blue-500/30 text-blue-400 text-xs font-medium mb-6">
               <Sparkles size={12} /> Powered by Gemini 1.5 Pro
            </div>

            <h1 className={`text-5xl md:text-7xl font-extrabold ${text} tracking-tight mb-6 max-w-4xl leading-tight`}>
              Your AI-Powered <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">Coding Companion</span>
            </h1>
            
            <p className={`text-lg md:text-xl ${subText} max-w-2xl mb-10 leading-relaxed`}>
              Debug, translate, document, and analyze code instantly. 
              Experience the future of development assistance with real-time voice input and detailed explanations.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <button 
                onClick={() => onGetStarted('fixer')}
                className="group relative flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold text-lg transition-all transform hover:scale-105 shadow-xl hover:shadow-blue-500/20"
              >
                Start Fixing Code
                <ArrowRightLeft className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button 
                onClick={() => onGetStarted('generator')}
                className={`flex items-center justify-center gap-2 px-8 py-4 ${isDarkMode ? 'bg-[#1c2128] text-white border-gray-700 hover:border-gray-500 hover:bg-[#2d333b]' : 'bg-white text-gray-900 border-gray-300 hover:border-gray-400 hover:bg-gray-50'} border rounded-full font-bold text-lg transition-all`}
              >
                <Wand2 size={20} /> Generate Code
              </button>
            </div>
        </div>

        {/* Features Grid */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl px-4 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-200">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => onGetStarted(mode.id)}
              className={`relative overflow-hidden p-6 border ${cardBorder} rounded-2xl text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl group ${cardBg} backdrop-blur-sm`}
            >
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br ${mode.bg.replace('bg-', 'from-')} to-transparent pointer-events-none`}></div>
              
              <div className={`inline-flex p-3 rounded-xl mb-4 ${mode.bg} ${mode.color} border ${mode.border}`}>
                <mode.icon size={24} />
              </div>
              <h3 className={`text-xl font-bold ${text} mb-2 flex items-center gap-2`}>
                {mode.label}
                <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300 text-gray-400" />
              </h3>
              <p className={`text-sm ${subText} leading-relaxed`}>{mode.desc}</p>
            </button>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className={`w-full border-t ${isDarkMode ? 'border-gray-800 bg-[#0d1117]' : 'border-gray-200 bg-gray-50'} py-8 z-10`}>
         <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className={`text-sm ${subText}`}>© 2025 Code-Mentor AI. All rights reserved.</p>
            <div className="flex gap-6">
               <a href="#" className={`${subText} hover:${text} transition-colors`}><Github size={20} /></a>
               <a href="#" className={`${subText} hover:${text} transition-colors`}><Twitter size={20} /></a>
            </div>
         </div>
      </footer>
    </div>
  );
};

export default function CodeMentor() {
  // --- State ---
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('home'); // 'home' | 'app' | 'docs' | 'about'
  const [currentMode, setCurrentMode] = useState('fixer');
  const [isDarkMode, setIsDarkMode] = useState(true); // Theme State
  const [inputCode, setInputCode] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [shareId, setShareId] = useState(null);
  const [error, setError] = useState('');
  
  // Sidebar Toggle State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Voice Input State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const baseCodeRef = useRef(''); 
  const fileInputRef = useRef(null);

  // Voice Output State
  const [isSpeaking, setIsSpeaking] = useState(false);

  // --- Auth & URL Loading Effect ---
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- History Persistence (Firestore) ---
  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'artifacts', appId, 'users', user.uid, 'history'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
       const items = snapshot.docs.map(doc => ({
           id: doc.id,
           ...doc.data()
       }));
       setHistory(items);
    }, (err) => {
       console.error("History fetch error", err);
    });
    
    return () => unsubscribe();
  }, [user]);

  // --- Voice Recognition Setup ---
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true; 
        recognition.interimResults = true; 
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onresult = (event) => {
          let fullTranscript = '';
          for (let i = 0; i < event.results.length; ++i) {
              fullTranscript += event.results[i][0].transcript;
          }
          if (fullTranscript) {
             const base = baseCodeRef.current || '';
             const spacer = (base.length > 0 && !/\s$/.test(base)) ? ' ' : '';
             setInputCode(base + spacer + fullTranscript);
          }
        };
        recognition.onerror = (event) => {
            console.error("Speech error", event.error);
            setIsListening(false);
        };
        recognitionRef.current = recognition;
      }
    }
    return () => {
        if (recognitionRef.current) try { recognitionRef.current.stop(); } catch(e) {}
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  // Cancel speaking if output changes
  useEffect(() => {
     if (isSpeaking && 'speechSynthesis' in window) {
         window.speechSynthesis.cancel();
         setIsSpeaking(false);
     }
  }, [output]);

  // Initialize sidebar based on window width
  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const deleteSession = async (e, sessionId) => {
    e.stopPropagation();
    if (!confirm('Delete this session?')) return;
    
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'history', sessionId));
    } catch (err) {
      console.error("Delete error:", err);
      setError('Failed to delete session.');
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    if (isListening) {
      try { recognitionRef.current.stop(); } catch(e) {}
    } else {
      baseCodeRef.current = inputCode;
      try { recognitionRef.current.start(); } catch(e) {}
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawContent = event.target.result;
      // Basic cleaning to remove non-printable binary characters 
      const cleanedContent = rawContent.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
      setInputCode((prev) => {
          const spacer = prev && !prev.endsWith('\n') ? '\n' : '';
          return prev + spacer + cleanedContent;
      });
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset to allow same file selection
  };

  const toggleSpeech = () => {
    if (!('speechSynthesis' in window)) {
        alert("Text-to-speech is not supported.");
        return;
    }
    if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
    } else {
        if (!output) return;
        const cleanText = output.replace(/[*#`]/g, '');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'en-US';
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
    }
  };

  // Check for Shared Session in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session');
    if (sessionId && user) {
      setCurrentView('app'); // Force app view if session loaded
      loadSession(sessionId);
    }
  }, [user]);

  // --- Navigation & Reset Logic ---
  const handleModeSwitch = (modeId) => {
    setCurrentMode(modeId);
    setCurrentView('app');
    // RESET STATE for fresh start
    setInputCode('');
    setOutput('');
    setError('');
    // Stop any ongoing speech/listening
    if (isListening && recognitionRef.current) try { recognitionRef.current.stop(); } catch(e) {}
    if (isSpeaking && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const goHome = () => {
    setCurrentView('home');
    setInputCode('');
    setOutput('');
  };

  const navigateTo = (view) => {
    setCurrentView(view);
    setInputCode('');
    setOutput('');
  };

  const loadSession = async (id) => {
    setLoading(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'sessions', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setInputCode(data.inputCode);
        setOutput(data.output);
        setCurrentMode(data.mode);
        setShareId(id);
        setCurrentView('app');
      } else {
        setError('Shared session not found.');
      }
    } catch (err) {
      console.error("Load error:", err);
      setError('Failed to load shared session.');
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryItem = (item) => {
    setInputCode(item.inputCode || '');
    setOutput(item.output || '');
    setCurrentMode(item.mode);
    setError('');
    setCurrentView('app');
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleDownload = () => {
    const modeLabel = MODES.find(m => m.id === currentMode)?.label || currentMode;
    const date = new Date().toLocaleString();
    
    const parseMarkdown = (text) => {
        if (!text) return '';
        let html = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^### (.*$)/gm, '<h3>$1</h3>')
            .replace(/^## (.*$)/gm, '<h2>$1</h2>')
            .replace(/^# (.*$)/gm, '<h1>$1</h1>')
            .replace(/```(\w*)\n([\s\S]*?)```/g, '<div class="code-block"><div class="lang-tag">$1</div><pre><code>$2</code></pre></div>')
            .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
            .replace(/^---$/gm, '<hr>');
        return html.split('\n').map(line => {
            if (line.trim() === '' || line.includes('<div') || line.includes('</div') || line.includes('<pre') || line.includes('<h')) return line;
            return `<p>${line}</p>`;
        }).join('');
    };

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Code-Mentor Session - ${modeLabel}</title>
        <style>
          @page { size: A4; margin: 2cm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #ffffff; color: #1f2937; padding: 20px; line-height: 1.5; }
          .container { max-width: 800px; margin: 0 auto; }
          .header { border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 30px; }
          h1 { color: #111827; font-size: 24px; margin: 0; }
          .meta { color: #6b7280; font-size: 14px; margin-top: 5px; }
          .section { margin-bottom: 40px; }
          .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px; }
          .content-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; font-size: 14px; white-space: pre-wrap; font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; }
          .output-content { font-family: -apple-system, sans-serif; font-size: 15px; }
          .output-content h2 { font-size: 18px; color: #1f2937; margin-top: 24px; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
          .output-content strong { color: #000; font-weight: 700; }
          .code-block { margin: 16px 0; background: #1f2937; border-radius: 8px; overflow: hidden; page-break-inside: avoid; }
          .lang-tag { background: #111827; color: #9ca3af; font-size: 10px; text-transform: uppercase; padding: 4px 12px; font-family: monospace; border-bottom: 1px solid #374151; }
          pre { margin: 0; padding: 16px; overflow-x: auto; }
          pre code { color: #e5e7eb; font-family: "SFMono-Regular", Consolas, monospace; font-size: 13px; }
          .inline-code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.9em; color: #ef4444; }
          hr { border: 0; height: 1px; background: #e5e7eb; margin: 30px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Code-Mentor Session</h1>
            <div class="meta">
              <span>${modeLabel}</span> • <span>${date}</span>
            </div>
          </div>
          <div class="section">
            <div class="section-title">Input Source</div>
            <div class="content-box">${inputCode.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
          </div>
          <div class="section">
            <div class="section-title">Mentor Output</div>
            <div class="output-content">${parseMarkdown(output)}</div>
          </div>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } else {
      alert("Please allow popups to save as PDF.");
    }
  };

  const handleGenerate = async () => {
    if (!inputCode.trim()) return;
    setLoading(true);
    setError('');
    setOutput('');

    const modeLabel = MODES.find(m => m.id === currentMode)?.label || currentMode;

    let systemPrompt = `You are Code-Mentor, an expert programming AI for students.
    
    *** INPUT VALIDATION CHECK ***
    You are currently in mode: "${modeLabel}".
    
    Before processing the request, you MUST analyze the user's input to ensure it is relevant to this specific mode.
    
    Validation Rules:
    - If current mode is 'The Fixer': Expect broken code or error messages. If user asks to "write" or "generate" new code, it is IRRELEVANT.
    - If current mode is 'The Generator': Expect natural language descriptions. If user provides code and asks to "debug" or "explain", it is IRRELEVANT.
    - If current mode is 'The Translator': Expect code in one language to convert to another.
    
    ACTION IF IRRELEVANT:
    If the input does not match the mode, do NOT process the technical request. Instead, output a friendly message exactly like this:
    "⚠️ **Mode Mismatch Detected**
    It looks like your input is meant for a different task. You are currently in **${modeLabel}**. Please switch to the appropriate mode or provide valid input for this section."
    
    ACTION IF RELEVANT:
    Proceed with the following instructions specific to ${modeLabel}:
    `;

    let userPrompt = inputCode;

    switch (currentMode) {
      case 'fixer':
        systemPrompt += " Your goal is 'The Fixer'. The user will provide broken C/C++ code or an error message. 1. Identify the bug (e.g., SegFault, memory leak). 2. Provide the CORRECTED code. 3. Provide a strictly formatted 'Explanation Card' explaining WHY it failed in simple terms.";
        break;
      case 'translator':
        systemPrompt += " Your goal is 'The Translator'. The user will provide C++ or Java code. Convert it to Python 3. Show the code side-by-side or clearly separated. Explain 3 key differences between the legacy approach and the Pythonic approach.";
        break;
      case 'generator':
        systemPrompt += " Your goal is 'The Generator'. The user will give a natural language request. Write clean, commented, production-ready Python code to solve it.";
        break;
      case 'complexity':
        systemPrompt += " Your goal is 'Complexity Analyzer'. Analyze the Big-O Time and Space complexity of the provided code. Break it down line-by-line or block-by-block. Suggest an optimization if possible.";
        break;
      case 'docs':
        systemPrompt += " Your goal is 'Auto-Docs'. Take the provided code and rewrite it with professional Docstrings (Google Style) and inline comments explaining complex logic. Do not change the logic, just document it.";
        break;
      case 'critic':
        systemPrompt += " Your goal is 'The Critic'. Rate the code 1-10 on Quality, Readability, and Efficiency. List 3 specific improvements needed to make it industry standard (e.g., PEP8, variable naming).";
        break;
      case 'quiz':
        systemPrompt += " Your goal is 'Quiz Master'. Based on the code provided, generate 3 multiple-choice questions to test the user's understanding of the logic, syntax, or potential bugs in that specific snippet. Provide the answers at the very bottom hidden by a spoiler tag.";
        break;
      default:
        break;
    }

    try {
      const response = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] }
        })
      });

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "Error generating response.";
      
      setOutput(text);
      
      setHistory(prev => [{
        mode: currentMode,
        inputCode: inputCode, 
        output: text, 
        preview: inputCode.substring(0, 30) + "...",
        timestamp: new Date()
      }, ...prev]);

    } catch (err) {
      setError("Failed to connect to Code-Mentor Brain.");
    } finally {
      setLoading(false);
    }
  };

  const ModeIcon = MODES.find(m => m.id === currentMode)?.icon || Code2;
  const bg = isDarkMode ? 'bg-[#0d1117]' : 'bg-white';
  const text = isDarkMode ? 'text-gray-300' : 'text-gray-700';
  const border = isDarkMode ? 'border-gray-800' : 'border-gray-200';
  const panelBg = isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50';
  const headerBg = isDarkMode ? 'bg-[#0d1117]' : 'bg-white';

  if (currentView === 'docs') {
      return <DocumentationPage onGoHome={goHome} onGetStarted={handleModeSwitch} isDarkMode={isDarkMode} toggleTheme={toggleTheme} />;
  }

  if (currentView === 'about') {
      return <AboutPage onGoHome={goHome} onGetStarted={handleModeSwitch} isDarkMode={isDarkMode} toggleTheme={toggleTheme} />;
  }

  return (
    <div className={`flex h-screen ${bg} ${text} font-sans overflow-hidden selection:bg-blue-500/30 transition-colors duration-300`}>
      
      {/* Sidebar - Only show when in app mode */}
      {currentView === 'app' && (
        <div className={`w-64 ${panelBg} border-r ${border} flex flex-col hidden md:flex shrink-0 transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-0 overflow-hidden border-r-0'}`}>
          <div className={`p-4 border-b ${border} flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity`} onClick={goHome}>
            <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Terminal size={18} className="text-white" />
            </div>
            <h1 className={`font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'} tracking-tight`}>Code-Mentor</h1>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className={`text-xs font-semibold ${isDarkMode ? 'text-gray-500' : 'text-gray-400'} uppercase tracking-wider mb-2 px-2 mt-2`}>Modes</p>
            {MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => handleModeSwitch(mode.id)}
                className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-3 transition-all duration-200 ${
                  currentMode === mode.id 
                    ? 'bg-blue-600/10 text-blue-500 border border-blue-500/20' 
                    : `hover:${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'}`
                }`}
              >
                <mode.icon size={18} className={currentMode === mode.id ? 'text-blue-500' : 'text-gray-500'} />
                <div>
                  <span className={`block text-sm font-medium ${currentMode === mode.id ? (isDarkMode ? 'text-blue-400' : 'text-blue-600') : (isDarkMode ? 'text-gray-300' : 'text-gray-700')}`}>{mode.label}</span>
                  <span className="block text-[10px] text-gray-500 opacity-80">{mode.desc.substring(0,25)}...</span>
                </div>
              </button>
            ))}

            {history.length > 0 && (
              <>
                <p className={`text-xs font-semibold ${isDarkMode ? 'text-gray-500' : 'text-gray-400'} uppercase tracking-wider mb-2 px-2 mt-6`}>Session History</p>
                <div className="space-y-1">
                  {history.map((item, idx) => (
                    <div 
                      key={item.id} 
                      onClick={() => loadHistoryItem(item)}
                      className={`group flex items-center justify-between px-3 py-2 text-xs ${isDarkMode ? 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'} border-l-2 border-transparent hover:border-gray-600 rounded-r transition-colors cursor-pointer relative`}
                    >
                      <div className="truncate flex-1 mr-2">
                          <span className="font-bold uppercase text-[10px] mr-2 opacity-50">{item.mode}</span>
                          {item.preview}
                      </div>
                      <button 
                        onClick={(e) => deleteSession(e, item.id)}
                        className={`opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 hover:text-red-500 transition-all absolute right-2 bg-${isDarkMode ? 'gray-800' : 'white'} shadow-sm`}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className={`p-4 border-t ${border}`}>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className={`w-2 h-2 rounded-full ${user ? 'bg-green-500' : 'bg-red-500'}`}></div>
              {user ? 'System Online' : 'Connecting...'}
            </div>
          </div>
        </div>
      )}

      {/* Main Content - Switching between Home and App */}
      <div className={`flex-1 flex flex-col h-full relative overflow-hidden ${bg}`}>
         {currentView === 'home' ? (
           <LandingPage onGetStarted={handleModeSwitch} onNavigate={navigateTo} isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
         ) : (
           <>
            {/* Header */}
            <header className={`h-16 border-b ${border} ${headerBg} flex items-center justify-between px-6 z-10 shrink-0 transition-colors duration-300`}>
              <div className="flex items-center gap-4">
                {/* Left Side Controls */}
                <div className="flex items-center gap-2">
                     <button 
                       onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                       className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-600 hover:text-black'} transition-colors`}
                       title="Toggle Sidebar"
                    >
                       <PanelLeft size={20} />
                    </button>

                    <button 
                       onClick={goHome}
                       className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-600 hover:text-black'} transition-colors`}
                       title="Back to Home"
                    >
                       <Home size={20} />
                    </button>
                </div>
                
                <div className={`h-6 w-px ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'} hidden sm:block`}></div> 

                <div className="flex items-center gap-3">
                  <ModeIcon className={`w-6 h-6 ${MODES.find(m => m.id === currentMode)?.color}`} />
                  <div>
                    <h2 className={`text-lg font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                      {MODES.find(m => m.id === currentMode)?.label}
                    </h2>
                    <p className="text-xs text-gray-500 hidden sm:block">
                      {MODES.find(m => m.id === currentMode)?.desc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                 <button onClick={toggleTheme} className={`p-2 rounded-full ${isDarkMode ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-100 text-gray-600'}`}>
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                 </button>

                <button 
                  onClick={handleDownload}
                  disabled={!inputCode && !output}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all border disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-700' : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300'}`}
                >
                  <Download size={16} />
                  Save as PDF
                </button>
                
                <button 
                  onClick={handleGenerate}
                  disabled={loading || !inputCode}
                  className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-md text-sm font-bold shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-95"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Play size={16} fill="currentColor" />
                  )}
                  RUN MENTOR
                </button>
              </div>
            </header>

            {/* Workspace Split */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              
              {/* Input Area */}
              <div className={`flex-1 w-full lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r ${border} min-h-[50%] lg:min-h-full min-w-0`}>
                <div className={`h-10 ${isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50'} border-b ${border} flex items-center px-4 justify-between shrink-0`}>
                  <span className="text-xs font-mono text-gray-400">INPUT SOURCE</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className={`p-1.5 rounded-md transition-colors ${
                        isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-gray-200' : 'hover:bg-gray-200 text-gray-500 hover:text-gray-800'
                      }`}
                      title="Add File"
                    >
                      <Plus size={16} />
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      onChange={handleFileUpload}
                      accept=".txt,.js,.jsx,.ts,.tsx,.py,.html,.css,.json,.md,.c,.cpp,.h,.java,.rb,.php,.sql"
                    />
                    <button
                      onClick={toggleListening}
                      className={`relative group flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 ${
                        isListening 
                          ? 'bg-blue-500/20 text-blue-400' 
                          : isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-gray-200' : 'hover:bg-gray-200 text-gray-500 hover:text-gray-800'
                      }`}
                      title={isListening ? "Stop Listening" : "Start Voice Input"}
                    >
                      {isListening && (
                        <span className="absolute inset-0 rounded-full bg-blue-500/30 animate-ping"></span>
                      )}
                      {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                    </button>
                    <button 
                      onClick={() => setInputCode('')}
                      className="text-xs text-gray-500 hover:text-red-400"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <textarea
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder={
                    currentMode === 'generator' 
                      ? "E.g., Write a Python function to parse a CSV file and find the average age..." 
                      : currentMode === 'fixer'
                      ? "Paste your broken C code or error message here..."
                      : "Paste your code here..."
                  }
                  className={`flex-1 w-full ${isDarkMode ? 'bg-[#0d1117] text-gray-300 placeholder-gray-700' : 'bg-white text-gray-900 placeholder-gray-400'} p-4 font-mono text-sm resize-none focus:outline-none focus:ring-1 focus:ring-blue-500/50 leading-relaxed`}
                  spellCheck="false"
                />
              </div>

              {/* Output Area */}
              <div className={`flex-1 w-full lg:w-1/2 flex flex-col ${bg} min-h-[50%] lg:min-h-full relative min-w-0`}>
                <div className={`h-10 ${isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50'} border-b ${border} flex items-center px-4 justify-between shrink-0`}>
                  <span className="text-xs font-mono text-blue-500">MENTOR OUTPUT</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={toggleSpeech}
                      disabled={!output}
                      className={`relative group flex items-center justify-center w-6 h-6 rounded-full transition-all duration-300 ${
                        isSpeaking 
                          ? 'bg-blue-500/20 text-blue-400' 
                          : isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-gray-100' : 'hover:bg-gray-200 text-gray-500 hover:text-gray-800'
                      } disabled:opacity-30 disabled:hover:bg-transparent`}
                      title={isSpeaking ? "Stop Reading" : "Read Aloud"}
                    >
                      {isSpeaking && (
                        <span className="absolute inset-0 rounded-full bg-blue-500/30 animate-ping"></span>
                      )}
                      {isSpeaking ? <Square size={12} fill="currentColor" /> : <Volume2 size={14} />}
                    </button>
                    <button 
                      onClick={async () => {
                        const success = await copyToClipboard(output);
                        if (!success) alert("Failed to copy");
                      }}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-500"
                    >
                      <Copy size={12} /> Copy
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-auto p-4 custom-scrollbar w-full">
                  {loading ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-4">
                      <div className="relative">
                        <div className={`w-12 h-12 border-4 ${isDarkMode ? 'border-gray-800' : 'border-gray-200'} rounded-full`}></div>
                        <div className="w-12 h-12 border-4 border-t-blue-500 rounded-full animate-spin absolute top-0 left-0"></div>
                      </div>
                      <p className="text-sm font-mono animate-pulse">Analyzing logic patterns...</p>
                    </div>
                  ) : error ? (
                    <div className="p-4 rounded bg-red-900/10 border border-red-900/50 text-red-400 flex items-start gap-3">
                      <AlertTriangle className="mt-1 flex-shrink-0" size={18} />
                      <div>
                        <h3 className="font-bold text-sm">System Error</h3>
                        <p className="text-sm opacity-80">{error}</p>
                      </div>
                    </div>
                  ) : output ? (
                    <MarkdownRenderer content={output} isDarkMode={isDarkMode} />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-50">
                      <Cpu size={48} className={`mb-4 ${isDarkMode ? 'text-gray-800' : 'text-gray-200'}`} />
                      <p className="text-sm font-medium">Awaiting Input...</p>
                      <p className="text-xs mt-2 max-w-xs text-center">
                        Select a mode from the sidebar and run the mentor to see intelligent analysis.
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Status Bar */}
                <div className={`h-6 ${isDarkMode ? 'bg-[#161b22]' : 'bg-gray-50'} border-t ${border} flex items-center px-4 justify-between text-[10px] text-gray-500 shrink-0`}>
                  <div className="flex gap-4">
                    <span>Ln {inputCode.split('\n').length}, Col {inputCode.length}</span>
                    <span>UTF-8</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Zap size={10} className={loading ? "text-yellow-500" : "text-gray-400"} />
                    <span>AI: Gemini-2.5-Flash</span>
                  </div>
                </div>
              </div>
            </div>
           </>
         )}
      </div>
    </div>
  );
}
