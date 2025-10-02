import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { authenticatedRequest } from "@/lib/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Users, Bell, ChevronDown, Camera, Unlink, Plus } from "lucide-react";
import { WalletModal } from "@/components/wallet-modal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

interface Session {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  createdAt: string;
  isCurrent: boolean;
}

export default function ProfilePage() {
  const { user, logout, updateUser, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [showWalletModal, setShowWalletModal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  // Fetch user sessions
  const { data: sessionsData } = useQuery<{ sessions: Session[] }>({
    queryKey: ["/api/user/sessions"],
    enabled: isAuthenticated,
  });

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      company: user?.company || "",
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async (data: ProfileForm) => {
      const response = await authenticatedRequest("PATCH", "/api/user/profile", data);
      return response.json();
    },
    onSuccess: (data) => {
      updateUser(data.user);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Session revocation mutation
  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await authenticatedRequest("DELETE", `/api/user/sessions/${sessionId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/sessions"] });
      toast({
        title: "Session revoked",
        description: "The session has been revoked successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to revoke session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const onProfileSubmit = async (data: ProfileForm) => {
    profileMutation.mutate(data);
  };

  const onPasswordSubmit = async (data: PasswordForm) => {
    // TODO: Implement password change API
    toast({
      title: "Feature coming soon",
      description: "Password change functionality will be available soon.",
    });
  };

  const revokeSession = (sessionId: string) => {
    revokeSessionMutation.mutate(sessionId);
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
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Dashboard
                </Link>
                <Link href="/profile" className="text-foreground font-medium border-b-2 border-primary pb-1">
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
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full"></span>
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
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Profile Settings</h1>
          <p className="text-muted-foreground">Manage your account information and preferences.</p>
        </div>

        {/* Profile Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <Card className="text-center">
              <CardContent className="p-6">
                <Avatar className="w-24 h-24 mx-auto mb-4">
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-3xl font-bold">
                    {user.name?.split(' ').map(n => n[0]).join('') || user.email[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <h3 className="text-xl font-bold text-foreground mb-1" data-testid="text-profile-name">{user.name}</h3>
                <p className="text-muted-foreground text-sm mb-4" data-testid="text-profile-email">{user.email}</p>
                <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Active Member</Badge>
                
                <div className="mt-6 pt-6 border-t border-border">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-muted-foreground">Member Since</span>
                    <span className="text-sm font-medium text-foreground" data-testid="text-member-since">
                      {user.memberSince ? new Date(user.memberSince).toLocaleDateString('en-US', { 
                        month: 'short', 
                        year: 'numeric' 
                      }) : 'Recently'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Account Type</span>
                    <span className="text-sm font-medium text-foreground">
                      {user.isAdmin ? 'Admin' : 'Pro'}
                    </span>
                  </div>
                </div>

                <Button variant="secondary" className="w-full mt-6" data-testid="button-change-avatar">
                  <Camera className="w-4 h-4 mr-2" />
                  Change Avatar
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Settings Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="profile-name">Name</Label>
                      <Input
                        id="profile-name"
                        {...profileForm.register("name")}
                        className="mt-2"
                        data-testid="input-profile-name"
                      />
                      {profileForm.formState.errors.name && (
                        <p className="text-sm text-destructive mt-1">
                          {profileForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="profile-company">Company</Label>
                      <Input
                        id="profile-company"
                        {...profileForm.register("company")}
                        className="mt-2"
                        data-testid="input-profile-company"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="profile-email">Email Address</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={user.email}
                      disabled
                      className="mt-2 bg-muted"
                      data-testid="input-profile-email"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                  </div>

                  <Button 
                    type="submit" 
                    disabled={profileMutation.isPending}
                    data-testid="button-save-profile"
                  >
                    {profileMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Wallet Connection */}
            <Card>
              <CardHeader>
                <CardTitle>Wallet Connection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {user.walletAddress ? (
                  <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                        <i className="fab fa-ethereum"></i>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">MetaMask</p>
                        <p className="text-sm text-muted-foreground font-mono" data-testid="text-wallet-address">
                          {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Connected</Badge>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground mb-4">No wallet connected</p>
                  </div>
                )}

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setShowWalletModal(true)}
                  data-testid="button-connect-wallet"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {user.walletAddress ? "Connect Another Wallet" : "Connect Wallet"}
                </Button>

                {user.walletAddress && (
                  <Button
                    variant="destructive"
                    className="w-full bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20"
                    data-testid="button-disconnect-wallet"
                  >
                    <Unlink className="w-4 h-4 mr-2" />
                    Disconnect Wallet
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Security Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Security</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                  <div>
                    <Label htmlFor="current-password">Current Password</Label>
                    <Input
                      id="current-password"
                      type="password"
                      {...passwordForm.register("currentPassword")}
                      className="mt-2"
                      data-testid="input-current-password"
                    />
                    {passwordForm.formState.errors.currentPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.currentPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      {...passwordForm.register("newPassword")}
                      className="mt-2"
                      data-testid="input-new-password"
                    />
                    {passwordForm.formState.errors.newPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                    <Input
                      id="confirm-new-password"
                      type="password"
                      {...passwordForm.register("confirmPassword")}
                      className="mt-2"
                      data-testid="input-confirm-new-password"
                    />
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" data-testid="button-update-password">
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Active Sessions */}
            <Card>
              <CardHeader>
                <CardTitle>Active Sessions</CardTitle>
                <p className="text-muted-foreground text-sm">Manage your active sessions across different devices.</p>
              </CardHeader>
              <CardContent className="space-y-3">
                {sessionsData?.sessions?.map((session) => (
                  <div key={session.id} className="flex items-center justify-between p-4 bg-background rounded-lg border border-border" data-testid={`session-${session.id}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <i className={`fas ${session.deviceInfo?.includes('Mobile') ? 'fa-mobile-alt' : session.deviceInfo?.includes('iPad') ? 'fa-tablet-alt' : 'fa-desktop'}`}></i>
                      </div>
                      <div>
                        <p className="font-medium text-foreground" data-testid={`text-device-${session.id}`}>
                          {session.deviceInfo || 'Unknown Device'}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-session-info-${session.id}`}>
                          {session.ipAddress} • {new Date(session.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {session.isCurrent ? (
                      <Badge variant="secondary" className="bg-chart-3/10 text-chart-3">Current</Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => revokeSession(session.id)}
                        className="text-destructive hover:text-destructive/80"
                        data-testid={`button-revoke-${session.id}`}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                )) || (
                  <div className="text-center py-4 text-muted-foreground">
                    No active sessions found
                  </div>
                )}

                {sessionsData?.sessions && sessionsData.sessions.length > 1 && (
                  <Button
                    variant="destructive"
                    className="w-full bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 mt-4"
                    data-testid="button-revoke-all"
                  >
                    Revoke All Other Sessions
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <WalletModal
        open={showWalletModal}
        onOpenChange={setShowWalletModal}
        onWalletConnected={() => {
          // Refresh user data to get updated wallet address
          queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
        }}
      />
    </div>
  );
}
