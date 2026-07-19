import { PrismaClient } from '@prisma/client';

export interface RepeatFailureResult {
  isRepeatFailure: boolean;
  recommendation: string | null;
  previousWorkOrderId: string | null;
}

export class RepeatFailureDetection {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Scans previous work orders matching the same asset name or unit and problem description within a 14-30 day window.
   */
  public async detect(
    assetMentioned: string | null,
    unitNumber: string,
    category: string,
    daysThreshold: number = 30
  ): Promise<RepeatFailureResult> {
    if (!assetMentioned && !unitNumber) {
      return { isRepeatFailure: false, recommendation: null, previousWorkOrderId: null };
    }

    // Compute past threshold date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);

    // Query completed work orders with matching asset or unit within timeframe
    const matchingWOs = await this.prisma.workOrder.findMany({
      where: {
        businessObj: {
          createdAt: {
            gte: cutoffDate
          }
        },
        serviceRequest: {
          extractedIntent: {
            contains: category
          }
        }
      },
      include: {
        businessObj: true,
        serviceRequest: true
      }
    });

    for (const wo of matchingWOs) {
      const metadata = JSON.parse(wo.businessObj.metadata);
      // If same unit or exact same asset asset is mentioned
      const isSameAsset = assetMentioned && metadata.assetMentioned === assetMentioned;
      const isSameUnit = metadata.unitNumber === unitNumber;

      if (isSameAsset || isSameUnit) {
        return {
          isRepeatFailure: true,
          previousWorkOrderId: wo.id,
          recommendation: `CRITICAL ALERT: Repeat failure detected on asset "${assetMentioned || 'Unit ' + unitNumber}" (previous issue within ${daysThreshold} days). Recommended Action: Initiate formal Root Cause Analysis (RCA) and suspend standard replacement cycles to audit fundamental operating metrics.`
        };
      }
    }

    return {
      isRepeatFailure: false,
      recommendation: null,
      previousWorkOrderId: null
    };
  }
}
