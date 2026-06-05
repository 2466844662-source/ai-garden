const STABILITY_URL =
  'https://api.stability.ai/v1/generation/stable-diffusion-3.5-flash/text-to-image';
const API_KEY = process.env.STABILITY_API_KEY;

export type StabilityStatus = 'idle' | 'loading' | 'success' | 'error';

export async function generateGardenImage(
  prompt: string
): Promise<string | null> {
  if (!API_KEY || API_KEY === 'your_stability_api_key_here') {
    // No API key configured - return placeholder in dev mode
    console.warn(
      'Stability AI API key not configured. Using placeholder.'
    );
    return null;
  }

  try {
    const headers = {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    };

    const body = JSON.stringify({
      prompt,
      output_format: 'png',
      aspect_ratio: '1:1',
    });

    const response = await fetch(STABILITY_URL, {
      method: 'POST',
      headers,
      body,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Image generation failed');
    }

    const result = await response.json();
    return result.artifacts?.[0]?.base64 || null;
  } catch (error) {
    console.error('Stability AI error:', error);
    return null;
  }
}

export function buildGardenPrompt(data: {
  existingPlants: string[];
  recommendations: string[];
  colorPalette: string[];
  location: string;
}): string {
  return (
    `A beautiful California garden design, ${data.location} style. ` +
    `Existing plants: ${data.existingPlants.join(', ')}. ` +
    `Including: ${data.recommendations.join(', ')}. ` +
    `Color scheme: ${data.colorPalette.join(', ')} tones. ` +
    `Professional garden design, photorealistic, natural lighting, high quality`
  );
}
