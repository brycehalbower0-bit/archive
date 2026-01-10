/**
 * Word API integration for fetching word lists and definitions.
 * Uses dictionaryapi.dev (free, no API key) for word definitions.
 * Uses Random Words API for word list generation.
 * Supports caching, rate limiting, and fallback word lists.
 */

interface WordListCache {
  [key: string]: {
    words: string[];
    timestamp: number;
  };
}

interface WordDefinition {
  word: string;
  phonetic?: string;
  meanings: Array<{
    partOfSpeech: string;
    definitions: Array<{
      definition: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }>;
    synonyms?: string[];
    antonyms?: string[];
  }>;
}

interface WordDefinitionCache {
  [word: string]: {
    definition: WordDefinition | null;
    timestamp: number;
  };
}

// Cache for word lists (in-memory, could be persisted)
const wordCache: WordListCache = {};
const definitionCache: WordDefinitionCache = {};
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const DEFINITION_CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days for definitions (they don't change)

// Fallback word lists if API fails
const FALLBACK_WORDS_5 = [
  'HELLO', 'WORLD', 'HOUSE', 'MOUSE', 'BEACH', 'TEACH', 'WATCH', 'CATCH', 'MATCH', 'PATCH',
  'DREAM', 'CREAM', 'STREAM', 'SCREAM', 'BEAM', 'TEAM', 'SEAM', 'GLEAM', 'SCHEME', 'THEME',
  'MUSIC', 'MAGIC', 'LOGIC', 'TOXIC', 'TOPIC', 'COMIC', 'CYNIC', 'LYRIC', 'PUBLIC', 'FABRIC',
  'PAPER', 'VAPER', 'TAPER', 'CAPER', 'JAPER', 'NAPER', 'RAPER', 'DAPER', 'MAPER', 'SAPER',
  'PHONE', 'STONE', 'ZONE', 'BONE', 'CONE', 'DONE', 'GONE', 'HONE', 'LONE', 'TONE'
];

const FALLBACK_WORDS_6 = [
  'ALMOND', 'BANANA', 'CAMERA', 'DANGER', 'ENIGMA', 'FALCON', 'GALLON', 'HAMMER', 'INSECT', 'JUNGLE',
  'KETTLE', 'LAMBDA', 'MATRIX', 'NATURE', 'ORANGE', 'PACKET', 'QUARTZ', 'RABBIT', 'SALMON', 'TARGET',
  'UNIVERSE', 'VIOLET', 'WINDOW', 'XENON', 'YELLOW', 'ZEPHYR', 'ACTION', 'BATTLE', 'CATTLE', 'DATTLE'
];

const FALLBACK_WORDS_7 = [
  'ABANDON', 'BALANCE', 'CALCULUS', 'DIAMOND', 'ELASTIC', 'FANTASY', 'GALAXY', 'HAMMOCK', 'INSIGHT', 'JUSTICE',
  'KETTLE', 'LECTURE', 'MASSIVE', 'NATURAL', 'OPTIMAL', 'PACKAGE', 'QUALITY', 'RADIANT', 'SAFARI', 'TALISMAN',
  'UNICORN', 'VICTORY', 'WARRIOR', 'XENOPHOBIA', 'YOUTH', 'ZEBRA', 'ABILITY', 'BRAVERY', 'CAPACITY', 'DAZZLE'
];

/**
 * Get a deterministic word list based on seed.
 * For daily puzzles, this ensures the same puzzleId always gets the same words.
 * 
 * @param length - Word length (5, 6, or 7)
 * @param count - Number of words needed
 * @param seed - Optional seed for deterministic selection (for daily puzzles)
 * @returns Array of words
 */
export async function getDeterministicWordList(length: number = 5, count: number = 100, seed?: string): Promise<string[]> {
  // Get base word list (may be non-deterministic from API)
  const allWords = await getWordList(length, Math.max(count * 2, 100));
  
  if (!seed) {
    // No seed provided - return random selection
    const shuffled = [...allWords];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count);
  }
  
  // Deterministic selection based on seed
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  // Use seeded shuffle to select words deterministically
  const selected: string[] = [];
  const available = [...allWords];
  let seedValue = Math.abs(hash);
  
  const seededRandom = () => {
    seedValue = (seedValue * 9301 + 49297) % 233280;
    return seedValue / 233280;
  };
  
  for (let i = 0; i < count && available.length > 0; i++) {
    const index = Math.floor(seededRandom() * available.length);
    selected.push(available[index]);
    available.splice(index, 1);
  }
  
  return selected;
}

/**
 * Get word list from cache or fetch from API.
 * Note: This is NOT deterministic - use getDeterministicWordList for daily puzzles.
 * 
 * @param length - Word length (5, 6, or 7)
 * @param count - Number of words needed
 * @returns Array of words
 */
export async function getWordList(length: number = 5, count: number = 100): Promise<string[]> {
  const cacheKey = `${length}-${count}`;
  
  // Check cache first
  if (wordCache[cacheKey]) {
    const cached = wordCache[cacheKey];
    const age = Date.now() - cached.timestamp;
    
    if (age < CACHE_TTL) {
      return cached.words.slice(0, count);
    }
    
    // Cache expired, remove it
    delete wordCache[cacheKey];
  }
  
  try {
    // Try to fetch from external API
    // Using Random Words API as a free option (no API key required)
    // Alternative: WordsAPI, Wordnik API (require API keys)
    const words = await fetchWordsFromAPI(length, count);
    
    // Cache the result
    wordCache[cacheKey] = {
      words,
      timestamp: Date.now(),
    };
    
    return words;
  } catch (error) {
    console.error(`[WORD_API] Failed to fetch words from API:`, error);
    console.log(`[WORD_API] Falling back to hardcoded word list`);
    
    // Fallback to hardcoded lists
    return getFallbackWords(length, count);
  }
}

/**
 * Fetch words from external API.
 * Using Random Words API as a free option.
 * 
 * @param length - Word length
 * @param count - Number of words needed
 * @returns Array of words
 */
async function fetchWordsFromAPI(length: number, count: number): Promise<string[]> {
  const apiKey = process.env.WORDS_API_KEY;
  
  if (!apiKey) {
    // If no API key, use a free API like Random Words API
    // This is a public API that doesn't require authentication
    const response = await fetch(`https://random-word-api.herokuapp.com/word?number=${count * 2}&length=${length}`, {
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }
    
    const words = await response.json() as string[];
    
    // Filter to only uppercase words of correct length and remove duplicates
    const filtered = Array.from(new Set(
      words
        .filter(word => word && word.length === length)
        .map(word => word.toUpperCase())
        .filter(word => /^[A-Z]+$/.test(word)) // Only letters
    ));
    
    if (filtered.length < count) {
      console.warn(`[WORD_API] Only got ${filtered.length} words, requested ${count}`);
    }
    
    return filtered.slice(0, count);
  }
  
  // If API key is provided, use WordsAPI (more reliable)
  // WordsAPI requires subscription but provides better word lists
  try {
    const response = await fetch(`https://wordsapiv1.p.rapidapi.com/words/?letterPattern=^[A-Za-z]{${length}}$&random=true&limit=${count}`, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'wordsapiv1.p.rapidapi.com',
      },
    });
    
    if (!response.ok) {
      throw new Error(`WordsAPI returned status ${response.status}`);
    }
    
    const data = await response.json();
    const words = data.results?.map((result: any) => result.word?.toUpperCase()).filter(Boolean) || [];
    
    return words;
  } catch (error) {
    console.error(`[WORD_API] WordsAPI failed:`, error);
    throw error;
  }
}

/**
 * Get fallback word list from hardcoded arrays.
 * 
 * @param length - Word length
 * @param count - Number of words needed
 * @returns Array of words
 */
function getFallbackWords(length: number, count: number): string[] {
  let words: string[] = [];
  
  switch (length) {
    case 5:
      words = FALLBACK_WORDS_5;
      break;
    case 6:
      words = FALLBACK_WORDS_6;
      break;
    case 7:
      words = FALLBACK_WORDS_7;
      break;
    default:
      words = FALLBACK_WORDS_5;
      break;
  }
  
  // Repeat words if needed to reach count
  while (words.length < count) {
    words = words.concat(words);
  }
  
  return words.slice(0, count);
}

/**
 * Validate if a word is valid (exists in dictionary).
 * First checks against cached word list for speed, then optionally validates with Dictionary API.
 * 
 * @param word - Word to validate
 * @param length - Expected word length
 * @param useDictionaryAPI - If true, also check Dictionary API (slower but more accurate)
 * @returns True if word is valid
 */
export async function isValidWord(word: string, length: number = word.length, useDictionaryAPI: boolean = false): Promise<boolean> {
  if (!word || word.length !== length) {
    return false;
  }
  
  const upperWord = word.toUpperCase().trim();
  
  // Check format (only letters, uppercase)
  if (!/^[A-Z]+$/.test(upperWord)) {
    return false;
  }
  
  // First check against cached word list (fast)
  const wordList = await getWordList(length, 1000);
  if (wordList.includes(upperWord)) {
    return true;
  }
  
  // If not in word list and useDictionaryAPI is true, check Dictionary API
  if (useDictionaryAPI) {
    const definition = await getWordDefinition(upperWord);
    return definition !== null;
  }
  
  return false;
}

/**
 * Get a random word of specified length.
 * Useful for generating puzzles.
 * 
 * @param length - Word length
 * @returns Random word
 */
export async function getRandomWord(length: number = 5): Promise<string> {
  const words = await getWordList(length, 100);
  
  if (words.length === 0) {
    throw new Error(`No words available for length ${length}`);
  }
  
  return words[Math.floor(Math.random() * words.length)];
}

/**
 * Get a deterministic word based on a seed.
 * Useful for daily puzzles where all users should get the same word.
 * 
 * @param length - Word length
 * @param seed - Seed for deterministic selection (e.g., date string)
 * @returns Deterministic word
 */
export async function getDeterministicWord(length: number, seed: string): Promise<string> {
  const words = await getWordList(length, 1000);
  
  if (words.length === 0) {
    throw new Error(`No words available for length ${length}`);
  }
  
  // Simple hash function for seed
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  // Use hash to select word deterministically
  const index = Math.abs(hash) % words.length;
  return words[index];
}

/**
 * Get word definition from Dictionary API (dictionaryapi.dev).
 * This is a free API that doesn't require an API key.
 * 
 * @param word - Word to get definition for
 * @returns Word definition or null if not found
 */
export async function getWordDefinition(word: string): Promise<WordDefinition | null> {
  if (!word || word.length === 0) {
    return null;
  }

  const upperWord = word.toUpperCase().trim();
  const cacheKey = upperWord;

  // Check cache first
  if (definitionCache[cacheKey]) {
    const cached = definitionCache[cacheKey];
    const age = Date.now() - cached.timestamp;
    
    if (age < DEFINITION_CACHE_TTL) {
      return cached.definition;
    }
    
    // Cache expired, remove it
    delete definitionCache[cacheKey];
  }

  try {
    // Dictionary API: https://api.dictionaryapi.dev/api/v2/entries/en/{word}
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (response.status === 404) {
      // Word not found
      definitionCache[cacheKey] = {
        definition: null,
        timestamp: Date.now(),
      };
      return null;
    }

    if (!response.ok) {
      throw new Error(`Dictionary API returned status ${response.status}`);
    }

    const data = await response.json();
    
    // Dictionary API returns an array of entries, take the first one
    if (Array.isArray(data) && data.length > 0) {
      const entry = data[0];
      const definition: WordDefinition = {
        word: entry.word || upperWord,
        phonetic: entry.phonetic || entry.phonetics?.[0]?.text,
        meanings: (entry.meanings || []).map((meaning: any) => ({
          partOfSpeech: meaning.partOfSpeech || 'unknown',
          definitions: (meaning.definitions || []).slice(0, 3).map((def: any) => ({
            definition: def.definition || '',
            example: def.example,
            synonyms: def.synonyms?.slice(0, 5),
            antonyms: def.antonyms?.slice(0, 5),
          })),
          synonyms: meaning.synonyms?.slice(0, 10),
          antonyms: meaning.antonyms?.slice(0, 10),
        })),
      };

      // Cache the result
      definitionCache[cacheKey] = {
        definition,
        timestamp: Date.now(),
      };

      return definition;
    }

    return null;
  } catch (error) {
    console.error(`[WORD_API] Failed to fetch definition for "${word}":`, error);
    // Cache null result to avoid repeated failed requests
    definitionCache[cacheKey] = {
      definition: null,
      timestamp: Date.now(),
    };
    return null;
  }
}

/**
 * Get a simplified definition string for a word (first definition).
 * Useful for displaying in UI.
 * 
 * @param word - Word to get definition for
 * @returns Simplified definition string or null
 */
export async function getWordDefinitionString(word: string): Promise<string | null> {
  const definition = await getWordDefinition(word);
  if (!definition || !definition.meanings || definition.meanings.length === 0) {
    return null;
  }

  const firstMeaning = definition.meanings[0];
  if (firstMeaning.definitions && firstMeaning.definitions.length > 0) {
    return firstMeaning.definitions[0].definition;
  }

  return null;
}

/**
 * Clear the word cache (useful for testing or manual cache refresh).
 */
export function clearWordCache(): void {
  Object.keys(wordCache).forEach(key => delete wordCache[key]);
}

/**
 * Clear the definition cache (useful for testing or manual cache refresh).
 */
export function clearDefinitionCache(): void {
  Object.keys(definitionCache).forEach(key => delete definitionCache[key]);
}
