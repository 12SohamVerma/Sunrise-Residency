import { Request } from 'express';

export interface SocietyMembershipClaim {
  societyId: string;
  roleKey: string;
  permissions: string[];
}

export interface AuthenticatedUser {
  userId: string;
  isPlatformAdmin: boolean;
  activeSocietyId: string | null;
  memberships: SocietyMembershipClaim[];
}

export interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
  requestId: string;
  membership?: SocietyMembershipClaim;
}
