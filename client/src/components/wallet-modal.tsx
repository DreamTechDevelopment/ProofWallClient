import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WalletService, WalletInfo } from "@/lib/wallet";
import { useToast } from "@/hooks/use-toast";
import { authenticatedRequest } from "@/lib/auth";

interface WalletModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWalletConnected?: (wallet: WalletInfo) => void;
}

export function WalletModal({ open, onOpenChange, onWalletConnected }: WalletModalProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();

  const connectMetaMask = async () => {
    setIsConnecting(true);
    
    try {
      const wallet = await WalletService.connectMetaMask();
      
      // Update user's wallet address in the backend
      await authenticatedRequest("PATCH", "/api/user/wallet", {
        walletAddress: wallet.address,
      });

      toast({
        title: "Wallet connected!",
        description: `Connected to ${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`,
      });

      onWalletConnected?.(wallet);
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Connection failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-foreground flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <i className="fas fa-wallet"></i>
            </div>
            Connect Wallet
          </DialogTitle>
        </DialogHeader>

        <p className="text-muted-foreground mb-6">
          Choose your preferred wallet to connect
        </p>

        <div className="space-y-3">
          <Button
            onClick={connectMetaMask}
            disabled={isConnecting}
            className="w-full p-4 h-auto flex items-center gap-4 justify-start bg-secondary text-secondary-foreground border border-border hover:bg-muted"
            data-testid="button-connect-metamask"
          >
            <div className="w-12 h-12 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
              <i className="fab fa-ethereum text-2xl"></i>
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-foreground">MetaMask</p>
              <p className="text-sm text-muted-foreground">Connect using MetaMask wallet</p>
            </div>
            {isConnecting ? (
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <i className="fas fa-chevron-right text-muted-foreground"></i>
            )}
          </Button>

          <Button
            disabled
            className="w-full p-4 h-auto flex items-center gap-4 justify-start bg-secondary text-secondary-foreground border border-border opacity-50 cursor-not-allowed"
          >
            <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <i className="fas fa-qrcode text-2xl"></i>
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-foreground">WalletConnect</p>
              <p className="text-sm text-muted-foreground">Coming soon</p>
            </div>
            <i className="fas fa-chevron-right text-muted-foreground"></i>
          </Button>

          <Button
            disabled
            className="w-full p-4 h-auto flex items-center gap-4 justify-start bg-secondary text-secondary-foreground border border-border opacity-50 cursor-not-allowed"
          >
            <div className="w-12 h-12 rounded-lg bg-chart-3/10 text-chart-3 flex items-center justify-center">
              <i className="fas fa-coins text-2xl"></i>
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-foreground">Coinbase Wallet</p>
              <p className="text-sm text-muted-foreground">Coming soon</p>
            </div>
            <i className="fas fa-chevron-right text-muted-foreground"></i>
          </Button>
        </div>

        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground text-center">
            <i className="fas fa-info-circle mr-1"></i>
            By connecting your wallet, you agree to our Terms of Service
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
