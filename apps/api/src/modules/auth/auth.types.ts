import { SocietyMembershipClaim } from '../../common/types/request-with-user';

export interface AccessTokenPayload {
  sub: string;
  isPlatformAdmin: boolean;
  activeSocietyId: string | null;
  memberships: SocietyMembershipClaim[];
}
