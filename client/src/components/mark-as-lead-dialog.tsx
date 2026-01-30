import { useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { UserCheck } from "lucide-react";
import type { Contact, LeadSource, User } from "@shared/schema";

const markAsLeadFormSchema = z.object({
  leadSourceId: z.string().min(1, "Lead source is required"),
  leadOwnerId: z.string().min(1, "Lead owner is required"),
  leadInterest: z.string().optional(),
  leadServiceLine: z.string().optional(),
});

type MarkAsLeadFormValues = z.infer<typeof markAsLeadFormSchema>;

interface MarkAsLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: Contact | null;
}

export function MarkAsLeadDialog({ open, onOpenChange, contact }: MarkAsLeadDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leadSources = [] } = useQuery<LeadSource[]>({
    queryKey: ["/api/lead-sources"],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const form = useForm<MarkAsLeadFormValues>({
    resolver: zodResolver(markAsLeadFormSchema),
    defaultValues: {
      leadSourceId: "",
      leadOwnerId: "",
      leadInterest: "",
      leadServiceLine: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        leadSourceId: "",
        leadOwnerId: "",
        leadInterest: "",
        leadServiceLine: "",
      });
    }
  }, [open, form]);

  const markAsLeadMutation = useMutation({
    mutationFn: async (data: MarkAsLeadFormValues) => {
      return apiRequest("PATCH", `/api/contacts/${contact?.id}`, {
        isLead: true,
        leadStatus: "active",
        pipelineStage: "lead",
        ...data,
      });
    },
    onSuccess: () => {
      toast({ title: "Contact marked as lead" });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to mark as lead",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: MarkAsLeadFormValues) => {
    markAsLeadMutation.mutate(data);
  };

  if (!contact) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5" />
            Mark as Lead
          </DialogTitle>
          <DialogDescription>
            Convert {contact.firstName} {contact.lastName} to a lead by providing the required details.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="leadSourceId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead Source *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-lead-source">
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {leadSources.filter(s => s.isActive).map((source) => (
                        <SelectItem key={source.id} value={source.id}>
                          {source.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="leadOwnerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead Owner *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-lead-owner">
                        <SelectValue placeholder="Select owner" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users.filter(u => u.isActive).map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.firstName} {user.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="leadInterest"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead Interest</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., CRM Implementation"
                      {...field}
                      data-testid="input-lead-interest"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="leadServiceLine"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Line</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Consulting"
                      {...field}
                      data-testid="input-lead-service-line"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={markAsLeadMutation.isPending}
                data-testid="button-confirm-mark-as-lead"
              >
                {markAsLeadMutation.isPending ? "Saving..." : "Mark as Lead"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}