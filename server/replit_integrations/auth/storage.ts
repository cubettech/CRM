import { users, type User, type UpsertUser } from "@shared/models/auth";
import { db } from "../../db";
import { eq, count } from "drizzle-orm";

// Interface for auth storage operations
// (IMPORTANT) These user operations are mandatory for Replit Auth.
export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Check if this is the first user - make them an admin
    const [countResult] = await db.select({ count: count() }).from(users);
    const isFirstUser = countResult.count === 0;
    
    // Check if user already exists
    const [existingUser] = await db.select().from(users).where(eq(users.id, userData.id!)).limit(1);
    
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        // First user becomes admin, otherwise default to sales_rep for new users
        role: existingUser?.role || (isFirstUser ? "admin" : "sales_rep"),
        isActive: existingUser?.isActive ?? true,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
          // Preserve role and isActive on update - don't overwrite
        },
      })
      .returning();
    return user;
  }
}

export const authStorage = new AuthStorage();
