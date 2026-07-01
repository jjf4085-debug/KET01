/**
 * Web Audio and TTS Pronunciation Engine
 */

class AudioEngine {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Play a pleasant success chime (pentatonic, bright)
   */
  playSuccessSound() {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      
      // Note 1: E5
      this.playTone(659.25, 0.15, now);
      // Note 2: G5 (slightly staggered)
      this.playTone(783.99, 0.15, now + 0.08);
      // Note 3: C6 (climax)
      this.playTone(1046.50, 0.35, now + 0.16);
    } catch (e) {
      console.warn('Audio Context failed to play success chime:', e);
    }
  }

  private playTone(freq: number, duration: number, startTime: number) {
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.12, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  /**
   * TTS Pronounce an English word/phrase using window.speechSynthesis
   */
  speak(text: string) {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported in this browser.');
      return;
    }

    // Cancel any ongoing speech to avoid overlap
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US'; // Standard American English for KET, can fallback to English
    
    // Find an English voice if available
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en-'));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    // Friendly rate for kids
    utterance.rate = 0.85; 
    utterance.pitch = 1.1; // Slightly higher pitch for kids friendliness

    window.speechSynthesis.speak(utterance);
  }
}

export const audio = new AudioEngine();
