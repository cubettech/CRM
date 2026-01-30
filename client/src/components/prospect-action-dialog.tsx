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
import { Trophy, XCircle, FileText, Building2, CheckCircle2 } from "lucide-react";
import type { LossReason } from "@shared/schema";

const markWonSchema = z.object({
  dealName: z.string().min(1, "Deal name is required"),
  finalValue: z.string().min(1, "Final value is required"),
  currency: z.string().default("USD"),
  startDate: z.string().optional(),
  duration: z.string().optional(),
  scope: z.string().optional(),
});

const markLostSchema = z.object({
  lossReasonId: z.string().min(1, "Loss reason is required"),
  lossNote: z.string().min(1, "Loss note is required"),
});

interface ProspectActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: any;
  initialTab?: string;
}

export function ProspectActionDialog({ open, onOpenChange, item, initialTab }: ProspectActionDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(initialTab || "proposal");

  // Update active tab when initialTab changes (e.g., from drag-and-drop)
  useEffect(() => {
    if (open && initialTab) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const { data: lossReasons = [] } = useQuery<LossReason[]>({
    queryKey: ["/api/loss-reasons"],
  });

  const wonForm = useForm({
    resolver: zodResolver(markWonSchema),
    defaultValues: {
      dealName: "",
      finalValue: "",
      currency: "USD",
      startDate: "",
      duration: "",
      scope: "",
    },
  });

  const lostForm = useForm({
    resolver: zodResolver(markLostSchema),
    defaultValues: {
      lossReasonId: "",
      lossNote: "",
    },
  });

  useEffect(() => {
    if (open && item) {
      wonForm.reset({
        dealName: item.name ? `${item.name} Deal` : "",
        finalValue: item.value?.replace(/[^0-9.]/g, "") || "",
        currency: "USD",
        startDate: "",
        duration: "",
        scope: "",
      });
      lostForm.reset({
        lossReasonId: "",
        lossNote: "",
      });
      setActiveTab("proposal");
    }
  }, [open, item, wonForm, lostForm]);

  const proposalMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/lifecycle/mark-proposal-sent", {
        prospectId: item?.id,
      });
    },
    onSuccess: () => {
      toast({ title: "Prospect moved to Proposal Sent" });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prospects"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update prospect",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const wonMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/lifecycle/mark-won", {
        prospectId: item?.id,
        ...data,
      });
    },
    onSuccess: () => {
      toast({ title: "Deal created! Prospect marked as won" });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to mark as won",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const lostMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/lifecycle/mark-lost", {
        entityType: "prospect",
        entityId: item?.id,
        ...data,
      });
    },
    onSuccess: () => {
      toast({ title: "Prospect marked as lost" });
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prospects"] });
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

  const isWon = item.status === "won";
  const isLost = item.status === "lost";
  const isClosed = isWon || isLost;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            {item.name}
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            {item.value && <span className="font-medium text-primary">{item.value}</span>}
            {item.status && (
              <Badge variant="secondary" className="text-xs">
                {item.status}
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        {isWon && (
          <div className="text-center py-8">
            <CheckCircle2 className="w-16 h-16 mx-auto text-green-500 mb-4" />
            <h3 className="font-semibold text-lg mb-2">Deal Won!</h3>
            <p className="text-muted-foreground">
              This prospect has been converted to a deal. View it in the Deals section.
            </p>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        )}

        {isLost && (
          <div className="text-center py-8">
            <XCircle className="w-16 h-16 mx-auto text-red-500 mb-4" />
            <h3 className="font-semibold text-lg mb-2">Prospect Lost</h3>
            <p className="text-muted-foreground">
              This prospect has been marked as lost.
            </p>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        )}

        {!isClosed && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-2">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="proposal" className="gap-1 text-xs" data-testid="tab-proposal">
              <FileText className="w-3 h-3" />
              Proposal
            </TabsTrigger>
            <TabsTrigger value="won" className="gap-1 text-xs" data-testid="tab-won">
              <Trophy className="w-3 h-3" />
              Won
            </TabsTrigger>
            <TabsTrigger value="lost" className="gap-1 text-xs" data-testid="tab-prospect-lost">
              <XCircle className="w-3 h-3" />
              Lost
            </TabsTrigger>
          </TabsList>

          <TabsContent value="proposal" className="mt-4">
            <div className="text-center py-6">
              <FileText className="w-12 h-12 mx-auto text-amber-500 mb-4" />
              <h3 className="font-medium mb-2">Send Proposal</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Mark this prospect as having received a proposal.
              </p>
              <Button
                onClick={() => proposalMutation.mutate()}
                disabled={proposalMutation.isPending}
                data-testid="button-send-proposal"
              >
                {proposalMutation.isPending ? "Updating..." : "Mark Proposal Sent"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="won" className="mt-4">
            <Form {...wonForm}>
              <form
                onSubmit={wonForm.handleSubmit((data) => wonMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={wonForm.control}
                  name="dealName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-deal-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={wonForm.control}
                    name="finalValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Final Value</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            {...field}
                            data-testid="input-final-value"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={wonForm.control}
                    name="currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-deal-currency">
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

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={wonForm.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-start-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={wonForm.control}
                    name="duration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 6 months" {...field} data-testid="input-duration" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={wonForm.control}
                  name="scope"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scope</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe the deal scope..."
                          rows={2}
                          {...field}
                          data-testid="textarea-scope"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700"
                    disabled={wonMutation.isPending}
                    data-testid="button-mark-won"
                  >
                    {wonMutation.isPending ? "Creating Deal..." : "Mark as Won & Create Deal"}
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
                          <SelectTrigger data-testid="select-prospect-loss-reason">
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
                          placeholder="Describe why this prospect was lost..."
                          rows={3}
                          {...field}
                          data-testid="textarea-prospect-loss-note"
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
                    data-testid="button-prospect-mark-lost"
                  >
                    {lostMutation.isPending ? "Saving..." : "Mark as Lost"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
