import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replit_integrations/auth";
import { requireRole } from "./middleware/rbac";
import {
  insertContactSchema,
  insertProspectSchema,
  insertActivitySchema,
  insertLeadSourceSchema,
  insertLossReasonSchema,
  insertRoleDefinitionSchema,
  markAsLeadSchema,
  convertToProspectSchema,
  markLostSchema,
  markWonSchema,
} from "@shared/schema";
import { z } from "zod";
import { db } from "./db";
import { users } from "@shared/models/auth";
import { eq } from "drizzle-orm";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication first
  await setupAuth(app);
  
  // Get current authenticated user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Contacts API
  app.get("/api/contacts", isAuthenticated, async (req, res) => {
    try {
      const contacts = await storage.getContacts();
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  // Get contact profile with related data
  app.get("/api/contacts/:id/profile", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const contact = await storage.getContact(id);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }

      // Get activities for this contact
      const allActivities = await storage.getActivities();
      const activities = allActivities.filter(a => a.contactId === id);

      // Get prospects linked to this contact
      const prospectContacts = await storage.getProspectContactsByContactId(id);
      const prospects = await Promise.all(
        prospectContacts.map(pc => storage.getProspect(pc.prospectId))
      );
      const validProspects = prospects.filter(Boolean);

      // Get deals linked to this contact
      const dealContacts = await storage.getDealContactsByContactId(id);
      const deals = await Promise.all(
        dealContacts.map(dc => storage.getDeal(dc.dealId))
      );
      const validDeals = deals.filter(Boolean);

      // Get lead source if exists
      let leadSource = null;
      if (contact.leadSourceId) {
        leadSource = await storage.getLeadSource(contact.leadSourceId);
      }

      // Get lead owner if exists
      let leadOwner = null;
      if (contact.leadOwnerId) {
        leadOwner = await storage.getUser(contact.leadOwnerId);
      }

      res.json({
        contact,
        activities,
        prospects: validProspects,
        deals: validDeals,
        leadSource,
        leadOwner,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch contact profile" });
    }
  });

  app.post("/api/contacts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      
      // Validate mandatory lead fields when marking as lead
      if (req.body.isLead) {
        if (!req.body.leadSourceId) {
          return res.status(400).json({ message: "Lead Source is required when marking as lead" });
        }
        if (!req.body.leadOwnerId) {
          return res.status(400).json({ message: "Lead Owner is required when marking as lead" });
        }
      }
      
      const data = insertContactSchema.parse({
        ...req.body,
        createdById: userId,
        pipelineStage: req.body.isLead ? "lead" : null,
        stageEnteredAt: req.body.isLead ? new Date() : null,
        leadStatus: req.body.isLead ? (req.body.leadStatus || "active") : null,
        leadOwnerId: req.body.isLead ? req.body.leadOwnerId : null,
      });
      
      // Check for duplicate email
      const existing = await storage.getContactByEmail(data.email);
      if (existing) {
        return res.status(400).json({ message: "A contact with this email already exists" });
      }

      const contact = await storage.createContact(data);
      
      // Audit log
      await storage.createAuditLog({
        entityType: "contact",
        entityId: contact.id,
        action: "created",
        userId,
      });

      res.status(201).json(contact);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create contact" });
    }
  });

  app.patch("/api/contacts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const { id } = req.params;
      
      const existing = await storage.getContact(id);
      if (!existing) {
        return res.status(404).json({ message: "Contact not found" });
      }

      const updateData = { ...req.body };
      
      // Validate mandatory lead fields when marking as lead
      if (req.body.isLead && !existing.isLead) {
        // Being converted to a lead for the first time - require mandatory fields
        if (!req.body.leadSourceId && !existing.leadSourceId) {
          return res.status(400).json({ message: "Lead Source is required when marking as lead" });
        }
        if (!req.body.leadOwnerId) {
          return res.status(400).json({ message: "Lead Owner is required when marking as lead" });
        }
        updateData.pipelineStage = "lead";
        updateData.stageEnteredAt = new Date();
        updateData.leadStatus = req.body.leadStatus || "active";
      } else if (req.body.isLead) {
        // Already a lead, ensure status and owner are set if missing
        if (!existing.leadStatus && !req.body.leadStatus) {
          updateData.leadStatus = "active";
        }
        if (!existing.leadOwnerId && !req.body.leadOwnerId) {
          updateData.leadOwnerId = userId;
        }
      }

      const contact = await storage.updateContact(id, updateData);
      
      await storage.createAuditLog({
        entityType: "contact",
        entityId: id,
        action: "updated",
        userId,
      });

      res.json(contact);
    } catch (error) {
      console.error("Failed to update contact:", error);
      res.status(500).json({ message: "Failed to update contact" });
    }
  });

  app.delete("/api/contacts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const { id } = req.params;
      
      await storage.deleteContact(id);
      
      await storage.createAuditLog({
        entityType: "contact",
        entityId: id,
        action: "deleted",
        userId,
      });

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Prospects API
  app.get("/api/prospects", isAuthenticated, async (req, res) => {
    try {
      const prospects = await storage.getProspects();
      res.json(prospects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch prospects" });
    }
  });

  // Deals API
  app.get("/api/deals", isAuthenticated, async (req, res) => {
    try {
      const deals = await storage.getDeals();
      res.json(deals);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch deals" });
    }
  });

  // Activities API
  app.get("/api/activities", isAuthenticated, async (req, res) => {
    try {
      const activities = await storage.getActivities();
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  app.post("/api/activities", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const data = insertActivitySchema.parse({
        ...req.body,
        ownerId: userId,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
      });
      
      const activity = await storage.createActivity(data);
      res.status(201).json(activity);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create activity" });
    }
  });

  app.patch("/api/activities/:id/complete", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const activity = await storage.updateActivity(id, {
        completedAt: new Date(),
      });
      res.json(activity);
    } catch (error) {
      res.status(500).json({ message: "Failed to update activity" });
    }
  });

  // Lead Sources API
  app.get("/api/lead-sources", isAuthenticated, async (req, res) => {
    try {
      const sources = await storage.getLeadSources();
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch lead sources" });
    }
  });

  app.post("/api/lead-sources", isAuthenticated, async (req, res) => {
    try {
      const data = insertLeadSourceSchema.parse(req.body);
      const source = await storage.createLeadSource(data);
      res.status(201).json(source);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create lead source" });
    }
  });

  app.patch("/api/lead-sources/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const source = await storage.updateLeadSource(id, req.body);
      res.json(source);
    } catch (error) {
      res.status(500).json({ message: "Failed to update lead source" });
    }
  });

  app.delete("/api/lead-sources/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteLeadSource(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete lead source" });
    }
  });

  // Loss Reasons API
  app.get("/api/loss-reasons", isAuthenticated, async (req, res) => {
    try {
      const reasons = await storage.getLossReasons();
      res.json(reasons);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch loss reasons" });
    }
  });

  app.post("/api/loss-reasons", isAuthenticated, async (req, res) => {
    try {
      const data = insertLossReasonSchema.parse(req.body);
      const reason = await storage.createLossReason(data);
      res.status(201).json(reason);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create loss reason" });
    }
  });

  app.patch("/api/loss-reasons/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const reason = await storage.updateLossReason(id, req.body);
      res.json(reason);
    } catch (error) {
      res.status(500).json({ message: "Failed to update loss reason" });
    }
  });

  app.delete("/api/loss-reasons/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteLossReason(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete loss reason" });
    }
  });

  // Role Definitions API (Admin only)
  app.get("/api/role-definitions", isAuthenticated, async (req, res) => {
    try {
      const roles = await storage.getRoleDefinitions();
      res.json(roles);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch role definitions" });
    }
  });

  app.post("/api/role-definitions", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const data = insertRoleDefinitionSchema.parse(req.body);
      const role = await storage.createRoleDefinition(data);
      res.status(201).json(role);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create role definition" });
    }
  });

  app.patch("/api/role-definitions/:id", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { id } = req.params;
      const existingRole = await storage.getRoleDefinition(id);
      if (existingRole?.isSystem) {
        return res.status(400).json({ message: "Cannot modify system roles" });
      }
      const role = await storage.updateRoleDefinition(id, req.body);
      res.json(role);
    } catch (error) {
      res.status(500).json({ message: "Failed to update role definition" });
    }
  });

  app.delete("/api/role-definitions/:id", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { id } = req.params;
      const existingRole = await storage.getRoleDefinition(id);
      if (existingRole?.isSystem) {
        return res.status(400).json({ message: "Cannot delete system roles" });
      }
      await storage.deleteRoleDefinition(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete role definition" });
    }
  });

  // Lifecycle Transitions API
  app.post("/api/lifecycle/convert-to-prospect", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const data = convertToProspectSchema.parse(req.body);
      
      const contact = await storage.getContact(data.contactId);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }

      if (!contact.isLead) {
        return res.status(400).json({ message: "Contact must be a lead first" });
      }

      // Check for duplicate company name
      const existingProspect = await storage.getProspectByCompanyName(data.companyName);
      if (existingProspect) {
        return res.status(400).json({ message: "A prospect with this company name already exists" });
      }

      // Create the prospect
      const prospect = await storage.createProspect({
        companyName: data.companyName,
        presalesOwnerId: data.presalesOwnerId || userId,
        estimatedValue: data.estimatedValue || null,
        currency: data.currency || "USD",
        leadSourceId: contact.leadSourceId,
        isLeadSourceLocked: true,
        pipelineStage: "prospect",
        stageEnteredAt: new Date(),
        createdById: userId,
      });

      // Update the contact
      await storage.updateContact(data.contactId, {
        isLead: false,
        leadStatus: null,
        pipelineStage: "prospect",
        stageEnteredAt: new Date(),
      });

      // Audit log
      await storage.createAuditLog({
        entityType: "contact",
        entityId: data.contactId,
        action: "converted_to_prospect",
        newValue: prospect.id,
        userId,
      });

      res.json({ prospect, message: "Lead converted to prospect successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to convert lead to prospect" });
    }
  });

  app.post("/api/lifecycle/mark-proposal-sent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const { prospectId } = req.body;
      
      const prospect = await storage.getProspect(prospectId);
      if (!prospect) {
        return res.status(404).json({ message: "Prospect not found" });
      }

      const updated = await storage.updateProspect(prospectId, {
        status: "proposal_sent",
        pipelineStage: "proposal_sent",
        stageEnteredAt: new Date(),
        lastActivityAt: new Date(),
      });

      await storage.createAuditLog({
        entityType: "prospect",
        entityId: prospectId,
        action: "status_changed",
        field: "status",
        oldValue: prospect.status,
        newValue: "proposal_sent",
        userId,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update prospect" });
    }
  });

  app.post("/api/lifecycle/mark-won", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const data = markWonSchema.parse(req.body);
      
      const prospect = await storage.getProspect(data.prospectId);
      if (!prospect) {
        return res.status(404).json({ message: "Prospect not found" });
      }

      // Create the deal
      const deal = await storage.createDeal({
        dealName: data.dealName,
        prospectId: data.prospectId,
        finalValue: data.finalValue,
        currency: data.currency || prospect.currency || "USD",
        startDate: data.startDate ? new Date(data.startDate) : null,
        duration: data.duration || null,
        scope: data.scope || null,
        ownerId: data.ownerId || userId,
        leadSourceId: prospect.leadSourceId,
        pipelineStage: "won",
        createdById: userId,
      });

      // Update the prospect
      await storage.updateProspect(data.prospectId, {
        status: "won",
        pipelineStage: "won",
        stageEnteredAt: new Date(),
        lastActivityAt: new Date(),
      });

      // Audit log
      await storage.createAuditLog({
        entityType: "prospect",
        entityId: data.prospectId,
        action: "marked_won",
        newValue: deal.id,
        userId,
      });

      res.json({ deal, message: "Prospect marked as won and deal created" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to mark prospect as won" });
    }
  });

  app.post("/api/lifecycle/mark-lost", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      const data = markLostSchema.parse(req.body);
      
      if (data.entityType === "contact") {
        const contact = await storage.getContact(data.entityId);
        if (!contact) {
          return res.status(404).json({ message: "Contact not found" });
        }

        await storage.updateContact(data.entityId, {
          leadStatus: "lost",
          pipelineStage: "lost",
          lossReasonId: data.lossReasonId,
          lossDate: new Date(),
          lossNote: data.lossNote,
          stageEnteredAt: new Date(),
        });

        await storage.createAuditLog({
          entityType: "contact",
          entityId: data.entityId,
          action: "marked_lost",
          field: "leadStatus",
          oldValue: contact.leadStatus,
          newValue: "lost",
          userId,
        });
      } else {
        const prospect = await storage.getProspect(data.entityId);
        if (!prospect) {
          return res.status(404).json({ message: "Prospect not found" });
        }

        await storage.updateProspect(data.entityId, {
          status: "lost",
          pipelineStage: "lost",
          lossReasonId: data.lossReasonId,
          lossDate: new Date(),
          lossNote: data.lossNote,
          stageEnteredAt: new Date(),
        });

        await storage.createAuditLog({
          entityType: "prospect",
          entityId: data.entityId,
          action: "marked_lost",
          field: "status",
          oldValue: prospect.status,
          newValue: "lost",
          userId,
        });
      }

      res.json({ message: "Marked as lost successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to mark as lost" });
    }
  });

  // Pipeline API
  app.get("/api/pipeline", isAuthenticated, async (req, res) => {
    try {
      const contacts = await storage.getContacts();
      const prospects = await storage.getProspects();
      const deals = await storage.getDeals();
      const leadSourcesList = await storage.getLeadSources();

      const leadSourceMap = new Map(leadSourcesList.map(s => [s.id, s.name]));

      // Filter leads
      const leads = contacts
        .filter(c => c.isLead && c.leadStatus !== "lost" && c.pipelineStage === "lead")
        .map(c => ({
          id: c.id,
          type: "lead" as const,
          name: `${c.firstName} ${c.lastName}`,
          company: c.company,
          owner: c.leadOwnerId,
          stageEnteredAt: c.stageEnteredAt?.toISOString(),
          lastActivityAt: c.lastActivityAt?.toISOString(),
          leadSource: c.leadSourceId ? leadSourceMap.get(c.leadSourceId) : undefined,
        }));

      // Filter prospects (not won/lost and not proposal_sent)
      const activeProspects = prospects
        .filter(p => p.status === "presales" || p.status === "negotiation" || p.status === "on_hold")
        .map(p => ({
          id: p.id,
          type: "prospect" as const,
          name: p.companyName,
          value: p.estimatedValue 
            ? `$${parseFloat(p.estimatedValue).toLocaleString()}`
            : undefined,
          owner: p.presalesOwnerId,
          stageEnteredAt: p.stageEnteredAt?.toISOString(),
          lastActivityAt: p.lastActivityAt?.toISOString(),
          status: p.status,
          leadSource: p.leadSourceId ? leadSourceMap.get(p.leadSourceId) : undefined,
        }));

      // Filter proposal sent
      const proposalSent = prospects
        .filter(p => p.status === "proposal_sent")
        .map(p => ({
          id: p.id,
          type: "prospect" as const,
          name: p.companyName,
          value: p.estimatedValue 
            ? `$${parseFloat(p.estimatedValue).toLocaleString()}`
            : undefined,
          owner: p.presalesOwnerId,
          stageEnteredAt: p.stageEnteredAt?.toISOString(),
          lastActivityAt: p.lastActivityAt?.toISOString(),
          status: p.status,
          leadSource: p.leadSourceId ? leadSourceMap.get(p.leadSourceId) : undefined,
        }));

      // Won deals
      const won = deals.map(d => ({
        id: d.id,
        type: "deal" as const,
        name: d.dealName,
        value: `$${parseFloat(d.finalValue).toLocaleString()}`,
        owner: d.ownerId,
        stageEnteredAt: d.createdAt.toISOString(),
        leadSource: d.leadSourceId ? leadSourceMap.get(d.leadSourceId) : undefined,
      }));

      // Lost items
      const lostContacts = contacts
        .filter(c => c.pipelineStage === "lost")
        .map(c => ({
          id: c.id,
          type: "lead" as const,
          name: `${c.firstName} ${c.lastName}`,
          company: c.company,
          stageEnteredAt: c.stageEnteredAt?.toISOString(),
        }));

      const lostProspects = prospects
        .filter(p => p.status === "lost")
        .map(p => ({
          id: p.id,
          type: "prospect" as const,
          name: p.companyName,
          value: p.estimatedValue 
            ? `$${parseFloat(p.estimatedValue).toLocaleString()}`
            : undefined,
          stageEnteredAt: p.stageEnteredAt?.toISOString(),
        }));

      const lost = [...lostContacts, ...lostProspects];

      // Calculate stats
      const totalValue = [...activeProspects, ...proposalSent].reduce((sum, p) => {
        const val = p.value?.replace(/[$,]/g, "");
        return sum + (parseFloat(val || "0") || 0);
      }, 0);

      const wonValue = deals.reduce((sum, d) => sum + (parseFloat(d.finalValue) || 0), 0);
      const forecastValue = proposalSent.reduce((sum, p) => {
        const val = p.value?.replace(/[$,]/g, "");
        return sum + (parseFloat(val || "0") || 0);
      }, 0);

      res.json({
        stats: {
          leads: leads.length,
          prospects: activeProspects.length,
          proposalSent: proposalSent.length,
          won: won.length,
          lost: lost.length,
          totalValue: `$${(totalValue + wonValue).toLocaleString()}`,
          forecastValue: `$${forecastValue.toLocaleString()}`,
        },
        leads,
        prospects: activeProspects,
        proposalSent,
        won,
        lost,
      });
    } catch (error) {
      console.error("Pipeline error:", error);
      res.status(500).json({ message: "Failed to fetch pipeline data" });
    }
  });

  // Team users endpoint (for reports filter - not admin-only)
  app.get("/api/team/users", isAuthenticated, async (req, res) => {
    try {
      const allUsers = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      }).from(users);
      res.json(allUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team users" });
    }
  });

  // Reports API
  app.get("/api/reports", isAuthenticated, async (req, res) => {
    try {
      const { owner, leadSource, status } = req.query;
      
      let contacts = await storage.getContacts();
      let prospects = await storage.getProspects();
      let deals = await storage.getDeals();
      const leadSourcesList = await storage.getLeadSources();

      // Apply filters
      if (owner && owner !== "all") {
        contacts = contacts.filter(c => c.leadOwner === owner);
        prospects = prospects.filter(p => p.presalesOwner === owner);
        deals = deals.filter(d => d.ownerId === owner);
      }
      
      if (leadSource && leadSource !== "all") {
        const sourceId = leadSource as string;
        contacts = contacts.filter(c => c.leadSourceId === sourceId);
        prospects = prospects.filter(p => p.leadSourceId === sourceId);
        deals = deals.filter(d => d.leadSourceId === sourceId);
      }
      
      if (status && status !== "all") {
        switch (status) {
          case "lead":
            contacts = contacts.filter(c => c.isLead);
            prospects = [];
            deals = [];
            break;
          case "prospect":
            prospects = prospects.filter(p => p.status === "new" || p.status === "qualifying");
            break;
          case "proposal_sent":
            prospects = prospects.filter(p => p.status === "proposal_sent");
            break;
          case "won":
            prospects = prospects.filter(p => p.status === "won");
            break;
          case "lost":
            prospects = prospects.filter(p => p.status === "lost");
            deals = [];
            break;
        }
      }

      const leadSourceMap = new Map(leadSourcesList.map(s => [s.id, s.name]));

      // Leads by source
      const leadsBySourceMap = new Map<string, number>();
      contacts
        .filter(c => c.isLead)
        .forEach(c => {
          const sourceName = c.leadSourceId ? leadSourceMap.get(c.leadSourceId) || "Unknown" : "Unknown";
          leadsBySourceMap.set(sourceName, (leadsBySourceMap.get(sourceName) || 0) + 1);
        });

      const leadsBySource = Array.from(leadsBySourceMap.entries()).map(([name, count]) => ({
        name,
        count,
      }));

      // Funnel conversion
      const totalLeads = contacts.filter(c => c.isLead).length;
      const totalProspects = prospects.length;
      const proposalCount = prospects.filter(p => p.status === "proposal_sent" || p.status === "won").length;
      const wonCount = deals.length;

      const funnelConversion = [
        { stage: "Leads", count: totalLeads, value: 0 },
        { stage: "Prospects", count: totalProspects, value: 0 },
        { stage: "Proposal", count: proposalCount, value: 0 },
        { stage: "Won", count: wonCount, value: 0 },
      ];

      // Monthly trend - calculate from actual data
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const now = new Date();
      const monthlyData: Map<string, { leads: number; prospects: number; won: number }> = new Map();
      
      // Initialize last 6 months
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        monthlyData.set(key, { leads: 0, prospects: 0, won: 0 });
      }
      
      // Count leads by month (using createdAt)
      contacts.filter(c => c.isLead && c.createdAt).forEach(contact => {
        const date = new Date(contact.createdAt);
        const key = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        const data = monthlyData.get(key);
        if (data) {
          data.leads++;
        }
      });
      
      // Count prospects by month (using createdAt)
      prospects.forEach(prospect => {
        const date = new Date(prospect.createdAt);
        const key = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        const data = monthlyData.get(key);
        if (data) {
          data.prospects++;
        }
      });
      
      // Count won deals by month (using createdAt as close date)
      deals.forEach(deal => {
        const date = new Date(deal.createdAt);
        const key = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        const data = monthlyData.get(key);
        if (data) {
          data.won++;
        }
      });
      
      const monthlyTrend = Array.from(monthlyData.entries()).map(([month, data]) => ({
        month: month.split(" ")[0], // Just show month name
        leads: data.leads,
        prospects: data.prospects,
        won: data.won,
      }));

      // Summary
      const totalRevenue = deals.reduce((sum, d) => sum + (parseFloat(d.finalValue) || 0), 0);
      const conversionRate = totalLeads > 0 ? (wonCount / totalLeads) * 100 : 0;
      const avgDealSize = wonCount > 0 ? totalRevenue / wonCount : 0;
      
      // Pipeline Value Breakdown
      const forecastValue = prospects
        .filter(p => p.status === "proposal_sent")
        .reduce((sum, p) => sum + (parseFloat(p.estimatedValue) || 0), 0);
      
      const revenueValue = deals.reduce((sum, d) => sum + (parseFloat(d.finalValue) || 0), 0);
      
      const prospectValue = prospects
        .filter(p => p.status === "new" || p.status === "qualifying")
        .reduce((sum, p) => sum + (parseFloat(p.estimatedValue) || 0), 0);
      
      const pipelineByStage = [
        { stage: "Prospect", value: prospectValue, count: prospects.filter(p => p.status === "new" || p.status === "qualifying").length },
        { stage: "Proposal Sent", value: forecastValue, count: prospects.filter(p => p.status === "proposal_sent").length },
        { stage: "Won", value: revenueValue, count: deals.length },
      ];
      
      // Average time per stage (using audit logs)
      const auditLogs = await storage.getAuditLogs();
      const stageTransitions: Map<string, number[]> = new Map();
      
      // Group transitions by contact/prospect to calculate time between stages
      const entityTimelines = new Map<string, { action: string; timestamp: Date }[]>();
      
      auditLogs
        .filter(log => ["converted", "proposal_sent", "won", "lost"].includes(log.action))
        .forEach(log => {
          const key = `${log.entityType}-${log.entityId}`;
          if (!entityTimelines.has(key)) {
            entityTimelines.set(key, []);
          }
          entityTimelines.get(key)!.push({
            action: log.action,
            timestamp: new Date(log.createdAt),
          });
        });
      
      // Calculate average days between stages
      const leadToProspectDays: number[] = [];
      const prospectToProposalDays: number[] = [];
      const proposalToCloseDays: number[] = [];
      
      entityTimelines.forEach((timeline) => {
        timeline.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        
        for (let i = 1; i < timeline.length; i++) {
          const prev = timeline[i - 1];
          const curr = timeline[i];
          const daysDiff = Math.abs(curr.timestamp.getTime() - prev.timestamp.getTime()) / (1000 * 60 * 60 * 24);
          
          if (prev.action === "converted" && curr.action === "proposal_sent") {
            prospectToProposalDays.push(daysDiff);
          } else if (curr.action === "won" || curr.action === "lost") {
            proposalToCloseDays.push(daysDiff);
          }
        }
      });
      
      const avgTimePerStage = [
        { stage: "Lead → Prospect", avgDays: leadToProspectDays.length > 0 ? Math.round(leadToProspectDays.reduce((a, b) => a + b, 0) / leadToProspectDays.length) : 0 },
        { stage: "Prospect → Proposal", avgDays: prospectToProposalDays.length > 0 ? Math.round(prospectToProposalDays.reduce((a, b) => a + b, 0) / prospectToProposalDays.length) : 0 },
        { stage: "Proposal → Close", avgDays: proposalToCloseDays.length > 0 ? Math.round(proposalToCloseDays.reduce((a, b) => a + b, 0) / proposalToCloseDays.length) : 0 },
      ];

      res.json({
        leadsBySource,
        funnelConversion,
        monthlyTrend,
        pipelineByStage,
        avgTimePerStage,
        summary: {
          totalLeads,
          totalProspects,
          totalDeals: wonCount,
          totalRevenue,
          conversionRate,
          avgDealSize,
          forecastValue,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  // Users API - Get active users for lead assignment (accessible to all authenticated users)
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      const activeUsers = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        isActive: users.isActive,
      }).from(users).where(eq(users.isActive, true));
      res.json(activeUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Admin API - User Management
  app.get("/api/admin/users", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const allUsers = await db.select().from(users);
      res.json(allUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { email, password, firstName, lastName, role, isActive } = req.body;
      
      if (!email || !firstName || !lastName || !password) {
        return res.status(400).json({ message: "Email, password, first name, and last name are required" });
      }
      
      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      
      // Check if user already exists
      const [existing] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
      if (existing) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      const bcrypt = await import("bcryptjs");
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const [newUser] = await db.insert(users).values({
        email: email.toLowerCase(),
        password: hashedPassword,
        firstName,
        lastName,
        role: role || "sales_rep",
        isActive: isActive ?? true,
      }).returning();
      
      const { password: _, ...userWithoutPassword } = newUser;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/admin/users/:id", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { id } = req.params;
      const { firstName, lastName, role, isActive, password, email } = req.body;
      
      if (email !== undefined) {
        return res.status(400).json({ message: "Email cannot be changed" });
      }
      
      const updateData: any = {
        firstName,
        lastName,
        role,
        isActive,
        updatedAt: new Date(),
      };
      
      if (password && password.length > 0) {
        if (password.length < 6) {
          return res.status(400).json({ message: "Password must be at least 6 characters" });
        }
        const bcrypt = await import("bcryptjs");
        updateData.password = await bcrypt.hash(password, 10);
      }
      
      const [updated] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, id))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password: _, ...userWithoutPassword } = updated;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Get current user with role
  app.get("/api/me", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as any)?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (!user.isActive) {
        return res.status(403).json({ message: "Account is disabled" });
      }
      
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Custom Fields API
  app.get("/api/custom-fields", isAuthenticated, async (req, res) => {
    try {
      const entityType = req.query.entityType as string | undefined;
      const fields = await storage.getCustomFields(entityType);
      res.json(fields);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch custom fields" });
    }
  });

  app.post("/api/custom-fields", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const field = await storage.createCustomField(req.body);
      res.status(201).json(field);
    } catch (error) {
      res.status(500).json({ message: "Failed to create custom field" });
    }
  });

  app.patch("/api/custom-fields/:id", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { id } = req.params;
      const field = await storage.updateCustomField(id, req.body);
      if (!field) {
        return res.status(404).json({ message: "Custom field not found" });
      }
      res.json(field);
    } catch (error) {
      res.status(500).json({ message: "Failed to update custom field" });
    }
  });

  app.delete("/api/custom-fields/:id", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCustomField(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete custom field" });
    }
  });

  // Audit Logs API
  app.get("/api/audit-logs", isAuthenticated, async (req, res) => {
    try {
      const { entityType, entityId, action, startDate, endDate } = req.query;
      const filters: any = {};
      
      if (entityType && entityType !== "all") filters.entityType = entityType as string;
      if (entityId) filters.entityId = entityId as string;
      if (action && action !== "all") filters.action = action as string;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      
      const logs = await storage.getAuditLogs(Object.keys(filters).length > 0 ? filters : undefined);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  return httpServer;
}
