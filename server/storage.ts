import { eq, and, desc, sql, like, ilike, gte, lte } from "drizzle-orm";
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
  customFields,
  customFieldValues,
  users,
  roleDefinitions,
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
  type CustomField,
  type InsertCustomField,
  type CustomFieldValue,
  type InsertCustomFieldValue,
  type ProspectContact,
  type DealContact,
  type User,
  type RoleDefinition,
  type InsertRoleDefinition,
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
  getAuditLogs(filters?: { entityType?: string; entityId?: string; action?: string; startDate?: Date; endDate?: Date }): Promise<AuditLog[]>;

  // User Roles
  getUserRole(userId: string): Promise<UserRole | undefined>;
  createUserRole(data: InsertUserRole): Promise<UserRole>;

  // Custom Fields
  getCustomFields(entityType?: string): Promise<CustomField[]>;
  getCustomField(id: string): Promise<CustomField | undefined>;
  createCustomField(data: InsertCustomField): Promise<CustomField>;
  updateCustomField(id: string, data: Partial<InsertCustomField>): Promise<CustomField | undefined>;
  deleteCustomField(id: string): Promise<void>;
  getCustomFieldValues(entityId: string): Promise<CustomFieldValue[]>;
  setCustomFieldValue(data: InsertCustomFieldValue): Promise<CustomFieldValue>;

  // Prospect/Deal Contacts
  getProspectContactsByContactId(contactId: string): Promise<ProspectContact[]>;
  getDealContactsByContactId(contactId: string): Promise<DealContact[]>;

  // Lead Sources (single item)
  getLeadSource(id: string): Promise<LeadSource | undefined>;

  // Users
  getUser(id: string): Promise<User | undefined>;

  // Role Definitions
  getRoleDefinitions(): Promise<RoleDefinition[]>;
  getRoleDefinition(id: string): Promise<RoleDefinition | undefined>;
  createRoleDefinition(data: InsertRoleDefinition): Promise<RoleDefinition>;
  updateRoleDefinition(id: string, data: Partial<InsertRoleDefinition>): Promise<RoleDefinition | undefined>;
  deleteRoleDefinition(id: string): Promise<void>;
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

  async getAuditLogs(filters?: { entityType?: string; entityId?: string; action?: string; startDate?: Date; endDate?: Date }): Promise<AuditLog[]> {
    let query = db.select().from(auditLogs);
    const conditions = [];
    
    if (filters?.entityType) {
      conditions.push(eq(auditLogs.entityType, filters.entityType));
    }
    if (filters?.entityId) {
      conditions.push(eq(auditLogs.entityId, filters.entityId));
    }
    if (filters?.action) {
      conditions.push(eq(auditLogs.action, filters.action));
    }
    if (filters?.startDate) {
      conditions.push(gte(auditLogs.createdAt, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(auditLogs.createdAt, filters.endDate));
    }
    
    if (conditions.length > 0) {
      return db.select().from(auditLogs).where(and(...conditions)).orderBy(desc(auditLogs.createdAt));
    }
    return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt));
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

  // Custom Fields
  async getCustomFields(entityType?: string): Promise<CustomField[]> {
    if (entityType) {
      return db.select().from(customFields)
        .where(eq(customFields.entityType, entityType as any))
        .orderBy(customFields.displayOrder);
    }
    return db.select().from(customFields).orderBy(customFields.displayOrder);
  }

  async getCustomField(id: string): Promise<CustomField | undefined> {
    const [field] = await db.select().from(customFields).where(eq(customFields.id, id));
    return field;
  }

  async createCustomField(data: InsertCustomField): Promise<CustomField> {
    const [field] = await db.insert(customFields).values(data).returning();
    return field;
  }

  async updateCustomField(id: string, data: Partial<InsertCustomField>): Promise<CustomField | undefined> {
    const [field] = await db
      .update(customFields)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(customFields.id, id))
      .returning();
    return field;
  }

  async deleteCustomField(id: string): Promise<void> {
    await db.delete(customFieldValues).where(eq(customFieldValues.customFieldId, id));
    await db.delete(customFields).where(eq(customFields.id, id));
  }

  async getCustomFieldValues(entityId: string): Promise<CustomFieldValue[]> {
    return db.select().from(customFieldValues).where(eq(customFieldValues.entityId, entityId));
  }

  async setCustomFieldValue(data: InsertCustomFieldValue): Promise<CustomFieldValue> {
    const existing = await db.select().from(customFieldValues)
      .where(and(
        eq(customFieldValues.customFieldId, data.customFieldId),
        eq(customFieldValues.entityId, data.entityId)
      ));
    
    if (existing.length > 0) {
      const [updated] = await db
        .update(customFieldValues)
        .set({ value: data.value, updatedAt: new Date() })
        .where(eq(customFieldValues.id, existing[0].id))
        .returning();
      return updated;
    }
    
    const [value] = await db.insert(customFieldValues).values(data).returning();
    return value;
  }

  // Prospect/Deal Contacts
  async getProspectContactsByContactId(contactId: string): Promise<ProspectContact[]> {
    return db.select().from(prospectContacts).where(eq(prospectContacts.contactId, contactId));
  }

  async getDealContactsByContactId(contactId: string): Promise<DealContact[]> {
    return db.select().from(dealContacts).where(eq(dealContacts.contactId, contactId));
  }

  // Lead Source (single item)
  async getLeadSource(id: string): Promise<LeadSource | undefined> {
    const [source] = await db.select().from(leadSources).where(eq(leadSources.id, id));
    return source;
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  // Role Definitions
  async getRoleDefinitions(): Promise<RoleDefinition[]> {
    return db.select().from(roleDefinitions).orderBy(roleDefinitions.displayName);
  }

  async getRoleDefinition(id: string): Promise<RoleDefinition | undefined> {
    const [role] = await db.select().from(roleDefinitions).where(eq(roleDefinitions.id, id));
    return role;
  }

  async createRoleDefinition(data: InsertRoleDefinition): Promise<RoleDefinition> {
    const [role] = await db.insert(roleDefinitions).values(data).returning();
    return role;
  }

  async updateRoleDefinition(id: string, data: Partial<InsertRoleDefinition>): Promise<RoleDefinition | undefined> {
    const [role] = await db.update(roleDefinitions).set(data).where(eq(roleDefinitions.id, id)).returning();
    return role;
  }

  async deleteRoleDefinition(id: string): Promise<void> {
    await db.delete(roleDefinitions).where(eq(roleDefinitions.id, id));
  }
}

export const storage = new DatabaseStorage();
