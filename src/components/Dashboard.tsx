import React from 'react';
import { 
  Sparkles, 
  Settings2, 
  BookOpen, 
  Calendar, 
  Award, 
  Shuffle, 
  GraduationCap, 
  ArrowRight,
  Brain,
  Layers,
  ChevronRight,
  BookmarkCheck,
  Volume2
} from 'lucide-react';
import { UserProgress, Difficulty, Word } from '../types';

interface DashboardProps {
  progress: UserProgress;
  allWords: Word[];
  wrongWordsCount: number;
  onStartSession: (difficulty: Difficulty, isInfinite: boolean) => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  onResetPlan: () => void;
  onViewWrongWords: () => void;
}

export default function Dashboard({
  progress,
  allWords,
  wrongWordsCount,
  onStartSession,
  onChangeDifficulty,
  onResetPlan,
  onViewWrongWords
}: DashboardProps) {
  const { nickname, targetDays, currentDay, completedDates, difficulty, wordStates } = progress;

  // Calculate statistics
  const totalWords = allWords.length;
  
  const learnedWords = Object.keys(wordStates).filter(
    w => wordStates[w]?.learned
  );
  const learnedCount = learnedWords.length;
  const unlearnedCount = totalWords - learnedCount;

  // Repetition review calculation (due today based on nextReviewDate <= today)
  const todayStr = new Date().toISOString().split('T')[0];
  const dueReviewCount = Object.keys(wordStates).filter(w => {
    const state = wordStates[w];
    return state && state.learned && state.nextReviewDate && state.nextReviewDate <= todayStr;
  }).length;

  // Daily task words count formula: Math.max(5, Math.ceil(unlearnedCount / remainingDays))
  const remainingDays = Math.max(1, targetDays - completedDates.length);
  const dailyNewCount = Math.min(
    unlearnedCount,
    Math.max(5, Math.ceil(unlearnedCount / remainingDays))
  );

  // Check if today's task is already complete
  const isTodayComplete = completedDates.includes(todayStr);

  const handleStartTodayTask = () => {
    onStartSession(difficulty, false);
  };

  const handleStartInfinitePractice = () => {
    onStartSession(difficulty, true);
  };

  return (
    <div className="min-h-screen bg-[#FFF9E6] flex flex-col pb-12" id="dashboard-root">
      {/* Top Header / Welcome Row */}
      <header className="bg-white border-b-4 border-black px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-[0_4px_0px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#FFD25D] border-3 border-black text-black rounded-full flex items-center justify-center font-black text-xl shadow-[2px_2px_0px_#000]">
            {nickname.trim().charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-black text-black">你好，{nickname}！</h2>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">KET Words Builder</p>
          </div>
        </div>

        <button
          onClick={() => {
            if (confirm('重新制定计划将清除当前的天数进度，但会保留您的错题本记录。确定要重新开始吗？')) {
              onResetPlan();
            }
          }}
          id="reset-plan-btn"
          className="btn-ghost px-4 py-2 text-xs font-black text-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000]"
          title="重新制定计划"
        >
          <Settings2 className="w-4 h-4 text-black" />
          重新计划
        </button>
      </header>

      <main className="max-w-4xl w-full mx-auto px-6 pt-8 space-y-8 flex-1">
        
        {/* Welcome Goal Banner Card */}
        <div className="bg-[#FF7E67] border-4 border-black rounded-3xl p-6 text-white shadow-[8px_8px_0px_#000] relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-block px-3 py-1 bg-white border-2 border-black text-black text-xs font-black rounded-full shadow-[2px_2px_0px_#000]">
                🚩 {targetDays} 天通关挑战
              </span>
              <h1 className="text-3xl md:text-4xl font-black text-white drop-shadow-[2.5px_2.5px_0px_#000] tracking-tight">
                今天是你的第 <span className="text-[#FFD25D] underline decoration-wavy decoration-white decoration-3 underline-offset-4">{completedDates.length + 1}</span> 天探险！
              </h1>
              <p className="text-white text-sm max-w-xl font-extrabold">
                勇敢的探险家，今天我们有新单词等待拼装。攻克每个积木，你将能熟练掌握所有的 KET 核心词汇！
              </p>
            </div>
            
            <div className="flex gap-4 items-center">
              <div className="bg-white text-black border-3 border-black px-4 py-3.5 rounded-2xl shadow-[4px_4px_0px_#000] text-center min-w-[90px]">
                <span className="block text-3xl font-black text-[#FF7E67]">{completedDates.length}</span>
                <span className="text-[10px] text-gray-500 font-black uppercase">已通关</span>
              </div>
              <div className="bg-white text-black border-3 border-black px-4 py-3.5 rounded-2xl shadow-[4px_4px_0px_#000] text-center min-w-[90px]">
                <span className="block text-3xl font-black text-black">{Math.max(0, targetDays - completedDates.length)}</span>
                <span className="text-[10px] text-gray-500 font-black uppercase">剩余天数</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Learning Statistics (Bento Grid Style) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" id="stats-grid">
          {/* Box 1: Learned */}
          <div className="bento-card p-5 flex flex-col justify-between space-y-4 shadow-[4px_4px_0px_#000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500">已学习 (Learned)</span>
              <div className="p-1.5 bg-[#4FD1C5] text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]">
                <BookmarkCheck className="w-4 h-4 stroke-[3px]" />
              </div>
            </div>

            <div>
              <span className="text-3xl font-black text-black">{learnedCount}</span>
              <span className="text-xs text-gray-500 font-bold ml-1">/ {totalWords} 词</span>
              <div className="w-full bg-[#FFF9E6] border-2 border-black h-4 rounded-full mt-2.5 overflow-hidden shadow-[inset_1px_1px_0px_#000]">
                <div 
                  className="bg-[#4FD1C5] h-full rounded-full transition-all duration-500 border-r-2 border-black" 
                  style={{ width: `${(learnedCount / totalWords) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Box 2: Review Repetitions */}
          <div className="bento-card p-5 flex flex-col justify-between space-y-4 shadow-[4px_4px_0px_#000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500">今日复习 (Review)</span>
              <div className="p-1.5 bg-[#FFD25D] text-black border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]">
                <Brain className="w-4 h-4 stroke-[3px]" />
              </div>
            </div>

            <div>
              <span className="text-3xl font-black text-black">{dueReviewCount}</span>
              <span className="text-xs text-gray-500 font-bold ml-1">词需巩固</span>
              <p className="text-[10px] text-[#FF7E67] font-black mt-1 uppercase">SM-2 Spaced Rep</p>
            </div>
          </div>

          {/* Box 3: Remaining words */}
          <div className="bento-card p-5 flex flex-col justify-between space-y-4 shadow-[4px_4px_0px_#000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500">未学习 (Unlearned)</span>
              <div className="p-1.5 bg-white text-black border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]">
                <BookOpen className="w-4 h-4 stroke-[3px]" />
              </div>
            </div>
            <div>
              <span className="text-3xl font-black text-black">{unlearnedCount}</span>
              <span className="text-xs text-gray-500 font-bold ml-1">词待解锁</span>
              <p className="text-[10px] text-gray-500 font-bold mt-1">按计划稳步前进</p>
            </div>
          </div>

          {/* Box 4: Wrong notebook */}
          <div 
            onClick={onViewWrongWords}
            className="bento-card p-5 hover:bg-[#FF7E67]/5 flex flex-col justify-between space-y-4 cursor-pointer group transition-transform shadow-[4px_4px_0px_#000] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#000]"
            id="wrong-words-stat-card"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500">错题本 (Notebook)</span>
              <div className="p-1.5 bg-[#FF7E67] text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]">
                <Award className="w-4 h-4 stroke-[3px]" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-3xl font-black text-black">{wrongWordsCount}</span>
                  <span className="text-xs text-gray-500 font-bold ml-1">个词汇</span>
                </div>
                <span className="text-xs font-black text-[#FF7E67] flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                  进入 <ChevronRight className="w-3.5 h-3.5 stroke-[3px]" />
                </span>
              </div>
              <p className="text-[10px] text-[#FF7E67] font-black mt-1">错题强化，弱项突破</p>
            </div>
          </div>
        </div>

        {/* Difficulty Selection Switches - IN HIGHLY PROMINENT POSITION */}
        <div className="bento-card p-6 space-y-4 shadow-[4px_4px_0px_#000]" id="difficulty-panel">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-black flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#FF7E67]" />
              前置难度选择 (Choose Your Difficulty)
            </h2>
            <span className="text-xs font-black text-[#FF7E67] bg-[#FF7E67]/10 px-3 py-1 rounded-full border-2 border-[#FF7E67] animate-pulse">
              选定后再出发 🌟
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Easy mode */}
            <button
              type="button"
              id="diff-btn-easy"
              onClick={() => onChangeDifficulty('easy')}
              className={`p-4 rounded-2xl border-4 text-left transition-all duration-100 relative cursor-pointer ${
                difficulty === 'easy'
                  ? 'bg-[#FFD25D] border-black shadow-[4px_4px_0px_#000] translate-y-[-2px]'
                  : 'bg-white border-black hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#000]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-black text-black">简单 (音节积木)</span>
                {difficulty === 'easy' && <span className="w-3 h-3 rounded-full bg-black border-2 border-white shadow-[1px_1px_0px_#000]"></span>}
              </div>
              <p className="text-xs text-gray-600 mt-1 font-bold">按 Phonics 音节切分积木，拼读无忧，轻松掌握！</p>
            </button>

            {/* Medium mode */}
            <button
              type="button"
              id="diff-btn-medium"
              onClick={() => onChangeDifficulty('medium')}
              className={`p-4 rounded-2xl border-4 text-left transition-all duration-100 relative cursor-pointer ${
                difficulty === 'medium'
                  ? 'bg-[#FFD25D] border-black shadow-[4px_4px_0px_#000] translate-y-[-2px]'
                  : 'bg-white border-black hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#000]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-black text-black">中等 (字母积木)</span>
                {difficulty === 'medium' && <span className="w-3 h-3 rounded-full bg-black border-2 border-white shadow-[1px_1px_0px_#000]"></span>}
              </div>
              <p className="text-xs text-gray-600 mt-1 font-bold">字母散落为拼图碎片，强化拼写细节，提升熟练度！</p>
            </button>

            {/* Hard mode */}
            <button
              type="button"
              id="diff-btn-hard"
              onClick={() => onChangeDifficulty('hard')}
              className={`p-4 rounded-2xl border-4 text-left transition-all duration-100 relative cursor-pointer ${
                difficulty === 'hard'
                  ? 'bg-[#FFD25D] border-black shadow-[4px_4px_0px_#000] translate-y-[-2px]'
                  : 'bg-white border-black hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#000]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-black text-black">困难 (键盘默写)</span>
                {difficulty === 'hard' && <span className="w-3 h-3 rounded-full bg-black border-2 border-white shadow-[1px_1px_0px_#000]"></span>}
              </div>
              <p className="text-xs text-gray-600 mt-1 font-bold">直接使用键盘进行拼写默写。专为想要追求极致默写能力的达人准备！</p>
            </button>
          </div>
          
          <div className="p-3 bg-[#FF7E67]/10 border-2 border-black rounded-xl text-[11px] font-black text-black flex items-start gap-1.5 leading-relaxed">
            <span className="text-[#FF7E67] font-extrabold">⚠️ 注意:</span>
            <span>请在主界面选好适合的难度。一旦点击「开启任务」开始学习，当前挑战中将不能临时修改难度哦。</span>
          </div>
        </div>

        {/* Task Activator Workspace */}
        <div className="bento-card p-8 text-center space-y-6 shadow-[6px_6px_0px_#000]" id="task-panel">
          {!isTodayComplete ? (
            <>
              <div className="max-w-md mx-auto space-y-2">
                <div className="inline-block p-3 bg-[#FFF9E6] border-2 border-black rounded-2xl text-[#FF7E67] shadow-[2px_2px_0px_#000]">
                  <GraduationCap className="w-10 h-10 stroke-[2.5px]" />
                </div>
                <h2 className="text-2xl font-black text-black">今日待开启 KET 学习关卡</h2>
                <p className="text-sm text-gray-600 font-bold leading-relaxed">
                  系统已为您配置好今日最佳挑战词汇。一次性拼好这组词汇，收获高分，快乐打卡！
                </p>
              </div>

              {/* Task quotas breakdown details */}
              <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 py-4 px-6 bg-[#FFF9E6] border-3 border-black rounded-2xl text-black font-black text-sm shadow-[3px_3px_0px_#000]">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#FFD25D] border border-black"></span>
                  <span>今日新词: <strong className="text-[#FF7E67] text-base">{dailyNewCount}</strong> 个</span>
                </div>
                {dueReviewCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#4FD1C5] border border-black"></span>
                    <span>待复习词: <strong className="text-teal-600 text-base">{dueReviewCount}</strong> 个</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-black"></span>
                  <span>今日总目标: <strong className="text-[#FF7E67] text-base">{dailyNewCount + dueReviewCount}</strong> 个</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleStartTodayTask}
                  id="start-today-task-btn"
                  className="btn-primary w-full max-w-sm py-4 text-xl flex items-center justify-center gap-2 mx-auto font-black"
                >
                  开启今日挑战 (Start Today)
                  <ArrowRight className="w-6 h-6 stroke-[3px]" />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Today is complete! */}
              <div className="max-w-md mx-auto space-y-2">
                <div className="inline-block p-4 bg-[#4FD1C5] text-white border-3 border-black rounded-full shadow-[3px_3px_0px_#000]">
                  <Award className="w-10 h-10 fill-white/20 stroke-[2.5px]" />
                </div>
                <h2 className="text-2xl font-black text-black">🎉 太棒了！今天关卡已完美通关</h2>
                <p className="text-sm text-gray-600 font-bold leading-relaxed">
                  今天的词汇任务已经全部打卡通关啦。你做得太出色了！
                </p>
              </div>

              {/* Infinite practicing mode - UNLIMITED REVIEW MECHANISM */}
              <div className="p-6 border-4 border-dashed border-black rounded-2xl bg-[#FFF9E6] max-w-lg mx-auto space-y-4 shadow-[4px_4px_0px_#000]">
                <div>
                  <h3 className="text-base font-black text-black flex items-center justify-center gap-1.5">
                    <Shuffle className="w-5 h-5 text-[#FF7E67] stroke-[3px]" />
                    🚀 无限挑战游玩 (Infinite Practice Mode)
                  </h3>
                  <p className="text-xs text-gray-600 font-bold mt-1 leading-relaxed">
                    还想继续练习？系统将随机挑选5个核心单词，支持无限制重复挑战拼写，帮助你滚雪球般累积词汇量！
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
                  <button
                    onClick={handleStartInfinitePractice}
                    id="infinite-practice-btn"
                    className="btn-primary px-6 py-3.5 text-sm flex items-center justify-center gap-1.5 cursor-pointer font-black"
                  >
                    ✨ 再学一组 (Learn 5 More)
                  </button>
                  <button
                    onClick={handleStartInfinitePractice}
                    className="btn-secondary px-6 py-3.5 text-sm flex items-center justify-center gap-1.5 cursor-pointer font-black"
                  >
                    自由练习 (Free Practice)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
