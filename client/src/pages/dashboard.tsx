import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { authenticatedRequest } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Shield, TrendingUp, Users, CheckCircle, Database, Bell, ChevronDown, Key, FileText, ExternalLink } from "lucide-react";
import { WalletModal } from "@/components/wallet-modal";

interface DashboardStats {
  apiCalls: number;
  activeSessions: number;
  successRate: string;
  dataUsage: string;
}

interface ActivityItem {
  id: string;
  endpoint: string;
  method: string;
  status: number;
  timestamp: string;
  duration?: number;
}

export default function DashboardPage() {
  const { user, logout, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [showWalletModal, setShowWalletModal] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    enabled: isAuthenticated,
  });

  // Fetch recent activity
  const { data: activityData, isLoading: activityLoading } = useQuery<{ activity: ActivityItem[] }>({
    queryKey: ["/api/dashboard/activity"],
    enabled: isAuthenticated,
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const getStatusBadge = (status: number) => {
    if (status >= 200 && status < 300) {
      return <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">200 OK</Badge>;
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
      case "DELETE": return "bg-destructive/10 text-destructive";
      default: return "bg-muted text-muted-foreground";
    }
  };

  if (!isAuthenticated || !user) {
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
                <Link href="/dashboard" className="text-foreground font-medium border-b-2 border-primary pb-1">
                  Dashboard
                </Link>
                <Link href="/profile" className="text-muted-foreground hover:text-foreground transition-colors">
                  Profile
                </Link>
                {user.isAdmin && (
                  <Link href="/audit" className="text-muted-foreground hover:text-foreground transition-colors">
                    Audit Logs
                  </Link>
                )}
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" className="relative" data-testid="button-notifications">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full"></span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 hover:bg-muted" data-testid="button-user-menu">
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
                    <p className="font-medium text-foreground" data-testid="text-user-name">{user.name}</p>
                    <p className="text-sm text-muted-foreground" data-testid="text-user-email">{user.email}</p>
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
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive" data-testid="button-logout">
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your ProofWall account.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* API Calls Card */}
          <Card className="hover:shadow-lg transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">+12%</Badge>
              </div>
              <p className="text-muted-foreground text-sm mb-1">API Calls</p>
              {statsLoading ? (
                <div className="h-8 bg-muted rounded animate-pulse"></div>
              ) : (
                <p className="text-3xl font-bold text-foreground" data-testid="text-api-calls">
                  {stats?.apiCalls?.toLocaleString() || "0"}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">Last 30 days</p>
            </CardContent>
          </Card>

          {/* Active Sessions Card */}
          <Card className="hover:shadow-lg transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 text-chart-3 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
                <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Active</Badge>
              </div>
              <p className="text-muted-foreground text-sm mb-1">Active Sessions</p>
              {statsLoading ? (
                <div className="h-8 bg-muted rounded animate-pulse"></div>
              ) : (
                <p className="text-3xl font-bold text-foreground" data-testid="text-active-sessions">
                  {stats?.activeSessions || "0"}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">Across devices</p>
            </CardContent>
          </Card>

          {/* Success Rate Card */}
          <Card className="hover:shadow-lg transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Excellent</Badge>
              </div>
              <p className="text-muted-foreground text-sm mb-1">Success Rate</p>
              {statsLoading ? (
                <div className="h-8 bg-muted rounded animate-pulse"></div>
              ) : (
                <p className="text-3xl font-bold text-foreground" data-testid="text-success-rate">
                  {stats?.successRate || "0%"}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">API response rate</p>
            </CardContent>
          </Card>

          {/* Data Usage Card */}
          <Card className="hover:shadow-lg transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 text-chart-4 flex items-center justify-center">
                  <Database className="w-6 h-6" />
                </div>
                <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600">78%</Badge>
              </div>
              <p className="text-muted-foreground text-sm mb-1">Data Usage</p>
              {statsLoading ? (
                <div className="h-8 bg-muted rounded animate-pulse"></div>
              ) : (
                <p className="text-3xl font-bold text-foreground" data-testid="text-data-usage">
                  {stats?.dataUsage || "0 GB"}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">of 10 GB limit</p>
            </CardContent>
          </Card>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent API Activity</CardTitle>
                  <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {activityLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-4 p-4 bg-background rounded-lg border">
                        <div className="w-10 h-10 bg-muted rounded-lg animate-pulse"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-muted rounded animate-pulse mb-2"></div>
                          <div className="h-3 bg-muted rounded animate-pulse w-24"></div>
                        </div>
                        <div className="w-16 h-6 bg-muted rounded animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activityData?.activity?.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start gap-4 p-4 bg-background rounded-lg border border-border hover:border-primary/50 transition-all"
                        data-testid={`activity-${activity.id}`}
                      >
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 rounded-lg bg-chart-3/10 text-chart-3 flex items-center justify-center">
                            {activity.status >= 200 && activity.status < 300 ? (
                              <CheckCircle className="w-5 h-5" />
                            ) : (
                              <i className="fas fa-exclamation-triangle"></i>
                            )}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className={`text-xs font-mono ${getMethodColor(activity.method)}`}>
                              {activity.method}
                            </Badge>
                            <p className="font-medium text-foreground font-mono text-sm" data-testid={`text-endpoint-${activity.id}`}>
                              {activity.endpoint}
                            </p>
                          </div>
                          <p className="text-sm text-muted-foreground" data-testid={`text-timestamp-${activity.id}`}>
                            {new Date(activity.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          {getStatusBadge(activity.status)}
                        </div>
                      </div>
                    )) || (
                      <div className="text-center py-8 text-muted-foreground">
                        <i className="fas fa-chart-line text-2xl mb-2 block"></i>
                        <p>No recent activity</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions & API Status */}
          <div className="space-y-6">
            {/* Quick Actions Card */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full justify-center gap-2" data-testid="button-generate-api-key">
                  <Key className="w-4 h-4" />
                  Generate API Key
                </Button>
                <Button variant="secondary" className="w-full justify-center gap-2" data-testid="button-view-docs">
                  <FileText className="w-4 h-4" />
                  View Documentation
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-center gap-2"
                  onClick={() => setShowWalletModal(true)}
                  data-testid="button-connect-wallet-dashboard"
                >
                  <i className="fab fa-ethereum"></i>
                  Connect Wallet
                </Button>
              </CardContent>
            </Card>

            {/* API Status Card */}
            <Card>
              <CardHeader>
                <CardTitle>API Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-3 rounded-full animate-pulse"></div>
                    <span className="text-foreground">Authentication</span>
                  </div>
                  <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Operational</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-3 rounded-full animate-pulse"></div>
                    <span className="text-foreground">Data API</span>
                  </div>
                  <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Operational</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-4 rounded-full"></div>
                    <span className="text-foreground">Analytics</span>
                  </div>
                  <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600">Degraded</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-3 rounded-full animate-pulse"></div>
                    <span className="text-foreground">Webhooks</span>
                  </div>
                  <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Operational</Badge>
                </div>
                <Button variant="link" className="w-full text-primary hover:text-primary/80 text-sm font-medium mt-4">
                  View Status Page <ExternalLink className="w-3 h-3 ml-1" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <WalletModal
        open={showWalletModal}
        onOpenChange={setShowWalletModal}
        onWalletConnected={() => {
          // Handle successful wallet connection
        }}
      />
    </div>
  );
}
