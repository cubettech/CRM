import { eq, and, desc, sql, like, ilike } from "drizzle-orm";
import { db } from "./db";
import {
  contacts,
  prospects,
  deals,
  activities,
  leadSources,
  lossReasons,
  auditLogs,
  userRoles,
  prospectContacts,
  dealContacts,
  attachments,
  type Contact,
  type InsertContact,
  type Prospect,
  type InsertProspect,
  type Deal,
  type InsertDeal,
  type Activity,
  type InsertActivity,
  type LeadSource,
  type InsertLeadSource,
  type LossReason,
  type InsertLossReason,
  type AuditLog,
  type InsertAuditLog,
  type UserRole,
  type InsertUserRole,
} from "@shared/schema";

export interface IStorage {
  // Contacts
  getContacts(): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  getContactByEmail(email: string): Promise<Contact | undefined>;
  createContact(data: InsertContact): Promise<Contact>;
  updateContact(id: string, data: Partial<InsertContact>): Promise<Contact | undefined>;
  deleteContact(id: string): Promise<void>;

  // Prospects
  getProspects(): Promise<Prospect[]>;
  getProspect(id: string): Promise<Prospect | undefined>;
  getProspectByCompanyName(companyName: string): Promise<Prospect | undefined>;
  createProspect(data: InsertProspect): Promise<Prospect>;
  updateProspect(id: string, data: Partial<InsertProspect>): Promise<Prospect | undefined>;

  // Deals
  getDeals(): Promise<Deal[]>;
  getDeal(id: string): Promise<Deal | undefined>;
  createDeal(data: InsertDeal): Promise<Deal>;

  // Activities
  getActivities(): Promise<Activity[]>;
  createActivity(data: InsertActivity): Promise<Activity>;
  updateActivity(id: string, data: Partial<InsertActivity>): Promise<Activity | undefined>;

  // Lead Sources
  getLeadSources(): Promise<LeadSource[]>;
  createLeadSource(data: InsertLeadSource): Promise<LeadSource>;
  updateLeadSource(id: string, data: Partial<InsertLeadSource>): Promise<LeadSource | undefined>;
  deleteLeadSource(id: string): Promise<void>;

  // Loss Reasons
  getLossReasons(): Promise<LossReason[]>;
  createLossReason(data: InsertLossReason): Promise<LossReason>;
  updateLossReason(id: string, data: Partial<InsertLossReason>): Promise<LossReason | undefined>;
  deleteLossReason(id: string): Promise<void>;

  // Audit Logs
  createAuditLog(data: InsertAuditLog): Promise<AuditLog>;

  // User Roles
  getUserRole(userId: string): Promise<UserRole | undefined>;
  createUserRole(data: InsertUserRole): Promise<UserRole>;
}

export class DatabaseStorage implements IStorage {
  // Contacts
  async getContacts(): Promise<Contact[]> {
    return db.select().from(contacts).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact;
  }

  async getContactByEmail(email: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.email, email));
    return contact;
  }

  async createContact(data: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values(data).returning();
    return contact;
  }

  async updateContact(id: string, data: Partial<InsertContact>): Promise<Contact | undefined> {
    const [contact] = await db
      .update(contacts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    return contact;
  }

  async deleteContact(id: string): Promise<void> {
    await db.delete(contacts).where(eq(contacts.id, id));
  }

  // Prospects
  async getProspects(): Promise<Prospect[]> {
    return db.select().from(prospects).orderBy(desc(prospects.createdAt));
  }

  async getProspect(id: string): Promise<Prospect | undefined> {
    const [prospect] = await db.select().from(prospects).where(eq(prospects.id, id));
    return prospect;
  }

  async getProspectByCompanyName(companyName: string): Promise<Prospect | undefined> {
    const [prospect] = await db
      .select()
      .from(prospects)
      .where(ilike(prospects.companyName, companyName));
    return prospect;
  }

  async createProspect(data: InsertProspect): Promise<Prospect> {
    const [prospect] = await db.insert(prospects).values(data).returning();
    return prospect;
  }

  async updateProspect(id: string, data: Partial<InsertProspect>): Promise<Prospect | undefined> {
    const [prospect] = await db
      .update(prospects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(prospects.id, id))
      .returning();
    return prospect;
  }

  // Deals
  async getDeals(): Promise<Deal[]> {
    return db.select().from(deals).orderBy(desc(deals.createdAt));
  }

  async getDeal(id: string): Promise<Deal | undefined> {
    const [deal] = await db.select().from(deals).where(eq(deals.id, id));
    return deal;
  }

  async createDeal(data: InsertDeal): Promise<Deal> {
    const [deal] = await db.insert(deals).values(data).returning();
    return deal;
  }

  // Activities
  async getActivities(): Promise<Activity[]> {
    return db.select().from(activities).orderBy(desc(activities.createdAt));
  }

  async createActivity(data: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values(data).returning();
    return activity;
  }

  async updateActivity(id: string, data: Partial<InsertActivity>): Promise<Activity | undefined> {
    const [activity] = await db
      .update(activities)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    return activity;
  }

  // Lead Sources
  async getLeadSources(): Promise<LeadSource[]> {
    return db.select().from(leadSources).orderBy(leadSources.name);
  }

  async createLeadSource(data: InsertLeadSource): Promise<LeadSource> {
    const [source] = await db.insert(leadSources).values(data).returning();
    return source;
  }

  async updateLeadSource(id: string, data: Partial<InsertLeadSource>): Promise<LeadSource | undefined> {
    const [source] = await db
      .update(leadSources)
      .set(data)
      .where(eq(leadSources.id, id))
      .returning();
    return source;
  }

  async deleteLeadSource(id: string): Promise<void> {
    await db.delete(leadSources).where(eq(leadSources.id, id));
  }

  // Loss Reasons
  async getLossReasons(): Promise<LossReason[]> {
    return db.select().from(lossReasons).orderBy(lossReasons.name);
  }

  async createLossReason(data: InsertLossReason): Promise<LossReason> {
    const [reason] = await db.insert(lossReasons).values(data).returning();
    return reason;
  }

  async updateLossReason(id: string, data: Partial<InsertLossReason>): Promise<LossReason | undefined> {
    const [reason] = await db
      .update(lossReasons)
      .set(data)
      .where(eq(lossReasons.id, id))
      .returning();
    return reason;
  }

  async deleteLossReason(id: string): Promise<void> {
    await db.delete(lossReasons).where(eq(lossReasons.id, id));
  }

  // Audit Logs
  async createAuditLog(data: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(data).returning();
    return log;
  }

  // User Roles
  async getUserRole(userId: string): Promise<UserRole | undefined> {
    const [role] = await db.select().from(userRoles).where(eq(userRoles.userId, userId));
    return role;
  }

  async createUserRole(data: InsertUserRole): Promise<UserRole> {
    const [role] = await db.insert(userRoles).values(data).returning();
    return role;
  }
}

export const storage = new DatabaseStorage();
