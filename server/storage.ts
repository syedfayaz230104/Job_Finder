import {
  users,
  jobs,
  posts,
  jobApplications,
  transactions,
  type User,
  type UpsertUser,
  type Job,
  type InsertJob,
  type Post,
  type InsertPost,
  type JobApplication,
  type InsertJobApplication,
  type Transaction,
  type InsertTransaction,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, ilike, or } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Job operations
  createJob(job: InsertJob): Promise<Job>;
  getJob(id: string): Promise<Job | undefined>;
  getJobs(limit?: number, offset?: number): Promise<Job[]>;
  getJobsByUser(userId: string): Promise<Job[]>;
  updateJobPaymentStatus(jobId: string, transactionHash: string): Promise<Job>;
  searchJobs(query: string, skills?: string[]): Promise<Job[]>;
  
  // Post operations
  createPost(post: InsertPost): Promise<Post>;
  getPosts(limit?: number, offset?: number): Promise<Post[]>;
  getPostsByUser(userId: string): Promise<Post[]>;
  
  // Job application operations
  createJobApplication(application: InsertJobApplication): Promise<JobApplication>;
  getJobApplications(jobId: string): Promise<JobApplication[]>;
  getUserApplications(userId: string): Promise<JobApplication[]>;
  
  // Transaction operations
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactionsByUser(userId: string): Promise<Transaction[]>;
  updateTransactionStatus(transactionHash: string, status: string): Promise<Transaction>;
  
  // AI matching operations
  getJobRecommendations(userId: string, limit?: number): Promise<Job[]>;
  calculateMatchScore(userSkills: string[], jobSkills: string[]): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Job operations
  async createJob(jobData: InsertJob): Promise<Job> {
    const [job] = await db.insert(jobs).values(jobData).returning();
    return job;
  }

  async getJob(id: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
    return job;
  }

  async getJobs(limit = 20, offset = 0): Promise<Job[]> {
    return await db
      .select()
      .from(jobs)
      .where(eq(jobs.isPaid, true))
      .orderBy(desc(jobs.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getJobsByUser(userId: string): Promise<Job[]> {
    return await db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, userId))
      .orderBy(desc(jobs.createdAt));
  }

  async updateJobPaymentStatus(jobId: string, transactionHash: string): Promise<Job> {
    const [job] = await db
      .update(jobs)
      .set({ isPaid: true, transactionHash, updatedAt: new Date() })
      .where(eq(jobs.id, jobId))
      .returning();
    return job;
  }

  async searchJobs(query: string, skills?: string[]): Promise<Job[]> {
    let whereCondition = and(
      eq(jobs.isPaid, true),
      or(
        ilike(jobs.title, `%${query}%`),
        ilike(jobs.description, `%${query}%`),
        ilike(jobs.company, `%${query}%`)
      )
    );

    if (skills && skills.length > 0) {
      whereCondition = and(
        whereCondition,
        sql`${jobs.skills} && ${skills}`
      );
    }

    return await db
      .select()
      .from(jobs)
      .where(whereCondition)
      .orderBy(desc(jobs.createdAt));
  }

  // Post operations
  async createPost(postData: InsertPost): Promise<Post> {
    const [post] = await db.insert(posts).values(postData).returning();
    return post;
  }

  async getPosts(limit = 20, offset = 0): Promise<Post[]> {
    return await db
      .select()
      .from(posts)
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getPostsByUser(userId: string): Promise<Post[]> {
    return await db
      .select()
      .from(posts)
      .where(eq(posts.userId, userId))
      .orderBy(desc(posts.createdAt));
  }

  // Job application operations
  async createJobApplication(applicationData: InsertJobApplication): Promise<JobApplication> {
    const [application] = await db
      .insert(jobApplications)
      .values(applicationData)
      .returning();
    return application;
  }

  async getJobApplications(jobId: string): Promise<JobApplication[]> {
    return await db
      .select()
      .from(jobApplications)
      .where(eq(jobApplications.jobId, jobId))
      .orderBy(desc(jobApplications.createdAt));
  }

  async getUserApplications(userId: string): Promise<JobApplication[]> {
    return await db
      .select()
      .from(jobApplications)
      .where(eq(jobApplications.userId, userId))
      .orderBy(desc(jobApplications.createdAt));
  }

  // Transaction operations
  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(transactionData)
      .returning();
    return transaction;
  }

  async getTransactionsByUser(userId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  async updateTransactionStatus(transactionHash: string, status: string): Promise<Transaction> {
    const [transaction] = await db
      .update(transactions)
      .set({ status })
      .where(eq(transactions.transactionHash, transactionHash))
      .returning();
    return transaction;
  }

  // AI matching operations
  async getJobRecommendations(userId: string, limit = 5): Promise<Job[]> {
    const user = await this.getUser(userId);
    if (!user || !user.skills) return [];

    // Find jobs with matching skills
    return await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.isPaid, true),
          sql`${jobs.skills} && ${user.skills}`
        )
      )
      .orderBy(desc(jobs.createdAt))
      .limit(limit);
  }

  async calculateMatchScore(userSkills: string[], jobSkills: string[]): Promise<number> {
    if (!userSkills.length || !jobSkills.length) return 0;
    
    const matches = userSkills.filter(skill => 
      jobSkills.some(jobSkill => 
        jobSkill.toLowerCase().includes(skill.toLowerCase()) ||
        skill.toLowerCase().includes(jobSkill.toLowerCase())
      )
    );
    
    return Math.round((matches.length / jobSkills.length) * 100);
  }
}

export const storage = new DatabaseStorage();
