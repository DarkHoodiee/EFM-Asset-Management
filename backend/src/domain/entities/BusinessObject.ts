export class BusinessObject {
  constructor(
    public readonly id: string,
    public readonly ownerCompanyId: string,
    public readonly objectType: string,
    public status: string,
    public tags: string[],
    public metadata: Record<string, any>,
    public readonly createdBy: string | null,
    public modifiedBy: string | null,
    public readonly createdAt: Date,
    public modifiedAt: Date,
    public validFrom: Date,
    public validTo: Date | null
  ) {}

  /**
   * Enforces temporal system constraints.
   * Checks if this version of the object is active as of a given timestamp.
   */
  public isValidAsOf(timestamp: Date): boolean {
    const validFromTime = this.validFrom.getTime();
    const targetTime = timestamp.getTime();
    const validToTime = this.validTo ? this.validTo.getTime() : null;

    if (validToTime !== null) {
      return targetTime >= validFromTime && targetTime <= validToTime;
    }
    return targetTime >= validFromTime;
  }

  /**
   * Validates metadata against custom field definitions.
   * Ensures config-over-customization schema rules are respected.
   */
  public validateCustomFields(definitions: Array<{ name: string; type: string; required: boolean }>): void {
    for (const def of definitions) {
      const val = this.metadata[def.name];
      if (def.required && (val === undefined || val === null || val === '')) {
        throw new Error(`Custom field "${def.name}" is required but missing.`);
      }
      if (val !== undefined && val !== null) {
        if (def.type === 'NUMBER' && typeof val !== 'number') {
          throw new Error(`Custom field "${def.name}" must be a number.`);
        }
        if (def.type === 'BOOLEAN' && typeof val !== 'boolean') {
          throw new Error(`Custom field "${def.name}" must be a boolean.`);
        }
      }
    }
  }

  /**
   * Safe updates: creates a new temporal version of the object.
   * Updates modified info without mutating historical states.
   */
  public createNextVersion(updaterId: string, updatedMetadata: Record<string, any>, nextValidFrom: Date): BusinessObject {
    if (nextValidFrom < this.validFrom) {
      throw new Error('Next version start date cannot be before current version start date.');
    }

    // Set current version's end date
    this.validTo = new Date(nextValidFrom.getTime() - 1);
    this.modifiedAt = new Date();
    this.modifiedBy = updaterId;

    return new BusinessObject(
      this.id,
      this.ownerCompanyId,
      this.objectType,
      this.status,
      this.tags,
      { ...this.metadata, ...updatedMetadata },
      this.createdBy,
      updaterId,
      this.createdAt,
      new Date(),
      nextValidFrom,
      null
    );
  }
}
