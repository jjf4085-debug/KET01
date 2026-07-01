import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Volume2, HelpCircle, CheckCircle2, ArrowRight, Play, RefreshCw, Delete } from 'lucide-react';
import { Word, Difficulty } from '../types';
import { splitIntoSyllables, generateDistractors } from '../utils/syllable';
import { audio } from '../utils/audio';
import Confetti from './Confetti';

interface PracticeSessionProps {
  words: Word[];
  allWords: Word[];
  difficulty: Difficulty;
  onBackToHome: () => void;
  onSessionComplete: (results: { word: string; errors: number }[]) => void;
}

interface PoolItem {
  id: string; // unique id to distinguish duplicate letters
  val: string;
  isUsed: boolean;
}

export default function PracticeSession({
  words,
  allWords,
  difficulty,
  onBackToHome,
  onSessionComplete
}: PracticeSessionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentWord = words[currentIndex];

  // Game state
  const [targetParts, setTargetParts] = useState<string[]>([]);
  const [pool, setPool] = useState<PoolItem[]>([]);
  const [slots, setSlots] = useState<(PoolItem | null)[]>([]); // holds PoolItem or null
  const [isCompleted, setIsCompleted] = useState(false);
  const [shakeInput, setShakeInput] = useState(false);
  const [errorLogged, setErrorLogged] = useState(false);
  const [activeConfetti, setActiveConfetti] = useState(false);

  // Keyboard mode state
  const [keyboardInput, setKeyboardInput] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Session stats tracking
  const [sessionErrors, setSessionErrors] = useState<Record<string, number>>({});

  // Initialize word
  useEffect(() => {
    if (!currentWord) return;

    // Pronounce the word when it loads to help the child
    setTimeout(() => {
      audio.speak(currentWord.word);
    }, 400);

    // Split target word
    let parts: string[] = [];
    if (difficulty === 'easy') {
      parts = splitIntoSyllables(currentWord.word);
    } else {
      // Medium or Hard mode uses letters
      parts = currentWord.word.toLowerCase().split('');
    }

    setTargetParts(parts);
    setIsCompleted(false);
    setErrorLogged(false);
    setKeyboardInput('');

    // Generate pool of blocks
    if (difficulty !== 'hard') {
      // Extract non-space characters or syllables
      const correctParts = parts.filter(p => p !== ' ');
      const rawDistractors = generateDistractors(
        currentWord.word,
        difficulty === 'medium',
        allWords.map(w => w.word)
      );

      // Create unique pool items
      const poolItems: PoolItem[] = [
        ...correctParts.map((val, i) => ({ id: `c-${val}-${i}`, val, isUsed: false })),
        ...rawDistractors.map((val, i) => ({ id: `d-${val}-${i}`, val, isUsed: false }))
      ];

      // Shuffle pool
      const shuffled = [...poolItems].sort(() => Math.random() - 0.5);
      setPool(shuffled);

      // Initialize empty slots (spaces pre-filled with a space card)
      const initialSlots = parts.map(part => {
        if (part === ' ') {
          return { id: 'space', val: ' ', isUsed: true };
        }
        return null;
      });
      setSlots(initialSlots);
    } else {
      // Hard mode keyboard focus
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 500);
    }
  }, [currentIndex, currentWord, difficulty, allWords]);

  if (!currentWord) {
    return (
      <div className="min-h-screen bg-[#FFF9E6] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-black font-black text-lg">没有可加载的词汇</p>
        <button onClick={onBackToHome} className="btn-primary mt-4 px-6 py-3">
          返回
        </button>
      </div>
    );
  }

  // --- HTML5 Drag and Drop events ---
  const handleDragStart = (e: React.DragEvent, itemIndex: number) => {
    e.dataTransfer.setData('text/plain', String(itemIndex));
  };

  const handleDrop = (e: React.DragEvent, targetSlotIndex: number) => {
    e.preventDefault();
    const sourceItemIndexStr = e.dataTransfer.getData('text/plain');
    if (sourceItemIndexStr === '') return;

    const sourceItemIndex = parseInt(sourceItemIndexStr);
    
    // Check if dragging from another slot
    if (sourceItemIndexStr.startsWith('slot-')) {
      const fromSlotIdx = parseInt(sourceItemIndexStr.replace('slot-', ''));
      if (fromSlotIdx === targetSlotIndex) return;

      const itemToMove = slots[fromSlotIdx];
      if (!itemToMove) return;

      const newSlots = [...slots];
      // Swap or replace
      const existingInTarget = slots[targetSlotIndex];
      newSlots[targetSlotIndex] = itemToMove;
      newSlots[fromSlotIdx] = existingInTarget;
      setSlots(newSlots);
      return;
    }

    // Dragging from pool to slot
    const item = pool[sourceItemIndex];
    if (!item || item.isUsed || slots[targetSlotIndex] !== null) return;

    // Place item
    const newSlots = [...slots];
    newSlots[targetSlotIndex] = item;
    setSlots(newSlots);

    // Mark as used in pool
    const newPool = [...pool];
    newPool[sourceItemIndex].isUsed = true;
    setPool(newPool);
  };

  const handleDragStartFromSlot = (e: React.DragEvent, slotIdx: number) => {
    e.dataTransfer.setData('text/plain', `slot-${slotIdx}`);
  };

  // --- Click to Move interactions ---
  const handlePoolItemClick = (itemIndex: number) => {
    if (isCompleted) return;
    const item = pool[itemIndex];
    if (!item || item.isUsed) return;

    // Find first empty slot
    const firstEmptyIdx = slots.findIndex(s => s === null);
    if (firstEmptyIdx === -1) return; // All slots filled

    const newSlots = [...slots];
    newSlots[firstEmptyIdx] = item;
    setSlots(newSlots);

    const newPool = [...pool];
    newPool[itemIndex].isUsed = true;
    setPool(newPool);
  };

  const handleSlotClick = (slotIdx: number) => {
    if (isCompleted) return;
    const item = slots[slotIdx];
    if (!item || item.val === ' ') return; // empty slot or static spacer

    // Remove from slots
    const newSlots = [...slots];
    newSlots[slotIdx] = null;
    setSlots(newSlots);

    // Mark pool item as unused
    const newPool = pool.map(p => {
      if (p.id === item.id) {
        return { ...p, isUsed: false };
      }
      return p;
    });
    setPool(newPool);
  };

  const handleResetSlots = () => {
    if (isCompleted) return;
    const newSlots = slots.map(s => (s?.val === ' ' ? s : null));
    setSlots(newSlots);

    const newPool = pool.map(p => ({ ...p, isUsed: false }));
    setPool(newPool);
  };

  // --- Speech Helper ---
  const handleHearAgain = () => {
    audio.speak(currentWord.word);
  };

  // --- Verification ---
  const handleVerifySpelling = () => {
    if (isCompleted) return;

    // Reconstruct spelled word
    const spelled = slots.map(s => s?.val || '').join('');
    const target = currentWord.word.toLowerCase();

    if (spelled === target) {
      triggerSuccess();
    } else {
      triggerFailure();
    }
  };

  const handleKeyboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompleted) return;

    const typed = keyboardInput.trim().toLowerCase();
    const target = currentWord.word.toLowerCase();

    if (typed === target) {
      triggerSuccess();
    } else {
      triggerFailure();
    }
  };

  const triggerSuccess = () => {
    setIsCompleted(true);
    setActiveConfetti(true);
    audio.playSuccessSound();
    audio.speak(currentWord.word);

    // Clear confetti and auto-advance after 1.2 seconds
    setTimeout(() => {
      setActiveConfetti(false);
      handleAdvanceWord();
    }, 1500);
  };

  const triggerFailure = () => {
    // Record error in session
    const wordKey = currentWord.word;
    setSessionErrors(prev => ({
      ...prev,
      [wordKey]: (prev[wordKey] || 0) + 1
    }));

    if (difficulty === 'hard') {
      // Input shake and clear
      setShakeInput(true);
      setTimeout(() => setShakeInput(false), 500);
      setKeyboardInput('');
      if (inputRef.current) inputRef.current.focus();
    } else {
      // In blocks mode, shake or reset partially? Let's just reset slots so they can retry
      setShakeInput(true);
      setTimeout(() => setShakeInput(false), 500);
    }
  };

  const handleAdvanceWord = () => {
    if (currentIndex + 1 < words.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // End of this practice list!
      const results = words.map(w => ({
        word: w.word,
        errors: sessionErrors[w.word] || 0
      }));
      onSessionComplete(results);
    }
  };

  // Helper check to see if all slots are filled
  const allSlotsFilled = slots.every(s => s !== null);

  return (
    <div className="min-h-screen bg-[#FFF9E6] flex flex-col justify-between" id="practice-session-root">
      {/* Confetti canvas animation */}
      <Confetti active={activeConfetti} />

      {/* Top Header */}
      <header className="bg-white border-b-4 border-black px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-[0_4px_0px_rgba(0,0,0,0.1)]">
        <button
          onClick={onBackToHome}
          className="btn-ghost px-4 py-2 text-sm font-black text-black flex items-center gap-1 shadow-[2px_2px_0px_#000]"
        >
          <Home className="w-4 h-4 stroke-[2.5px]" />
          🏠 返回主页
        </button>

        <div className="text-center">
          <span className="text-xs font-black text-[#FF7E67] tracking-wider uppercase bg-[#FF7E67]/10 px-2.5 py-1 rounded-full border border-[#FF7E67]">
            {difficulty === 'easy' ? '🧸 简单 (音节积木)' : difficulty === 'medium' ? '🧩 中等 (字母积木)' : '⌨️ 困难 (键盘默写)'}
          </span>
          <h2 className="text-sm font-black text-black mt-1">
            进度: <span className="text-[#FF7E67]">{currentIndex + 1}</span> / {words.length}
          </h2>
        </div>

        <div className="w-[100px] bg-white border-2 border-black h-4 rounded-full overflow-hidden shadow-[1px_1px_0px_#000]">
          <div 
            className="bg-[#FFD25D] h-full rounded-full transition-all duration-300 border-r border-black"
            style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
          />
        </div>
      </header>

      {/* Main Workspace Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-3xl w-full mx-auto space-y-8">
        
        {/* Word Information Card */}
        <motion.div 
          layout
          className={`w-full bg-white rounded-3xl border-4 border-black p-6 md:p-8 text-center space-y-4 shadow-[6px_6px_0px_#000] transition-all duration-300 relative overflow-hidden ${
            isCompleted ? 'bg-[#4FD1C5]/10 border-[#4FD1C5] shadow-[6px_6px_0px_#4FD1C5]' : ''
          }`}
          id="word-info-card"
        >
          {/* Category Label */}
          <div className="flex justify-center">
            <span className="px-3.5 py-1 bg-[#FFF9E6] border-2 border-black text-black font-black text-xs rounded-full shadow-[2px_2px_0px_#000]">
              🏷️ {currentWord.category}
            </span>
          </div>

          {/* Core translation text */}
          <div className="space-y-1">
            <h1 className="text-4xl md:text-5xl font-black text-black tracking-tight leading-normal">
              {currentWord.chinese}
            </h1>
            {isCompleted && (
              <motion.p 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-3xl md:text-4xl font-black text-[#4FD1C5] tracking-wide font-sans animate-bounce"
              >
                {currentWord.word}
              </motion.p>
            )}
          </div>

          {/* Hear button */}
          <div className="flex justify-center gap-3">
            <button
              onClick={handleHearAgain}
              className="px-5 py-2.5 bg-white border-3 border-black text-black rounded-2xl font-black text-sm hover:bg-[#FFF9E6] transition-all flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-[1px]"
            >
              <Volume2 className="w-4 h-4 stroke-[2.5px]" />
              听读音 (Pronounce)
            </button>
          </div>
        </motion.div>

        {/* Level 3: Keyboard inputs */}
        {difficulty === 'hard' ? (
          <form onSubmit={handleKeyboardSubmit} className="w-full max-w-md space-y-4 text-center">
            <motion.div
              animate={shakeInput ? { x: [-10, 10, -10, 10, -5, 5, 0] } : {}}
              transition={{ duration: 0.4 }}
              className={`relative rounded-3xl border-4 bg-white p-4 transition-all duration-200 shadow-[4px_4px_0px_#000] ${
                shakeInput ? 'border-rose-500 shadow-[4px_4px_0px_rgba(239,68,68,0.2)]' : isCompleted ? 'border-[#4FD1C5]' : 'border-black focus-within:shadow-[6px_6px_0px_#000]'
              }`}
            >
              <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                disabled={isCompleted}
                value={keyboardInput}
                onChange={(e) => setKeyboardInput(e.target.value)}
                placeholder="在此处拼写单词..."
                className="w-full text-center text-2xl font-black text-black bg-transparent border-none outline-none placeholder:text-gray-300"
              />
            </motion.div>
            <p className="text-xs text-gray-500 font-extrabold italic">输入拼写后敲击回车或点击提交验证即可 🚀</p>

            <button
              type="submit"
              disabled={isCompleted || !keyboardInput.trim()}
              className={`w-full py-4 rounded-2xl font-black text-lg transition-all border-4 border-black ${
                keyboardInput.trim() && !isCompleted
                  ? 'bg-[#FF7E67] text-white hover:bg-[#FF7E67]/90 shadow-[4px_4px_0px_#000] cursor-pointer'
                  : 'bg-white text-gray-400 cursor-not-allowed shadow-[2px_2px_0px_#000]'
              }`}
            >
              提交验证 (Verify)
            </button>
          </form>
        ) : (
          /* Level 1 & 2: Building Block Workspaces */
          <div className="w-full space-y-12">
            
            {/* STAGE SLOTS (凹槽) */}
            <motion.div 
              animate={shakeInput ? { x: [-8, 8, -8, 8, -4, 4, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="flex flex-wrap justify-center items-center gap-3 bg-white border-4 border-black p-6 rounded-3xl min-h-[110px] shadow-[4px_4px_0px_#000]"
              id="slots-container"
            >
              {slots.map((slot, index) => {
                // If it's a fixed space block for phrasal verb word split
                if (slot?.id === 'space') {
                  return (
                    <div 
                      key={`space-${index}`} 
                      className="w-8 h-12 flex items-center justify-center opacity-0 select-none pointer-events-none" 
                    />
                  );
                }

                return (
                  <div
                    key={`slot-${index}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDrop(e, index)}
                    onClick={() => handleSlotClick(index)}
                    className={`min-w-[48px] px-3.5 h-14 border-4 rounded-2xl flex items-center justify-center transition-all cursor-pointer select-none font-black text-xl md:text-2xl ${
                      slot 
                        ? 'border-black bg-[#FFD25D] text-black shadow-[2px_2px_0px_#000] active:translate-y-[1px]'
                        : 'border-dashed border-gray-300 bg-[#FFF9E6] hover:bg-white'
                    }`}
                    draggable={!!slot}
                    onDragStart={(e) => handleDragStartFromSlot(e, index)}
                  >
                    {slot ? slot.val : ''}
                  </div>
                );
              })}
            </motion.div>

            {/* BLOCK POOL (可拖拽/可点击积木块) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-black text-black uppercase tracking-wide">积木池 (Blocks Pool) - 点击或拖拽拼装</span>
                <button
                  onClick={handleResetSlots}
                  disabled={isCompleted}
                  className="text-xs font-black text-black bg-white border-2 border-black px-2.5 py-1.5 rounded-lg hover:bg-[#FFF9E6] transition-all shadow-[1.5px_1.5px_0px_#000] flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  全部清空
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-3 bg-white border-4 border-black p-6 rounded-3xl shadow-[4px_4px_0px_#000]" id="pool-container">
                {pool.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    draggable={!item.isUsed && !isCompleted}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onClick={() => handlePoolItemClick(index)}
                    className={`min-w-[48px] px-3.5 h-14 rounded-2xl flex items-center justify-center font-black text-xl md:text-2xl border-3 shadow-[2.5px_2.5px_0px_#000] transition-all select-none ${
                      item.isUsed
                        ? 'opacity-30 border-black bg-gray-100 text-gray-300 cursor-not-allowed scale-90 shadow-none'
                        : isCompleted
                        ? 'border-black bg-[#4FD1C5] text-white cursor-not-allowed'
                        : 'border-black bg-white hover:border-black text-black hover:bg-[#FFF9E6] cursor-pointer hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]'
                    }`}
                  >
                    {item.val}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* ACTION SUBMIT BUTTON */}
            <div className="flex justify-center pt-2">
              <button
                onClick={handleVerifySpelling}
                disabled={isCompleted || !allSlotsFilled}
                className={`w-full max-w-sm py-4 rounded-2xl font-black text-lg transition-all border-4 border-black ${
                  allSlotsFilled && !isCompleted
                    ? 'bg-[#FF7E67] text-white hover:bg-[#FF7E67]/90 shadow-[4px_4px_0px_#000] cursor-pointer'
                    : 'bg-white text-gray-400 cursor-not-allowed shadow-[2px_2px_0px_#000]'
                }`}
                id="submit-verify-btn"
              >
                提交验证 (Verify Spelling)
              </button>
            </div>

          </div>
        )}
      </main>

      {/* Footer guideline */}
      <footer className="bg-white border-t-4 border-black px-6 py-4 text-center text-xs text-black font-black shadow-[0_-4px_0px_rgba(0,0,0,0.05)]">
        🛡️ 答错不会有处罚，系统会温柔地帮您记入错题本，放心去拼吧！
      </footer>
    </div>
  );
}
