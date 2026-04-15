/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  BookOpen, 
  Lightbulb, 
  Calendar, 
  Trash2, 
  Save,
  ChevronRight,
  History
} from 'lucide-react';
import { Task, DiarySnippet, Thought, AppData, TaskType, DayMood } from './types';

// Simple sound generator using Web Audio API
const playClickSound = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.error('Audio context failed', e);
  }
};

const DEFAULT_FIXED_TASKS = [
  '早起喝水',
  '每日运动 30 分钟',
  '阅读 15 分钟',
  '冥想 10 分钟',
  '复盘今日进度'
];

const MOODS = [
  { emoji: '😊', label: '开心' },
  { emoji: '😐', label: '一般' },
  { emoji: '😔', label: '低落' },
  { emoji: '🔥', label: '充满动力' },
  { emoji: '🧘', label: '平静' },
];

export default function App() {
  const [data, setData] = useState<AppData>(() => {
    const saved = localStorage.getItem('zentrack_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          tasks: parsed.tasks || [],
          diary: parsed.diary || [],
          thoughts: parsed.thoughts || [],
          moods: parsed.moods || [],
          fixedTaskTemplates: parsed.fixedTaskTemplates || DEFAULT_FIXED_TASKS,
          lastResetDate: parsed.lastResetDate || ''
        } as AppData;
      } catch (e) {
        console.error('Failed to parse saved data', e);
      }
    }
    return {
      tasks: [],
      diary: [],
      thoughts: [],
      moods: [],
      fixedTaskTemplates: DEFAULT_FIXED_TASKS,
      lastResetDate: ''
    };
  });

  const [newTaskText, setNewTaskText] = useState('');
  const [newThoughtText, setNewThoughtText] = useState('');
  const [diarySnippet, setDiarySnippet] = useState('');
  const [selectedArchiveDate, setSelectedArchiveDate] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('zentrack_data', JSON.stringify(data));
  }, [data]);

  // Daily Reset Logic
  useEffect(() => {
    if (data.lastResetDate !== today) {
      const newTasks = [...data.tasks];
      
      // 1. Remove yesterday's fixed tasks
      const filteredTasks = newTasks.filter(t => t.type !== 'fixed');
      
      // 2. Add today's fixed tasks
      const todayFixedTasks: Task[] = data.fixedTaskTemplates.map((text, index) => ({
        id: `fixed-${today}-${index}`,
        text,
        completed: false,
        type: 'fixed',
        createdAt: Date.now(),
        date: today
      }));

      setData(prev => ({
        ...prev,
        tasks: [...filteredTasks, ...todayFixedTasks],
        lastResetDate: today
      }));
    }
  }, [data.lastResetDate, today, data.fixedTaskTemplates]);

  const toggleTask = (id: string) => {
    playClickSound();
    setData(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
    }));
  };

  const addTask = (type: TaskType) => {
    if (!newTaskText.trim()) return;
    playClickSound();
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      text: newTaskText,
      completed: false,
      type,
      createdAt: Date.now(),
      date: type === 'fixed' ? today : undefined
    };
    setData(prev => ({
      ...prev,
      tasks: [newTask, ...prev.tasks]
    }));
    setNewTaskText('');
  };

  const deleteTask = (id: string) => {
    setData(prev => ({
      ...prev,
      tasks: prev.tasks.filter(t => t.id !== id)
    }));
  };

  const addDiarySnippet = () => {
    if (!diarySnippet.trim()) return;
    playClickSound();
    const newSnippet: DiarySnippet = {
      id: Math.random().toString(36).substr(2, 9),
      content: diarySnippet,
      date: today,
      timestamp: Date.now()
    };

    setData(prev => ({
      ...prev,
      diary: [newSnippet, ...prev.diary]
    }));
    setDiarySnippet('');
  };

  const deleteDiarySnippet = (id: string) => {
    setData(prev => ({
      ...prev,
      diary: prev.diary.filter(d => d.id !== id)
    }));
  };

  const setMood = (mood: string) => {
    playClickSound();
    setData(prev => {
      const newMoods = prev.moods.filter(m => m.date !== today);
      return {
        ...prev,
        moods: [...newMoods, { date: today, mood }]
      };
    });
  };

  const addThought = () => {
    if (!newThoughtText.trim()) return;
    playClickSound();
    const newThought: Thought = {
      id: Math.random().toString(36).substr(2, 9),
      content: newThoughtText,
      timestamp: Date.now()
    };
    setData(prev => ({
      ...prev,
      thoughts: [newThought, ...prev.thoughts]
    }));
    setNewThoughtText('');
  };

  const deleteThought = (id: string) => {
    setData(prev => ({
      ...prev,
      thoughts: prev.thoughts.filter(t => t.id !== id)
    }));
  };

  const exportDiary = (date: string) => {
    const snippets = data.diary.filter(d => d.date === date).sort((a, b) => a.timestamp - b.timestamp);
    const mood = data.moods.find(m => m.date === date)?.mood || '无心情记录';
    const tasks = data.tasks.filter(t => t.date === date || (t.type === 'adhoc' && new Date(t.createdAt).toLocaleDateString() === date));
    
    let content = `# ZenTrack 日记归档 - ${date}\n\n`;
    content += `今日心情: ${mood}\n\n`;
    content += `## 任务完成情况\n`;
    tasks.forEach(t => {
      content += `- [${t.completed ? 'x' : ' '}] ${t.text}\n`;
    });
    content += `\n## 日记记录\n`;
    snippets.forEach(s => {
      content += `[${new Date(s.timestamp).toLocaleTimeString()}]\n${s.content}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ZenTrack_${date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fixedTasks = data.tasks.filter(t => t.type === 'fixed' && t.date === today);
  const adhocTasks = data.tasks.filter(t => t.type === 'adhoc');
  const todaySnippets = data.diary.filter(d => d.date === today).sort((a, b) => b.timestamp - a.timestamp);
  const currentMood = data.moods.find(m => m.date === today)?.mood;

  // Group archive by date
  const archiveDates = Array.from(new Set(data.diary.map(d => d.date))) as string[];
  archiveDates.sort().reverse();

  return (
    <div className="min-h-screen bg-bg text-text-main font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-border-main px-10 py-5 flex justify-between items-baseline shrink-0">
        <div className="text-2xl font-light tracking-[2px] uppercase">
          {today.replace(/-/g, ' / ')} <span className="text-magenta-accent font-bold">{new Date().toLocaleDateString('zh-CN', { weekday: 'long' }).toUpperCase()}</span>
        </div>
        <div className="text-[12px] text-text-dim uppercase tracking-[1px]">
          System: Operational // ZenTrack v4.02
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[320px_1fr_280px] overflow-hidden">
        {/* Column 1: Tasks */}
        <section className="border-r border-border-main p-6 overflow-y-auto custom-scrollbar">
          <div className="text-[11px] uppercase tracking-[2px] text-text-dim mb-5 flex items-center">
            Fixed Routine <div className="line-accent cyan-line"></div>
          </div>
          
          <div className="space-y-1 mb-8">
            {fixedTasks.map((task) => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`flex items-center py-3 border-b border-white/5 cursor-pointer group transition-all ${task.completed ? 'opacity-50' : ''}`}
              >
                <div className={`w-4 h-4 border border-text-dim mr-3 relative transition-all ${task.completed ? 'bg-cyan-accent border-cyan-accent shadow-[0_0_10px_var(--color-cyan-accent)]' : ''}`} />
                <div className="flex flex-col">
                  <span className={`text-[13px] ${task.completed ? 'line-through text-text-dim' : ''}`}>
                    {task.text}
                  </span>
                  <span className="text-[10px] text-text-dim mt-1">Daily Reset at 00:00</span>
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] uppercase tracking-[2px] text-text-dim mb-5 flex items-center">
            Unfinished / Added <div className="line-accent magenta-line"></div>
          </div>

          <div className="space-y-1 mb-6">
            {adhocTasks.map((task) => (
              <div
                key={task.id}
                className={`flex items-center py-3 border-b border-white/5 group transition-all ${task.completed ? 'opacity-50' : ''}`}
              >
                <div 
                  onClick={() => toggleTask(task.id)}
                  className={`w-4 h-4 border border-text-dim mr-3 relative cursor-pointer transition-all ${task.completed ? 'bg-magenta-accent border-magenta-accent shadow-[0_0_10px_var(--color-magenta-accent)]' : ''}`} 
                />
                <div className="flex-1 flex flex-col">
                  <span className={`text-[13px] ${task.completed ? 'line-through text-text-dim' : ''}`}>
                    {task.text}
                  </span>
                  <span className="text-[10px] text-text-dim mt-1">
                    {new Date(task.createdAt).toLocaleDateString() === today ? 'Added today' : 'Carried from yesterday'}
                  </span>
                </div>
                <button 
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-text-dim hover:text-red-400 transition-all"
                >
                  <Trash2 size={14} />
                </button>
                {task.completed === false && new Date(task.createdAt).toLocaleDateString() !== today && (
                  <div className="text-[9px] px-1 bg-[#333] text-text-dim ml-2 uppercase">Pending</div>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask('adhoc')}
              placeholder="+ Quick Entry Node"
              className="w-full bg-transparent border border-dashed border-[#333] p-2 text-[12px] text-text-dim focus:outline-none focus:border-magenta-accent/50 transition-colors text-center"
            />
          </div>
        </section>

        {/* Column 2: Journal */}
        <section className="border-r border-border-main p-6 flex flex-col overflow-y-auto custom-scrollbar">
          <div className="text-[11px] uppercase tracking-[2px] text-text-dim mb-5 flex items-center">
            Daily Log Archive <div className="line-accent yellow-line"></div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            {/* Mood Selector */}
            <div className="mb-6 flex items-center gap-4">
              <span className="text-[10px] uppercase tracking-widest text-text-dim">今日心情:</span>
              <div className="flex gap-2">
                {MOODS.map(m => (
                  <button
                    key={m.label}
                    onClick={() => setMood(m.emoji)}
                    title={m.label}
                    className={`text-xl p-1 rounded-lg transition-all ${currentMood === m.emoji ? 'bg-white/10 scale-125' : 'opacity-40 hover:opacity-100'}`}
                  >
                    {m.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Snippet */}
            <div className="journal-entry-container bg-[#0d0d0d] border border-border-main p-5 font-serif leading-relaxed text-[#aaa] flex flex-col mb-6 shrink-0">
              <textarea
                value={diarySnippet}
                onChange={(e) => setDiarySnippet(e.target.value)}
                placeholder="记录当下的想法..."
                className="w-full h-24 bg-transparent border-none focus:outline-none resize-none text-[15px]"
              />
              <div className="mt-4 flex justify-between items-center border-t border-white/5 pt-4">
                <div className="flex gap-3">
                  <button
                    onClick={addDiarySnippet}
                    className="text-[10px] uppercase tracking-widest border border-text-dim px-3 py-1 hover:border-yellow-accent hover:text-yellow-accent transition-all"
                  >
                    Add Snippet
                  </button>
                  <button
                    onClick={() => setShowReview(true)}
                    className="text-[10px] uppercase tracking-widest border border-cyan-accent/30 text-cyan-accent/60 px-3 py-1 hover:border-cyan-accent hover:text-cyan-accent transition-all"
                  >
                    Review Today
                  </button>
                </div>
                <button
                  onClick={() => exportDiary(today)}
                  className="text-[10px] uppercase tracking-widest text-text-dim hover:text-white transition-all flex items-center gap-1"
                >
                  <Save size={12} /> Export Day
                </button>
              </div>
            </div>

            {/* Snippets Timeline */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
              {todaySnippets.map((snippet) => (
                <div key={snippet.id} className="group relative pl-4 border-l border-white/5">
                  <div className="absolute -left-[4.5px] top-0 w-2 h-2 rounded-full bg-yellow-accent/30" />
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-mono text-text-dim">
                      {new Date(snippet.timestamp).toLocaleTimeString()}
                    </span>
                    <button
                      onClick={() => deleteDiarySnippet(snippet.id)}
                      className="opacity-0 group-hover:opacity-100 text-text-dim hover:text-red-400 transition-all"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <p className="text-[14px] leading-relaxed text-[#aaa] whitespace-pre-wrap">
                    {snippet.content}
                  </p>
                </div>
              ))}
            </div>

            {/* Archive List */}
            <div className="mt-8 pt-8 border-t border-white/5">
              <div className="text-[10px] text-text-dim uppercase tracking-widest mb-3">Archive History</div>
              <div className="flex flex-wrap gap-2">
                {archiveDates.filter(d => d !== today).map((date) => (
                  <button
                    key={date}
                    onClick={() => setSelectedArchiveDate(selectedArchiveDate === date ? null : date)}
                    className={`text-[10px] px-2 py-1 border transition-all ${
                      selectedArchiveDate === date 
                        ? 'border-yellow-accent text-yellow-accent' 
                        : 'border-[#333] text-text-dim hover:border-text-main'
                    }`}
                  >
                    {date.split('-').slice(1).join('/')}
                  </button>
                ))}
              </div>
              
              <AnimatePresence>
                {selectedArchiveDate && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 p-4 bg-white/[0.02] border border-white/5 rounded-lg overflow-hidden"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[11px] font-bold text-yellow-accent">{selectedArchiveDate} Archive</span>
                      <button onClick={() => exportDiary(selectedArchiveDate)} className="text-[10px] text-text-dim hover:text-white">Export MD</button>
                    </div>
                    <div className="space-y-4">
                      {data.diary.filter(d => d.date === selectedArchiveDate).sort((a, b) => a.timestamp - b.timestamp).map(s => (
                        <div key={s.id} className="text-[13px] text-text-dim border-l border-white/10 pl-3">
                          <div className="text-[9px] mb-1 opacity-50">{new Date(s.timestamp).toLocaleTimeString()}</div>
                          <div className="whitespace-pre-wrap">{s.content}</div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Column 3: Thoughts */}
        <section className="bg-[#070707] p-6 flex flex-col overflow-y-auto custom-scrollbar">
          <div className="text-[11px] uppercase tracking-[2px] text-text-dim mb-5 flex items-center">
            Idea Stream <div className="line-accent green-line"></div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2 custom-scrollbar">
            {data.thoughts.map((thought) => (
              <div
                key={thought.id}
                className="bg-[#111] p-4 border-l-[3px] border-green-accent text-[13px] group relative"
              >
                <p className="text-text-main leading-relaxed whitespace-pre-wrap">{thought.content}</p>
                <div className="mt-3 flex justify-between items-center">
                  <span className="text-[9px] text-text-dim font-mono">
                    {new Date(thought.timestamp).toLocaleTimeString()}
                  </span>
                  <button
                    onClick={() => deleteThought(thought.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-text-dim hover:text-red-400 transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-white/5">
            <input
              type="text"
              value={newThoughtText}
              onChange={(e) => setNewThoughtText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addThought()}
              placeholder="Capture instant thought..."
              className="w-full bg-transparent border border-text-dim p-3 text-[12px] text-white outline-none focus:border-green-accent transition-colors"
            />
          </div>
        </section>
      </main>

      {/* Review Modal */}
      <AnimatePresence>
        {showReview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
            onClick={() => setShowReview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] border border-border-main w-full max-w-2xl max-h-[80vh] overflow-y-auto p-8 custom-scrollbar"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
                <h2 className="text-xl font-light tracking-widest uppercase">今日回顾 // {today}</h2>
                <button onClick={() => setShowReview(false)} className="text-text-dim hover:text-white">CLOSE</button>
              </div>

              <div className="space-y-8">
                {/* Mood */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-[2px] text-yellow-accent mb-2">今日心情</h3>
                  <div className="text-2xl">{currentMood || '未记录'}</div>
                </div>

                {/* Tasks */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-[2px] text-cyan-accent mb-4">任务进度</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10px] text-text-dim mb-2 uppercase">固定任务</div>
                      <div className="space-y-1">
                        {fixedTasks.map(t => (
                          <div key={t.id} className={`text-[13px] flex items-center gap-2 ${t.completed ? 'text-cyan-accent' : 'text-text-dim'}`}>
                            {t.completed ? '✓' : '○'} {t.text}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-dim mb-2 uppercase">新增任务</div>
                      <div className="space-y-1">
                        {adhocTasks.filter(t => new Date(t.createdAt).toLocaleDateString() === today).map(t => (
                          <div key={t.id} className={`text-[13px] flex items-center gap-2 ${t.completed ? 'text-magenta-accent' : 'text-text-dim'}`}>
                            {t.completed ? '✓' : '○'} {t.text}
                          </div>
                        ))}
                        {adhocTasks.filter(t => new Date(t.createdAt).toLocaleDateString() === today).length === 0 && <div className="text-[13px] text-text-dim italic">无</div>}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Diary */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-[2px] text-yellow-accent mb-4">日记片段</h3>
                  <div className="space-y-4">
                    {todaySnippets.length > 0 ? todaySnippets.map(s => (
                      <div key={s.id} className="border-l border-white/10 pl-4">
                        <div className="text-[10px] text-text-dim mb-1">{new Date(s.timestamp).toLocaleTimeString()}</div>
                        <div className="text-[14px] text-[#aaa] whitespace-pre-wrap">{s.content}</div>
                      </div>
                    )) : <div className="text-[13px] text-text-dim italic">今日尚未记录日记</div>}
                  </div>
                </div>

                {/* Thoughts */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-[2px] text-green-accent mb-4">灵感流</h3>
                  <div className="space-y-3">
                    {data.thoughts.filter(t => new Date(t.timestamp).toLocaleDateString() === today).map(t => (
                      <div key={t.id} className="bg-white/[0.02] p-3 text-[13px] border-l border-green-accent">
                        {t.content}
                      </div>
                    ))}
                    {data.thoughts.filter(t => new Date(t.timestamp).toLocaleDateString() === today).length === 0 && <div className="text-[13px] text-text-dim italic">无</div>}
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => {
                    exportDiary(today);
                    setShowReview(false);
                  }}
                  className="text-[10px] uppercase tracking-widest border border-text-dim px-4 py-2 hover:border-white transition-all"
                >
                  Export Markdown
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="px-10 py-3 border-t border-border-main text-[10px] text-[#333] flex justify-between shrink-0">
        <div className="flex gap-4">
          <div>LATENCY: 12ms</div>
          <div>MEMORY: 42%</div>
          <div>STATUS: SYNCED</div>
        </div>
        <div className="tracking-widest">NX_SYSTEM_V4.02</div>
      </footer>
    </div>
  );
}
