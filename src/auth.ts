import "server-only";

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { allowGlobalLoginAttempt } from "@/lib/security/global-rate-limit";
import { securityConfig } from "@/config/security";

import { loginSchema } from "@/lib/validations/auth";
import { AdminRole } from "@/generated/prisma/enums";
import { verifyRateLimitedLogin } from "@/lib/security/login-rate-limit";
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  "cti-invalid-account-placeholder",
  12,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: securityConfig.session.maxAge,
  },

  pages: {
    signIn: "/admin/login",
  },

  providers: [
    Credentials({
      name: "CTI Admin",

      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const allowed = await allowGlobalLoginAttempt();

        if (!allowed) {
          return null;
        }
        const result = loginSchema.safeParse(credentials);

        if (!result.success) {
          return null;
        }

        const { email, password } = result.data;

        return verifyRateLimitedLogin(email, async (db) => {
          const admin = await db.adminUser.findUnique({
            where: { email },
          });

          const validPassword = await bcrypt.compare(
            password,
            admin?.passwordHash ?? DUMMY_PASSWORD_HASH,
          );

          if (!admin || !admin.isActive || !validPassword) {
            if (admin) {
              await db.activityLog.create({
                data: {
                  adminId: admin.id,
                  action: "LOGIN_FAILED",
                  entity: "AdminUser",
                  entityId: admin.id,
                  description: "Invalid login credentials.",
                },
              });
            }

            return null;
          }

          await db.adminUser.update({
            where: { id: admin.id },
            data: {
              lastLoginAt: new Date(),
            },
          });

          await db.activityLog.create({
            data: {
              adminId: admin.id,
              action: "LOGIN",
              entity: "AdminUser",
              entityId: admin.id,
              description: "Admin credentials verified successfully.",
            },
          });

          return {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            image: admin.image,
            role: admin.role,
          };
        });
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      const role = token.role;

      if (
        !session.user ||
        !token.sub ||
        (role !== AdminRole.SUPER_ADMIN &&
          role !== AdminRole.ADMIN &&
          role !== AdminRole.EDITOR)
      ) {
        throw new Error("Invalid admin session.");
      }

      session.user.id = token.sub;
      session.user.role = role;

      return session;
    },
  },
});
