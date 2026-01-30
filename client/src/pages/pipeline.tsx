import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  Building2,
  FileText,
  Trophy,
  XCircle,
  Search,
  Filter,
  Clock,
  DollarSign,
  MoreHorizontal,
  Plus,
  TrendingUp,
  GripVertical,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Contact, Prospect, Deal } from "@shared/schema";
import { ContactDialog } from "@/components/contact-dialog";
import { LeadActionDialog } from "@/components/lead-action-dialog";
import { ProspectActionDialog } from "@/components/prospect-action-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PipelineStats {
  leads: number;
  prospects: number;
  proposalSent: number;
  won: number;
  lost: number;
  totalValue: string;
  forecastValue: string;
}

interface PipelineItem {
  id: string;
  type: "lead" | "prospect" | "deal";
  name: string;
  company?: string;
  value?: string;
  owner?: string;
  stageEnteredAt?: string;
  lastActivityAt?: string;
  status?: string;
  leadSource?: string;
}

const stageConfig = [
  {
    key: "lead",
    title: "Leads",
    icon: Users,
    color: "bg-blue-500",
    badgeClass: "status-badge-lead",
  },
  {
    key: "prospect",
    title: "Prospects",
    icon: Building2,
    color: "bg-purple-500",
    badgeClass: "status-badge-prospect",
  },
  {
    key: "proposal_sent",
    title: "Proposal Sent",
    icon: FileText,
    color: "bg-amber-500",
    badgeClass: "status-badge-proposal",
  },
  {
    key: "won",
    title: "Won",
    icon: Trophy,
    color: "bg-green-500",
    badgeClass: "status-badge-won",
  },
  {
    key: "lost",
    title: "Lost",
    icon: XCircle,
    color: "bg-red-500",
    badgeClass: "status-badge-lost",
  },
];

function PipelineCard({ 
  item, 
  onClick,
  isDragging 
}: { 
  item: PipelineItem; 
  onClick: () => void;
  isDragging?: boolean;
}) {
  const isStale = item.lastActivityAt && 
    new Date().getTime() - new Date(item.lastActivityAt).getTime() > 7 * 24 * 60 * 60 * 1000;

  const getInitials = (name: string) => {
    const parts = name.split(" ");
    return parts.length > 1 
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() 
      : name.substring(0, 2).toUpperCase();
  };

  return (
    <div 
      className={`pipeline-card group ${isDragging ? 'shadow-lg ring-2 ring-primary/50' : ''}`}
      onClick={onClick}
      data-testid={`pipeline-card-${item.id}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
            <GripVertical className="w-4 h-4" />
          </div>
          <Avatar className="w-8 h-8 shrink-0">
            <AvatarFallback className="text-xs">{getInitials(item.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{item.name}</p>
            {item.company && (
              <p className="text-xs text-muted-foreground truncate">{item.company}</p>
            )}
          </div>
        </div>
        <Button 
          size="icon" 
          variant="ghost" 
          className="opacity-0 group-hover:opacity-100 shrink-0 h-7 w-7"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </div>

      {item.value && (
        <div className="flex items-center gap-1 text-sm font-medium text-primary mb-2">
          <DollarSign className="w-3 h-3" />
          <span>{item.value}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        {item.stageEnteredAt && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{formatDistanceToNow(new Date(item.stageEnteredAt), { addSuffix: true })}</span>
          </div>
        )}
        {isStale && (
          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
            Stale
          </Badge>
        )}
      </div>

      {item.leadSource && (
        <div className="mt-2 pt-2 border-t border-border">
          <Badge variant="secondary" className="text-[10px]">
            {item.leadSource}
          </Badge>
        </div>
      )}
    </div>
  );
}

function PipelineColumn({ 
  stage, 
  items, 
  count,
  isLoading,
  onAddClick,
  onItemClick 
}: { 
  stage: typeof stageConfig[0];
  items: PipelineItem[];
  count: number;
  isLoading: boolean;
  onAddClick: () => void;
  onItemClick: (item: PipelineItem) => void;
}) {
  return (
    <div className="pipeline-column">
      <div className="flex items-center justify-between gap-2 mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${stage.color}`} />
          <span className="font-medium text-sm">{stage.title}</span>
          <Badge variant="secondary" className="text-xs">
            {count}
          </Badge>
        </div>
        {(stage.key === "lead" || stage.key === "prospect") && (
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-6 w-6"
            onClick={onAddClick}
            data-testid={`button-add-${stage.key}`}
          >
            <Plus className="w-4 h-4" />
          </Button>
        )}
      </div>

      <Droppable droppableId={stage.key}>
        {(provided, snapshot) => (
          <div 
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 overflow-y-auto space-y-2 pr-1 min-h-[200px] rounded-md transition-colors ${
              snapshot.isDraggingOver ? 'bg-primary/5 ring-2 ring-primary/20' : ''
            }`}
          >
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-md" />
              ))
            ) : items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No items in this stage
              </div>
            ) : (
              items.map((item, index) => (
                <Draggable key={item.id} draggableId={item.id} index={index}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                    >
                      <PipelineCard 
                        item={item} 
                        onClick={() => onItemClick(item)}
                        isDragging={snapshot.isDragging}
                      />
                    </div>
                  )}
                </Draggable>
              ))
            )}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default function Pipeline() {
  const [searchQuery, setSearchQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [leadDialogOpen, setLeadDialogOpen] = useState(false);
  const [prospectDialogOpen, setProspectDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PipelineItem | null>(null);
  const [initialDialogTab, setInitialDialogTab] = useState<string | undefined>(undefined);
  const { toast } = useToast();

  const { data: pipelineData, isLoading } = useQuery<{
    stats: PipelineStats;
    leads: PipelineItem[];
    prospects: PipelineItem[];
    proposalSent: PipelineItem[];
    won: PipelineItem[];
    lost: PipelineItem[];
  }>({
    queryKey: ["/api/pipeline"],
  });

  // Mutation to move items between stages
  const moveItemMutation = useMutation({
    mutationFn: async ({ itemId, itemType, fromStage, toStage, companyName }: { 
      itemId: string; 
      itemType: string; 
      fromStage: string; 
      toStage: string;
      companyName?: string;
    }) => {
      // Determine the appropriate lifecycle endpoint based on the transition
      if (fromStage === "lead" && toStage === "prospect") {
        // Convert lead to prospect - requires company name
        const res = await apiRequest("POST", "/api/lifecycle/convert-to-prospect", {
          contactId: itemId,
          companyName: companyName || "Unknown Company",
          estimatedValue: "0",
        });
        return res.json();
      } else if (toStage === "proposal_sent") {
        // Mark as proposal sent - prospectId is the prospect's ID, not the contact ID
        const res = await apiRequest("POST", "/api/lifecycle/mark-proposal-sent", {
          prospectId: itemId,
        });
        return res.json();
      } else {
        throw new Error(`Invalid stage transition from ${fromStage} to ${toStage}`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prospects"] });
      toast({ title: "Item moved successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to move item", 
        description: error.message || "Invalid stage transition",
        variant: "destructive" 
      });
    },
  });

  const handleDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;
    
    console.log("Drag ended:", { destination, source, draggableId });

    // Dropped outside a droppable area
    if (!destination) {
      console.log("No destination, ignoring");
      return;
    }

    // Dropped in the same column - just ignore (no reordering within column)
    if (destination.droppableId === source.droppableId) {
      console.log("Same column, ignoring");
      return;
    }

    // Find the item being dragged
    const allItems = [
      ...(pipelineData?.leads || []),
      ...(pipelineData?.prospects || []),
      ...(pipelineData?.proposalSent || []),
      ...(pipelineData?.won || []),
      ...(pipelineData?.lost || []),
    ];
    console.log("All items:", allItems.map(i => ({ id: i.id, name: i.name })));
    
    const item = allItems.find(i => i.id === draggableId);
    console.log("Found item:", item);
    
    if (!item) {
      console.log("Item not found, ignoring");
      return;
    }

    const fromStage = source.droppableId;
    const toStage = destination.droppableId;

    // Validate allowed transitions based on item type
    // Note: Won and Lost require additional information, so they're handled via dialog instead
    const validTransitions: Record<string, string[]> = {
      lead: ["prospect"],
      prospect: ["proposal_sent"],
      proposal_sent: [],
      won: [],
      lost: [],
    };

    const stageNames: Record<string, string> = {
      lead: "Leads",
      prospect: "Prospects", 
      proposal_sent: "Proposal Sent",
      won: "Won",
      lost: "Lost",
    };

    // Handle stage transitions by opening appropriate dialogs
    // Lead → Prospect: Open LeadActionDialog with convert tab
    if (fromStage === "lead" && toStage === "prospect") {
      setSelectedItem(item);
      setInitialDialogTab("convert");
      setLeadDialogOpen(true);
      return;
    }

    // Lead → Lost: Open LeadActionDialog with lost tab
    if (fromStage === "lead" && toStage === "lost") {
      setSelectedItem(item);
      setInitialDialogTab("lost");
      setLeadDialogOpen(true);
      return;
    }

    // Prospect → Proposal Sent: Open ProspectActionDialog with proposal tab
    if (fromStage === "prospect" && toStage === "proposal_sent") {
      setSelectedItem(item);
      setInitialDialogTab("proposal");
      setProspectDialogOpen(true);
      return;
    }

    // Prospect → Won: Open ProspectActionDialog with won tab
    if (fromStage === "prospect" && toStage === "won") {
      setSelectedItem(item);
      setInitialDialogTab("won");
      setProspectDialogOpen(true);
      return;
    }

    // Prospect → Lost: Open ProspectActionDialog with lost tab
    if (fromStage === "prospect" && toStage === "lost") {
      setSelectedItem(item);
      setInitialDialogTab("lost");
      setProspectDialogOpen(true);
      return;
    }

    // Proposal Sent → Won: Open ProspectActionDialog with won tab
    if (fromStage === "proposal_sent" && toStage === "won") {
      setSelectedItem(item);
      setInitialDialogTab("won");
      setProspectDialogOpen(true);
      return;
    }

    // Proposal Sent → Lost: Open ProspectActionDialog with lost tab
    if (fromStage === "proposal_sent" && toStage === "lost") {
      setSelectedItem(item);
      setInitialDialogTab("lost");
      setProspectDialogOpen(true);
      return;
    }

    // Invalid transition
    toast({
      title: "Invalid move",
      description: `Cannot move from ${stageNames[fromStage]} to ${stageNames[toStage]}. Items can only move forward in the pipeline.`,
      variant: "destructive",
    });
  };

  const stats = pipelineData?.stats || {
    leads: 0,
    prospects: 0,
    proposalSent: 0,
    won: 0,
    lost: 0,
    totalValue: "$0",
    forecastValue: "$0",
  };

  const handleItemClick = (item: PipelineItem) => {
    setSelectedItem(item);
    if (item.type === "lead") {
      setLeadDialogOpen(true);
    } else if (item.type === "prospect") {
      setProspectDialogOpen(true);
    }
  };

  const filterItems = (items: PipelineItem[] = []) => {
    return items.filter((item) => {
      const matchesSearch = !searchQuery || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.company?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesOwner = ownerFilter === "all" || item.owner === ownerFilter;
      return matchesSearch && matchesOwner;
    });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pipeline</h1>
          <p className="text-muted-foreground text-sm">
            Track opportunities through your sales stages
          </p>
        </div>
        <Button onClick={() => setContactDialogOpen(true)} data-testid="button-add-contact">
          <Plus className="w-4 h-4 mr-2" />
          Add Contact
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pipeline Value</p>
                <p className="text-2xl font-bold">{stats.totalValue}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Forecast</p>
                <p className="text-2xl font-bold">{stats.forecastValue}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Leads</p>
                <p className="text-2xl font-bold">{stats.leads}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Won Deals</p>
                <p className="text-2xl font-bold">{stats.won}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="flex-1 flex flex-col min-h-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base">Pipeline Board</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                  data-testid="input-pipeline-search"
                />
              </div>
              <Select value={ownerFilter} onValueChange={setOwnerFilter}>
                <SelectTrigger className="w-36" data-testid="select-owner-filter">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="All Owners" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Owners</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-x-auto pb-4">
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex gap-4 h-full min-w-max">
              {stageConfig.map((stage) => {
                let items: PipelineItem[] = [];
                let count = 0;
                
                switch (stage.key) {
                  case "lead":
                    items = filterItems(pipelineData?.leads);
                    count = stats.leads;
                    break;
                  case "prospect":
                    items = filterItems(pipelineData?.prospects);
                    count = stats.prospects;
                    break;
                  case "proposal_sent":
                    items = filterItems(pipelineData?.proposalSent);
                    count = stats.proposalSent;
                    break;
                  case "won":
                    items = filterItems(pipelineData?.won);
                    count = stats.won;
                    break;
                  case "lost":
                    items = filterItems(pipelineData?.lost);
                    count = stats.lost;
                    break;
                }

                return (
                  <PipelineColumn
                    key={stage.key}
                    stage={stage}
                    items={items}
                    count={count}
                    isLoading={isLoading}
                    onAddClick={() => {
                      if (stage.key === "lead") {
                        setContactDialogOpen(true);
                      } else if (stage.key === "prospect") {
                        setProspectDialogOpen(true);
                      }
                    }}
                    onItemClick={handleItemClick}
                  />
                );
              })}
            </div>
          </DragDropContext>
        </CardContent>
      </Card>

      <ContactDialog 
        open={contactDialogOpen} 
        onOpenChange={setContactDialogOpen}
      />
      <LeadActionDialog
        open={leadDialogOpen}
        onOpenChange={(open) => {
          setLeadDialogOpen(open);
          if (!open) setInitialDialogTab(undefined);
        }}
        item={selectedItem}
        initialTab={initialDialogTab}
      />
      <ProspectActionDialog
        open={prospectDialogOpen}
        onOpenChange={(open) => {
          setProspectDialogOpen(open);
          if (!open) setInitialDialogTab(undefined);
        }}
        item={selectedItem}
        initialTab={initialDialogTab}
      />
    </div>
  );
}
