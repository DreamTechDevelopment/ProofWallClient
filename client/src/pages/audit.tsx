import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Shield, Users, Bell, ChevronDown, Search, Download, ChevronRight, ChevronUp } from "lucide-react";
import { AuditLog } from "@shared/schema";

interface AuditLogExpanded extends AuditLog {
  expanded?: boolean;
  user?: {
    email: string;
  };
}

export default function AuditPage() {
  const { user, logout, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({
    dateRange: "24h",
    status: "all",
    endpoint: "all",
    search: "",
  });

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    } else if (!user?.isAdmin) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, user, navigate]);

  // Fetch audit logs
  const queryParams = new URLSearchParams({
    dateRange: filters.dateRange,
    status: filters.status,
    endpoint: filters.endpoint,
    search: filters.search,
  }).toString();
  
  const { data: logsData, isLoading } = useQuery<{ logs: AuditLogExpanded[] }>({
    queryKey: [`/api/admin/audit-logs?${queryParams}`],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const toggleRowExpansion = (logId: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(logId)) {
      newExpandedRows.delete(logId);
    } else {
      newExpandedRows.add(logId);
    }
    setExpandedRows(newExpandedRows);
  };

  const getStatusBadge = (status: number) => {
    if (status >= 200 && status < 300) {
      return <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">{status}</Badge>;
    } else if (status >= 400 && status < 500) {
      return <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600">{status}</Badge>;
    } else if (status >= 500) {
      return <Badge variant="destructive">{status}</Badge>;
    }
    return <Badge variant="secondary">{status}</Badge>;
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case "GET": return "bg-chart-3/10 text-chart-3";
      case "POST": return "bg-primary/10 text-primary";
      case "PUT": return "bg-chart-4/10 text-chart-4";
      case "PATCH": return "bg-chart-4/10 text-chart-4";
      case "DELETE": return "bg-destructive/10 text-destructive";
      default: return "bg-muted text-muted-foreground";
    }
  };

  if (!isAuthenticated || !user?.isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <span className="text-xl font-bold text-foreground">ProofWall</span>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Dashboard
                </Link>
                <Link href="/profile" className="text-muted-foreground hover:text-foreground transition-colors">
                  Profile
                </Link>
                <Link href="/audit" className="text-foreground font-medium border-b-2 border-primary pb-1">
                  Audit Logs
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600">Admin Mode</Badge>
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="w-5 h-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 hover:bg-muted">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-medium">
                        {user.name?.split(' ').map(n => n[0]).join('') || user.email[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b">
                    <p className="font-medium text-foreground">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <Users className="w-4 h-4 mr-2" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <i className="fas fa-cog w-4 mr-2"></i>
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                    <i className="fas fa-sign-out-alt w-4 mr-2"></i>
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Audit & Debug Logs</h1>
          <p className="text-muted-foreground">Monitor API requests, responses, and system events.</p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <Label htmlFor="date-range">Date Range</Label>
                <Select value={filters.dateRange} onValueChange={(value) => setFilters({ ...filters, dateRange: value })}>
                  <SelectTrigger id="date-range" className="mt-2" data-testid="select-date-range">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24h">Last 24 hours</SelectItem>
                    <SelectItem value="7d">Last 7 days</SelectItem>
                    <SelectItem value="30d">Last 30 days</SelectItem>
                    <SelectItem value="custom">Custom range</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status-filter">Status</Label>
                <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
                  <SelectTrigger id="status-filter" className="mt-2" data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="2xx">Success (2xx)</SelectItem>
                    <SelectItem value="4xx">Client Error (4xx)</SelectItem>
                    <SelectItem value="5xx">Server Error (5xx)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="endpoint-filter">Endpoint</Label>
                <Select value={filters.endpoint} onValueChange={(value) => setFilters({ ...filters, endpoint: value })}>
                  <SelectTrigger id="endpoint-filter" className="mt-2" data-testid="select-endpoint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All endpoints</SelectItem>
                    <SelectItem value="/api/auth/*">/api/auth/*</SelectItem>
                    <SelectItem value="/api/user/*">/api/user/*</SelectItem>
                    <SelectItem value="/api/data/*">/api/data/*</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="search-logs">Search</Label>
                <Input
                  id="search-logs"
                  type="text"
                  placeholder="Search logs..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="mt-2"
                  data-testid="input-search-logs"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button className="gap-2" data-testid="button-apply-filters">
                <Search className="w-4 h-4" />
                Apply Filters
              </Button>
              <Button variant="secondary" data-testid="button-reset-filters">
                Reset
              </Button>
              <Button variant="secondary" className="ml-auto gap-2" data-testid="button-export-logs">
                <Download className="w-4 h-4" />
                Export Logs
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs Table */}
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Timestamp
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Method
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Endpoint
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Duration
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    User
                  </TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j}>
                          <div className="h-4 bg-muted rounded animate-pulse"></div>
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  logsData?.logs?.map((log) => [
                    <TableRow
                      key={log.id}
                      className="hover:bg-muted cursor-pointer"
                      onClick={() => toggleRowExpansion(log.id)}
                      data-testid={`log-row-${log.id}`}
                    >
                      <TableCell className="text-sm text-foreground" data-testid={`text-timestamp-${log.id}`}>
                        {new Date(log.createdAt!).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-xs font-mono ${getMethodColor(log.method)}`}>
                          {log.method}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-foreground" data-testid={`text-endpoint-${log.id}`}>
                        {log.endpoint}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(log.statusCode)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground" data-testid={`text-duration-${log.id}`}>
                        {log.duration ? `${log.duration}ms` : 'N/A'}
                      </TableCell>
                      <TableCell className="text-sm text-foreground" data-testid={`text-user-${log.id}`}>
                        {log.user?.email || 'Anonymous'}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                          {expandedRows.has(log.id) ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>,
                    expandedRows.has(log.id) && (
                      <TableRow key={`${log.id}-expanded`} className="bg-muted/50">
                        <TableCell colSpan={7} className="p-6">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div>
                              <h4 className="font-semibold text-foreground mb-2">Request</h4>
                              <div className="bg-slate-900 text-green-400 p-4 rounded-md overflow-x-auto font-mono text-sm">
                                {log.method !== 'GET' && log.requestBody ? (
                                  <pre>{JSON.stringify(log.requestBody, null, 2)}</pre>
                                ) : (
                                  <div>
                                    <div>{log.method} {log.endpoint}</div>
                                    <div className="text-gray-400">IP: {log.ipAddress}</div>
                                    <div className="text-gray-400">User-Agent: {log.userAgent?.slice(0, 50)}...</div>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div>
                              <h4 className="font-semibold text-foreground mb-2">Response</h4>
                              <div className="bg-slate-900 text-green-400 p-4 rounded-md overflow-x-auto font-mono text-sm">
                                {log.responseBody ? (
                                  <pre>{JSON.stringify(log.responseBody, null, 2)}</pre>
                                ) : (
                                  <div className="text-gray-400">No response body</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  ]).flat() || (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No audit logs found
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="bg-muted px-6 py-4 flex items-center justify-between border-t border-border">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Showing</span>
              <Select defaultValue="10">
                <SelectTrigger className="w-20 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">entries</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled data-testid="button-prev-page">
                <ChevronDown className="w-4 h-4 rotate-90" />
              </Button>
              <Button variant="default" size="sm">1</Button>
              <Button variant="outline" size="sm">2</Button>
              <Button variant="outline" size="sm">3</Button>
              <span className="px-2 text-muted-foreground">...</span>
              <Button variant="outline" size="sm">25</Button>
              <Button variant="outline" size="sm" data-testid="button-next-page">
                <ChevronDown className="w-4 h-4 -rotate-90" />
              </Button>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
