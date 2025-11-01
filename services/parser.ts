
import { CHUNK_SIZE_LIMIT, VIRTUAL_CHAPTER_SIZE } from '../constants';

// mammoth.js is loaded from a CDN in index.html, so we declare it here to satisfy TypeScript.
declare var mammoth: any;

interface ChapterData {
  title: string;
  content: string;
  isVirtual?: boolean;
}

export const parseDocx = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
};

const splitLongContentIntoBlocks = (text: string): ChapterData[] => {
    const blocks: ChapterData[] = [];
    let remainingText = text.trim();
    let blockNumber = 1;

    // Regex to find end of sentence followed by whitespace.
    const sentenceEndRegex = /([.?!:])(\s+|$)/g;

    while (remainingText.length > 0) {
        if (remainingText.length <= VIRTUAL_CHAPTER_SIZE) {
            blocks.push({ title: `Bloco ${blockNumber}`, content: remainingText, isVirtual: true });
            break;
        }

        let blockContent = remainingText.substring(0, VIRTUAL_CHAPTER_SIZE);
        let lastSentenceEndIndex = -1;
        
        // Find all sentence-ending matches in the potential block.
        const matches = Array.from(blockContent.matchAll(sentenceEndRegex));
        if (matches.length > 0) {
            const lastMatch = matches[matches.length - 1];
            if (lastMatch.index !== undefined) {
                // The split point is after the punctuation and any trailing space.
                lastSentenceEndIndex = lastMatch.index + lastMatch[0].length;
            }
        }

        if (lastSentenceEndIndex > 0) {
            blockContent = remainingText.substring(0, lastSentenceEndIndex);
        } else {
            // Fallback: If no sentence end is found, find the last space to avoid cutting a word.
            const lastSpaceIndex = blockContent.lastIndexOf(' ');
            if (lastSpaceIndex > 0) {
                blockContent = blockContent.substring(0, lastSpaceIndex + 1);
            }
        }

        blocks.push({ title: `Bloco ${blockNumber++}`, content: blockContent, isVirtual: true });
        remainingText = remainingText.substring(blockContent.length);
    }

    return blocks.filter(block => block.content.trim().length > 0);
};

export const splitIntoChapters = (text: string): ChapterData[] => {
  // More robust regex to find chapter headings.
  // Handles: "Chapter 1", "CHAPTER X", "Book II.", "Part 3:", "Capítulo 5", etc.
  // Supports both Arabic and Roman numerals.
  const chapterRegex = /(^(?:chapter|cap[íi]tulo|book|part|livro|parte)\s+(?:\d+|[IVXLCDM]+)[:.]?.*$)/im;
  
  let rawChapters = text.split(chapterRegex).filter(part => part && part.trim() !== '');

  if (rawChapters.length <= 1) {
    // If no specific chapters are found, treat the whole text as a single chapter.
    const fullContent = (rawChapters[0] || text).trim();
    if (fullContent.length > VIRTUAL_CHAPTER_SIZE) {
        // The single block of text is too long, so split it into smaller, manageable blocks.
        return splitLongContentIntoBlocks(fullContent);
    }
    // Try to infer a title from the first line for the single chapter.
    const potentialTitle = fullContent.substring(0, 100).split('\n')[0].trim();
    return [{ title: potentialTitle || 'Capítulo Único', content: fullContent }];
  }
  
  const chapters: ChapterData[] = [];
  
  // Check if the first part is a preamble (i.e., it doesn't match the chapter format)
  if (!chapterRegex.test(rawChapters[0])) {
    chapters.push({ title: "Introdução", content: rawChapters[0].trim() });
    rawChapters.shift(); // Remove the preamble from the array to align for the next step
  }

  // Now, rawChapters should be in the format [title, content, title, content, ...]
  for (let i = 0; i < rawChapters.length; i += 2) {
    const title = rawChapters[i].trim();
    const content = (rawChapters[i + 1] || "").trim(); // Ensure content is not undefined
    chapters.push({ title, content });
  }

  // After parsing, check if we ended up with a single, long chapter (e.g., a doc with just "Chapter 1" and tons of text)
  if (chapters.length === 1 && chapters[0].content.length > VIRTUAL_CHAPTER_SIZE) {
      const singleChapter = chapters[0];
      const blocks = splitLongContentIntoBlocks(singleChapter.content);
      // Prepend the original chapter title to each new block's title for context.
      return blocks.map(block => ({
        ...block,
        title: `${singleChapter.title} - ${block.title}`
      }));
  }

  return chapters;
};


export const splitIntoSentenceAwareChunks = (text: string): string[] => {
  const chunks: string[] = [];
  let remainingText = text;

  // This regex matches a sentence-terminating punctuation mark followed by whitespace or the end of the string.
  const sentenceEndRegex = /([.?!:])(\s+|$)/g;

  while (remainingText.length > 0) {
    if (remainingText.length <= CHUNK_SIZE_LIMIT) {
      chunks.push(remainingText);
      break;
    }

    let chunk = remainingText.substring(0, CHUNK_SIZE_LIMIT);
    let lastSentenceEndIndex = -1;
    
    // Find all matches in the current potential chunk to locate the last one.
    const matches = Array.from(chunk.matchAll(sentenceEndRegex));
    if (matches.length > 0) {
        const lastMatch = matches[matches.length - 1];
        if (lastMatch.index !== undefined) {
            // The end of the match is the punctuation + any trailing space.
            lastSentenceEndIndex = lastMatch.index + lastMatch[0].length;
        }
    }

    if (lastSentenceEndIndex > 0) {
      // Split at the end of the last complete sentence.
      chunk = remainingText.substring(0, lastSentenceEndIndex);
    } else {
      // Fallback: If no sentence end is found, find the last space to avoid cutting a word.
      const lastSpaceIndex = chunk.lastIndexOf(' ');
      if (lastSpaceIndex > 0) {
        // Cut after the space to keep the word integrity and the space itself.
        chunk = chunk.substring(0, lastSpaceIndex + 1);
      }
      // If no space is found, the original chunk (up to CHUNK_SIZE_LIMIT) will be used.
    }

    chunks.push(chunk);
    remainingText = remainingText.substring(chunk.length);
  }

  return chunks.filter(chunk => chunk.trim().length > 0);
};
