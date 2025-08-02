import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  Edit3, 
  Save, 
  X, 
  Bot, 
  ExternalLink,
  Briefcase,
  MapPin,
  Calendar,
  Mail
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    title: '',
    bio: '',
    linkedinUrl: '',
    skills: [] as string[]
  });

  const profileId = id || currentUser?.id;
  const isOwnProfile = !id || id === currentUser?.id;

  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/profile", profileId],
    enabled: !!profileId,
  });

  const { data: userJobs = [] } = useQuery({
    queryKey: ["/api/jobs", "user", profileId],
    enabled: !!profileId,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("PATCH", "/api/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile", profileId] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setIsEditing(false);
      toast({
        title: "Success",
        description: "Profile updated successfully",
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

  const extractSkillsMutation = useMutation({
    mutationFn: async (text: string) => {
      const response = await apiRequest("POST", "/api/ai/extract-skills", { text });
      return response.json();
    },
    onSuccess: (data) => {
      setEditForm(prev => ({ ...prev, skills: data.skills }));
      toast({
        title: "Success",
        description: "Skills extracted successfully with AI",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to extract skills",
        variant: "destructive",
      });
    },
  });

  const startEditing = () => {
    if (user) {
      setEditForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        title: user.title || '',
        bio: user.bio || '',
        linkedinUrl: user.linkedinUrl || '',
        skills: user.skills || []
      });
    }
    setIsEditing(true);
  };

  const handleSave = () => {
    updateProfileMutation.mutate(editForm);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditForm({
      firstName: '',
      lastName: '',
      title: '',
      bio: '',
      linkedinUrl: '',
      skills: []
    });
  };

  const handleExtractSkills = () => {
    const text = `${editForm.bio} ${editForm.title}`.trim();
    if (text) {
      extractSkillsMutation.mutate(text);
    }
  };

  const addSkill = (skill: string) => {
    if (skill && !editForm.skills.includes(skill)) {
      setEditForm(prev => ({ ...prev, skills: [...prev.skills, skill] }));
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setEditForm(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-48 bg-gray-200 rounded-lg"></div>
            <div className="h-32 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-6 text-center">
              <h1 className="text-2xl font-bold text-foreground mb-2">User Not Found</h1>
              <p className="text-muted-foreground">The profile you're looking for doesn't exist.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        
        {/* Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-start gap-6">
              <Avatar className="w-32 h-32">
                <AvatarImage src={user.profileImageUrl} alt={user.firstName} />
                <AvatarFallback className="text-2xl">
                  {user.firstName?.[0]}{user.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        placeholder="First Name"
                        value={editForm.firstName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                      />
                      <Input
                        placeholder="Last Name"
                        value={editForm.lastName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                      />
                    </div>
                    <Input
                      placeholder="Professional Title"
                      value={editForm.title}
                      onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                    <Input
                      placeholder="LinkedIn URL"
                      value={editForm.linkedinUrl}
                      onChange={(e) => setEditForm(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                    />
                    <Textarea
                      placeholder="Bio / About"
                      value={editForm.bio}
                      onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                      rows={4}
                    />
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h1 className="text-3xl font-bold text-foreground">
                        {user.firstName} {user.lastName}
                      </h1>
                      {isOwnProfile && (
                        <Button variant="outline" size="sm" onClick={startEditing}>
                          <Edit3 className="w-4 h-4 mr-2" />
                          Edit Profile
                        </Button>
                      )}
                    </div>
                    
                    <p className="text-xl text-muted-foreground mb-4">{user.title}</p>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
                      {user.email && (
                        <div className="flex items-center">
                          <Mail className="w-4 h-4 mr-1" />
                          {user.email}
                        </div>
                      )}
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        Joined {new Date(user.createdAt!).toLocaleDateString()}
                      </div>
                      {user.linkedinUrl && (
                        <a 
                          href={user.linkedinUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-primary hover:underline"
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          LinkedIn
                        </a>
                      )}
                    </div>
                    
                    {user.bio && (
                      <p className="text-foreground leading-relaxed">{user.bio}</p>
                    )}
                  </div>
                )}
                
                {isEditing && (
                  <div className="flex items-center gap-2 mt-4">
                    <Button 
                      onClick={handleSave}
                      disabled={updateProfileMutation.isPending}
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {updateProfileMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button variant="outline" onClick={handleCancel}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center">
                <Bot className="w-5 h-5 mr-2 text-primary" />
                Skills
              </CardTitle>
              {isEditing && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleExtractSkills}
                  disabled={extractSkillsMutation.isPending}
                >
                  <Bot className="w-4 h-4 mr-2" />
                  {extractSkillsMutation.isPending ? "Extracting..." : "AI Extract"}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {editForm.skills.map((skill, index) => (
                    <Badge 
                      key={index} 
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => removeSkill(skill)}
                    >
                      {skill}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
                <Input
                  placeholder="Add a skill and press Enter"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      addSkill(e.currentTarget.value);
                      e.currentTarget.value = '';
                    }
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {user.skills?.length ? (
                  user.skills.map((skill, index) => (
                    <Badge key={index} variant="secondary">{skill}</Badge>
                  ))
                ) : (
                  <p className="text-muted-foreground">No skills added yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Job Postings */}
        {isOwnProfile && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Briefcase className="w-5 h-5 mr-2" />
                Your Job Postings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {userJobs.length > 0 ? (
                <div className="space-y-4">
                  {userJobs.map((job: any) => (
                    <div key={job.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold">{job.title}</h3>
                          <p className="text-sm text-muted-foreground">{job.company}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Posted {new Date(job.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={job.isPaid ? "default" : "secondary"}>
                          {job.isPaid ? "Published" : "Payment Required"}
                        </Badge>
                      </div>
                      <p className="text-sm mt-2 line-clamp-2">{job.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No job postings yet</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
