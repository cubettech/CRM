import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { users } from "@shared/models/auth";
import { eq } from "drizzle-orm";

type RoleType = "admin" | "manager" | "sales_rep";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
      role: RoleType;
      profileImageUrl?: string | null;
    }
  }
}

export async function attachUserRole(req: Request, res: Response, next: NextFunction) {
  if (req.user?.id) {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user.id))
        .limit(1);
      
      if (user) {
        req.user.role = user.role as RoleType;
      }
    } catch (error) {
      console.error("Error fetching user role:", error);
    }
  }
  next();
}

export function requireRole(...allowedRoles: RoleType[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) {
        return res.status(403).json({ message: "User not found" });
      }

      if (!user.isActive) {
        return res.status(403).json({ message: "Account is disabled" });
      }

      if (!allowedRoles.includes(user.role as RoleType)) {
        return res.status(403).json({ message: "Access denied. Insufficient permissions." });
      }

      (req.user as any).role = user.role as RoleType;
      next();
    } catch (error) {
      console.error("Error checking user role:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  return requireRole("admin")(req, res, next);
}

export function requireManagerOrAbove(req: Request, res: Response, next: NextFunction) {
  return requireRole("admin", "manager")(req, res, next);
}
