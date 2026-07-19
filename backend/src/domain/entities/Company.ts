export interface ERPConfig {
  endpoint: string;
  authType: string;
  syncInterval: string;
}

export interface FinancialConfig {
  primaryCurrency: string;
  costCenters: string[];
  accountingStandard: string;
}

export class Company {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly enterpriseGroupId: string | null,
    public readonly erpConfig: ERPConfig | null,
    public readonly financialConfig: FinancialConfig | null,
    public readonly createdAt: Date
  ) {}

  public static create(
    id: string,
    name: string,
    enterpriseGroupId: string | null = null,
    erpConfig: ERPConfig | null = null,
    financialConfig: FinancialConfig | null = null
  ): Company {
    if (!name || name.trim() === '') {
      throw new Error('Company name is required and cannot be empty.');
    }
    return new Company(id, name, enterpriseGroupId, erpConfig, financialConfig, new Date());
  }
}
