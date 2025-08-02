import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertJobSchema, insertPostSchema, insertJobApplicationSchema } from "@shared/schema";
import { openaiService } from "./services/openai";
import { web3Service } from "./services/web3";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile routes
  app.get('/api/profile/:id', async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.patch('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const updateData = req.body;
      
      const user = await storage.upsertUser({
        id: userId,
        ...updateData,
      });
      
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // AI skills extraction
  app.post('/api/ai/extract-skills', isAuthenticated, async (req: any, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ message: "Text is required" });
      }

      const skills = await openaiService.extractSkills(text);
      res.json({ skills });
    } catch (error) {
      console.error("Error extracting skills:", error);
      res.status(500).json({ message: "Failed to extract skills" });
    }
  });

  // Job routes
  app.get('/api/jobs', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      const jobs = await storage.getJobs(limit, offset);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get('/api/jobs/search', async (req, res) => {
    try {
      const query = req.query.q as string;
      const skills = req.query.skills ? (req.query.skills as string).split(',') : undefined;
      
      if (!query) {
        return res.status(400).json({ message: "Query parameter is required" });
      }

      const jobs = await storage.searchJobs(query, skills);
      res.json(jobs);
    } catch (error) {
      console.error("Error searching jobs:", error);
      res.status(500).json({ message: "Failed to search jobs" });
    }
  });

  app.get('/api/jobs/:id', async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  app.post('/api/jobs', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const jobData = insertJobSchema.parse({ ...req.body, userId });
      
      const job = await storage.createJob(jobData);
      res.json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      console.error("Error creating job:", error);
      res.status(500).json({ message: "Failed to create job" });
    }
  });

  // Job payment verification
  app.post('/api/jobs/:id/verify-payment', isAuthenticated, async (req: any, res) => {
    try {
      const { transactionHash, currency } = req.body;
      const jobId = req.params.id;
      const userId = req.user.claims.sub;

      if (!transactionHash || !currency) {
        return res.status(400).json({ message: "Transaction hash and currency are required" });
      }

      // Verify the transaction on blockchain
      const isValid = await web3Service.verifyTransaction(transactionHash, currency);
      
      if (!isValid) {
        return res.status(400).json({ message: "Invalid transaction" });
      }

      // Update job payment status
      const job = await storage.updateJobPaymentStatus(jobId, transactionHash);
      
      // Record the transaction
      await storage.createTransaction({
        userId,
        type: "job_post_fee",
        amount: web3Service.getPlatformFee(currency),
        currency,
        transactionHash,
        status: "confirmed",
      });

      res.json(job);
    } catch (error) {
      console.error("Error verifying payment:", error);
      res.status(500).json({ message: "Failed to verify payment" });
    }
  });

  // Job recommendations
  app.get('/api/jobs/recommendations/:userId', isAuthenticated, async (req, res) => {
    try {
      const userId = req.params.userId;
      const limit = parseInt(req.query.limit as string) || 5;
      
      const recommendations = await storage.getJobRecommendations(userId, limit);
      
      // Calculate match scores for each recommendation
      const user = await storage.getUser(userId);
      const recommendationsWithScores = await Promise.all(
        recommendations.map(async (job) => {
          const matchScore = user?.skills 
            ? await storage.calculateMatchScore(user.skills, job.skills || [])
            : 0;
          return { ...job, matchScore };
        })
      );

      res.json(recommendationsWithScores);
    } catch (error) {
      console.error("Error fetching job recommendations:", error);
      res.status(500).json({ message: "Failed to fetch job recommendations" });
    }
  });

  // Job matching with AI
  app.post('/api/jobs/:id/match', isAuthenticated, async (req: any, res) => {
    try {
      const jobId = req.params.id;
      const userId = req.user.claims.sub;
      
      const job = await storage.getJob(jobId);
      const user = await storage.getUser(userId);
      
      if (!job || !user) {
        return res.status(404).json({ message: "Job or user not found" });
      }

      const matchScore = await openaiService.calculateJobMatch(
        user.skills || [],
        job.skills || [],
        user.bio || "",
        job.description
      );

      res.json({ matchScore });
    } catch (error) {
      console.error("Error calculating job match:", error);
      res.status(500).json({ message: "Failed to calculate job match" });
    }
  });

  // Job applications
  app.post('/api/jobs/:id/apply', isAuthenticated, async (req: any, res) => {
    try {
      const jobId = req.params.id;
      const userId = req.user.claims.sub;
      
      const job = await storage.getJob(jobId);
      const user = await storage.getUser(userId);
      
      if (!job || !user) {
        return res.status(404).json({ message: "Job or user not found" });
      }

      // Calculate match score using AI
      const matchScore = await openaiService.calculateJobMatch(
        user.skills || [],
        job.skills || [],
        user.bio || "",
        job.description
      );

      const application = await storage.createJobApplication({
        jobId,
        userId,
        matchScore,
      });

      res.json(application);
    } catch (error) {
      console.error("Error applying to job:", error);
      res.status(500).json({ message: "Failed to apply to job" });
    }
  });

  app.get('/api/jobs/:id/applications', isAuthenticated, async (req, res) => {
    try {
      const applications = await storage.getJobApplications(req.params.id);
      res.json(applications);
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  // Posts routes
  app.get('/api/posts', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      const posts = await storage.getPosts(limit, offset);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.post('/api/posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const postData = insertPostSchema.parse({ ...req.body, userId });
      
      const post = await storage.createPost(postData);
      res.json(post);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  // User transactions
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTransactionsByUser(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Web3 wallet verification
  app.post('/api/wallet/verify', isAuthenticated, async (req: any, res) => {
    try {
      const { walletAddress, signature } = req.body;
      const userId = req.user.claims.sub;

      if (!walletAddress || !signature) {
        return res.status(400).json({ message: "Wallet address and signature are required" });
      }

      const isValid = await web3Service.verifyWalletOwnership(walletAddress, signature, userId);
      
      if (!isValid) {
        return res.status(400).json({ message: "Invalid wallet signature" });
      }

      // Update user profile with wallet address
      const user = await storage.upsertUser({
        id: userId,
        walletAddress,
      });

      res.json({ success: true, user });
    } catch (error) {
      console.error("Error verifying wallet:", error);
      res.status(500).json({ message: "Failed to verify wallet" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
