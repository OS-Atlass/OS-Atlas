/**
 * Generate a meeting link for a mentorship session
 * Supports Google Meet, Zoom, or generic meeting links
 */

export interface MeetingLinkOptions {
  date: Date;
  time: string;
  studentName: string;
  mentorName: string;
  topic?: string;
}

/**
 * Generate a Google Meet link
 * Note: This creates a generic Google Meet link format
 * For production, you might want to use Google Calendar API to create actual meetings
 */
export function generateGoogleMeetLink(options: MeetingLinkOptions): string {
  // Generate a unique meeting code (12 characters, alphanumeric)
  const meetingCode = generateMeetingCode();
  
  // Google Meet link format: https://meet.google.com/xxx-xxxx-xxx
  // Format: 3 letters, dash, 4 letters, dash, 3 letters
  const formattedCode = `${meetingCode.slice(0, 3)}-${meetingCode.slice(3, 7)}-${meetingCode.slice(7, 10)}`;
  
  return `https://meet.google.com/${formattedCode}`;
}

/**
 * Generate a Zoom link (generic format)
 * Note: For production, use Zoom API to create actual meetings
 */
export function generateZoomLink(options: MeetingLinkOptions): string {
  // Generate a unique meeting ID (10 digits)
  const meetingId = Math.floor(1000000000 + Math.random() * 9000000000);
  const passcode = Math.floor(100000 + Math.random() * 900000);
  
  return `https://zoom.us/j/${meetingId}?pwd=${passcode}`;
}

/**
 * Generate a generic meeting link
 * Uses the configured meeting provider or defaults to Google Meet format
 */
export function generateMeetingLink(options: MeetingLinkOptions): string {
  const meetingProvider = process.env.MEETING_PROVIDER || "google-meet";
  
  switch (meetingProvider.toLowerCase()) {
    case "zoom":
      return generateZoomLink(options);
    case "google-meet":
    default:
      return generateGoogleMeetLink(options);
  }
}

/**
 * Generate a unique meeting code
 */
function generateMeetingCode(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let code = "";
  for (let i = 0; i < 10; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Format meeting details for email
 */
export function formatMeetingDetails(options: MeetingLinkOptions & { meetingLink: string }): string {
  return `
    <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
      <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(options.date).toLocaleDateString()}</p>
      <p style="margin: 10px 0;"><strong>Time:</strong> ${options.time}</p>
      <p style="margin: 10px 0;"><strong>Mentor:</strong> ${options.mentorName}</p>
      <p style="margin: 10px 0;"><strong>Student:</strong> ${options.studentName}</p>
      ${options.topic ? `<p style="margin: 10px 0;"><strong>Topic:</strong> ${options.topic}</p>` : ""}
      <p style="margin: 10px 0;"><strong>Meeting Link:</strong> <a href="${options.meetingLink}" style="color: #4F46E5;">${options.meetingLink}</a></p>
    </div>
  `;
}

