import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  Clock,
  User,
  DollarSign,
  FileText,
  CheckCircle,
  Plus,
} from "lucide-react";
import { format } from "date-fns";
import { ActivityDialog } from "./activity-dialog";
import type { Contact, Activity, Prospect, Deal, LeadSource, User as UserType } from "@shared/schema";

interface ContactProfileSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contactId: string | null;
}

interface ContactProfileData {
  contact: Contact;
  activities: Activity[];
  prospects: Prospect[];
  deals: Deal[];
  leadSource: LeadSource | null;
  leadOwner: UserType | null;
}

const activityIcons = {
  call: Phone,
  email: Mail,
  meeting: Calendar,
  note: FileText,
};

export function ContactProfileSheet({
  open,
  onOpenChange,
  contactId,
}: ContactProfileSheetProps) {
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  
  const { data, isLoading } = useQuery<ContactProfileData>({
    queryKey: ["/api/contacts", contactId, "profile"],
    queryFn: async () => {
      const res = await fetch(`/api/contacts/${contactId}/profile`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
    enabled: !!contactId && open,
  });

  const getInitials = (contact: Contact) => {
    return `${contact.firstName[0]}${contact.lastName[0]}`.toUpperCase();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        {isLoading ? (
          <div className="space-y-4 pt-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : data ? (
          <>
            <SheetHeader className="pb-4">
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg font-semibold">
                    {getInitials(data.contact)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <SheetTitle className="text-xl">
                    {data.contact.firstName} {data.contact.lastName}
                  </SheetTitle>
                  {data.contact.jobTitle && (
                    <p className="text-muted-foreground text-sm mt-1">
                      {data.contact.jobTitle}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    {data.contact.isLead && (
                      <Badge className="status-badge-lead">Lead</Badge>
                    )}
                    {data.contact.pipelineStage && (
                      <Badge variant="outline" className="capitalize">
                        {data.contact.pipelineStage.replace("_", " ")}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </SheetHeader>

            <Separator className="my-4" />

            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a href={`mailto:${data.contact.email}`} className="text-primary hover:underline">
                      {data.contact.email}
                    </a>
                  </div>
                  {data.contact.phone && (
                    <div className="flex items-center gap-3 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{data.contact.phone}</span>
                    </div>
                  )}
                  {data.contact.company && (
                    <div className="flex items-center gap-3 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span>{data.contact.company}</span>
                    </div>
                  )}
                  {data.contact.jobTitle && (
                    <div className="flex items-center gap-3 text-sm">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <span>{data.contact.jobTitle}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {data.contact.isLead && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Lead Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data.leadSource && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Source</span>
                        <span>{data.leadSource.name}</span>
                      </div>
                    )}
                    {data.leadOwner && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Owner</span>
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          <span>{data.leadOwner.firstName} {data.leadOwner.lastName}</span>
                        </div>
                      </div>
                    )}
                    {data.contact.leadStatus && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Status</span>
                        <Badge variant="outline" className="capitalize">
                          {data.contact.leadStatus}
                        </Badge>
                      </div>
                    )}
                    {data.contact.leadInterest && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Interest</span>
                        <span>{data.contact.leadInterest}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {data.prospects.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                      Prospects ({data.prospects.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data.prospects.map((prospect) => (
                      <div
                        key={prospect.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-sm">{prospect.companyName}</p>
                          <Badge variant="outline" className="mt-1 text-xs capitalize">
                            {prospect.status}
                          </Badge>
                        </div>
                        {prospect.estimatedValue && (
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <DollarSign className="h-3 w-3" />
                            {Number(prospect.estimatedValue).toLocaleString()}
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {data.deals.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                      Deals ({data.deals.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data.deals.map((deal) => (
                      <div
                        key={deal.id}
                        className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-sm">{deal.dealName}</p>
                          <Badge className="mt-1 status-badge-won text-xs">Won</Badge>
                        </div>
                        <div className="flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                          <DollarSign className="h-3 w-3" />
                          {Number(deal.finalValue).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
                  <CardTitle className="text-sm font-medium">
                    Activities ({data.activities.length})
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActivityDialogOpen(true)}
                    data-testid="button-add-activity-profile"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </CardHeader>
                <CardContent>
                  {data.activities.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No activities recorded
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.activities.slice(0, 10).map((activity) => {
                        const Icon = activityIcons[activity.type];
                        return (
                          <div
                            key={activity.id}
                            className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg"
                          >
                            <div className="mt-0.5">
                              <Icon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-sm truncate">
                                  {activity.subject}
                                </p>
                                {activity.completedAt && (
                                  <CheckCircle className="h-3 w-3 text-emerald-500 shrink-0" />
                                )}
                              </div>
                              {activity.description && (
                                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                  {activity.description}
                                </p>
                              )}
                              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {format(new Date(activity.createdAt), "MMM d, yyyy")}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {data.activities.length > 10 && (
                        <p className="text-xs text-muted-foreground text-center pt-2">
                          +{data.activities.length - 10} more activities
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {data.contact.notes && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Notes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {data.contact.notes}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-48">
            <p className="text-muted-foreground">Contact not found</p>
          </div>
        )}
      </SheetContent>
      
      <ActivityDialog
        open={activityDialogOpen}
        onOpenChange={setActivityDialogOpen}
        preselectedContactId={contactId}
      />
    </Sheet>
  );
}
