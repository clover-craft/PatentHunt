import axios from "axios";

export interface LinkedInExperience {
  title: string;
  company: string;
  companyUrl?: string;
  location?: string;
  description?: string;
  startDate: string;
  endDate?: string;
  duration?: string;
}

export interface LinkedInEducation {
  school: string;
  degree?: string;
  fieldOfStudy?: string;
  startDate?: string;
  endDate?: string;
}

export interface LinkedInProfileData {
  fullName: string;
  headline: string;
  location?: string;
  about?: string;
  profileUrl: string;
  photoUrl?: string;
  experiences: LinkedInExperience[];
  educations: LinkedInEducation[];
  skills: string[];
  followerCount?: number;
}

/**
 * Extract username from LinkedIn URL
 * Examples:
 *   - https://www.linkedin.com/in/williamhgates/ -> williamhgates
 *   - https://linkedin.com/in/elonmusk -> elonmusk
 *   - williamhgates -> williamhgates
 */
function extractLinkedInUsername(url: string): string {
  // If it's already just a username, return it
  if (!url.includes('/') && !url.includes('.')) {
    return url;
  }
  
  // Extract from URL format
  const match = url.match(/linkedin\.com\/in\/([^/?]+)/i);
  if (match && match[1]) {
    return match[1];
  }
  
  throw new Error('Invalid LinkedIn URL format. Expected format: https://www.linkedin.com/in/username');
}

/**
 * Fetch LinkedIn profile data using RapidAPI Fresh LinkedIn Profile Data API
 */
export async function fetchLinkedInProfile(linkedinUrl: string): Promise<LinkedInProfileData> {
  const apiKey = process.env.RAPIDAPI_KEY;
  
  if (!apiKey) {
    throw new Error("RAPIDAPI_KEY environment variable is not set");
  }
  
  const username = extractLinkedInUsername(linkedinUrl);
  
  try {
    const response = await axios.get(
      "https://fresh-linkedin-profile-data.p.rapidapi.com/get-linkedin-profile",
      {
        params: {
          linkedin_url: `https://www.linkedin.com/in/${username}/`,
          include_skills: "true"
        },
        headers: {
          "X-RapidAPI-Key": apiKey,
          "X-RapidAPI-Host": "fresh-linkedin-profile-data.p.rapidapi.com"
        },
        timeout: 30000 // 30 second timeout
      }
    );
    
    const data = response.data;
    
    // Map API response to our structured format
    const profileData: LinkedInProfileData = {
      fullName: data.name || data.full_name || "Unknown",
      headline: data.headline || "",
      location: data.location || data.geo_location,
      about: data.about || data.summary,
      profileUrl: `https://www.linkedin.com/in/${username}/`,
      photoUrl: data.profile_pic_url || data.photo_url,
      experiences: (data.experiences || data.experience || []).map((exp: any) => ({
        title: exp.title || exp.position_title || "",
        company: exp.company || exp.company_name || "",
        companyUrl: exp.company_linkedin_url || exp.company_url,
        location: exp.location,
        description: exp.description,
        startDate: exp.starts_at || exp.start_date || "",
        endDate: exp.ends_at || exp.end_date,
        duration: exp.duration
      })),
      educations: (data.education || data.educations || []).map((edu: any) => ({
        school: edu.school || edu.school_name || "",
        degree: edu.degree || edu.degree_name,
        fieldOfStudy: edu.field_of_study,
        startDate: edu.starts_at || edu.start_date,
        endDate: edu.ends_at || edu.end_date
      })),
      skills: data.skills || [],
      followerCount: data.follower_count || data.followers
    };
    
    return profileData;
    
  } catch (error: any) {
    console.error("LinkedIn API Error:", error.response?.data || error.message);
    
    if (error.response?.status === 404) {
      throw new Error("LinkedIn profile not found. Please check the URL and try again.");
    }
    
    if (error.response?.status === 429) {
      throw new Error("Rate limit exceeded. Please try again in a few minutes.");
    }
    
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error("Invalid API key. Please check your RapidAPI subscription.");
    }
    
    throw new Error(`Failed to fetch LinkedIn profile: ${error.message}`);
  }
}
