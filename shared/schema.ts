import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, pgEnum, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const roleEnum = pgEnum("role", ["sales", "presales", "manager", "management", "admin"]);
export const leadStatusEnum = pgEnum("lead_status", ["active", "nurturing", "lost"]);
export const prospectStatusEnum = pgEnum("prospect_status", ["presales", "proposal_sent", "negotiation", "on_hold", "lost", "won"]);
export const activityTypeEnum = pgEnum("activity_type", ["call", "email", "meeting", "note"]);
export const pipelineStageEnum = pgEnum("pipeline_stage", ["lead", "prospect", "proposal_sent", "won", "lost"]);
export const customFieldTypeEnum = pgEnum("custom_field_type", ["text", "number", "date", "dropdown", "boolean"]);
export const customFieldEntityEnum = pgEnum("custom_field_entity", ["contact", "prospect", "deal"]);

export const customFields = pgTable("custom_fields", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  fieldType: customFieldTypeEnum("field_type").notNull(),
  entityType: customFieldEntityEnum("entity_type").notNull(),
  isRequired: boolean("is_required").default(false).notNull(),
  dropdownOptions: text("dropdown_options").array(),
  visibleToRoles: text("visible_to_roles").array(),
  isActive: boolean("is_active").default(true).notNull(),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const customFieldValues = pgTable("custom_field_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customFieldId: varchar("custom_field_id").notNull(),
  entityId: varchar("entity_id").notNull(),
  value: text("value"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const leadSources = pgTable("lead_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lossReasons = pgTable("loss_reasons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const roleDefinitions = pgTable("role_definitions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  description: text("description"),
  color: varchar("color", { length: 50 }).default("gray"),
  isSystem: boolean("is_system").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  role: roleEnum("role").notNull().default("sales"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 200 }),
  jobTitle: varchar("job_title", { length: 100 }),
  tags: text("tags").array(),
  notes: text("notes"),
  isLead: boolean("is_lead").default(false).notNull(),
  leadSourceId: varchar("lead_source_id"),
  leadStatus: leadStatusEnum("lead_status"),
  leadOwnerId: varchar("lead_owner_id"),
  leadInterest: varchar("lead_interest", { length: 200 }),
  leadServiceLine: varchar("lead_service_line", { length: 200 }),
  salesNotes: text("sales_notes"),
  pipelineStage: pipelineStageEnum("pipeline_stage"),
  stageEnteredAt: timestamp("stage_entered_at"),
  lastActivityAt: timestamp("last_activity_at"),
  lossReasonId: varchar("loss_reason_id"),
  lossDate: timestamp("loss_date"),
  lossNote: text("loss_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdById: varchar("created_by_id"),
});

export const prospects = pgTable("prospects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name", { length: 200 }).notNull(),
  status: prospectStatusEnum("status").default("presales").notNull(),
  estimatedValue: decimal("estimated_value", { precision: 15, scale: 2 }),
  currency: varchar("currency", { length: 10 }).default("USD"),
  presalesOwnerId: varchar("presales_owner_id").notNull(),
  salesOwnerId: varchar("sales_owner_id"),
  pipelineStage: pipelineStageEnum("pipeline_stage").default("prospect"),
  stageEnteredAt: timestamp("stage_entered_at").defaultNow(),
  lastActivityAt: timestamp("last_activity_at"),
  notes: text("notes"),
  leadSourceId: varchar("lead_source_id"),
  isLeadSourceLocked: boolean("is_lead_source_locked").default(false),
  lossReasonId: varchar("loss_reason_id"),
  lossDate: timestamp("loss_date"),
  lossNote: text("loss_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdById: varchar("created_by_id"),
});

export const prospectContacts = pgTable("prospect_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  prospectId: varchar("prospect_id").notNull(),
  contactId: varchar("contact_id").notNull(),
  isPrimary: boolean("is_primary").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const deals = pgTable("deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dealName: varchar("deal_name", { length: 300 }).notNull(),
  prospectId: varchar("prospect_id").notNull(),
  finalValue: decimal("final_value", { precision: 15, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("USD"),
  startDate: timestamp("start_date"),
  duration: varchar("duration", { length: 100 }),
  scope: text("scope"),
  ownerId: varchar("owner_id").notNull(),
  pipelineStage: pipelineStageEnum("pipeline_stage").default("won"),
  leadSourceId: varchar("lead_source_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdById: varchar("created_by_id"),
});

export const dealContacts = pgTable("deal_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dealId: varchar("deal_id").notNull(),
  contactId: varchar("contact_id").notNull(),
  isPrimary: boolean("is_primary").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: activityTypeEnum("type").notNull(),
  subject: varchar("subject", { length: 300 }).notNull(),
  description: text("description"),
  contactId: varchar("contact_id"),
  prospectId: varchar("prospect_id"),
  dealId: varchar("deal_id"),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  isNextAction: boolean("is_next_action").default(false),
  ownerId: varchar("owner_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id").notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  field: varchar("field", { length: 100 }),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  userId: varchar("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const attachments = pgTable("attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: varchar("filename", { length: 500 }).notNull(),
  filepath: varchar("filepath", { length: 1000 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }),
  size: integer("size"),
  prospectId: varchar("prospect_id"),
  dealId: varchar("deal_id"),
  uploadedById: varchar("uploaded_by_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCustomFieldSchema = createInsertSchema(customFields).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCustomFieldValueSchema = createInsertSchema(customFieldValues).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLeadSourceSchema = createInsertSchema(leadSources).omit({ id: true, createdAt: true });
export const insertLossReasonSchema = createInsertSchema(lossReasons).omit({ id: true, createdAt: true });
export const insertRoleDefinitionSchema = createInsertSchema(roleDefinitions).omit({ id: true, createdAt: true });
export const insertUserRoleSchema = createInsertSchema(userRoles).omit({ id: true, createdAt: true });
export const insertContactSchema = createInsertSchema(contacts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProspectSchema = createInsertSchema(prospects).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProspectContactSchema = createInsertSchema(prospectContacts).omit({ id: true, createdAt: true });
export const insertDealSchema = createInsertSchema(deals).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDealContactSchema = createInsertSchema(dealContacts).omit({ id: true, createdAt: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertAttachmentSchema = createInsertSchema(attachments).omit({ id: true, createdAt: true });

export type InsertCustomField = z.infer<typeof insertCustomFieldSchema>;
export type CustomField = typeof customFields.$inferSelect;
export type InsertCustomFieldValue = z.infer<typeof insertCustomFieldValueSchema>;
export type CustomFieldValue = typeof customFieldValues.$inferSelect;
export type InsertLeadSource = z.infer<typeof insertLeadSourceSchema>;
export type LeadSource = typeof leadSources.$inferSelect;
export type InsertLossReason = z.infer<typeof insertLossReasonSchema>;
export type LossReason = typeof lossReasons.$inferSelect;
export type InsertRoleDefinition = z.infer<typeof insertRoleDefinitionSchema>;
export type RoleDefinition = typeof roleDefinitions.$inferSelect;
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertProspect = z.infer<typeof insertProspectSchema>;
export type Prospect = typeof prospects.$inferSelect;
export type InsertProspectContact = z.infer<typeof insertProspectContactSchema>;
export type ProspectContact = typeof prospectContacts.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;
export type Deal = typeof deals.$inferSelect;
export type InsertDealContact = z.infer<typeof insertDealContactSchema>;
export type DealContact = typeof dealContacts.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activities.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAttachment = z.infer<typeof insertAttachmentSchema>;
export type Attachment = typeof attachments.$inferSelect;

export const markAsLeadSchema = z.object({
  contactId: z.string(),
  leadSourceId: z.string(),
  leadOwnerId: z.string(),
  leadInterest: z.string().optional(),
  leadServiceLine: z.string().optional(),
});

export const convertToProspectSchema = z.object({
  contactId: z.string(),
  companyName: z.string().min(1, "Company name is required"),
  presalesOwnerId: z.string().optional(),
  estimatedValue: z.string().optional(),
  currency: z.string().optional(),
});

export const markLostSchema = z.object({
  entityType: z.enum(["contact", "prospect"]),
  entityId: z.string(),
  lossReasonId: z.string(),
  lossNote: z.string().min(1, "Loss note is required"),
});

export const markWonSchema = z.object({
  prospectId: z.string(),
  dealName: z.string().min(1, "Deal name is required"),
  finalValue: z.string().min(1, "Final value is required"),
  currency: z.string().optional(),
  startDate: z.string().optional(),
  duration: z.string().optional(),
  scope: z.string().optional(),
  ownerId: z.string().optional(),
});

export type MarkAsLead = z.infer<typeof markAsLeadSchema>;
export type ConvertToProspect = z.infer<typeof convertToProspectSchema>;
export type MarkLost = z.infer<typeof markLostSchema>;
export type MarkWon = z.infer<typeof markWonSchema>;
