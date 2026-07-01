import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Calendar, BookOpen, Compass, ArrowRight } from 'lucide-react';
import { UserProgress, Difficulty } from '../types';
import { KET_WORDS } from '../data';

interface OnboardingProps {
  onComplete: (progress: UserProgress) => void;
}

const DAY_OPTIONS = [5, 10, 15, 20, 30];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [nickname, setNickname] = useState('');
  const [targetDays, setTargetDays] = useState(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nickname.trim()) {
      setError('请输入一个可爱的昵称哦！');
      return;
    }
    
    const initialProgress: UserProgress = {
      nickname: nickname.trim(),
      targetDays,
      currentDay: 1,
      startDate: new Date().toISOString().split('T')[0],
      completedDates: [],
      difficulty,
      wordStates: {}
    };

    onComplete(initialProgress);
  };

  return (
    <div className="min-h-screen bg-[#FFF9E6] flex items-center justify-center p-4" id="onboarding-root">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-xl bento-card overflow-hidden"
        id="onboarding-card"
      >
        {/* Banner header */}
        <div className="bg-[#FF7E67] p-8 text-center relative overflow-hidden text-white border-b-4 border-black">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="inline-block p-3 bg-white border-2 border-black rounded-2xl mb-3 shadow-[3px_3px_0px_#000] text-[#FF7E67]"
          >
            <Sparkles className="w-10 h-10 fill-[#FF7E67]" />
          </motion.div>
          <h1 className="text-4xl font-black text-white drop-shadow-[3px_3px_0px_#000] tracking-tight">KET 单词积木探险</h1>
          <p className="text-white font-extrabold mt-1.5 text-sm uppercase tracking-wide">Spelling Blocks Adventure</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Section 1: Nickname */}
          <div className="space-y-3">
            <label className="block text-lg font-black text-black flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#FF7E67]" />
              1. 你的探险家昵称 (Your Nickname)
            </label>
            <input
              id="nickname-input"
              type="text"
              maxLength={15}
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (e.target.value) setError('');
              }}
              placeholder="例如：Alex"
              className="w-full px-5 py-4 bg-white border-4 border-black rounded-2xl focus:outline-none font-black text-xl text-black placeholder:text-gray-400 placeholder:font-bold shadow-[4px_4px_0px_#000] focus:shadow-[6px_6px_0px_#000] transition-all"
            />
            {error && (
              <p className="text-sm font-black text-rose-600 flex items-center gap-1.5 animate-bounce">
                <span>⚠️</span> {error}
              </p>
            )}
          </div>

          {/* Section 2: Days selection */}
          <div className="space-y-3">
            <label className="block text-lg font-black text-black flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#FF7E67]" />
              2. 设定你的通关天数 (Select Goal Days)
            </label>
            <div className="grid grid-cols-5 gap-3">
              {DAY_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  id={`day-option-${days}`}
                  onClick={() => setTargetDays(days)}
                  className={`py-3 rounded-2xl text-center font-black text-xl border-4 transition-all duration-100 cursor-pointer ${
                    targetDays === days
                      ? 'bg-[#FFD25D] border-black text-black shadow-[4px_4px_0px_#000] translate-y-[-2px]'
                      : 'bg-white border-black text-black hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#000] hover:translate-y-[-1px]'
                  }`}
                >
                  {days}
                  <span className="block text-xs font-black opacity-90 mt-0.5">天</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-600 font-extrabold mt-1.5">
              💡 每天的新词数量将根据所选天数动态自适应计算，让学习更高效！
            </p>
          </div>

          {/* Core Wordbank preview */}
          <div className="p-4 bg-white border-4 border-black rounded-2xl flex items-center justify-between shadow-[4px_4px_0px_#000]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#4FD1C5] border-2 border-black text-white rounded-xl shadow-[2px_2px_0px_#000]">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-gray-500">内置 KET 核心词库</p>
                <p className="text-base font-black text-black">14 大生活场景主题分类</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-3xl font-black text-[#FF7E67]">{KET_WORDS.length}</span>
              <span className="text-xs font-black text-black ml-1">个词汇</span>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            id="start-plan-btn"
            className="btn-primary w-full py-4.5 text-xl font-black flex items-center justify-center gap-2"
          >
            开启我的 KET 单词探险之旅
            <ArrowRight className="w-5 h-5 stroke-[3px]" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
