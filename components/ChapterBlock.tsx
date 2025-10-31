
import React from 'react';
import { Chapter, ChapterStatus } from '../types';

interface ChapterBlockProps {
  chapter: Chapter;
  onCopy: (id: number) => void;
  onRetry: (id: number) => void;
}

const ChapterBlock: React.FC<ChapterBlockProps> = ({ chapter, onCopy, onRetry }) => {
  const getStatusClasses = () => {
    switch (chapter.status) {
      case ChapterStatus.Success:
        return 'border-green-500 bg-green-50 dark:bg-green-900/50';
      case ChapterStatus.Error:
        return 'border-red-500 bg-red-50 dark:bg-red-900/50';
      case ChapterStatus.Copied:
        return 'border-yellow-500 bg-yellow-100 dark:bg-yellow-400/20';
      case ChapterStatus.Translating:
        return 'border-blue-500 bg-blue-50 dark:bg-blue-900/50 animate-pulse';
      case ChapterStatus.Pending:
      default:
        return 'border-gray-300 dark:border-gray-600';
    }
  };

  return (
    <div className={`transition-all duration-300 border-2 rounded-lg p-3 flex items-center justify-between ${getStatusClasses()}`}>
      <div className="flex items-center space-x-3">
        {chapter.status === ChapterStatus.Translating && <Spinner />}
        <span className="font-semibold text-sm md:text-base">{chapter.title}</span>
      </div>
      <div className="flex items-center space-x-2">
        {chapter.status === ChapterStatus.Error && (
          <button
            onClick={() => onRetry(chapter.id)}
            className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Tentar Novamente
          </button>
        )}
        {(chapter.status === ChapterStatus.Success || chapter.status === ChapterStatus.Copied) && (
          <button
            onClick={() => onCopy(chapter.id)}
            className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            {chapter.status === ChapterStatus.Copied ? 'Copiado!' : 'Copiar'}
          </button>
        )}
      </div>
    </div>
  );
};

const Spinner: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);


export default ChapterBlock;
