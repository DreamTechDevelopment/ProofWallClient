import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Check, X, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import type { PendingPost } from "@shared/schema";

export default function ModerationPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<string>("pending");

  // Fetch pending posts
  const { data: allPosts, isLoading } = useQuery<{ pendingPosts: PendingPost[] }>({
    queryKey: ["/api/pending-posts"],
  });

  const pendingPosts = (allPosts?.pendingPosts || []).filter(p => p.status === "pending");
  const approvedPosts = (allPosts?.pendingPosts || []).filter(p => p.status === "approved");
  const rejectedPosts = (allPosts?.pendingPosts || []).filter(p => p.status === "rejected");

  // Approve single post
  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pending-posts/${id}/approve`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-posts"] });
      toast({ title: "Post approved", description: "The post has been added to your content library" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to approve post", variant: "destructive" });
    },
  });

  // Reject single post
  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pending-posts/${id}/reject`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-posts"] });
      toast({ title: "Post rejected", description: "The post has been rejected" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reject post", variant: "destructive" });
    },
  });

  // Bulk approve
  const bulkApproveMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await apiRequest("POST", "/api/pending-posts/bulk-approve", { ids });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-posts"] });
      toast({ title: "Bulk approve complete", description: `Approved ${data.approvedCount} posts` });
      setSelectedIds(new Set());
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to bulk approve", variant: "destructive" });
    },
  });

  // Bulk reject
  const bulkRejectMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await apiRequest("POST", "/api/pending-posts/bulk-reject", { ids });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-posts"] });
      toast({ title: "Bulk reject complete", description: `Rejected ${data.rejectedCount} posts` });
      setSelectedIds(new Set());
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to bulk reject", variant: "destructive" });
    },
  });

  const toggleSelect = (id: string) => {
    const newSelection = new Set(selectedIds);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedIds(newSelection);
  };

  const selectAll = (posts: PendingPost[]) => {
    setSelectedIds(new Set(posts.map(p => p.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const renderPostCard = (post: PendingPost, showActions: boolean = true) => (
    <Card key={post.id} className="relative" data-testid={`card-pending-post-${post.id}`}>
      <CardContent className="p-4 space-y-3">
        {showActions && post.status === "pending" && (
          <div className="absolute top-2 left-2">
            <Checkbox
              checked={selectedIds.has(post.id)}
              onCheckedChange={() => toggleSelect(post.id)}
              data-testid={`checkbox-post-${post.id}`}
            />
          </div>
        )}
        
        {post.imageUrl && (
          <img 
            src={post.imageUrl} 
            alt="Post preview"
            className="w-full h-48 object-cover rounded-lg"
            data-testid={`img-pending-post-${post.id}`}
          />
        )}
        
        <div>
          {post.content && (
            <p className="text-sm text-muted-foreground mb-2">{post.content}</p>
          )}
          
          <div className="flex items-center gap-2 flex-wrap">
            {post.author && (
              <span className="text-xs font-medium">{post.author}</span>
            )}
            <Badge variant="outline" className="text-xs">{post.source}</Badge>
            {post.productTag && (
              <Badge variant="secondary" className="text-xs">🏷️ {post.productTag}</Badge>
            )}
          </div>
        </div>

        {showActions && post.status === "pending" && (
          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              className="flex-1 gap-1"
              onClick={() => approveMutation.mutate(post.id)}
              disabled={approveMutation.isPending}
              data-testid={`button-approve-${post.id}`}
            >
              <Check className="w-4 h-4" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 gap-1"
              onClick={() => rejectMutation.mutate(post.id)}
              disabled={rejectMutation.isPending}
              data-testid={`button-reject-${post.id}`}
            >
              <X className="w-4 h-4" />
              Reject
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-back-to-dashboard">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Moderation Queue</h1>
            <p className="text-muted-foreground">
              Review and manage pending content before it goes live
            </p>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <Card className="mb-6 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium" data-testid="text-selected-count">
                    {selectedIds.size} selected
                  </span>
                  <Button size="sm" variant="outline" onClick={deselectAll} data-testid="button-deselect-all">
                    Deselect All
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="gap-1"
                    onClick={() => bulkApproveMutation.mutate(Array.from(selectedIds))}
                    disabled={bulkApproveMutation.isPending}
                    data-testid="button-bulk-approve"
                  >
                    <Check className="w-4 h-4" />
                    Approve Selected
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => bulkRejectMutation.mutate(Array.from(selectedIds))}
                    disabled={bulkRejectMutation.isPending}
                    data-testid="button-bulk-reject"
                  >
                    <X className="w-4 h-4" />
                    Reject Selected
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="pending" data-testid="tab-pending">
              Pending ({pendingPosts.length})
            </TabsTrigger>
            <TabsTrigger value="approved" data-testid="tab-approved">
              Approved ({approvedPosts.length})
            </TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">
              Rejected ({rejectedPosts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-64 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : pendingPosts.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">No pending posts to review</p>
                </CardContent>
              </Card>
            ) : (
              <div>
                {pendingPosts.length > 0 && (
                  <div className="mb-4">
                    <Button size="sm" variant="outline" onClick={() => selectAll(pendingPosts)} data-testid="button-select-all-pending">
                      Select All
                    </Button>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingPosts.map(post => renderPostCard(post, true))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="approved">
            {approvedPosts.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">No approved posts yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {approvedPosts.map(post => renderPostCard(post, false))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="rejected">
            {rejectedPosts.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">No rejected posts</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rejectedPosts.map(post => renderPostCard(post, false))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
