import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Plus,
  Pencil,
  Trash2,
  Tag,
  XCircle,
  Settings as SettingsIcon,
} from "lucide-react";
import type { LeadSource, LossReason } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const leadSourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  isActive: z.boolean().default(true),
});

const lossReasonSchema = z.object({
  name: z.string().min(1, "Name is required"),
  isActive: z.boolean().default(true),
});

export default function Settings() {
  const [activeTab, setActiveTab] = useState("lead-sources");
  const [leadSourceDialogOpen, setLeadSourceDialogOpen] = useState(false);
  const [lossReasonDialogOpen, setLossReasonDialogOpen] = useState(false);
  const [editingLeadSource, setEditingLeadSource] = useState<LeadSource | null>(null);
  const [editingLossReason, setEditingLossReason] = useState<LossReason | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leadSources = [] } = useQuery<LeadSource[]>({
    queryKey: ["/api/lead-sources"],
  });

  const { data: lossReasons = [] } = useQuery<LossReason[]>({
    queryKey: ["/api/loss-reasons"],
  });

  const leadSourceForm = useForm({
    resolver: zodResolver(leadSourceSchema),
    defaultValues: {
      name: "",
      isActive: true,
    },
  });

  const lossReasonForm = useForm({
    resolver: zodResolver(lossReasonSchema),
    defaultValues: {
      name: "",
      isActive: true,
    },
  });

  const createLeadSourceMutation = useMutation({
    mutationFn: async (data: z.infer<typeof leadSourceSchema>) => {
      if (editingLeadSource) {
        return apiRequest("PATCH", `/api/lead-sources/${editingLeadSource.id}`, data);
      }
      return apiRequest("POST", "/api/lead-sources", data);
    },
    onSuccess: () => {
      toast({ title: editingLeadSource ? "Lead source updated" : "Lead source created" });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-sources"] });
      leadSourceForm.reset();
      setLeadSourceDialogOpen(false);
      setEditingLeadSource(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save lead source",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteLeadSourceMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/lead-sources/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Lead source deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-sources"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete lead source",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createLossReasonMutation = useMutation({
    mutationFn: async (data: z.infer<typeof lossReasonSchema>) => {
      if (editingLossReason) {
        return apiRequest("PATCH", `/api/loss-reasons/${editingLossReason.id}`, data);
      }
      return apiRequest("POST", "/api/loss-reasons", data);
    },
    onSuccess: () => {
      toast({ title: editingLossReason ? "Loss reason updated" : "Loss reason created" });
      queryClient.invalidateQueries({ queryKey: ["/api/loss-reasons"] });
      lossReasonForm.reset();
      setLossReasonDialogOpen(false);
      setEditingLossReason(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save loss reason",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteLossReasonMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/loss-reasons/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Loss reason deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/loss-reasons"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete loss reason",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleEditLeadSource = (source: LeadSource) => {
    setEditingLeadSource(source);
    leadSourceForm.reset({
      name: source.name,
      isActive: source.isActive,
    });
    setLeadSourceDialogOpen(true);
  };

  const handleEditLossReason = (reason: LossReason) => {
    setEditingLossReason(reason);
    lossReasonForm.reset({
      name: reason.name,
      isActive: reason.isActive,
    });
    setLossReasonDialogOpen(true);
  };

  const handleAddLeadSource = () => {
    setEditingLeadSource(null);
    leadSourceForm.reset({ name: "", isActive: true });
    setLeadSourceDialogOpen(true);
  };

  const handleAddLossReason = () => {
    setEditingLossReason(null);
    lossReasonForm.reset({ name: "", isActive: true });
    setLossReasonDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground text-sm">
            Manage your CRM configuration
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="lead-sources" className="gap-2" data-testid="tab-lead-sources">
            <Tag className="w-4 h-4" />
            Lead Sources
          </TabsTrigger>
          <TabsTrigger value="loss-reasons" className="gap-2" data-testid="tab-loss-reasons">
            <XCircle className="w-4 h-4" />
            Loss Reasons
          </TabsTrigger>
        </TabsList>

        <TabsContent value="lead-sources" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base">Lead Sources</CardTitle>
                  <CardDescription>
                    Manage how leads are attributed to marketing channels
                  </CardDescription>
                </div>
                <Button onClick={handleAddLeadSource} data-testid="button-add-lead-source">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Source
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leadSources.map((source) => (
                    <TableRow key={source.id} data-testid={`lead-source-row-${source.id}`}>
                      <TableCell className="font-medium">{source.name}</TableCell>
                      <TableCell>
                        {source.isActive ? (
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditLeadSource(source)}
                            data-testid={`button-edit-source-${source.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteLeadSourceMutation.mutate(source.id)}
                            data-testid={`button-delete-source-${source.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {leadSources.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        No lead sources configured
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="loss-reasons" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base">Loss Reasons</CardTitle>
                  <CardDescription>
                    Track why leads and prospects are lost
                  </CardDescription>
                </div>
                <Button onClick={handleAddLossReason} data-testid="button-add-loss-reason">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Reason
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lossReasons.map((reason) => (
                    <TableRow key={reason.id} data-testid={`loss-reason-row-${reason.id}`}>
                      <TableCell className="font-medium">{reason.name}</TableCell>
                      <TableCell>
                        {reason.isActive ? (
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditLossReason(reason)}
                            data-testid={`button-edit-reason-${reason.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteLossReasonMutation.mutate(reason.id)}
                            data-testid={`button-delete-reason-${reason.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {lossReasons.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        No loss reasons configured
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={leadSourceDialogOpen} onOpenChange={setLeadSourceDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingLeadSource ? "Edit Lead Source" : "Add Lead Source"}
            </DialogTitle>
          </DialogHeader>
          <Form {...leadSourceForm}>
            <form
              onSubmit={leadSourceForm.handleSubmit((data) =>
                createLeadSourceMutation.mutate(data)
              )}
              className="space-y-4"
            >
              <FormField
                control={leadSourceForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-lead-source-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={leadSourceForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between">
                    <FormLabel>Active</FormLabel>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-lead-source-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLeadSourceDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createLeadSourceMutation.isPending}
                  data-testid="button-save-lead-source"
                >
                  {createLeadSourceMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={lossReasonDialogOpen} onOpenChange={setLossReasonDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingLossReason ? "Edit Loss Reason" : "Add Loss Reason"}
            </DialogTitle>
          </DialogHeader>
          <Form {...lossReasonForm}>
            <form
              onSubmit={lossReasonForm.handleSubmit((data) =>
                createLossReasonMutation.mutate(data)
              )}
              className="space-y-4"
            >
              <FormField
                control={lossReasonForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-loss-reason-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={lossReasonForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between">
                    <FormLabel>Active</FormLabel>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-loss-reason-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLossReasonDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createLossReasonMutation.isPending}
                  data-testid="button-save-loss-reason"
                >
                  {createLossReasonMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
