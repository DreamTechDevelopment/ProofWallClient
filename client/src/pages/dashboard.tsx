import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { 
  LayoutGrid, 
  FileText, 
  CreditCard, 
  Settings, 
  ChevronDown, 
  Plus, 
  Copy, 
  Check, 
  Edit2, 
  Trash2, 
  ExternalLink,
  Layout,
  Crown,
  Zap,
  Code,
  Sparkles,
  ImagePlus
} from "lucide-react";
import type { Wall, Post } from "@shared/schema";

interface WallWithPosts extends Wall {
  posts: Post[];
}

interface AttributionMetricsProps {
  wallId: string;
  userPlan: string;
}

function AttributionMetrics({ wallId, userPlan }: AttributionMetricsProps) {
  const [dateRange, setDateRange] = useState("7");
  
  // Fetch attribution metrics
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["/api/walls", wallId, "metrics", dateRange],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/walls/${wallId}/metrics?days=${dateRange}`, {});
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  // Creator plan: Show only CTA clicks
  if (userPlan === "creator") {
    return (
      <div className="space-y-4">
        {/* Date Range Filter */}
        <div className="flex items-center gap-2">
          <Label>Time Range:</Label>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32" data-testid="select-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* CTA Clicks and Outbound Clicks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="text-center p-6 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20">
            <div className="text-5xl mb-2">🎯</div>
            <div className="text-3xl font-bold mb-1" data-testid="text-cta-clicks">
              {metrics?.clicks || 0}
            </div>
            <div className="text-sm text-muted-foreground">
              CTA Clicks
            </div>
          </div>
          <div className="text-center p-6 rounded-lg bg-gradient-to-br from-indigo-500/10 to-cyan-500/10 border border-indigo-500/20">
            <div className="text-5xl mb-2">👆</div>
            <div className="text-3xl font-bold mb-1" data-testid="text-outbound-clicks">
              {metrics?.outboundClicks || 0}
            </div>
            <div className="text-sm text-muted-foreground">
              Outbound Clicks
            </div>
          </div>
        </div>

        {/* Upgrade to Pro CTA */}
        <div className="text-center p-4 bg-muted/50 rounded-lg">
          <p className="text-sm text-muted-foreground mb-2">
            Want to see conversions, revenue, and CVR?
          </p>
          <Button variant="outline" size="sm" className="gap-2" data-testid="button-upgrade-to-pro-metrics">
            <Crown className="w-3 h-3" />
            Upgrade to Pro
          </Button>
        </div>
      </div>
    );
  }

  // Pro plan: Show full metrics
  const conversionRate = metrics?.clicks > 0 
    ? ((metrics?.conversions || 0) / metrics.clicks * 100).toFixed(2)
    : "0.00";

  return (
    <div className="space-y-4">
      {/* Date Range Filter */}
      <div className="flex items-center gap-2">
        <Label>Time Range:</Label>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-32" data-testid="select-date-range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Full Metrics Grid - Expanded to 5 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* CTA Clicks */}
        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20">
          <div className="text-4xl mb-2">🎯</div>
          <div className="text-2xl font-bold mb-1" data-testid="text-cta-clicks">
            {metrics?.clicks || 0}
          </div>
          <div className="text-sm text-muted-foreground">
            CTA Clicks
          </div>
        </div>

        {/* Conversions */}
        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20">
          <div className="text-4xl mb-2">✅</div>
          <div className="text-2xl font-bold mb-1" data-testid="text-conversions">
            {metrics?.conversions || 0}
          </div>
          <div className="text-sm text-muted-foreground">
            Conversions
          </div>
        </div>

        {/* Revenue */}
        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20">
          <div className="text-4xl mb-2">💰</div>
          <div className="text-2xl font-bold mb-1" data-testid="text-revenue">
            ${((metrics?.revenueCents || 0) / 100).toFixed(2)}
          </div>
          <div className="text-sm text-muted-foreground">
            Revenue
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20">
          <div className="text-4xl mb-2">📈</div>
          <div className="text-2xl font-bold mb-1" data-testid="text-cvr">
            {conversionRate}%
          </div>
          <div className="text-sm text-muted-foreground">
            Conversion Rate
          </div>
        </div>

        {/* Outbound Clicks */}
        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-indigo-500/10 to-cyan-500/10 border border-indigo-500/20">
          <div className="text-4xl mb-2">👆</div>
          <div className="text-2xl font-bold mb-1" data-testid="text-outbound-clicks">
            {metrics?.outboundClicks || 0}
          </div>
          <div className="text-sm text-muted-foreground">
            Outbound Clicks
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, logout, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("wall");
  
  // Modal states
  const [showEmbedModal, setShowEmbedModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showPostLimitModal, setShowPostLimitModal] = useState(false);
  const [showLayoutLockedModal, setShowLayoutLockedModal] = useState(false);
  const [showAddPostModal, setShowAddPostModal] = useState(false);
  const [showEditPostModal, setShowEditPostModal] = useState(false);
  const [showDeleteWallModal, setShowDeleteWallModal] = useState(false);
  
  // Form states
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  
  // New post form
  const [newPost, setNewPost] = useState({
    content: "",
    author: "",
    source: "twitter",
    imageUrl: "",
    sourceUrl: "",
    productTag: ""
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  // Fetch user's wall
  const { data: wall, isLoading: wallLoading } = useQuery<WallWithPosts>({
    queryKey: ["/api/walls/my-wall"],
    enabled: isAuthenticated,
  });

  // Fetch user's posts
  const { data: postsData, isLoading: postsLoading } = useQuery<{ posts: Post[] }>({
    queryKey: ["/api/posts"],
    enabled: isAuthenticated,
  });

  // Update wall mutation
  const updateWallMutation = useMutation({
    mutationFn: async (updates: Partial<Wall>) => {
      if (!wall) return;
      const res = await apiRequest("PATCH", `/api/walls/${wall.id}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/walls/my-wall"] });
      toast({ title: "Wall updated successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to update wall", variant: "destructive" });
    },
  });

  // Add post mutation
  const addPostMutation = useMutation({
    mutationFn: async (postData: typeof newPost) => {
      const res = await apiRequest("POST", "/api/posts", postData);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to add post");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/walls/my-wall"] });
      setShowAddPostModal(false);
      setNewPost({
        content: "",
        author: "",
        source: "twitter",
        imageUrl: "",
        sourceUrl: "",
        productTag: ""
      });
      toast({ title: "Post added successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  // Frontend enforcement: Check post limit before opening add post modal
  const handleAddPostClick = () => {
    if (currentPostCount >= limits.posts) {
      setShowPostLimitModal(true);
      return;
    }
    setShowAddPostModal(true);
  };

  // Delete post mutation
  const deletePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      const res = await apiRequest("DELETE", `/api/posts/${postId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/walls/my-wall"] });
      toast({ title: "Post deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete post", variant: "destructive" });
    },
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleLayoutChange = (layout: string) => {
    const userPlan = user?.plan || "free";
    if (userPlan === "free" && layout !== "grid") {
      setShowLayoutLockedModal(true);
      return;
    }
    updateWallMutation.mutate({ layout });
  };

  const copyEmbedCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedEmbed(true);
    setTimeout(() => setCopiedEmbed(false), 2000);
  };

  const getPlanBadge = (plan: string) => {
    const colors = {
      free: "bg-gray-500/10 text-gray-600 dark:text-gray-400",
      creator: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      pro: "bg-purple-500/10 text-purple-600 dark:text-purple-400"
    };
    return colors[plan as keyof typeof colors] || colors.free;
  };

  const getPlanLimits = () => {
    const limits = {
      free: { walls: 1, posts: 5 },
      creator: { walls: Infinity, posts: 100 },
      pro: { walls: Infinity, posts: Infinity }
    };
    const plan = (user?.plan || "free") as keyof typeof limits;
    return limits[plan] || limits.free;
  };

  const currentPostCount = postsData?.posts?.length || 0;
  const limits = getPlanLimits();

  if (!isAuthenticated || !user) {
    return null;
  }

  const scriptEmbed = wall ? `<script src="${window.location.origin}/embed.js?slug=${wall.slug}"></script>` : "";
  const iframeEmbed = wall ? `<iframe src="${window.location.origin}/embed/${wall.slug}" width="100%" height="600px" frameborder="0"></iframe>` : "";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50 backdrop-blur-sm bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <LayoutGrid className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                ProofWall
              </span>
              <Badge className={`ml-3 ${getPlanBadge(user.plan || "free")}`} data-testid="badge-plan">
                {(user.plan || "free").toUpperCase()}
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              {(user.plan || "free") === "free" && (
                <Button 
                  onClick={() => setShowUpgradeModal(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                  data-testid="button-upgrade"
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2" data-testid="button-user-menu">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-medium">
                        {user.name?.split(' ').map(n => n[0]).join('').toUpperCase() || user.email[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b">
                    <p className="font-medium" data-testid="text-user-name">{user.name}</p>
                    <p className="text-sm text-muted-foreground" data-testid="text-user-email">{user.email}</p>
                  </div>
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive" data-testid="button-logout">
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="wall" className="gap-2" data-testid="tab-my-wall">
              <LayoutGrid className="w-4 h-4" />
              My Wall
            </TabsTrigger>
            <TabsTrigger value="posts" className="gap-2" data-testid="tab-my-posts">
              <FileText className="w-4 h-4" />
              My Posts
            </TabsTrigger>
            <TabsTrigger value="billing" className="gap-2" data-testid="tab-billing">
              <CreditCard className="w-4 h-4" />
              Billing
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2" data-testid="tab-settings">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* My Wall Tab */}
          <TabsContent value="wall" className="space-y-6">
            {/* Engagement Stats Card */}
            {wall && (
              <Card className="border-electric-blue/20">
                <CardHeader>
                  <CardTitle className="text-xl">Engagement Stats</CardTitle>
                  <p className="text-muted-foreground text-sm">
                    Track how visitors interact with your wall
                  </p>
                </CardHeader>
                <CardContent>
                  {(user.plan || "free") === "free" ? (
                    <div className="text-center py-8 space-y-4">
                      <div className="flex justify-center gap-8 text-4xl mb-4 opacity-50">
                        <div className="text-center">
                          <div>🔥</div>
                          <div className="text-sm text-muted-foreground mt-2">???</div>
                        </div>
                        <div className="text-center">
                          <div>👀</div>
                          <div className="text-sm text-muted-foreground mt-2">???</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-muted-foreground">
                          We're collecting engagement data, but you need Creator or Pro to view it!
                        </p>
                        <Button 
                          onClick={() => {
                            setShowUpgradeModal(true);
                            setActiveTab("billing");
                          }}
                          className="gap-2"
                          data-testid="button-upgrade-for-stats"
                        >
                          <Crown className="w-4 h-4" />
                          Upgrade to View Stats
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-6">
                        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/20">
                          <div className="text-5xl mb-2">🔥</div>
                          <div className="text-3xl font-bold mb-1" data-testid="text-heat-count">
                            {wall.heatCount || 0}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Fire reactions
                          </div>
                          <div className="text-xs text-muted-foreground mt-2">
                            One per visitor per day
                          </div>
                        </div>
                        <div className="text-center p-6 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20">
                          <div className="text-5xl mb-2">👀</div>
                          <div className="text-3xl font-bold mb-1" data-testid="text-view-count">
                            {wall.viewCount || 0}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Views
                          </div>
                          <div className="text-xs text-muted-foreground mt-2">
                            Unique sessions
                          </div>
                        </div>
                      </div>
                      
                      {user.plan === "pro" && (
                        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-electric-blue" />
                              <span className="font-medium">Show stats on public embed</span>
                              <Badge variant="secondary" className="text-xs">
                                <Crown className="w-3 h-3 mr-1" />
                                Pro Only
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Display fire and view counts on your embedded wall
                            </p>
                          </div>
                          <Switch
                            checked={wall.showStatsOnEmbed || false}
                            onCheckedChange={(checked) => 
                              updateWallMutation.mutate({ showStatsOnEmbed: checked })
                            }
                            data-testid="switch-show-stats-on-embed"
                          />
                        </div>
                      )}
                      
                      {user.plan === "creator" && (
                        <div className="text-center p-4 bg-muted/50 rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            Want to show these stats publicly on your embed?
                          </p>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="mt-2 gap-2"
                            onClick={() => {
                              setShowUpgradeModal(true);
                              setActiveTab("billing");
                            }}
                            data-testid="button-upgrade-to-pro"
                          >
                            <Crown className="w-3 h-3" />
                            Upgrade to Pro
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">Wall Settings</CardTitle>
                    <p className="text-muted-foreground mt-1">
                      Customize your ProofWall appearance and embed it on your site
                    </p>
                  </div>
                  <Button 
                    onClick={() => setShowEmbedModal(true)}
                    className="gap-2"
                    data-testid="button-get-embed-code"
                  >
                    <Code className="w-4 h-4" />
                    Get Embed Code
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {wallLoading ? (
                  <div className="space-y-4">
                    <div className="h-10 bg-muted rounded animate-pulse" />
                    <div className="h-10 bg-muted rounded animate-pulse" />
                  </div>
                ) : wall ? (
                  <>
                    <div className="space-y-2">
                      <Label>Wall Title</Label>
                      <Input
                        value={wall.title}
                        onChange={(e) => updateWallMutation.mutate({ title: e.target.value })}
                        placeholder="My ProofWall"
                        data-testid="input-wall-title"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Public URL</Label>
                      <div className="flex gap-2">
                        <Input
                          value={`${window.location.origin}/embed/${wall.slug}`}
                          readOnly
                          className="font-mono text-sm"
                          data-testid="input-wall-url"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => window.open(`/embed/${wall.slug}`, "_blank")}
                          data-testid="button-preview-wall"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Theme</Label>
                      <Select
                        value={wall.theme}
                        onValueChange={(theme) => updateWallMutation.mutate({ theme })}
                      >
                        <SelectTrigger data-testid="select-theme">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="dark">Dark</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Layout</Label>
                        {(user.plan || "free") === "free" && (
                          <Badge variant="secondary" className="text-xs">
                            <Crown className="w-3 h-3 mr-1" />
                            Upgrade to unlock
                          </Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <Button
                          variant={wall.layout === "grid" ? "default" : "outline"}
                          className="flex-col h-auto py-4"
                          onClick={() => handleLayoutChange("grid")}
                          data-testid="button-layout-grid"
                        >
                          <LayoutGrid className="w-6 h-6 mb-2" />
                          <span className="text-sm">Grid</span>
                        </Button>
                        <Button
                          variant={wall.layout === "masonry" ? "default" : "outline"}
                          className="flex-col h-auto py-4"
                          onClick={() => handleLayoutChange("masonry")}
                          data-testid="button-layout-masonry"
                        >
                          <Layout className="w-6 h-6 mb-2" />
                          <span className="text-sm">Masonry</span>
                          {(user.plan || "free") === "free" && (
                            <span className="text-xs text-muted-foreground mt-1">🔒</span>
                          )}
                        </Button>
                        <Button
                          variant={wall.layout === "list" ? "default" : "outline"}
                          className="flex-col h-auto py-4"
                          onClick={() => handleLayoutChange("list")}
                          data-testid="button-layout-list"
                        >
                          <FileText className="w-6 h-6 mb-2" />
                          <span className="text-sm">List</span>
                          {(user.plan || "free") === "free" && (
                            <span className="text-xs text-muted-foreground mt-1">🔒</span>
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                      <div className="space-y-0.5">
                        <Label>Published</Label>
                        <p className="text-sm text-muted-foreground">Make your wall visible to the public</p>
                      </div>
                      <Switch
                        checked={wall.isPublished}
                        onCheckedChange={(isPublished) => updateWallMutation.mutate({ isPublished })}
                        data-testid="switch-published"
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No wall found</p>
                )}
              </CardContent>
            </Card>

            {/* Sales Attribution Card */}
            {wall && (
              <Card className="border-green-500/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        🎯 Sales Attribution
                        {(user.plan === "creator" || user.plan === "pro") && (
                          <Badge variant="secondary" className="text-xs">
                            <Crown className="w-3 h-3 mr-1" />
                            {user.plan === "pro" ? "Full Access" : "CTA Clicks"}
                          </Badge>
                        )}
                      </CardTitle>
                      <p className="text-muted-foreground mt-1">
                        Track how many orders and revenue your ProofWall drives
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {(user.plan || "free") === "free" ? (
                    <div className="text-center py-8 space-y-4">
                      <div className="text-6xl mb-4">💰</div>
                      <div className="space-y-2">
                        <p className="text-lg font-medium">Unlock Sales Attribution</p>
                        <p className="text-muted-foreground">
                          See exactly how many orders and revenue your ProofWall generates
                        </p>
                        <Button 
                          onClick={() => {
                            setShowUpgradeModal(true);
                            setActiveTab("billing");
                          }}
                          className="gap-2 mt-4"
                          data-testid="button-upgrade-for-attribution"
                        >
                          <Crown className="w-4 h-4" />
                          Upgrade to Creator
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* CTA Settings */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Call-to-Action URL</Label>
                          <Input
                            value={wall.ctaUrl || ""}
                            onChange={(e) => updateWallMutation.mutate({ ctaUrl: e.target.value })}
                            placeholder="https://yourstore.com"
                            data-testid="input-cta-url"
                          />
                          <p className="text-xs text-muted-foreground">
                            Where should visitors go when they click the CTA button?
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label>CTA Button Text</Label>
                          <Input
                            value={wall.ctaText || "Shop Now"}
                            onChange={(e) => updateWallMutation.mutate({ ctaText: e.target.value })}
                            placeholder="Shop Now"
                            data-testid="input-cta-text"
                          />
                        </div>

                        {wall.ctaUrl && (
                          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <p className="text-sm text-blue-400 flex items-center gap-2">
                              <Check className="w-4 h-4" />
                              CTA button will appear on your ProofWall embed
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Conversion Tracking Snippet */}
                      <div className="space-y-4 pt-6 border-t">
                        <div>
                          <h3 className="font-semibold text-lg mb-2">📋 Conversion Tracking Snippet</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Add this code to your order confirmation / thank-you page to track conversions
                          </p>
                        </div>

                        <div className="relative">
                          <Textarea
                            readOnly
                            value={`<!-- ProofWall Conversion Tracking -->
<script>
  (function() {
    try {
      // Read attribution session from localStorage
      const sessionData = localStorage.getItem('proofwall_session');
      if (!sessionData) return;
      
      // Parse session data with error handling
      let session;
      try {
        session = JSON.parse(sessionData);
      } catch (parseError) {
        console.warn('ProofWall: Invalid session data, clearing');
        localStorage.removeItem('proofwall_session');
        return;
      }
      
      // Validate required session fields
      if (!session.token || !session.expiresAt) {
        console.warn('ProofWall: Incomplete session data, clearing');
        localStorage.removeItem('proofwall_session');
        return;
      }
      
      // Check if session is still valid (24h window)
      if (new Date(session.expiresAt) < new Date()) {
        localStorage.removeItem('proofwall_session');
        return;
      }
      
      // CUSTOMIZE: Replace with your actual order data
      const orderData = {
        orderId: 'ORDER_12345',           // Your unique order ID
        subtotalCents: 9999,               // Order total in cents (e.g., $99.99 = 9999)
        currency: 'USD'                    // Currency code
      };
      
      // Track conversion (keep session on failure for retry)
      fetch('${window.location.origin}/api/attribution/conversion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionToken: session.token,
          orderId: orderData.orderId,
          subtotalCents: orderData.subtotalCents,
          currency: orderData.currency
        })
      }).then(function(response) {
        if (response.ok) {
          // Clear session only after successful conversion
          localStorage.removeItem('proofwall_session');
        } else {
          console.warn('ProofWall: Server error', response.status);
        }
      }).catch(function(err) {
        // Network error - keep session for retry on page reload
        console.error('ProofWall tracking error:', err);
      });
    } catch (err) {
      console.error('ProofWall conversion tracking error:', err);
    }
  })();
</script>`}
                            className="font-mono text-xs h-64 resize-none"
                            data-testid="textarea-conversion-snippet"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                document.querySelector('[data-testid="textarea-conversion-snippet"]')?.value || ""
                              );
                              toast({ title: "Snippet copied to clipboard!" });
                            }}
                            data-testid="button-copy-snippet"
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copy
                          </Button>
                        </div>

                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 space-y-2">
                          <p className="text-sm font-medium text-yellow-400">⚠️ Important Setup Notes:</p>
                          <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                            <li>Replace <code className="bg-muted px-1 rounded">ORDER_12345</code> with your actual order ID</li>
                            <li>Set <code className="bg-muted px-1 rounded">subtotalCents</code> to the order total in cents</li>
                            <li>This snippet must be on the order confirmation page (after payment)</li>
                            <li>Only conversions within 24 hours of clicking your CTA will be tracked</li>
                          </ul>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Attribution Metrics Panel */}
            {wall && (user.plan === "creator" || user.plan === "pro") && (
              <Card className="border-purple-500/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        📊 Attribution Metrics
                        <Badge variant="secondary" className="text-xs">
                          <Crown className="w-3 h-3 mr-1" />
                          {user.plan === "pro" ? "Full Access" : "CTA Clicks Only"}
                        </Badge>
                      </CardTitle>
                      <p className="text-muted-foreground mt-1">
                        Performance data for your ProofWall
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <AttributionMetrics wallId={wall.id} userPlan={user.plan || "free"} />
                </CardContent>
              </Card>
            )}

            {/* Wall Preview */}
            {wall && (
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {wall.posts?.slice(0, 6).map((post) => (
                      <div key={post.id} className="bg-muted rounded-lg p-4 space-y-3" data-testid={`preview-post-${post.id}`}>
                        {post.imageUrl && (
                          <img src={post.imageUrl} alt="" className="w-full h-40 object-cover rounded" />
                        )}
                        <p className="text-sm">{post.content}</p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>@{post.author}</span>
                          <Badge variant="secondary">{post.source}</Badge>
                        </div>
                      </div>
                    ))}
                    {(!wall.posts || wall.posts.length === 0) && (
                      <div className="col-span-full text-center py-12 text-muted-foreground">
                        <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No posts yet. Add your first post to get started!</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* My Posts Tab */}
          <TabsContent value="posts" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">My Posts</CardTitle>
                    <p className="text-muted-foreground mt-1">
                      {currentPostCount} of {limits.posts === Infinity ? "unlimited" : limits.posts} posts used
                    </p>
                  </div>
                  <Button 
                    onClick={handleAddPostClick}
                    className="gap-2"
                    data-testid="button-add-post"
                  >
                    <Plus className="w-4 h-4" />
                    Add Post
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {postsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 bg-muted rounded animate-pulse" />
                    ))}
                  </div>
                ) : postsData?.posts && postsData.posts.length > 0 ? (
                  <div className="space-y-4">
                    {postsData.posts.map((post) => (
                      <div key={post.id} className="flex gap-4 p-4 bg-muted rounded-lg" data-testid={`post-${post.id}`}>
                        {post.imageUrl && (
                          <img src={post.imageUrl} alt="" className="w-20 h-20 object-cover rounded flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div>
                              <p className="font-medium">@{post.author}</p>
                              <Badge variant="secondary" className="text-xs mt-1">{post.source}</Badge>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingPost(post);
                                  setShowEditPostModal(true);
                                }}
                                data-testid={`button-edit-${post.id}`}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deletePostMutation.mutate(post.id)}
                                data-testid={`button-delete-${post.id}`}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{post.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="mb-4">No posts yet</p>
                    <Button onClick={handleAddPostClick} data-testid="button-add-first-post">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Your First Post
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Free Plan */}
              <Card className={user.plan === "free" ? "border-2 border-primary" : ""}>
                <CardHeader>
                  <CardTitle>Free</CardTitle>
                  <div className="text-3xl font-bold">$0<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      1 wall
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Up to 5 posts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Grid layout only
                    </li>
                    <li className="flex items-center gap-2 text-muted-foreground">
                      ProofWall branding
                    </li>
                  </ul>
                  {(user.plan || "free") === "free" && (
                    <Badge className="w-full justify-center">Current Plan</Badge>
                  )}
                </CardContent>
              </Card>

              {/* Creator Plan */}
              <Card className={user.plan === "creator" ? "border-2 border-primary" : ""}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Creator
                    <Badge className="bg-blue-500/10 text-blue-600">Popular</Badge>
                  </CardTitle>
                  <div className="text-3xl font-bold">$9<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Unlimited walls
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Up to 100 posts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      All layout options
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      No ProofWall branding
                    </li>
                  </ul>
                  {(user.plan || "free") === "creator" ? (
                    <Badge className="w-full justify-center">Current Plan</Badge>
                  ) : (
                    <Button className="w-full" data-testid="button-upgrade-creator">
                      Upgrade to Creator
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Pro Plan */}
              <Card className={user.plan === "pro" ? "border-2 border-primary" : ""}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Pro
                    <Crown className="w-4 h-4 text-purple-500" />
                  </CardTitle>
                  <div className="text-3xl font-bold">$29<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Everything in Creator
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Unlimited posts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Analytics dashboard
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Custom domain
                    </li>
                  </ul>
                  {(user.plan || "free") === "pro" ? (
                    <Badge className="w-full justify-center">Current Plan</Badge>
                  ) : (
                    <Button className="w-full bg-gradient-to-r from-blue-500 to-purple-600" data-testid="button-upgrade-pro">
                      Upgrade to Pro
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Wall Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Change Wall Slug</Label>
                  <p className="text-sm text-muted-foreground">
                    Your current slug: <code className="bg-muted px-2 py-1 rounded">{wall?.slug}</code>
                  </p>
                  <div className="flex gap-2">
                    <Input
                      placeholder="new-slug"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      data-testid="input-new-slug"
                    />
                    <Button 
                      onClick={() => {
                        if (newSlug && wall) {
                          updateWallMutation.mutate({ slug: newSlug });
                          setNewSlug("");
                        }
                      }}
                      data-testid="button-update-slug"
                    >
                      Update
                    </Button>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-destructive mb-2">Danger Zone</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Permanently delete your wall and all associated posts. This action cannot be undone.
                  </p>
                  <Button 
                    variant="destructive" 
                    onClick={() => setShowDeleteWallModal(true)}
                    data-testid="button-delete-wall"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Wall
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Embed Code Modal */}
      <Dialog open={showEmbedModal} onOpenChange={setShowEmbedModal}>
        <DialogContent className="max-w-2xl" data-testid="modal-embed-code">
          <DialogHeader>
            <DialogTitle>Embed Your ProofWall</DialogTitle>
            <DialogDescription>
              Copy and paste this code into your website to display your ProofWall
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Script Embed (Recommended)</Label>
              <div className="relative">
                <pre className="bg-muted p-4 rounded text-sm overflow-x-auto font-mono">
                  {scriptEmbed}
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute top-2 right-2"
                  onClick={() => copyEmbedCode(scriptEmbed)}
                  data-testid="button-copy-script"
                >
                  {copiedEmbed ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div>
              <Label className="mb-2 block">iFrame Embed</Label>
              <div className="relative">
                <pre className="bg-muted p-4 rounded text-sm overflow-x-auto font-mono">
                  {iframeEmbed}
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute top-2 right-2"
                  onClick={() => copyEmbedCode(iframeEmbed)}
                  data-testid="button-copy-iframe"
                >
                  {copiedEmbed ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Post Modal */}
      <Dialog open={showAddPostModal} onOpenChange={setShowAddPostModal}>
        <DialogContent data-testid="modal-add-post">
          <DialogHeader>
            <DialogTitle>Add New Post</DialogTitle>
            <DialogDescription>
              Add customer testimonial, review, or social post to your wall
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Author / Username</Label>
              <Input
                placeholder="@johndoe"
                value={newPost.author}
                onChange={(e) => setNewPost({ ...newPost, author: e.target.value })}
                data-testid="input-post-author"
              />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                placeholder="This product is amazing! Highly recommend..."
                value={newPost.content}
                onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                rows={4}
                data-testid="input-post-content"
              />
            </div>
            <div className="space-y-2">
              <Label>Source Platform</Label>
              <Select
                value={newPost.source}
                onValueChange={(source) => setNewPost({ ...newPost, source })}
              >
                <SelectTrigger data-testid="select-post-source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="twitter">Twitter/X</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="testimonial">Testimonial</SelectItem>
                  <SelectItem value="wallet">Wallet Connect</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Image URL (optional)</Label>
              <Input
                placeholder="https://example.com/image.jpg"
                value={newPost.imageUrl}
                onChange={(e) => setNewPost({ ...newPost, imageUrl: e.target.value })}
                data-testid="input-post-image"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddPostModal(false)} data-testid="button-cancel-add">
              Cancel
            </Button>
            <Button 
              onClick={() => {
                // Double-check limit before submitting (in case they bypassed the modal check)
                if (currentPostCount >= limits.posts) {
                  setShowAddPostModal(false);
                  setShowPostLimitModal(true);
                  return;
                }
                addPostMutation.mutate(newPost);
              }}
              disabled={!newPost.author || !newPost.content || addPostMutation.isPending}
              data-testid="button-confirm-add"
            >
              {addPostMutation.isPending ? "Adding..." : "Add Post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Post Limit Modal */}
      <Dialog open={showPostLimitModal} onOpenChange={setShowPostLimitModal}>
        <DialogContent data-testid="modal-post-limit">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              Post Limit Reached
            </DialogTitle>
            <DialogDescription>
              You've reached your {limits.posts} post limit on the {(user.plan || "free").toUpperCase()} plan.
              Upgrade to add more posts!
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <p className="font-semibold">Upgrade to Creator ($9/mo) for:</p>
            <ul className="space-y-1 text-sm ml-4">
              <li>• Up to 100 posts</li>
              <li>• Unlimited walls</li>
              <li>• All layout options</li>
              <li>• No branding</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPostLimitModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => {
                setShowPostLimitModal(false);
                setActiveTab("billing");
              }}
              className="bg-gradient-to-r from-blue-500 to-purple-600"
              data-testid="button-upgrade-from-limit"
            >
              View Plans
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Layout Locked Modal */}
      <Dialog open={showLayoutLockedModal} onOpenChange={setShowLayoutLockedModal}>
        <DialogContent data-testid="modal-layout-locked">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-purple-500" />
              Layout Locked
            </DialogTitle>
            <DialogDescription>
              Advanced layouts are available on Creator and Pro plans
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted p-4 rounded-lg">
            <p className="font-semibold mb-2">Unlock with Creator ($9/mo):</p>
            <ul className="space-y-1 text-sm ml-4">
              <li>• Masonry grid layout</li>
              <li>• Auto-scroll feed layout</li>
              <li>• Floating sidebar widget</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLayoutLockedModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => {
                setShowLayoutLockedModal(false);
                setActiveTab("billing");
              }}
              data-testid="button-upgrade-from-layout"
            >
              Upgrade Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade Modal */}
      <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
        <DialogContent className="max-w-3xl" data-testid="modal-upgrade">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <Sparkles className="w-6 h-6 text-yellow-500" />
              Upgrade Your ProofWall
            </DialogTitle>
            <DialogDescription>
              Choose the plan that's right for you
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border-2 border-blue-500 rounded-lg p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold">Creator</h3>
                <div className="text-3xl font-bold mt-2">$9<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Unlimited walls
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Up to 100 posts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  All layouts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  No branding
                </li>
              </ul>
              <Button className="w-full" data-testid="button-select-creator">
                Select Creator
              </Button>
            </div>
            <div className="border-2 border-purple-500 rounded-lg p-6 space-y-4 bg-gradient-to-br from-purple-500/5 to-blue-500/5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold">Pro</h3>
                  <Crown className="w-5 h-5 text-purple-500" />
                </div>
                <div className="text-3xl font-bold mt-2">$29<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Everything in Creator
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Unlimited posts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Analytics
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  Custom domain
                </li>
              </ul>
              <Button className="w-full bg-gradient-to-r from-blue-500 to-purple-600" data-testid="button-select-pro">
                Select Pro
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Wall Modal */}
      <Dialog open={showDeleteWallModal} onOpenChange={setShowDeleteWallModal}>
        <DialogContent data-testid="modal-delete-wall">
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Wall?</DialogTitle>
            <DialogDescription>
              This will permanently delete your wall and all posts. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteWallModal(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                // Will implement this when user provides Stripe keys
                toast({ title: "Feature coming soon", description: "Wall deletion will be enabled after Stripe integration" });
                setShowDeleteWallModal(false);
              }}
              data-testid="button-confirm-delete-wall"
            >
              Delete Wall
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
