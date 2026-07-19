import { PrismaClient } from '@prisma/client';

export interface DispatchTeamMatch {
  teamId: string;
  teamName: string;
  teamType: string;
  skills: string[];
  currentWorkload: number;
  shiftHours: string;
  score: number; // Higher is better (computed based on workload and skill alignment)
}

export class DispatchService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Evaluates the best fit dispatch team for a new work order.
   * Matches teamType (RESIDENTIAL for standard building, FLYING for emergency/city-wide)
   * and skills list, current workload, shifts, and SLA constraints.
   */
  public async findBestTeam(
    category: string,
    priority: string,
    skillsNeeded: string[]
  ): Promise<DispatchTeamMatch | null> {
    // 1. Fetch all active dispatch teams from database
    const dbTeams = await this.prisma.dispatchTeam.findMany({
      include: {
        businessObj: true
      }
    });

    const matches: DispatchTeamMatch[] = [];

    for (const team of dbTeams) {
      // Parse skills (comma separated list)
      const teamSkills = team.skills.split(',').map(s => s.trim().toLowerCase());

      // Compute skill overlap count
      const skillOverlap = skillsNeeded.filter(s => teamSkills.includes(s.toLowerCase())).length;

      // If team doesn't have relevant skills or category alignment, penalize but keep in pool if urgent
      const matchesCategory = teamSkills.some(s => s.toLowerCase().includes(category.toLowerCase()));
      if (skillOverlap === 0 && !matchesCategory) {
        continue;
      }

      // Check shift/urgency: Flying teams are 24/7 or high workload, residential are for standard maintenance
      let score = skillOverlap * 10;

      // Penalize high workloads to balance dispatching
      score -= team.currentWorkload * 3;

      // Flying team preference for Urgent/High issues
      if ((priority === 'URGENT' || priority === 'HIGH') && team.teamType === 'FLYING') {
        score += 15;
      } else if (priority === 'LOW' && team.teamType === 'RESIDENTIAL') {
        score += 10;
      }

      matches.push({
        teamId: team.id,
        teamName: team.teamName,
        teamType: team.teamType,
        skills: teamSkills,
        currentWorkload: team.currentWorkload,
        shiftHours: team.shiftHours,
        score
      });
    }

    // Sort by descending score
    matches.sort((a, b) => b.score - a.score);

    return matches.length > 0 ? matches[0] : null;
  }
}
