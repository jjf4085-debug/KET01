import React from 'react';
import { motion } from 'motion/react';
import { Home, Volume2, Award, AlertCircle, PlayCircle } from 'lucide-react';
import { Word, WrongWord } from '../types';
import { audio } from '../utils/audio';

interface WrongWordsProps {
  wrongWords: WrongWord[];
  onBackToHome: () => void;
  onStartPractice: (wordsToPractice: Word[]) => void;
  allWords: Word[];
}

export default function WrongWords({ wrongWords, onBackToHome, onStartPractice, allWords }: WrongWordsProps) {
  
  const handlePlayPronunciation = (e: React.MouseEvent, word: string) => {
    e.stopPropagation();
    audio.speak(word);
  };

  const handlePracticeAll = () => {
    if (wrongWords.length === 0) return;
    
    // Convert WrongWord to Word interface
    const wordsToPractice: Word[] = wrongWords.map(ww => {
      const original = allWords.find(w => w.word.toLowerCase() === ww.word.toLowerCase());
      return {
        word: ww.word,
        chinese: ww.chinese,
        category: ww.category,
        syllables: original?.syllables
      };
    });

    onStartPractice(wordsToPractice);
  };

  return (
    <div className="min-h-screen bg-[#FFF9E6] flex flex-col" id="wrong-words-root">
      {/* Header bar */}
      <header className="sticky top-0 z-40 bg-white border-b-4 border-black px-6 py-4 flex items-center justify-between shadow-[0_4px_0px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#FF7E67] text-white border-2 border-black rounded-xl shadow-[2px_2px_0px_#000]">
            <AlertCircle className="w-6 h-6 stroke-[3px]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-black">错题本 (Spelling Review)</h1>
            <p className="text-xs font-bold text-gray-500">温故而知新，掌握薄弱词汇</p>
          </div>
        </div>
        <button
          onClick={onBackToHome}
          id="back-home-btn"
          className="btn-ghost px-4 py-2 text-sm font-black text-black flex items-center gap-1.5"
        >
          <Home className="w-4 h-4 stroke-[2.5px]" />
          🏠 返回主页
        </button>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 space-y-6">
        {wrongWords.length > 0 ? (
          <>
            {/* Quick action card */}
            <div className="bg-[#FF7E67] border-4 border-black rounded-3xl p-6 text-white shadow-[8px_8px_0px_#000] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black flex items-center gap-2 text-white drop-shadow-[2px_2px_0px_#000]">
                  <Award className="w-7 h-7 fill-white/10 stroke-[2.5px]" />
                  错题突破专项训练
                </h2>
                <p className="text-white font-extrabold text-sm mt-1">
                  系统为您收集了共 {wrongWords.length} 个拼写有待强化的词汇。一键开启专注拼写大闯关吧！
                </p>
              </div>
              <button
                onClick={handlePracticeAll}
                id="start-wrong-practice"
                className="w-full md:w-auto px-6 py-3.5 bg-white hover:bg-[#FFF9E6] text-black border-3 border-black font-black rounded-2xl shadow-[4px_4px_0px_#000] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <PlayCircle className="w-5 h-5 fill-black text-white stroke-[2px]" />
                开启专项消灭错题
              </button>
            </div>

            {/* Wrong word cards grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="wrong-words-grid">
              {wrongWords.map((ww, index) => (
                <motion.div
                  key={ww.word}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={(e) => handlePlayPronunciation(e, ww.word)}
                  className="bg-white p-5 rounded-2xl border-4 border-black shadow-[4px_4px_0px_#000] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#000] transition-all flex items-center justify-between cursor-pointer group"
                  id={`wrong-card-${ww.word}`}
                >
                  <div className="space-y-1.5">
                    <span className="inline-block px-2.5 py-0.5 bg-[#FFF9E6] border-2 border-black text-[10px] font-black text-black rounded-md">
                      {ww.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-black text-black tracking-tight group-hover:text-[#FF7E67] transition-colors">
                        {ww.word}
                      </h3>
                      <button 
                        className="p-1 text-black hover:text-[#FF7E67] hover:bg-[#FFF9E6] rounded-lg border-2 border-transparent hover:border-black transition-all"
                        title="点击发音"
                      >
                        <Volume2 className="w-4 h-4 stroke-[2.5px]" />
                      </button>
                    </div>
                    <p className="text-sm font-extrabold text-gray-500">{ww.chinese}</p>
                  </div>
                  
                  <div className="text-right">
                    <span className="inline-block px-3 py-1.5 bg-[#FF7E67] text-white font-black text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_#000]">
                      拼错 {ww.errorCount} 次
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-20 px-6 bg-white rounded-3xl border-4 border-black shadow-[8px_8px_0px_#000]">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="w-24 h-24 bg-[#FFD25D] border-4 border-black rounded-full flex items-center justify-center text-black shadow-[4px_4px_0px_#000] mb-6"
            >
              <Award className="w-12 h-12 fill-white/10 stroke-[2.5px]" />
            </motion.div>
            <h3 className="text-2xl font-black text-black">空空如也！你太棒啦！</h3>
            <p className="text-gray-600 font-bold max-w-sm mt-1.5">
              目前没有拼错记录哦。所有的单词都已经一次性通关啦，保持这个状态，你是拼写小达人！
            </p>
            <button
              onClick={onBackToHome}
              className="btn-primary mt-6 px-8 py-3.5 text-base"
            >
              去学习新词
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
