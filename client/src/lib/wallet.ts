import { ethers } from "ethers";

export interface WalletInfo {
  address: string;
  balance?: string;
  isConnected: boolean;
}

export class WalletService {
  private static provider: ethers.BrowserProvider | null = null;
  private static signer: ethers.JsonRpcSigner | null = null;

  static async isMetaMaskAvailable(): Promise<boolean> {
    return typeof window !== "undefined" && typeof window.ethereum !== "undefined";
  }

  static async connectMetaMask(): Promise<WalletInfo> {
    if (!await this.isMetaMaskAvailable()) {
      throw new Error("MetaMask is not installed. Please install MetaMask to continue.");
    }

    try {
      // Request account access
      await window.ethereum.request({ method: "eth_requestAccounts" });

      // Create provider and signer
      this.provider = new ethers.BrowserProvider(window.ethereum);
      this.signer = await this.provider.getSigner();

      const address = await this.signer.getAddress();
      const balance = await this.provider.getBalance(address);

      return {
        address,
        balance: ethers.formatEther(balance),
        isConnected: true,
      };
    } catch (error: any) {
      if (error.code === 4001) {
        throw new Error("User rejected the connection request");
      }
      throw new Error(`Failed to connect wallet: ${error.message}`);
    }
  }

  static async getConnectedWallet(): Promise<WalletInfo | null> {
    if (!await this.isMetaMaskAvailable()) {
      return null;
    }

    try {
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      
      if (accounts.length === 0) {
        return { address: "", isConnected: false };
      }

      if (!this.provider) {
        this.provider = new ethers.BrowserProvider(window.ethereum);
      }

      const balance = await this.provider.getBalance(accounts[0]);

      return {
        address: accounts[0],
        balance: ethers.formatEther(balance),
        isConnected: true,
      };
    } catch (error) {
      console.error("Failed to get wallet info:", error);
      return { address: "", isConnected: false };
    }
  }

  static async disconnect(): Promise<void> {
    this.provider = null;
    this.signer = null;
    // Note: MetaMask doesn't have a programmatic way to disconnect
    // Users need to disconnect from the MetaMask extension
  }

  static onAccountChange(callback: (accounts: string[]) => void): void {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", callback);
    }
  }

  static onChainChange(callback: (chainId: string) => void): void {
    if (window.ethereum) {
      window.ethereum.on("chainChanged", callback);
    }
  }

  static removeListeners(): void {
    if (window.ethereum) {
      window.ethereum.removeAllListeners("accountsChanged");
      window.ethereum.removeAllListeners("chainChanged");
    }
  }
}

// Extend Window interface for MetaMask
declare global {
  interface Window {
    ethereum?: any;
  }
}
