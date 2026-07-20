export interface UserPersona {
  id: string;
  name: string;
  roleName: string;
  description: string;
  avatar: string;
  defaultWorkspace: string;
}

export interface CompanyTenant {
  id: string;
  name: string;
  country: string;
  segment: string;
}

export const MOCK_COMPANIES: CompanyTenant[] = [
  { id: 'eltizam-holding', name: 'Eltizam Asset Management Group', country: 'United Arab Emirates', segment: 'Corporate Holdings' },
  { id: 'al-ain-prop', name: 'Al Ain Properties Developer', country: 'United Arab Emirates', segment: 'Retail & Hospitality' },
  { id: 'marina-bay-corp', name: 'Marina Bay Owners Association', country: 'United Arab Emirates', segment: 'Residential Communities' }
];

export const MOCK_PERSONAS: UserPersona[] = [
  {
    id: 'facility-manager',
    name: 'Aisha AlMansoori',
    roleName: 'Operations / Facility Manager',
    description: 'Manages multi-asset corrective loops, dispatches teams, approves service request resolutions, and tracks high-level SLAs.',
    avatar: '👩‍💼',
    defaultWorkspace: 'operations'
  },
  {
    id: 'technician',
    name: 'Devon Miller',
    roleName: 'Senior HVAC Specialist',
    description: 'Executes corrective work orders in the field, updates schedules, enters resolution notes, and requests supervisor approvals.',
    avatar: '👨‍🔧',
    defaultWorkspace: 'field-dispatch'
  },
  {
    id: 'supervisor',
    name: 'Rashid Al-Shehhi',
    roleName: 'FM Maintenance Operations Supervisor',
    description: 'Conducts safety compliance audits, approves completed high-priority tickets, manages parts inventory, and views operational dashboards.',
    avatar: '🧔',
    defaultWorkspace: 'supervision'
  },
  {
    id: 'executive',
    name: 'Edward Sterling',
    roleName: 'Chief Strategy Officer / Executive',
    description: 'Monitors portfolio health scores, carbon compliance indexes, global work efficiency metrics, and financial asset spend dashboards.',
    avatar: '👨‍💼',
    defaultWorkspace: 'executive-hq'
  }
];

export class IdentityService {
  static listCompanies(): CompanyTenant[] {
    return MOCK_COMPANIES;
  }

  static listPersonas(): UserPersona[] {
    return MOCK_PERSONAS;
  }
}
