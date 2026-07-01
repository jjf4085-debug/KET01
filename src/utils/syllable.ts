/**
 * Splitting English words into syllables using phonic heuristics.
 * For short words (<=4 letters), splits into letters.
 * For phrases, preserves space slots.
 */

function isVowel(char: string): boolean {
  return 'aeiouy'.includes(char.toLowerCase());
}

function splitSingleWord(word: string): string[] {
  const w = word.trim().toLowerCase();
  if (w.length <= 4) {
    return w.split('');
  }

  // Handle common suffixes first to make phonics clean
  const suffixes = ['ing', 'tion', 'sion', 'ment', 'able', 'ible', 'ness', 'less', 'ful', 'est', 'er', 'ly'];
  for (const suffix of suffixes) {
    if (w.endsWith(suffix) && w.length > suffix.length + 2) {
      const base = w.slice(0, -suffix.length);
      return [...splitSingleWord(base), suffix];
    }
  }

  // Basic vowel-consonant heuristic split
  const syllables: string[] = [];
  let current = '';
  
  for (let i = 0; i < w.length; i++) {
    const char = w[i];
    current += char;

    const next = w[i + 1];
    const nextNext = w[i + 2];

    if (isVowel(char)) {
      // If next is vowel, we might keep them together (diphthong/vowel cluster)
      if (next && isVowel(next)) {
        continue;
      }
      
      // If we are at the end of the word, keep it
      if (!next) {
        continue;
      }

      // Silent 'e' at the end of a word (unless preceded by 'l' like 'bottle')
      if (next === 'e' && !nextNext) {
        // if preceded by 'l' (e.g., -le), we split before the consonant preceding l
        // but here we just let it bind
        continue;
      }

      // If next is a consonant and next-next is a consonant (e.g. butter -> but-ter, garden -> gar-den)
      if (next && !isVowel(next) && nextNext && !isVowel(nextNext)) {
        // Split between consonants, unless it's a common digraph like th, ch, sh, ph
        const digraphs = ['th', 'ch', 'sh', 'ph', 'ck', 'ng', 'wh'];
        const cluster = next + nextNext;
        if (digraphs.includes(cluster)) {
          // split before the digraph
          syllables.push(current);
          current = '';
        } else {
          // split between them
          current += next;
          syllables.push(current);
          current = '';
          i++; // Skip next consonant since we added it
        }
        continue;
      }

      // Vowel-Consonant-Vowel: split before the consonant (e.g. potato -> po-ta-to)
      if (next && !isVowel(next) && nextNext && isVowel(nextNext)) {
        syllables.push(current);
        current = '';
        continue;
      }

      // If next is consonant and nextNext is 'l' followed by 'e' (e.g. -tle, -ble)
      if (next && !isVowel(next) && nextNext === 'l' && w[i + 3] === 'e' && !w[i + 4]) {
        // Split before the consonant
        syllables.push(current);
        current = '';
        continue;
      }
    }
  }

  if (current) {
    syllables.push(current);
  }

  // Filter out any empty chunks, and clean up
  const filtered = syllables.filter(s => s.length > 0);
  
  // If we ended up with only one syllable but the word is long, split it in half or by 3-letter groups
  if (filtered.length === 1 && w.length > 5) {
    const mid = Math.floor(w.length / 2);
    return [w.slice(0, mid), w.slice(mid)];
  }

  return filtered.length > 0 ? filtered : [w];
}

export function splitIntoSyllables(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];

  if (clean.includes(' ')) {
    // Split into words by spaces
    const parts = clean.split(/(\s+)/); // preserve spaces in split
    return parts.flatMap(part => {
      if (part.trim() === '') {
        // Space block
        return [' '];
      }
      return splitSingleWord(part);
    });
  }

  return splitSingleWord(clean);
}

/**
 * Generate 3 distractor syllables/letters for a word to add confusion in gameplay
 */
export function generateDistractors(word: string, isMedium: boolean, allWords: string[]): string[] {
  const vowels = 'aeiou'.split('');
  const consonants = 'bcdfghjklmnpqrstvwxyz'.split('');
  
  const distractors: string[] = [];

  if (isMedium) {
    // Letter mode: generate random letters not in the word
    const wordLetters = new Set(word.toLowerCase().split(''));
    while (distractors.length < 3) {
      const isVow = Math.random() > 0.6;
      const char = isVow 
        ? vowels[Math.floor(Math.random() * vowels.length)]
        : consonants[Math.floor(Math.random() * consonants.length)];
      if (!wordLetters.has(char) && !distractors.includes(char)) {
        distractors.push(char);
      }
    }
  } else {
    // Syllable mode: pull random syllables from other words in the word bank
    const otherWords = allWords.filter(w => w !== word && w.length > 4);
    while (distractors.length < 3) {
      const randomWord = otherWords[Math.floor(Math.random() * otherWords.length)];
      if (randomWord) {
        const sylls = splitSingleWord(randomWord).filter(s => s !== ' ' && s.length > 1);
        if (sylls.length > 0) {
          const s = sylls[Math.floor(Math.random() * sylls.length)];
          if (s && !word.toLowerCase().includes(s) && !distractors.includes(s)) {
            distractors.push(s);
          }
        }
      }
      
      // Fallback if we can't find syllabus
      if (distractors.length < 3 && otherWords.length === 0) {
        const randSyll = consonants[Math.floor(Math.random() * consonants.length)] + vowels[Math.floor(Math.random() * vowels.length)];
        if (!distractors.includes(randSyll)) {
          distractors.push(randSyll);
        }
      }
    }
  }

  return distractors;
}
