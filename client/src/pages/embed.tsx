import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Flame,
  Eye,
  ExternalLink,
  Sparkles
} from "lucide-react";
import type { Wall, Post } from "@shared/schema";

interface WallPost {
  id: string;
  wallId: string;
  postId: string;
  createdAt: Date;
  post: Post;
}

interface WallWithPosts extends Wall {
  posts: WallPost[];
  ownerPlan: string;
}

export default function EmbedPage() {
  const [, params] = useRoute("/embed/:slug");
  const slug = params?.slug;
  const [hasAddedFire, setHasAddedFire] = useState(false);
  const [hasTrackedView, setHasTrackedView] = useState(false);

  // Fetch wall data
  const { data: wall, isLoading } = useQuery<WallWithPosts>({
    queryKey: ["/api/embed", slug],
    enabled: !!slug,
  });

  // Fetch wall customization (public - no auth needed)
  const { data: customizationData } = useQuery({
    queryKey: ["/api/walls", wall?.id, "customization-public"],
    enabled: !!wall?.id,
    queryFn: async () => {
      const res = await fetch(`/api/walls/slug/${slug}/customization`);
      if (!res.ok) return { customization: null };
      return res.json();
    },
  });

  // Track view on mount (once per session)
  useEffect(() => {
    if (!wall || hasTrackedView) return;
    
    const sessionKey = `view_tracked_${slug}`;
    const hasViewed = sessionStorage.getItem(sessionKey);
    
    if (!hasViewed) {
      fetch(`/api/walls/slug/${slug}/view`, { method: "POST" })
        .then(() => {
          sessionStorage.setItem(sessionKey, "true");
          setHasTrackedView(true);
          queryClient.invalidateQueries({ queryKey: ["/api/embed", slug] });
        })
        .catch(console.error);
    } else {
      setHasTrackedView(true);
    }
  }, [wall, slug, hasTrackedView]);

  // Add fire mutation
  const addFireMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/walls/slug/${slug}/fire`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/embed", slug] });
      setHasAddedFire(true);
      setTimeout(() => setHasAddedFire(false), 2000);
    },
  });

  const handleAddFire = () => {
    const fireKey = `fire_added_${slug}_${new Date().toDateString()}`;
    const hasAddedToday = localStorage.getItem(fireKey);
    
    if (hasAddedToday) {
      setHasAddedFire(true);
      setTimeout(() => setHasAddedFire(false), 2000);
      return;
    }
    
    addFireMutation.mutate();
    localStorage.setItem(fireKey, "true");
  };

  // Track outbound click when user clicks on post source link
  const handlePostClick = async (postId: string, sourceUrl: string) => {
    try {
      // Track the click (fire and forget)
      fetch(`/api/walls/slug/${slug}/outbound-click`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      }).catch(console.error);
      
      // Open the source URL
      window.open(sourceUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Outbound click tracking error:", error);
      // Still open the link even if tracking fails
      window.open(sourceUrl, "_blank", "noopener,noreferrer");
    }
  };

  // Handle CTA click with attribution tracking
  const handleCtaClick = async () => {
    if (!wall?.ctaUrl) return;
    
    try {
      // Track attribution click
      const res = await apiRequest("POST", "/api/attribution/click", {
        wallSlug: slug,
      });
      const data = await res.json();
      
      // Store session token
      if (data.success && data.sessionToken) {
        localStorage.setItem("proofwall_session", JSON.stringify({
          token: data.sessionToken,
          wallSlug: slug,
          expiresAt: data.expiresAt
        }));
      }
      
      // Build URL with optional UTM parameters
      const url = new URL(wall.ctaUrl);
      url.searchParams.set("utm_source", "proofwall");
      url.searchParams.set("utm_medium", "social-proof");
      url.searchParams.set("utm_campaign", slug || "unknown");
      
      // Redirect to merchant site (with security features)
      window.open(url.toString(), "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Attribution tracking error:", error);
      // Still redirect even if tracking fails
      window.open(wall.ctaUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!wall) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-white">Wall Not Found</h1>
          <p className="text-muted-foreground">This ProofWall doesn't exist or isn't published yet.</p>
        </div>
      </div>
    );
  }

  const posts = wall.posts || [];
  const isDark = wall.theme === "dark";
  const customization = customizationData?.customization;

  // Determine image shape class
  const getImageShapeClass = () => {
    if (!customization?.imageShape) return "rounded-lg";
    switch (customization.imageShape) {
      case "square": return "rounded-none";
      case "circle": return "rounded-full";
      case "rounded": return "rounded-lg";
      default: return "rounded-lg";
    }
  };

  return (
    <div 
      className="min-h-screen"
      style={{
        backgroundColor: customization?.backgroundColor || (isDark ? "#020617" : "#f8fafc"),
        color: customization?.textColor || (isDark ? "#ffffff" : "#0f172a"),
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 
            className="text-4xl font-bold mb-2"
            style={{
              color: customization?.textColor || (isDark ? "#ffffff" : "#0f172a"),
              fontFamily: customization?.fontFamily || "Inter",
            }}
          >
            {wall.title}
          </h1>
          <div className="flex items-center justify-center gap-4 mt-4 flex-wrap">
            {wall.ctaUrl && (
              <Button
                onClick={handleCtaClick}
                className="gap-2"
                size="lg"
                style={{
                  backgroundColor: customization?.primaryColor || "#3b82f6",
                  color: "#ffffff",
                }}
                data-testid="button-cta"
              >
                <ExternalLink className="w-4 h-4" />
                {wall.ctaText || "Shop Now"}
              </Button>
            )}
            
            <Button
              onClick={handleAddFire}
              disabled={addFireMutation.isPending}
              className="gap-2 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
              data-testid="button-add-fire"
            >
              <Flame className="w-4 h-4" />
              {hasAddedFire ? "🔥 Thanks!" : "Add 🔥 Fire"}
            </Button>
            
            {wall.showStatsOnEmbed && (
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="gap-1.5 px-3 py-1.5" data-testid="badge-heat-count">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  {wall.heatCount || 0} Fire
                </Badge>
                <Badge variant="secondary" className="gap-1.5 px-3 py-1.5" data-testid="badge-view-count">
                  <Eye className="w-3.5 h-3.5 text-blue-500" />
                  {wall.viewCount || 0} Views
                </Badge>
              </div>
            )}
          </div>
        </div>

        {/* Posts Grid */}
        {posts.length === 0 ? (
          <div className="text-center py-16">
            <Sparkles className={`w-16 h-16 mx-auto mb-4 ${isDark ? "text-slate-600" : "text-slate-400"}`} />
            <p className={`text-lg ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              No posts yet. Check back soon!
            </p>
          </div>
        ) : (
          <div 
            className={
              wall.layout === "grid" 
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                : wall.layout === "masonry"
                ? "columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6"
                : "space-y-6 max-w-2xl mx-auto"
            }
          >
            {posts.map((wallPost) => {
              const post = wallPost.post;
              return (
                <Card 
                  key={wallPost.id}
                  className={`${
                    wall.layout === "masonry" ? "break-inside-avoid mb-6" : ""
                  } ${isDark ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-200"}`}
                  data-testid={`card-post-${post.id}`}
                >
                  <CardContent className="p-4 space-y-3">
                    {post.imageUrl && (
                      <img 
                        src={post.imageUrl} 
                        alt={post.content || "Post image"}
                        className={`w-full h-48 object-cover ${getImageShapeClass()}`}
                        data-testid={`img-post-${post.id}`}
                      />
                    )}
                    
                    {post.content && (
                      <p className={`text-sm ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                        {post.content}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2">
                        {post.author && (
                          <span className={`text-sm font-medium ${isDark ? "text-slate-200" : "text-slate-900"}`}>
                            {post.author}
                          </span>
                        )}
                        {post.source && (
                          <Badge variant="outline" className="text-xs">
                            {post.source}
                          </Badge>
                        )}
                      </div>
                      
                      {post.sourceUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => handlePostClick(post.id, post.sourceUrl || "")}
                          data-testid={`button-source-${post.id}`}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    {post.productTag && (
                      <Badge variant="secondary" className="text-xs">
                        🏷️ {post.productTag}
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Footer - Only show "Powered by ProofWall" for free plan */}
        {wall.ownerPlan === "free" && (
          <div className="text-center mt-16 pb-8">
            <p className={`text-sm ${isDark ? "text-slate-500" : "text-slate-400"}`} data-testid="text-powered-by">
              Powered by{" "}
              <a 
                href="/" 
                className={`font-semibold ${isDark ? "text-electric-blue hover:text-electric-blue/80" : "text-blue-600 hover:text-blue-700"}`}
                data-testid="link-proofwall"
              >
                ProofWall
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
