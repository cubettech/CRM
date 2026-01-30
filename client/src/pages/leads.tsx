import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, UserCheck, Clock, Building2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Contact, User } from "@shared/schema";
import { LeadActionDialog } from "@/components/lead-action-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Leads() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const { toast } = useToast();

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });
  
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });
  
  // Mutation to update lead fields
  const updateLeadMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Contact> }) => {
      const res = await apiRequest("PATCH", `/api/contacts/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Lead updated successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to update lead", description: error.message, variant: "destructive" });
    },
  });

  const handleStatusChange = (leadId: string, newStatus: "active" | "nurturing" | "lost") => {
    updateLeadMutation.mutate({ id: leadId, data: { leadStatus: newStatus } });
  };

  const handleOwnerChange = (leadId: string, newOwnerId: string) => {
    updateLeadMutation.mutate({ id: leadId, data: { leadOwnerId: newOwnerId } });
  };

  const getOwnerName = (ownerId: string | null) => {
    if (!ownerId) return "Unassigned";
    const owner = users.find((u) => u.id === ownerId);
    return owner ? `${owner.firstName} ${owner.lastName}` : "Unknown";
  };
  
  // Filter to only show leads
  const leads = contacts.filter((c) => c.isLead);

  const filteredLeads = leads
    .filter((lead) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        lead.firstName.toLowerCase().includes(query) ||
        lead.lastName.toLowerCase().includes(query) ||
        lead.email.toLowerCase().includes(query) ||
        lead.company?.toLowerCase().includes(query)
      );
    })
    .filter((lead) => {
      if (statusFilter === "all") return true;
      return lead.leadStatus === statusFilter;
    });

  const getInitials = (lead: Contact) => {
    return `${lead.firstName[0]}${lead.lastName[0]}`.toUpperCase();
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "active":
        return <Badge className="status-badge-lead">Active</Badge>;
      case "nurturing":
        return <Badge className="status-badge-proposal">Nurturing</Badge>;
      case "lost":
        return <Badge className="status-badge-lost">Lost</Badge>;
      default:
        return <Badge variant="secondary">New</Badge>;
    }
  };

  const handleLeadClick = (lead: Contact) => {
    setSelectedLead({
      id: lead.id,
      type: "lead",
      name: `${lead.firstName} ${lead.lastName}`,
      company: lead.company,
      leadSource: lead.leadSourceId,
    });
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="text-muted-foreground text-sm">
            Track and convert your leads to prospects
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Leads</p>
                <p className="text-2xl font-bold">
                  {leads.filter((l) => l.leadStatus === "active").length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Nurturing</p>
                <p className="text-2xl font-bold">
                  {leads.filter((l) => l.leadStatus === "nurturing").length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Leads</p>
                <p className="text-2xl font-bold">{leads.filter((l) => l.isLead).length}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base">All Leads</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search leads..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                  data-testid="input-search-leads"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32" data-testid="select-lead-status-filter">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="nurturing">Nurturing</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <UserCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No leads found</p>
              <p className="text-sm">
                Mark contacts as leads to see them here
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Interest</TableHead>
                  <TableHead>Lead Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Age in Stage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleLeadClick(lead)}
                    data-testid={`lead-row-${lead.id}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className="text-xs">
                            {getInitials(lead)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {lead.firstName} {lead.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">{lead.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {lead.company ? (
                        <div className="flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                          <span>{lead.company}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {lead.leadInterest || (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Select 
                        value={lead.leadOwnerId || ""} 
                        onValueChange={(value) => handleOwnerChange(lead.id, value)}
                      >
                        <SelectTrigger 
                          className="w-36" 
                          data-testid={`select-lead-owner-${lead.id}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <SelectValue placeholder="Select owner">
                            {getOwnerName(lead.leadOwnerId)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {users.filter(u => u.isActive).map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.firstName} {user.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Select 
                        value={lead.leadStatus || "active"} 
                        onValueChange={(value) => handleStatusChange(lead.id, value as "active" | "nurturing" | "lost")}
                      >
                        <SelectTrigger 
                          className="w-28" 
                          data-testid={`select-lead-status-${lead.id}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <SelectValue>
                            {lead.leadStatus === "active" ? "Active" : 
                             lead.leadStatus === "nurturing" ? "Nurturing" : 
                             lead.leadStatus === "lost" ? "Lost" : "New"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="nurturing">Nurturing</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {lead.stageEnteredAt
                        ? formatDistanceToNow(new Date(lead.stageEnteredAt))
                        : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <LeadActionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={selectedLead}
      />
    </div>
  );
}
