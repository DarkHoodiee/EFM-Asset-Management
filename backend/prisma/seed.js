"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Seeding Eltizam-Tech database...');
    // 1. Create Companies (Federated Enterprise)
    const eltizam = await prisma.company.create({
        data: {
            name: 'Eltizam Holding Group',
            enterpriseGroupId: 'eltizam-group-001',
            erpConfig: JSON.stringify({
                endpoint: 'https://erp.eltizam.com/api',
                authType: 'OAuth2',
                syncInterval: 'daily'
            }),
            financialConfig: JSON.stringify({
                primaryCurrency: 'AED',
                costCenters: ['CC-CORP-01', 'CC-HQ-02', 'CC-FM-03'],
                accountingStandard: 'IFRS'
            })
        }
    });
    const dubaiProp = await prisma.company.create({
        data: {
            name: 'Dubai Properties',
            enterpriseGroupId: 'eltizam-group-001',
            erpConfig: JSON.stringify({
                endpoint: 'https://sap.dubaiprops.ae/odata',
                authType: 'Basic',
                syncInterval: 'realtime'
            }),
            financialConfig: JSON.stringify({
                primaryCurrency: 'AED',
                costCenters: ['CC-PROP-COMM', 'CC-PROP-RES'],
                accountingStandard: 'IFRS'
            })
        }
    });
    console.log(`Seeded companies: ${eltizam.name} (${eltizam.id}), ${dubaiProp.name} (${dubaiProp.id})`);
    // 2. Organization Hierarchy levels
    const levels = ['Company', 'Business Unit', 'Property', 'Building', 'Zone', 'Floor', 'Unit'];
    for (let i = 0; i < levels.length; i++) {
        await prisma.hierarchyDefinition.create({
            data: {
                ownerCompanyId: dubaiProp.id,
                levelName: levels[i],
                sortOrder: i + 1,
                metadata: JSON.stringify({ allowable_children: i < levels.length - 1 ? [levels[i + 1]] : [] })
            }
        });
    }
    // 3. Geography Hierarchy levels
    const geoLevels = ['Country', 'Region', 'City', 'District'];
    for (let i = 0; i < geoLevels.length; i++) {
        await prisma.geographyDefinition.create({
            data: {
                levelName: geoLevels[i],
                sortOrder: i + 1
            }
        });
    }
    // 4. Custom Relationship Types (Graph Edges)
    const relTypes = [
        { name: 'Contains', inverse: 'Contained In' },
        { name: 'Located In', inverse: 'Location For' },
        { name: 'Depends On', inverse: 'Required For' },
        { name: 'Maintained By', inverse: 'Maintains' },
        { name: 'Owned By', inverse: 'Owns' },
        { name: 'Managed By', inverse: 'Manages' },
        { name: 'Connected To', inverse: 'Connected To' },
        { name: 'Supports', inverse: 'Supported By' },
        { name: 'Serves', inverse: 'Served By' },
        { name: 'Related To', inverse: 'Related To' }
    ];
    for (const r of relTypes) {
        await prisma.relationshipType.create({
            data: {
                ownerCompanyId: dubaiProp.id,
                name: r.name,
                inverseName: r.inverse
            }
        });
    }
    // 5. Configurable Workflows (Workflow Engine state transitions and configurations)
    const woWorkflowStates = [
        { name: 'Draft', isInitial: true, transitions: ['Assigned'] },
        { name: 'Assigned', transitions: ['Accepted', 'Paused'] },
        { name: 'Accepted', transitions: ['In Progress', 'Paused'] },
        { name: 'In Progress', transitions: ['Paused', 'Initial Completion'] },
        { name: 'Paused', transitions: ['In Progress', 'Assigned'] },
        { name: 'Initial Completion', transitions: ['Supervisor Review'] },
        { name: 'Supervisor Review', transitions: ['Approved', 'In Progress'] },
        { name: 'Approved', transitions: ['Closed'] },
        { name: 'Closed', isFinal: true, transitions: [] }
    ];
    const woSlaConfig = {
        responseSlaMinutes: 15,
        attendanceSlaMinutes: 45,
        resolutionSlaMinutes: 180,
        updateIntervalMinutes: 30,
        escalationChain: [
            { level: 1, role: 'Supervisor', escalationTimerMinutes: 15 },
            { level: 2, role: 'Project Manager', escalationTimerMinutes: 30 },
            { level: 3, role: 'Area Manager', escalationTimerMinutes: 60 },
            { level: 4, role: 'Director', escalationTimerMinutes: 120 },
            { level: 5, role: 'Executive', escalationTimerMinutes: 240 }
        ]
    };
    const transitionsMetadata = {
        rules: [
            { from: 'Draft', to: 'Assigned', requiredRole: 'ADMIN', autoTrigger: false },
            { from: 'Assigned', to: 'Accepted', requiredRole: 'TECHNICIAN', autoTrigger: false },
            { from: 'Accepted', to: 'In Progress', requiredRole: 'TECHNICIAN', autoTrigger: false },
            { from: 'In Progress', to: 'Initial Completion', requiredRole: 'TECHNICIAN', autoTrigger: false },
            { from: 'Initial Completion', to: 'Supervisor Review', requiredRole: 'SUPERVISOR', autoTrigger: true },
            { from: 'Supervisor Review', to: 'Approved', requiredRole: 'SUPERVISOR', autoTrigger: false },
            { from: 'Approved', to: 'Closed', requiredRole: 'ADMIN', autoTrigger: true }
        ]
    };
    await prisma.workflowDefinition.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            name: 'Standard Work Order Lifecycle Workflow',
            objectType: 'WorkOrder',
            states: JSON.stringify(woWorkflowStates),
            transitions: JSON.stringify(transitionsMetadata),
            slaConfig: JSON.stringify(woSlaConfig),
            isActive: true
        }
    });
    // 6. Base Users & Dispatch Teams
    // We first create the base BusinessObject node for Sarah
    const hashedSarahPassword = await bcrypt.hash('SarahSecret2025!', 10);
    const sarahNode = await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'User',
            status: 'ACTIVE',
            tags: 'admin,staff,dubai-team',
            metadata: JSON.stringify({ name: 'Sarah Al-Mansoori', phone: '+971501111111' })
        }
    });
    await prisma.user.create({
        data: {
            id: sarahNode.id,
            email: 'sarah.mansoori@eltizam.com',
            passwordHash: hashedSarahPassword,
            roles: 'ADMIN,SUPERVISOR'
        }
    });
    // Base BusinessObject node for Mark (Technician)
    const hashedMarkPassword = await bcrypt.hash('MarkTech2025!', 10);
    const markNode = await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'User',
            status: 'ACTIVE',
            tags: 'technician,hvac,flying-team',
            metadata: JSON.stringify({ name: 'Mark Thornton', phone: '+971502222222' })
        }
    });
    await prisma.user.create({
        data: {
            id: markNode.id,
            email: 'mark.thornton@eltizam.com',
            passwordHash: hashedMarkPassword,
            roles: 'TECHNICIAN'
        }
    });
    // 7. Base Dispatch Teams
    const hvacTeamNode = await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'DispatchTeam',
            status: 'ACTIVE',
            tags: 'residential,hvac,maintenance',
            metadata: JSON.stringify({ region: 'Dubai Marina', timezone: 'Asia/Dubai' })
        }
    });
    await prisma.dispatchTeam.create({
        data: {
            id: hvacTeamNode.id,
            teamName: 'Residential HVAC Team Alpha',
            teamType: 'RESIDENTIAL',
            skills: 'HVAC,Plumbing,AC Repair',
            shiftHours: '08:00-17:00',
            currentWorkload: 0
        }
    });
    const electricalTeamNode = await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'DispatchTeam',
            status: 'ACTIVE',
            tags: 'flying,electrical,power',
            metadata: JSON.stringify({ region: 'All Dubai', coverageRadiusKM: 50 })
        }
    });
    await prisma.dispatchTeam.create({
        data: {
            id: electricalTeamNode.id,
            teamName: 'Flying Electrical Team Beta',
            teamType: 'FLYING',
            skills: 'Electrical,Fire Alarm,Elevator',
            shiftHours: '00:00-24:00', // 24/7 service
            currentWorkload: 0
        }
    });
    // 8. Custom Field Definition Metadata for EAM Asset custom attributes
    await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'CustomFieldsDefinition',
            status: 'ACTIVE',
            tags: 'config,metadata',
            metadata: JSON.stringify({
                targetObjectType: 'Asset',
                fields: [
                    { name: 'serialNumber', type: 'STRING', required: true },
                    { name: 'installationDate', type: 'DATE', required: false },
                    { name: 'warrantyExpiry', type: 'DATE', required: false },
                    { name: 'powerRatingKw', type: 'NUMBER', required: false }
                ]
            })
        }
    });
    // 9. Prompt Template Configuration Meta (Never hardcode AI prompt templates!)
    await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'AIPromptTemplate',
            status: 'ACTIVE',
            tags: 'ai,config',
            metadata: JSON.stringify({
                purpose: 'intake_classification',
                provider: 'OpenAI',
                model: 'gpt-4o',
                template: `You are an enterprise AI service intake coordinator for Eltizam-Tech.
Analyze the customer's raw service request channel payload.
Extract details in structured JSON format. Output format MUST be exact JSON:
{
  "intent": "string",
  "category": "HVAC" | "Plumbing" | "Electrical" | "Fire Alarm" | "Broken Asset" | "Other",
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "customerName": "string or Null",
  "propertyName": "string or Null",
  "unitNumber": "string or Null",
  "language": "string",
  "sentiment": "Positive" | "Neutral" | "Angry",
  "assetMentioned": "string or Null",
  "descriptionCleaned": "string",
  "confidenceScore": float (0.0 to 1.0)
}
Input text to evaluate: "{{RAW_TEXT}}"`
            })
        }
    });
    // Image analysis prompt template
    await prisma.businessObject.create({
        data: {
            ownerCompanyId: dubaiProp.id,
            objectType: 'AIPromptTemplate',
            status: 'ACTIVE',
            tags: 'ai,config,image',
            metadata: JSON.stringify({
                purpose: 'image_defect_analysis',
                provider: 'OpenAI',
                model: 'gpt-4-vision',
                template: `Analyze the uploaded operations photo.
Identify defects: Water leak, HVAC corrosion, electrical exposed wires, fire hazard, or broken assets.
Output exact JSON:
{
  "defectDetected": boolean,
  "defectType": "Leak" | "HVAC issue" | "Electrical issue" | "Fire alarm" | "Broken asset" | "Corrosion" | "Water damage" | "Other",
  "severity": "LOW" | "MEDIUM" | "HIGH",
  "confidence": float (0.0 to 1.0),
  "detailedFindings": "string"
}`
            })
        }
    });
    console.log('Seeding process completed successfully!');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
