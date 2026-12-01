
import "server-only";

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
import { AdminRole } from "@/generated/prisma/enums";
import { verifyRateLimitedLogin } from "@/lib/security/login-rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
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
        const result = loginSchema.safeParse(credentials);

        if (!result.success) {
          return null;
        }

        const { email, password } = result.data;

        const verifiedAdmin = await verifyRateLimitedLogin(
          email,
          async () => {
            const admin = await prisma.adminUser.findUnique({
              where: { email },
            });

            if (!admin || !admin.isActive) {
              return null;
            }

            const validPassword = await bcrypt.compare(
              password,
              admin.passwordHash,
            );

            if (!validPassword) {
              await prisma.activityLog.create({
                data: {
                  adminId: admin.id,
                  action: "LOGIN_FAILED",
                  entity: "AdminUser",
                  entityId: admin.id,
                  description: "Invalid login credentials.",
                },
              });

              return null;
            }

            return {
              id: admin.id,
              name: admin.name,
              email: admin.email,
              image: admin.image,
              role: admin.role,
            };
          },
        );

        if (!verifiedAdmin) {
          return null;
        }

        await prisma.$transaction([
          prisma.adminUser.update({
            where: {
              id: verifiedAdmin.id,
            },
            data: {
              lastLoginAt: new Date(),
            },
          }),

          prisma.activityLog.create({
            data: {
              adminId: verifiedAdmin.id,
              action: "LOGIN",
              entity: "AdminUser",
              entityId: verifiedAdmin.id,
              description: "Admin logged in successfully.",
            },
          }),
        ]);

        return verifiedAdmin;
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
