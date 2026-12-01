import { GoogleGenAI, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'AI generation is not configured yet. Set GEMINI_API_KEY in server secrets to enable live Creator Toolkit generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface GeneratedIdea {
  title: string;
  angle: string;
  hook: string;
  format: string;
}

export interface GeneratedCaption {
  style: string;
  caption: string;
  hashtags: string[];
}

export async function generateContentIdeas(params: {
  niche: string;
  audience: string;
  platform: string;
  goal: string;
}): Promise<GeneratedIdea[]> {
  const ai = getGeminiClient();

  const prompt = `Generate 5 original, practical content ideas for a digital creator.
Niche: ${params.niche}
Target audience: ${params.audience}
Platform: ${params.platform}
Primary goal: ${params.goal}
Return sharp, non-cliched concepts with concrete hooks and realistic production formats.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an editorial strategist for digital creators. Provide crisp, realistic, actionable ideas with zero fluff or hype.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Clear editorial title.' },
            angle: { type: Type.STRING, description: 'Unique perspective or takeaway.' },
            hook: { type: Type.STRING, description: 'Opening 1-sentence hook.' },
            format: { type: Type.STRING, description: 'Recommended format (e.g., 60s breakdown, carousel, deep-dive essay).' },
          },
          required: ['title', 'angle', 'hook', 'format'],
        },
      },
    },
  });

  const text = (response.text ?? '[]').trim();
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error('Unexpected response format from AI service.');
  }
  return parsed;
}

export async function generateCaptions(params: {
  topic: string;
  platform: string;
  tone: string;
  callToAction: string;
}): Promise<GeneratedCaption[]> {
  const ai = getGeminiClient();

  const prompt = `Write 4 distinct social captions for a creator post.
Topic: ${params.topic}
Platform: ${params.platform}
Tone: ${params.tone}
Call to action: ${params.callToAction}
Each caption should have a distinct framing (e.g., Concise Insight, Story-Led, Direct Value, Question Prompt) and 3-5 relevant hashtags without spam.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a skilled editorial copywriter. Write crisp, human-sounding captions tailored to the requested platform and tone.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            style: { type: Type.STRING, description: 'Caption framing style.' },
            caption: { type: Type.STRING, description: 'The complete caption text.' },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 relevant hashtags.',
            },
          },
          required: ['style', 'caption', 'hashtags'],
        },
      },
    },
  });

  const text = (response.text ?? '[]').trim();
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error('Unexpected response format from AI service.');
  }
  return parsed;
}
