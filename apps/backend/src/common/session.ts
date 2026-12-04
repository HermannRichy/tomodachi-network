import type { UserSession } from '@thallesp/nestjs-better-auth';

/** La session Better Auth, avec les champs ajoutés par nos plugins. */
export type AppSession = UserSession & {
  user: UserSession['user'] & {
    username?: string | null;
    role?: string | null;
    banned?: boolean | null;
  };
};

export const isStaff = (s: AppSession | null | undefined) => s?.user.role === 'admin' || s?.user.role === 'moderator';
