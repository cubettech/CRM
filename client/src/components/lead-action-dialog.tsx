import { useState, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Building2, XCircle, Clock, User } from "lucide-react";
import type { LossReason } from "@shared/schema";

const convertToProspectSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  estimatedValue: z.string().optional(),
  currency: z.string().default("USD"),
});

const markLostSchema = z.object({
  lossReasonId: z.string().min(1, "Loss reason is required"),
  lossNote: z.string().min(1, "Loss note is required"),
});

interface LeadActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: any;
  initialTab?: string;
}

export function LeadActionDialog({ open, onOpenChange, item, initialTab }: LeadActionDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(initialTab || "convert");

  // Update active tab when initialTab changes (e.g., from drag-and-drop)
  useEffect(() => {
    if (open && initialTab) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const { data: lossReasons = [] } = useQuery<LossReason[]>({
    queryKey: ["/api/loss-reasons"],
  });

  const convertForm = useForm({
    resolver: zodResolver(convertToProspectSchema),
    defaultValues: {
      companyName: item?.company || "",
      estimatedValue: "",
      currency: "USD",
    },
  });

  const lostForm = useForm({
    resolver: zodResolver(markLostSchema),
    defaultValues: {
      lossReasonId: "",
      lossNote: "",
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/lifecycle/convert-to-prospect", {
        contactId: item?.id,
        ...data,
      });
    },
    onSuccess: () => {
      toast({ title: "Lead converted to prospect" });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prospects"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to convert lead",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const lostMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/lifecycle/mark-lost", {
        entityType: "contact",
        entityId: item?.id,
        ...data,
      });
    },
    onSuccess: () => {
      toast({ title: "Lead marked as lost" });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to mark as lost",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            {item.name}
          </DialogTitle>
          <DialogDescription>
            {item.company && <span>{item.company}</span>}
            {item.leadSource && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {item.leadSource}
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="convert" className="gap-2" data-testid="tab-convert">
              <Building2 className="w-4 h-4" />
              Convert to Prospect
            </TabsTrigger>
            <TabsTrigger value="lost" className="gap-2" data-testid="tab-lost">
              <XCircle className="w-4 h-4" />
              Mark Lost
            </TabsTrigger>
          </TabsList>

          <TabsContent value="convert" className="mt-4">
            <Form {...convertForm}>
              <form
                onSubmit={convertForm.handleSubmit((data) => convertMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={convertForm.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-prospect-company" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={convertForm.control}
                    name="estimatedValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estimated Value</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            {...field}
                            data-testid="input-estimated-value"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={convertForm.control}
                    name="currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-currency">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                            <SelectItem value="INR">INR</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    disabled={convertMutation.isPending}
                    data-testid="button-convert-prospect"
                  >
                    {convertMutation.isPending ? "Converting..." : "Convert to Prospect"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="lost" className="mt-4">
            <Form {...lostForm}>
              <form
                onSubmit={lostForm.handleSubmit((data) => lostMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={lostForm.control}
                  name="lossReasonId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Loss Reason</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-loss-reason">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {lossReasons.map((reason) => (
                            <SelectItem key={reason.id} value={reason.id}>
                              {reason.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={lostForm.control}
                  name="lossNote"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe why this lead was lost..."
                          rows={3}
                          {...field}
                          data-testid="textarea-loss-note"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={lostMutation.isPending}
                    data-testid="button-mark-lost"
                  >
                    {lostMutation.isPending ? "Saving..." : "Mark as Lost"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
