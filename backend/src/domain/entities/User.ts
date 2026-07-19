import { BusinessObject } from './BusinessObject';

export class User {
  constructor(
    public readonly id: string, // Links to BusinessObject id
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly roles: string[], // e.g. ADMIN, TECHNICIAN, SUPERVISOR
    public readonly businessObject: BusinessObject,
    public refreshToken: string | null = null
  ) {}

  public hasRole(role: string): boolean {
    return this.roles.includes(role);
  }

  public static create(
    id: string,
    email: string,
    passwordHash: string,
    roles: string[],
    ownerCompanyId: string,
    name: string,
    phone: string
  ): User {
    if (!email || !email.includes('@')) {
      throw new Error('Valid email address is required.');
    }
    if (roles.length === 0) {
      throw new Error('At least one role is required for enterprise user.');
    }

    const baseObject = new BusinessObject(
      id,
      ownerCompanyId,
      'User',
      'ACTIVE',
      ['user', ...roles.map(r => r.toLowerCase())],
      { name, phone },
      null,
      null,
      new Date(),
      new Date(),
      new Date(),
      null
    );

    return new User(id, email, passwordHash, roles, baseObject);
  }
}
