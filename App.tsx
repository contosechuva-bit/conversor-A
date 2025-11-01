
import React, { useState, useCallback } from 'react';
import { Chapter, ChapterStatus, Language } from './types';
import { LANGUAGES } from './constants';
import { parseDocx, splitIntoChapters, splitIntoSentenceAwareChunks } from './services/parser';
import { translateChunk } from './services/translationService';
import ChapterBlock from './components/ChapterBlock';

const App: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('en');
  const [targetLang, setTargetLang] = useState<string>('pt');
  const [context, setContext] = useState<string>('');
  const [isLatinException, setIsLatinException] = useState<boolean>(true);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        setFile(selectedFile);
        setFileName(selectedFile.name);
        setError('');
        setChapters([]);
      } else {
        setError('Por favor, selecione um arquivo .docx');
        setFile(null);
        setFileName('');
      }
    }
  };

  const updateChapterState = (id: number, updates: Partial<Chapter>) => {
    setChapters(prev => prev.map(ch => ch.id === id ? { ...ch, ...updates } : ch));
  };
  
  const translateChapter = useCallback(async (chapter: Chapter) => {
    updateChapterState(chapter.id, { status: ChapterStatus.Translating });
    try {
      const sourceLanguage = LANGUAGES.find(l => l.code === sourceLang)!;
      const targetLanguage = LANGUAGES.find(l => l.code === targetLang)!;

      let fullTranslatedText = '';
      let displayTitle = chapter.title;

      // Apenas traduza e adicione o título ao texto se NÃO for um capítulo virtual
      if (!chapter.isVirtual) {
        const translatedTitleChunk = await translateChunk(
          chapter.title, sourceLanguage, targetLanguage, context, isLatinException
        );
        displayTitle = translatedTitleChunk.trim();
        fullTranslatedText = translatedTitleChunk + '\n\n';
      }

      for (const chunk of chapter.originalChunks) {
        const translatedContentChunk = await translateChunk(
          chunk, sourceLanguage, targetLanguage, context, isLatinException
        );
        fullTranslatedText += translatedContentChunk;
      }
      
      updateChapterState(chapter.id, { 
        status: ChapterStatus.Success, 
        translatedText: fullTranslatedText,
        title: displayTitle
      });
    } catch (e) {
      console.error(`Falha ao traduzir capítulo ${chapter.id}`, e);
      updateChapterState(chapter.id, { status: ChapterStatus.Error });
    }
  }, [sourceLang, targetLang, context, isLatinException]);

  const handleTranslate = async () => {
    if (!file) {
      setError('Nenhum arquivo selecionado.');
      return;
    }
    setIsTranslating(true);
    setError('');
    setChapters([]);

    try {
      const text = await parseDocx(file);
      const parsedChapters = splitIntoChapters(text);

      const initialChapters: Chapter[] = parsedChapters.map((ch, index) => ({
        id: index,
        title: ch.title,
        originalChunks: splitIntoSentenceAwareChunks(ch.content),
        translatedText: '',
        status: ChapterStatus.Pending,
        isVirtual: ch.isVirtual,
      }));

      setChapters(initialChapters);

      // Using a sequential loop with promises to avoid overwhelming the API
      for (const chapter of initialChapters) {
          await translateChapter(chapter);
      }

    } catch (e) {
      setError('Falha ao processar o arquivo. Verifique se o formato está correto.');
      console.error(e);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleRetry = (id: number) => {
    const chapterToRetry = chapters.find(ch => ch.id === id);
    if (chapterToRetry) {
      translateChapter(chapterToRetry);
    }
  };

  const handleCopy = (id: number) => {
    const chapter = chapters.find(ch => ch.id === id);
    if (chapter && chapter.translatedText) {
      navigator.clipboard.writeText(chapter.translatedText);
      updateChapterState(id, { status: ChapterStatus.Copied });
    }
  };
  
  const handleCopyAll = () => {
    const textToCopy = chapters
      .filter(ch => ch.status === ChapterStatus.Success || ch.status === ChapterStatus.Copied)
      .sort((a, b) => a.id - b.id)
      .map(ch => ch.translatedText)
      .join('\n\n');
    
    navigator.clipboard.writeText(textToCopy);

    // Mark all copied chapters
    chapters.forEach(ch => {
        if(ch.status === ChapterStatus.Success){
            updateChapterState(ch.id, { status: ChapterStatus.Copied });
        }
    });
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-indigo-600 dark:text-indigo-400">Tradutor Inteligente de Livros</h1>
          <p className="mt-2 text-md text-gray-600 dark:text-gray-300">Faça upload, defina o contexto e traduza seus livros com precisão.</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Settings Column */}
          <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold mb-6 border-b pb-3 border-gray-200 dark:border-gray-700">Configurações</h2>
            
            <div className="space-y-6">
              {/* Language Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="source-lang" className="block text-sm font-medium text-gray-700 dark:text-gray-300">De:</label>
                  <select id="source-lang" value={sourceLang} onChange={e => setSourceLang(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400">
                    {LANGUAGES.map(lang => <option key={lang.code} value={lang.code}>{lang.name}</option>)}
                  </select>
                </div>
                <div className="flex justify-center sm:pb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </div>
                <div>
                  <label htmlFor="target-lang" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Para:</label>
                  <select id="target-lang" value={targetLang} onChange={e => setTargetLang(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400">
                    {LANGUAGES.map(lang => <option key={lang.code} value={lang.code}>{lang.name}</option>)}
                  </select>
                </div>
              </div>
              
              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Arquivo Word (.docx)</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-md">
                  <div className="space-y-1 text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    <div className="flex text-sm text-gray-600 dark:text-gray-400">
                      <label htmlFor="file-upload" className="relative cursor-pointer bg-white dark:bg-gray-800 rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                        <span>Carregar um arquivo</span>
                        <input id="file-upload" name="file-upload" type="file" className="sr-only" accept=".docx" onChange={handleFileChange}/>
                      </label>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{fileName || 'Nenhum arquivo selecionado'}</p>
                  </div>
                </div>
              </div>

              {/* Context Box */}
              <div>
                <label htmlFor="context" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contexto do Livro (Sinopse)</label>
                <textarea id="context" value={context} onChange={e => setContext(e.target.value)} rows={4} className="mt-1 shadow-sm block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500" placeholder="Forneça um resumo para ajudar a IA a entender o contexto..."></textarea>
              </div>

              {/* Latin Exception Toggle */}
              <div className="flex items-center justify-between">
                <span className="flex-grow flex flex-col">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Exceção Latim</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Não traduzir termos curtos em latim.</span>
                </span>
                <button type="button" onClick={() => setIsLatinException(!isLatinException)} className={`${isLatinException ? 'bg-green-600' : 'bg-gray-200 dark:bg-gray-600'} relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500`} role="switch" aria-checked={isLatinException}>
                  <span aria-hidden="true" className={`${isLatinException ? 'translate-x-5' : 'translate-x-0'} pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200`}></span>
                </button>
              </div>

              {/* Translate Button */}
              <button onClick={handleTranslate} disabled={!file || isTranslating} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-300 dark:disabled:bg-indigo-800 disabled:cursor-not-allowed">
                {isTranslating ? 'Traduzindo...' : 'Traduzir Livro'}
              </button>
              {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
            </div>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
             <div className="flex justify-between items-center border-b pb-3 border-gray-200 dark:border-gray-700 mb-6">
                <h2 className="text-2xl font-semibold">Capítulos Traduzidos</h2>
                {chapters.some(c => c.status === ChapterStatus.Success || c.status === ChapterStatus.Copied) && (
                    <button onClick={handleCopyAll} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                      Copiar Tudo
                    </button>
                )}
             </div>
             <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-2">
                {chapters.length > 0 ? (
                  chapters.map(chapter => (
                    <ChapterBlock key={chapter.id} chapter={chapter} onCopy={handleCopy} onRetry={handleRetry} />
                  ))
                ) : (
                  <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                    <p>Os resultados da tradução aparecerão aqui.</p>
                  </div>
                )}
             </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
