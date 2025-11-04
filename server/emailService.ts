export interface EmailTemplate {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(template: EmailTemplate): Promise<boolean> {
  // Placeholder implementation - logs instead of sending
  console.log('[Email] Would send email:');
  console.log(`  To: ${template.to}`);
  console.log(`  Subject: ${template.subject}`);
  console.log(`  HTML length: ${template.html.length} chars`);
  
  // In production, this would use SendGrid/AWS SES/etc.
  // For now, just log and return success
  return true;
}

export function createApplicationReceivedEmail(
  applicantName: string,
  applicantEmail: string,
  jobTitle: string
): EmailTemplate {
  return {
    to: applicantEmail,
    subject: `Application Received - ${jobTitle}`,
    html: `
      <h2>Thank you for applying!</h2>
      <p>Dear ${applicantName},</p>
      <p>We've received your application for the <strong>${jobTitle}</strong> position at PatentHunt.AI.</p>
      <p>Our team will review your application and contact you within 5-7 business days.</p>
      <p>Best regards,<br/>PatentHunt.AI Team</p>
    `
  };
}

export function createApplicationStatusEmail(
  applicantName: string,
  applicantEmail: string,
  jobTitle: string,
  status: string,
  adminNotes?: string
): EmailTemplate {
  const statusText = status === 'accepted' ? 'Accepted' : 'Updated';
  return {
    to: applicantEmail,
    subject: `Application ${statusText} - ${jobTitle}`,
    html: `
      <h2>Application Status Update</h2>
      <p>Dear ${applicantName},</p>
      <p>Your application for <strong>${jobTitle}</strong> has been ${status}.</p>
      ${adminNotes ? `<p><strong>Notes:</strong> ${adminNotes}</p>` : ''}
      <p>Best regards,<br/>PatentHunt.AI Team</p>
    `
  };
}
