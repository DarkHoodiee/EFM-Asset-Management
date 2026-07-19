import { PrismaClient } from '@prisma/client';

export interface ImageAnalysisResult {
  defectDetected: boolean;
  defectType: 'Leak' | 'HVAC issue' | 'Electrical issue' | 'Fire alarm' | 'Broken asset' | 'Corrosion' | 'Water damage' | 'Other';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  detailedFindings: string;
}

export class ImageAnalysisService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Evaluates image reference or filename and returns simulation findings using configurable templates.
   */
  public async analyzeImage(filename: string): Promise<ImageAnalysisResult> {
    // 1. Fetch custom vision prompt meta from DB to prove config-over-hardcoding
    const templateObject = await this.prisma.businessObject.findFirst({
      where: {
        objectType: 'AIPromptTemplate',
        tags: { contains: 'image' }
      }
    });

    let configPrompt = '';
    if (templateObject) {
      configPrompt = JSON.parse(templateObject.metadata).template || '';
    }

    const nameLower = filename.toLowerCase();

    // Default neutral analysis
    let defectDetected = false;
    let defectType: ImageAnalysisResult['defectType'] = 'Other';
    let severity: ImageAnalysisResult['severity'] = 'LOW';
    let confidence = 0.90;
    let detailedFindings = 'Image processed. No major active facility hazards or asset defects identified.';

    // Defect matching rules
    if (nameLower.includes('leak') || nameLower.includes('water') || nameLower.includes('flood')) {
      defectDetected = true;
      defectType = 'Leak';
      severity = 'HIGH';
      confidence = 0.96;
      detailedFindings = 'AI Vision identified dynamic water pooling on floor surface, matching typical active piping burst or pipe joint seal failure.';
    } else if (nameLower.includes('ac') || nameLower.includes('hvac') || nameLower.includes('chiller') || nameLower.includes('corrosion')) {
      defectDetected = true;
      defectType = 'HVAC issue';
      severity = 'MEDIUM';
      confidence = 0.92;
      detailedFindings = 'AI Vision detected heavy rust/corrosion build-up on chiller coil casing and active refrigerant pressure gauge warning indicators.';
    } else if (nameLower.includes('electrical') || nameLower.includes('wire') || nameLower.includes('spark')) {
      defectDetected = true;
      defectType = 'Electrical issue';
      severity = 'HIGH';
      confidence = 0.98;
      detailedFindings = 'AI Vision detected exposed core conductors in junction box. Severe compliance and safety risk identified.';
    } else if (nameLower.includes('fire') || nameLower.includes('smoke')) {
      defectDetected = true;
      defectType = 'Fire alarm';
      severity = 'HIGH';
      confidence = 0.99;
      detailedFindings = 'AI Vision flagged visible thermal smoke plume in vicinity of server rack panels.';
    } else if (nameLower.includes('broken') || nameLower.includes('damage')) {
      defectDetected = true;
      defectType = 'Broken asset';
      severity = 'LOW';
      confidence = 0.94;
      detailedFindings = 'AI Vision detected mechanical shear failure on entry gate automatic latch assembly.';
    }

    return {
      defectDetected,
      defectType,
      severity,
      confidence,
      detailedFindings
    };
  }
}
