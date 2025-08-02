import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Wallet, 
  CheckCircle, 
  AlertCircle,
  ExternalLink
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export function WalletConnection() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const verifyWalletMutation = useMutation({
    mutationFn: async ({ walletAddress, signature }: { walletAddress: string; signature: string }) => {
      await apiRequest("POST", "/api/wallet/verify", { walletAddress, signature });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: "Wallet connected successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const connectMetaMask = async () => {
    if (!window.ethereum) {
      toast({
        title: "MetaMask not found",
        description: "Please install MetaMask to connect your wallet",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsConnecting(true);
      
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      
      const walletAddress = accounts[0];
      
      // Sign a message to verify ownership
      const message = `Verify wallet ownership for RizeOS Network`;
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, walletAddress],
      });

      // Verify with backend
      await verifyWalletMutation.mutateAsync({ walletAddress, signature });
      setConnectedWallet(walletAddress);
      
    } catch (error: any) {
      console.error("MetaMask connection error:", error);
      toast({
        title: "Connection failed",
        description: error.message || "Failed to connect MetaMask wallet",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const connectPhantom = async () => {
    if (!window.solana || !window.solana.isPhantom) {
      toast({
        title: "Phantom not found",
        description: "Please install Phantom wallet to connect",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsConnecting(true);
      
      // Connect to Phantom
      const response = await window.solana.connect();
      const walletAddress = response.publicKey.toString();
      
      // Sign a message to verify ownership
      const message = new TextEncoder().encode(`Verify wallet ownership for RizeOS Network`);
      const signedMessage = await window.solana.signMessage(message, "utf8");
      const signature = Array.from(signedMessage.signature).join(',');

      // Verify with backend
      await verifyWalletMutation.mutateAsync({ walletAddress, signature });
      setConnectedWallet(walletAddress);
      
    } catch (error: any) {
      console.error("Phantom connection error:", error);
      toast({
        title: "Connection failed",
        description: error.message || "Failed to connect Phantom wallet",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Mock wallet status for demo (in real app, this would come from user data)
  const isWalletConnected = connectedWallet || false;

  if (isWalletConnected) {
    return (
      <Badge variant="secondary" className="flex items-center space-x-2 px-3 py-1">
        <CheckCircle className="w-3 h-3 text-green-500" />
        <span className="text-sm font-medium">
          {formatAddress(connectedWallet || "0x1234...5678")}
        </span>
        <div className="w-3 h-3 text-blue-500">Ξ</div>
      </Badge>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center space-x-2">
          <Wallet className="w-4 h-4" />
          <span className="hidden sm:inline">Connect Wallet</span>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Your Wallet</DialogTitle>
          <DialogDescription>
            Choose a wallet to connect to RizeOS Network. This enables Web3 payments and job posting.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          
          {/* MetaMask */}
          <Button
            variant="outline"
            className="w-full justify-start h-auto p-4"
            onClick={connectMetaMask}
            disabled={isConnecting || verifyWalletMutation.isPending}
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                <div className="w-5 h-5 bg-orange-500 rounded" />
              </div>
              <div className="text-left">
                <p className="font-medium">MetaMask</p>
                <p className="text-sm text-muted-foreground">Ethereum & Polygon</p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 ml-auto" />
          </Button>

          {/* Phantom */}
          <Button
            variant="outline"
            className="w-full justify-start h-auto p-4"
            onClick={connectPhantom}
            disabled={isConnecting || verifyWalletMutation.isPending}
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <div className="w-5 h-5 bg-purple-500 rounded" />
              </div>
              <div className="text-left">
                <p className="font-medium">Phantom</p>
                <p className="text-sm text-muted-foreground">Solana</p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 ml-auto" />
          </Button>
          
          {/* Security Notice */}
          <div className="flex items-start space-x-2 p-3 bg-blue-50 rounded-lg">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-900">Secure Connection</p>
              <p className="text-xs text-blue-700">
                Your wallet will only be used for payment verification. We never store your private keys.
              </p>
            </div>
          </div>
          
          {isConnecting && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Connecting wallet...
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Add type declarations for wallet objects
declare global {
  interface Window {
    ethereum?: any;
    solana?: any;
  }
}
