import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Search, Building2, DollarSign, TrendingUp, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Prospect } from "@shared/schema";
import { ProspectActionDialog } from "@/components/prospect-action-dialog";

export default function Prospects() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<any>(null);

  const { data: prospects = [], isLoading } = useQuery<Prospect[]>({
    queryKey: ["/api/prospects"],
  });

  const filteredProspects = prospects
    .filter((prospect) => {
      if (!searchQuery) return true;
      return prospect.companyName.toLowerCase().includes(searchQuery.toLowerCase());
    })
    .filter((prospect) => {
      if (statusFilter === "all") return true;
      return prospect.status === statusFilter;
    });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "presales":
        return <Badge className="status-badge-prospect">Presales</Badge>;
      case "proposal_sent":
        return <Badge className="status-badge-proposal">Proposal Sent</Badge>;
      case "negotiation":
        return <Badge className="bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400">Negotiation</Badge>;
      case "on_hold":
        return <Badge variant="secondary">On Hold</Badge>;
      case "won":
        return <Badge className="status-badge-won">Won</Badge>;
      case "lost":
        return <Badge className="status-badge-lost">Lost</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatCurrency = (value: string | null, currency: string | null) => {
    if (!value) return "-";
    const num = parseFloat(value);
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const getInitials = (name: string) => {
    const words = name.split(" ");
    return words.length > 1 
      ? `${words[0][0]}${words[1][0]}`.toUpperCase() 
      : name.substring(0, 2).toUpperCase();
  };

  const handleProspectClick = (prospect: Prospect) => {
    setSelectedProspect({
      id: prospect.id,
      type: "prospect",
      name: prospect.companyName,
      value: formatCurrency(prospect.estimatedValue, prospect.currency),
      status: prospect.status,
    });
    setDialogOpen(true);
  };

  const activeProspects = prospects.filter(
    (p) => !["won", "lost"].includes(p.status)
  );
  const totalValue = activeProspects.reduce(
    (sum, p) => sum + (parseFloat(p.estimatedValue || "0") || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Prospects</h1>
          <p className="text-muted-foreground text-sm">
            Manage your qualified opportunities
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Prospects</p>
                <p className="text-2xl font-bold">{activeProspects.length}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-purple-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pipeline Value</p>
                <p className="text-2xl font-bold">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  }).format(totalValue)}
                </p>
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
                <p className="text-sm text-muted-foreground">Won This Month</p>
                <p className="text-2xl font-bold">
                  {prospects.filter((p) => p.status === "won").length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base">All Prospects</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search prospects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                  data-testid="input-search-prospects"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36" data-testid="select-prospect-status-filter">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="presales">Presales</SelectItem>
                  <SelectItem value="proposal_sent">Proposal Sent</SelectItem>
                  <SelectItem value="negotiation">Negotiation</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="won">Won</SelectItem>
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
          ) : filteredProspects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No prospects found</p>
              <p className="text-sm">Convert leads to see them here</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Estimated Value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Age in Stage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProspects.map((prospect) => (
                  <TableRow
                    key={prospect.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleProspectClick(prospect)}
                    data-testid={`prospect-row-${prospect.id}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                            {getInitials(prospect.companyName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{prospect.companyName}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-primary">
                        {formatCurrency(prospect.estimatedValue, prospect.currency)}
                      </span>
                    </TableCell>
                    <TableCell>{getStatusBadge(prospect.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {prospect.stageEnteredAt
                          ? formatDistanceToNow(new Date(prospect.stageEnteredAt))
                          : "-"}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ProspectActionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={selectedProspect}
      />
    </div>
  );
}
