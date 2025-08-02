import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export class OpenAIService {
  async extractSkills(text: string): Promise<string[]> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a professional skill extraction expert. Analyze the given text (resume, bio, or profile) and extract relevant technical and professional skills. Return only the skills as a JSON array of strings. Focus on specific technologies, programming languages, frameworks, tools, and professional competencies."
          },
          {
            role: "user",
            content: `Extract skills from the following text:\n\n${text}`
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{"skills": []}');
      return result.skills || [];
    } catch (error) {
      console.error("Error extracting skills:", error);
      throw new Error("Failed to extract skills with AI");
    }
  }

  async calculateJobMatch(
    userSkills: string[], 
    jobSkills: string[], 
    userBio: string, 
    jobDescription: string
  ): Promise<number> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are an AI job matching expert. Analyze the compatibility between a candidate and a job posting. Consider skill overlap, experience relevance, and overall fit. Return a match score between 0-100 as JSON with explanation."
          },
          {
            role: "user",
            content: `
              Candidate Skills: ${userSkills.join(", ")}
              Candidate Bio: ${userBio}
              
              Job Skills Required: ${jobSkills.join(", ")}
              Job Description: ${jobDescription}
              
              Calculate match score (0-100) and provide reasoning.
            `
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{"score": 0}');
      return Math.max(0, Math.min(100, result.score || 0));
    } catch (error) {
      console.error("Error calculating job match:", error);
      // Fallback to basic skill matching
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

  async generateJobRecommendations(userProfile: string, availableJobs: string[]): Promise<string[]> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a career advisor AI. Given a user profile and list of available jobs, recommend the best matching positions. Return job IDs as a JSON array ordered by relevance."
          },
          {
            role: "user",
            content: `
              User Profile: ${userProfile}
              
              Available Jobs: ${availableJobs.join("\n")}
              
              Recommend the most suitable jobs based on skills, experience, and career growth potential.
            `
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{"recommendations": []}');
      return result.recommendations || [];
    } catch (error) {
      console.error("Error generating job recommendations:", error);
      return [];
    }
  }

  async enhanceJobDescription(jobTitle: string, basicDescription: string): Promise<string> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a professional job description writer. Enhance the given job description to be more comprehensive, engaging, and professional while maintaining the original intent."
          },
          {
            role: "user",
            content: `
              Job Title: ${jobTitle}
              Basic Description: ${basicDescription}
              
              Please enhance this job description with:
              - Clear responsibilities and requirements
              - Professional tone
              - Attractive benefits and growth opportunities
              - Call to action for applications
            `
          }
        ]
      });

      return response.choices[0].message.content || basicDescription;
    } catch (error) {
      console.error("Error enhancing job description:", error);
      return basicDescription;
    }
  }
}

export const openaiService = new OpenAIService();
