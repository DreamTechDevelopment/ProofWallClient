import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { AuthService, User } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string, company?: string) => Promise<boolean>;
  sendMagicLink: (email: string) => Promise<boolean>;
  verifyMagicLink: (token: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Check if user is already authenticated
    const token = AuthService.getToken();
    const storedUser = AuthService.getUser();
    
    if (token && storedUser) {
      setUser(storedUser);
    }
    
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await AuthService.login(email, password);
      
      if (response.success) {
        setUser(response.user);
        toast({
          title: "Welcome back!",
          description: "You have been successfully logged in.",
        });
        return true;
      } else {
        toast({
          title: "Login failed",
          description: "Invalid email or password.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error: any) {
      toast({
        title: "Login error",
        description: error.message || "An error occurred during login.",
        variant: "destructive",
      });
      return false;
    }
  };

  const signup = async (
    email: string,
    password: string,
    name: string,
    company?: string
  ): Promise<boolean> => {
    try {
      const response = await AuthService.signup(email, password, name, company);
      
      if (response.success) {
        setUser(response.user);
        toast({
          title: "Account created!",
          description: "Welcome to ProofWall. Your account has been created successfully.",
        });
        return true;
      } else {
        toast({
          title: "Signup failed",
          description: "Failed to create account. Please try again.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error: any) {
      toast({
        title: "Signup error",
        description: error.message || "An error occurred during signup.",
        variant: "destructive",
      });
      return false;
    }
  };

  const sendMagicLink = async (email: string): Promise<boolean> => {
    try {
      const response = await AuthService.sendMagicLink(email);
      
      if (response.success) {
        toast({
          title: "Magic link sent!",
          description: "Check your email for the login link.",
        });
        return true;
      } else {
        toast({
          title: "Failed to send magic link",
          description: "Please try again.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send magic link.",
        variant: "destructive",
      });
      return false;
    }
  };

  const verifyMagicLink = async (token: string): Promise<boolean> => {
    try {
      const response = await AuthService.verifyMagicLink(token);
      
      if (response.success) {
        setUser(response.user);
        toast({
          title: "Welcome!",
          description: "You have been successfully logged in via magic link.",
        });
        return true;
      } else {
        toast({
          title: "Invalid magic link",
          description: "The link may have expired or is invalid.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to verify magic link.",
        variant: "destructive",
      });
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthService.logout();
      setUser(null);
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
    } catch (error: any) {
      console.error("Logout error:", error);
      // Still clear local state even if API call fails
      AuthService.removeToken();
      setUser(null);
    }
  };

  const updateUser = (updatedUser: User): void => {
    setUser(updatedUser);
    AuthService.setUser(updatedUser);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    signup,
    sendMagicLink,
    verifyMagicLink,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
