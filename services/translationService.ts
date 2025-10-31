
import { GoogleGenAI } from "@google/genai";
import { Language } from "../types";

const getLanguageName = (code: string, languages: Language[]): string => {
    return languages.find(lang => lang.code === code)?.name || code;
}

export const translateChunk = async (
    chunk: string,
    sourceLang: Language,
    targetLang: Language,
    context: string,
    isLatinException: boolean
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const rules = [
      `**Objetivo Principal:** Traduza o segmento de texto a seguir.`,
      `**Fidelidade:** A tradução deve ser o mais fiel possível ao tom, estilo e significado do texto original. Adaptações são permitidas apenas se forem absolutamente necessárias para preservar o significado no idioma de destino.`,
      `**Idiomas de Terceiros:** O texto pode conter frases em outros idiomas (por exemplo, francês, alemão, latim). Você DEVE traduzir essas frases para ${targetLang.name}, a menos que uma exceção específica seja observada.`,
      `**Sem Diminutivos:** Evite usar sufixos diminutivos como "-inho" ou "-inha" em ${targetLang.name}. Por exemplo, em vez de "casinha", use "pequena casa". Em vez de "menininho", use "menino pequeno".`
    ];

    if (isLatinException) {
      rules.push(`**EXCEÇÃO DE LATIM:** NÃO traduza as seguintes frases curtas e títulos de obras em latim: "magnum opus", "turba philosophorum", "Fama Fraternitatis", "Anima Mundi", "Sanctum Sanctorum". No entanto, você AINDA DEVE traduzir quaisquer sentenças mais longas e completas em latim para ${targetLang.name}.`);
    }

    rules.push(
      `**Tradução de Títulos Citados:** Se o texto contiver títulos de livros ou outras obras citadas, traduza-os para ${targetLang.name}. A única exceção são os títulos em Latim, que devem ser mantidos no original.`,
      `**Manter Estrutura:** Preserve a estrutura de parágrafos original.`,
      `**Tradução de Títulos de Capítulo:** Se o texto a seguir for um título de capítulo (ex: "Chapter 1"), traduza-o para ${targetLang.name} (ex: "Capítulo 1").`,
      `**Saída:** Forneça APENAS o texto traduzido, sem comentários, introduções ou explicações adicionais.`
    );
    
    const formattedRules = rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n      ');

    const prompt = `
      Você é um tradutor literário especialista. Sua tarefa é traduzir um segmento de um livro de ${sourceLang.name} para ${targetLang.name}.

      **CONTEXTO DO LIVRO (SINOPSE):**
      ${context || 'Nenhum contexto fornecido.'}

      **REGRAS OBRIGATÓRIAS:**
      ${formattedRules}

      **TEXTO PARA TRADUZIR:**
      ---
      ${chunk}
      ---
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
    });

    return response.text;

  } catch (error) {
    console.error("Erro na tradução do bloco:", error);
    throw new Error("Falha ao traduzir o bloco. Verifique o console para mais detalhes.");
  }
};
