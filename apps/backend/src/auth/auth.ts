import { expo } from '@better-auth/expo';
import { Username } from '@tomodachi/types';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin, bearer, captcha, openAPI, twoFactor, username } from 'better-auth/plugins';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from '../common/events.js';
import { env } from '../config/env.js';
import type { MailService } from '../mail/mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

// La connexion (Better Auth) : inscription email et mot de passe, vérification d'email,
// mot de passe oublié, Google, Discord, double authentification, anti-robots, rôles et suspensions.
// Les routes sont servies sous /api/auth (voir /api/auth/reference pour la documentation).

export function createAuth(deps: { prisma: PrismaService; mail: MailService; events: EventEmitter2 }) {
  const { prisma, mail, events } = deps;
  const socialProviders: Parameters<typeof betterAuth>[0]['socialProviders'] = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
  }
  if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) {
    socialProviders.discord = { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET };
  }

  return betterAuth({
    appName: 'Tomodachi',
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    trustedOrigins: [...env.WEB_ORIGINS, ...env.APP_SCHEMES],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: env.AUTH_REQUIRE_EMAIL_VERIFICATION,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await mail.resetPassword(user.email, user.name, url);
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => {
        await mail.verification(user.email, user.name, url);
      },
      afterEmailVerification: async (user) => {
        events.emit('user.email-verified', { userId: user.id });
      },
    },
    socialProviders,
    account: { accountLinking: { enabled: true, trustedProviders: ['google', 'discord'] } },
    user: { deleteUser: { enabled: true } },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      enabled: env.AUTH_RATE_LIMIT,
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-in/username': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 3 },
        '/two-factor/verify-totp': { window: 60, max: 5 },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'] },
      useSecureCookies: env.NODE_ENV === 'production',
      defaultCookieAttributes: env.NODE_ENV === 'production' ? { sameSite: 'none', secure: true } : undefined,
    },
    databaseHooks: {
      user: {
        create: {
          // Chaque compte reçoit sa fiche de profil dès sa création.
          after: async (user) => {
            const u = user as typeof user & { username?: string | null };
            await prisma.profile.upsert({
              where: { userId: user.id },
              create: { userId: user.id, displayName: user.name?.slice(0, 40) || u.username || 'Nakama' },
              update: {},
            });
            events.emit(Events.UserCreated, { userId: user.id });
          },
        },
      },
    },
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 24,
        usernameValidator: (value) => Username.safeParse(value).success,
      }),
      twoFactor({ issuer: 'Tomodachi' }),
      admin({ defaultRole: 'user', adminRoles: ['admin'], bannedUserMessage: 'Ton compte est suspendu par Kami-sama.' }),
      bearer(),
      expo(),
      openAPI(),
      ...(env.TURNSTILE_SECRET_KEY
        ? [
            captcha({
              provider: 'cloudflare-turnstile',
              secretKey: env.TURNSTILE_SECRET_KEY,
              endpoints: ['/sign-up/email', '/request-password-reset'],
            }),
          ]
        : []),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
