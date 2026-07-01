import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Award, 
  Sparkles, 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Home, 
  AlertCircle,
  Volume2,
  ListRestart
} from 'lucide-react';
import { KET_WORDS } from './data';
import { UserProgress, Difficulty, Word, WrongWord } from './types';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import WrongWords from './components/WrongWords';
import PracticeSession from './components/PracticeSession';
import { audio } from './utils/audio';

const STORAGE_KEY = 'ket_word_builder_progress';

export default function App() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);

  // Navigation states
  const [currentView, setCurrentView] = useState<'dashboard' | 'session' | 'wrong-words'>('dashboard');
  const [activePracticeWords, setActivePracticeWords] = useState<Word[]>([]);
  const [isInfinitePractice, setIsInfinitePractice] = useState(false);

  // Session complete overlay state
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [summaryResults, setSummaryResults] = useState<{ word: string; errors: number }[]>([]);

  // Load progress from LocalStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setProgress(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load user progress:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save progress helper
  const saveProgress = (newProgress: UserProgress) => {
    setProgress(newProgress);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newProgress));
    } catch (e) {
      console.error('Failed to save user progress:', e);
    }
  };

  const handleOnboardingComplete = (initialProgress: UserProgress) => {
    saveProgress(initialProgress);
  };

  const handleResetPlan = () => {
    if (!progress) return;
    // Reset progress but preserve the errorCount (wrong word history!)
    const currentWordStates = { ...progress.wordStates };
    
    // Clear learning states but keep error counts
    const preservedWordStates: Record<string, any> = {};
    Object.keys(currentWordStates).forEach(w => {
      if (currentWordStates[w].errorCount > 0) {
        preservedWordStates[w] = {
          learned: false,
          errorCount: currentWordStates[w].errorCount,
          efactor: 2.5,
          interval: 0
        };
      }
    });

    setProgress(null);
    localStorage.removeItem(STORAGE_KEY);
    
    // Quick delay to avoid React race conditions
    setTimeout(() => {
      const resetProgress: UserProgress = {
        nickname: '',
        targetDays: 10,
        currentDay: 1,
        startDate: new Date().toISOString().split('T')[0],
        completedDates: [],
        difficulty: 'medium',
        wordStates: preservedWordStates
      };
      // Keep it in onboarding screen
    }, 100);
  };

  const handleChangeDifficulty = (newDiff: Difficulty) => {
    if (!progress) return;
    saveProgress({
      ...progress,
      difficulty: newDiff
    });
  };

  // Compile words to study for Today's Session
  const startTodaySession = (selectedDifficulty: Difficulty, isInfinite: boolean) => {
    if (!progress) return;

    let targetWords: Word[] = [];
    setIsInfinitePractice(isInfinite);

    if (isInfinite) {
      // Pull 5 random words from the full dictionary for free practice
      const shuffled = [...KET_WORDS].sort(() => Math.random() - 0.5);
      targetWords = shuffled.slice(0, 5);
    } else {
      // Standard Today's schedule challenge
      const todayStr = new Date().toISOString().split('T')[0];
      
      // Find learned words vs unlearned
      const learnedSet = new Set(
        Object.keys(progress.wordStates).filter(w => progress.wordStates[w]?.learned)
      );

      // 1. Pull due review words first (SM-2 reps due today)
      const dueReviews = KET_WORDS.filter(w => {
        const state = progress.wordStates[w.word];
        return state && state.learned && state.nextReviewDate && state.nextReviewDate <= todayStr;
      });

      // 2. Pull today's quota of new unlearned words
      const unlearnedList = KET_WORDS.filter(w => !learnedSet.has(w.word));
      const remainingDays = Math.max(1, progress.targetDays - progress.completedDates.length);
      const dailyNewCount = Math.min(
        unlearnedList.length,
        Math.max(5, Math.ceil(unlearnedList.length / remainingDays))
      );

      // Take the new words
      const newWordsToday = unlearnedList.slice(0, dailyNewCount);

      // Combine them
      targetWords = [...dueReviews, ...newWordsToday];

      // Safe fallback if for some reason the pool is empty
      if (targetWords.length === 0) {
        // Fallback to next 5 unlearned words or 5 random words
        targetWords = unlearnedList.slice(0, 5);
      }
    }

    setActivePracticeWords(targetWords);
    setCurrentView('session');
  };

  // Start direct training for specific words (e.g. from Wrong Words card click)
  const startSpecificSession = (wordsToPractice: Word[]) => {
    setIsInfinitePractice(true); // treat custom/wrong words session as infinite/free practice
    setActivePracticeWords(wordsToPractice.slice(0, 10)); // limit to 10 max at once
    setCurrentView('session');
  };

  const handleSessionComplete = (results: { word: string; errors: number }[]) => {
    if (!progress) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const updatedWordStates = { ...progress.wordStates };

    results.forEach(res => {
      const current = updatedWordStates[res.word] || {
        learned: false,
        errorCount: 0,
        efactor: 2.5,
        interval: 0,
        nextReviewDate: todayStr
      };

      // Accumulate error count
      const updatedErrorCount = current.errorCount + res.errors;

      // SM-2 Spaced repetitions parameters update
      let q = 5; // quality score
      if (res.errors === 1) q = 4;
      else if (res.errors === 2) q = 3;
      else if (res.errors > 2) q = 2;

      let nextInterval = 1;
      let nextEfactor = current.efactor;

      if (res.errors === 0) {
        // Correct first attempt
        if (current.interval === 0) {
          nextInterval = 1;
        } else if (current.interval === 1) {
          nextInterval = 3;
        } else if (current.interval === 3) {
          nextInterval = 6;
        } else {
          nextInterval = Math.round(current.interval * current.efactor);
        }
        // update E-factor
        nextEfactor = current.efactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
      } else {
        // Spell mistake made: reset repetition speed to re-confirm tomorrow
        nextInterval = 1;
        nextEfactor = Math.max(1.3, current.efactor - 0.15);
      }

      // Format next review date YYYY-MM-DD
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + nextInterval);
      const nextReviewDateStr = nextDate.toISOString().split('T')[0];

      updatedWordStates[res.word] = {
        learned: true,
        lastLearnedDate: todayStr,
        errorCount: updatedErrorCount,
        efactor: Math.max(1.3, nextEfactor),
        interval: nextInterval,
        nextReviewDate: nextReviewDateStr
      };
    });

    // Update plan days
    let updatedCompletedDates = [...progress.completedDates];
    let updatedCurrentDay = progress.currentDay;

    // Only mark today's challenge as complete if they completed a standard scheduler plan
    if (!isInfinitePractice && !updatedCompletedDates.includes(todayStr)) {
      updatedCompletedDates.push(todayStr);
      updatedCurrentDay = updatedCompletedDates.length + 1;
    }

    const nextProgress: UserProgress = {
      ...progress,
      currentDay: updatedCurrentDay,
      completedDates: updatedCompletedDates,
      wordStates: updatedWordStates
    };

    saveProgress(nextProgress);
    setSummaryResults(results);
    setShowSummaryModal(true);
  };

  const handleCloseSummary = () => {
    setShowSummaryModal(false);
    setCurrentView('dashboard');
  };

  // Compile list of wrong words from LocalStorage state
  const getWrongWordsList = (): WrongWord[] => {
    if (!progress) return [];
    
    const list: WrongWord[] = [];
    Object.keys(progress.wordStates).forEach(w => {
      const state = progress.wordStates[w];
      if (state && state.errorCount > 0) {
        const wordInfo = KET_WORDS.find(item => item.word.toLowerCase() === w.toLowerCase());
        list.push({
          word: w,
          chinese: wordInfo?.chinese || '未知词义',
          category: wordInfo?.category || '常用词汇',
          errorCount: state.errorCount
        });
      }
    });

    // Sort descending by errorCount
    return list.sort((a, b) => b.errorCount - a.errorCount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9E6] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#FF7E67] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-black font-extrabold text-xl">载入中，请稍候...</p>
        </div>
      </div>
    );
  }

  // Router layout selector
  if (!progress || !progress.nickname) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="bg-[#FFF9E6] min-h-screen">
      <AnimatePresence mode="wait">
        {currentView === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Dashboard
              progress={progress}
              allWords={KET_WORDS}
              wrongWordsCount={getWrongWordsList().length}
              onStartSession={startTodaySession}
              onChangeDifficulty={handleChangeDifficulty}
              onResetPlan={handleResetPlan}
              onViewWrongWords={() => setCurrentView('wrong-words')}
            />
          </motion.div>
        )}

        {currentView === 'session' && (
          <motion.div
            key="session"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <PracticeSession
              words={activePracticeWords}
              allWords={KET_WORDS}
              difficulty={progress.difficulty}
              onBackToHome={() => setCurrentView('dashboard')}
              onSessionComplete={handleSessionComplete}
            />
          </motion.div>
        )}

        {currentView === 'wrong-words' && (
          <motion.div
            key="wrong-words"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <WrongWords
              wrongWords={getWrongWordsList()}
              allWords={KET_WORDS}
              onBackToHome={() => setCurrentView('dashboard')}
              onStartPractice={startSpecificSession}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Elegant Results Summary Overlay Modal */}
      <AnimatePresence>
        {showSummaryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseSummary}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[24px] border-4 border-black shadow-[8px_8px_0px_#000] overflow-hidden"
              id="summary-modal"
            >
              {/* Header */}
              <div className="bg-[#FF7E67] border-b-4 border-black p-6 text-center text-white relative">
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="inline-block p-2.5 bg-black/20 border-2 border-black rounded-2xl mb-2 shadow-[2px_2px_0px_#000]"
                >
                  <Award className="w-8 h-8 text-white fill-white/10" />
                </motion.div>
                <h3 className="text-2xl font-black text-white drop-shadow-[2px_2px_0px_#000]">🎉 恭喜通关本组词汇！</h3>
                <p className="text-xs text-white font-extrabold mt-1">Spelling Session Completed Successfully</p>
              </div>

              {/* Body stats */}
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="bg-[#FFF9E6] p-4 rounded-2xl border-3 border-black shadow-[4px_4px_0px_#000]">
                    <span className="block text-2xl font-black text-black">{summaryResults.length}</span>
                    <span className="text-xs text-black font-extrabold">挑战词汇总量</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-3 border-black shadow-[4px_4px_0px_#000]">
                    <span className="block text-2xl font-black text-[#FF7E67]">
                      {summaryResults.filter(r => r.errors === 0).length}
                    </span>
                    <span className="text-xs text-black font-extrabold">一次性通关词</span>
                  </div>
                </div>

                {/* Score breakdown list */}
                <div className="space-y-3">
                  <h4 className="text-xs font-black text-black uppercase tracking-wider">本组词汇拼写详情 (Review Board)</h4>
                  <div className="max-h-[160px] overflow-y-auto border-3 border-black rounded-2xl p-2 space-y-2 bg-[#FFF9E6]">
                    {summaryResults.map((item, index) => (
                      <div 
                        key={item.word}
                        onClick={() => audio.speak(item.word)}
                        className="p-2.5 bg-white rounded-xl border-2 border-black flex items-center justify-between hover:bg-[#FFD25D]/30 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-black font-black w-5">{index + 1}.</span>
                          <div>
                            <p className="text-sm font-extrabold text-black group-hover:text-[#FF7E67] transition-colors flex items-center gap-1">
                              {item.word}
                              <Volume2 className="w-3.5 h-3.5 text-black inline" />
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          {item.errors === 0 ? (
                            <span className="inline-block px-2 py-0.5 bg-[#4FD1C5] text-white border border-black font-bold text-[10px] rounded-md">
                              一次答对 🌟
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 bg-[#FF7E67] text-white border border-black font-bold text-[10px] rounded-md">
                              重试了 {item.errors} 次
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <div className="p-6 pt-0">
                <button
                  onClick={handleCloseSummary}
                  id="close-summary-btn"
                  className="btn-primary w-full py-3.5 text-base cursor-pointer flex items-center justify-center gap-1"
                >
                  太棒了，返回主页
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
