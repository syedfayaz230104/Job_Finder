import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Coins, 
  AlertTriangle, 
  CheckCircle,
  Loader2,
  X
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { insertJobSchema } from "@shared/schema";

const jobFormSchema = insertJobSchema.extend({
  skills: z.string().min(1, "At least one skill is required"),
}).omit({ userId: true });

type JobFormData = z.infer<typeof jobFormSchema>;

interface JobPostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function JobPostModal({ isOpen, onClose }: JobPostModalProps) {
  const [step, setStep] = useState<"form" | "payment" | "processing">("form");
  const [selectedCurrency, setSelectedCurrency] = useState<"ETH" | "MATIC" | "SOL">("ETH");
  const [jobId, setJobId] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<JobFormData>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      title: "",
      description: "",
      company: "",
      location: "",
      budget: "",
      skills: "",
    },
  });

  const createJobMutation = useMutation({
    mutationFn: async (data: JobFormData) => {
      const skillsArray = data.skills.split(",").map(s => s.trim()).filter(Boolean);
      const response = await apiRequest("POST", "/api/jobs", {
        ...data,
        skills: skillsArray,
      });
      return response.json();
    },
    onSuccess: (job) => {
      setJobId(job.id);
      setStep("payment");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async ({ transactionHash, currency }: { transactionHash: string; currency: string }) => {
      await apiRequest("POST", `/api/jobs/${jobId}/verify-payment`, {
        transactionHash,
        currency,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Success",
        description: "Payment verified! Your job has been posted successfully.",
      });
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Payment verification failed",
        description: error.message,
        variant: "destructive",
      });
      setStep("payment");
    },
  });

  const platformFees = {
    ETH: { amount: "0.001", usd: "~$2.50" },
    MATIC: { amount: "0.001", usd: "~$0.10" },
    SOL: { amount: "0.01", usd: "~$1.50" },
  };

  const handleClose = () => {
    form.reset();
    setStep("form");
    setJobId("");
    onClose();
  };

  const onSubmit = (data: JobFormData) => {
    createJobMutation.mutate(data);
  };

  const handlePayment = async () => {
    setStep("processing");
    
    try {
      // Simulate payment process
      if (selectedCurrency === "ETH" || selectedCurrency === "MATIC") {
        if (!window.ethereum) {
          throw new Error("MetaMask not found. Please install MetaMask to continue.");
        }

        // Request transaction
        const txHash = await window.ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            to: '0x742d35Cc6481C0532DA7E41D3F4A98B3Db5e1dE6', // Admin wallet
            value: '0x38D7EA4C68000', // 0.001 ETH in wei
            gas: '0x5208', // 21000 gas
          }],
        });

        await verifyPaymentMutation.mutateAsync({
          transactionHash: txHash,
          currency: selectedCurrency,
        });

      } else if (selectedCurrency === "SOL") {
        if (!window.solana) {
          throw new Error("Phantom wallet not found. Please install Phantom to continue.");
        }

        // For demo purposes, generate a mock transaction hash
        const mockTxHash = `solana_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        await verifyPaymentMutation.mutateAsync({
          transactionHash: mockTxHash,
          currency: selectedCurrency,
        });
      }

    } catch (error: any) {
      console.error("Payment error:", error);
      toast({
        title: "Payment failed",
        description: error.message || "Transaction failed. Please try again.",
        variant: "destructive",
      });
      setStep("payment");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Post a New Job</DialogTitle>
          <DialogDescription>
            {step === "form" && "Fill in the job details below"}
            {step === "payment" && "Choose payment method to publish your job"}
            {step === "processing" && "Processing your payment..."}
          </DialogDescription>
        </DialogHeader>

        {step === "form" && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Senior React Developer" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <FormControl>
                      <Input placeholder="Your company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="Remote / City, Country" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget Range</FormLabel>
                      <FormControl>
                        <Input placeholder="$50k - $80k" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe the role, responsibilities, and requirements..."
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="skills"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Required Skills</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="React, Node.js, TypeScript (separate with commas)"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      AI will help match candidates based on these skills
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createJobMutation.isPending}
                >
                  {createJobMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Continue to Payment"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        )}

        {step === "payment" && (
          <div className="space-y-6">
            
            {/* Payment Required Notice */}
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2 mb-3">
                  <Coins className="w-5 h-5 text-orange-600" />
                  <span className="font-medium text-orange-800">Platform Fee Required</span>
                </div>
                <p className="text-sm text-orange-700 mb-3">
                  To post this job, you need to pay a platform fee to prevent spam and ensure quality listings.
                </p>
              </CardContent>
            </Card>

            {/* Payment Options */}
            <div className="space-y-3">
              <h4 className="font-medium">Choose Payment Method:</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.entries(platformFees).map(([currency, fee]) => (
                  <Card 
                    key={currency}
                    className={`cursor-pointer transition-colors ${
                      selectedCurrency === currency 
                        ? "ring-2 ring-primary border-primary" 
                        : "hover:border-primary"
                    }`}
                    onClick={() => setSelectedCurrency(currency as any)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          currency === "ETH" ? "bg-blue-100" :
                          currency === "MATIC" ? "bg-purple-100" : "bg-yellow-100"
                        }`}>
                          {currency === "ETH" && <span className="text-blue-600 font-bold">Ξ</span>}
                          {currency === "MATIC" && <Coins className="w-4 h-4 text-purple-600" />}
                          {currency === "SOL" && <span className="text-yellow-600 font-bold">◎</span>}
                        </div>
                        <div>
                          <p className="font-medium">
                            {currency === "ETH" ? "Ethereum" :
                             currency === "MATIC" ? "Polygon" : "Solana"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {fee.amount} {currency} ({fee.usd})
                          </p>
                        </div>
                        {selectedCurrency === currency && (
                          <CheckCircle className="w-5 h-5 text-primary ml-auto" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setStep("form")}>
                Back
              </Button>
              <Button onClick={handlePayment}>
                Pay {platformFees[selectedCurrency].amount} {selectedCurrency} & Post Job
              </Button>
            </div>
          </div>
        )}

        {step === "processing" && (
          <div className="text-center space-y-4 py-8">
            <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary" />
            <h3 className="text-lg font-semibold">Processing Payment</h3>
            <p className="text-muted-foreground">
              Please confirm the transaction in your wallet and wait for blockchain confirmation...
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="text-left">
                  <p className="text-sm font-medium text-blue-900">Don't close this window</p>
                  <p className="text-xs text-blue-700">
                    Keep this dialog open while we verify your transaction on the blockchain.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
