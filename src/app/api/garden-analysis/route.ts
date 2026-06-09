import { NextResponse } from 'next/server';
import { analyzeGardenWithZhipu, buildFallbackAnalysis, isZhipuConfigured } from '@/lib/domestic-ai';
import type { GardenAnalysisRequest, GardenAnalysisResponse } from '@/types';

export async function POST(request: Request) {
  let brief: GardenAnalysisRequest;

  try {
    brief = (await request.json()) as GardenAnalysisRequest;
  } catch {
    const fallback = buildFallbackAnalysis({
      photoPreview: null,
      location: null,
      climateData: null,
      sceneAnalysis: null,
      preferences: null,
      selectedConcept: null,
      identifiedPlants: [],
      recommendations: [],
    });

    return NextResponse.json<GardenAnalysisResponse>(
      {
        analysis: fallback,
        configured: false,
        error: 'Invalid garden analysis request.',
      },
      { status: 400 }
    );
  }

  const analysis = await analyzeGardenWithZhipu(brief);

  return NextResponse.json<GardenAnalysisResponse>({
    analysis,
    configured: isZhipuConfigured(),
    error: analysis.provider === 'local' && isZhipuConfigured() ? 'AI analysis failed, local fallback used.' : undefined,
  });
}
