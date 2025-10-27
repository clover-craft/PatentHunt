import { type InsertInventorProfile } from "@shared/schema";
import { storage } from "./storage";

const testProfiles: InsertInventorProfile[] = [
  {
    profileName: "John Doe (Individual)",
    inventorName: "John Doe",
    residence: "1234 Innovation Way, San Francisco, CA 94105",
    correspondenceAddress: "1234 Innovation Way, San Francisco, CA 94105",
    email: "john.doe@example.com",
    phone: "(415) 555-0100",
    entityStatus: "individual"
  },
  {
    profileName: "Jane Smith (Small Entity - TechStartup Inc.)",
    inventorName: "Jane Smith",
    residence: "5678 Tech Boulevard, Austin, TX 78701",
    correspondenceAddress: "TechStartup Inc., 5678 Tech Boulevard, Suite 200, Austin, TX 78701",
    email: "jane@techstartup.com",
    phone: "(512) 555-0200",
    entityStatus: "small"
  },
  {
    profileName: "Dr. Robert Chen (Micro Entity - University)",
    inventorName: "Dr. Robert Chen",
    residence: "9012 University Drive, Boston, MA 02215",
    correspondenceAddress: "MIT Technology Licensing Office, 77 Massachusetts Ave, Cambridge, MA 02139",
    email: "rchen@university.edu",
    phone: "(617) 555-0300",
    entityStatus: "micro"
  },
  {
    profileName: "Sarah Johnson (Large Entity - MegaCorp)",
    inventorName: "Sarah Johnson",
    residence: "3456 Corporate Plaza, New York, NY 10001",
    correspondenceAddress: "MegaCorp Legal Department, 3456 Corporate Plaza, Floor 42, New York, NY 10001",
    email: "sjohnson@megacorp.com",
    phone: "(212) 555-0400",
    entityStatus: "large"
  },
  {
    profileName: "Test Inventor (For Testing)",
    inventorName: "Test Inventor",
    residence: "123 Test Street, Test City, TS 12345",
    correspondenceAddress: "123 Test Street, Test City, TS 12345",
    email: "test@test.com",
    phone: "(555) 555-5555",
    entityStatus: "individual"
  }
];

export async function seedProfiles() {
  const userId = "default-user"; // Using default user for PasswordGate mode
  
  try {
    // Check if profiles already exist
    const existingProfiles = await storage.getInventorProfiles(userId);
    
    if (existingProfiles.length > 0) {
      console.log(`User already has ${existingProfiles.length} profiles, skipping seed`);
      return;
    }
    
    console.log("Creating test inventor profiles...");
    
    for (const profile of testProfiles) {
      const created = await storage.createInventorProfile(profile, userId);
      console.log(`Created profile: ${created.profileName}`);
    }
    
    console.log(`Successfully created ${testProfiles.length} test profiles`);
  } catch (error) {
    console.error("Error seeding profiles:", error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedProfiles().then(() => process.exit(0));
}