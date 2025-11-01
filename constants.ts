
import { Language } from './types';

export const LANGUAGES: Language[] = [
    { code: 'en', name: 'Inglês' },
    { code: 'pt', name: 'Português' },
    { code: 'es', name: 'Espanhol' },
    { code: 'fr', name: 'Francês' },
    { code: 'de', name: 'Alemão' },
    { code: 'it', name: 'Italiano' },
    { code: 'la', name: 'Latim' },
    { code: 'el', name: 'Grego' },
    { code: 'he', name: 'Hebraico' },
];

export const CHUNK_SIZE_LIMIT = 4000;
export const VIRTUAL_CHAPTER_SIZE = 15000;
