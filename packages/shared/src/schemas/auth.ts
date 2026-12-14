import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const switchSocietySchema = z.object({
  societyId: z.string().uuid(),
});
export type SwitchSocietyInput = z.infer<typeof switchSocietySchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10),
});
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const createMemberSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1).max(150),
  roleKey: z.string().min(1),
});
export type CreateMemberInput = z.infer<typeof createMemberSchema>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SocietyMembership {
  societyId: string;
  societyName: string;
  roleKey: string;
  roleName: string;
}

export interface MeResponse {
  id: string;
  email: string;
  fullName: string;
  isPlatformAdmin: boolean;
  memberships: SocietyMembership[];
  activeSocietyId: string | null;
  permissions: string[];
}
