import crypto from "crypto";

/**
 * Generate a Jitsi Meet link for a session
 * Jitsi Meet links are simple: https://meet.jit.si/RoomName
 * RoomName can be any string (alphanumeric, hyphens, underscores)
 */
export function generateJitsiMeetLink(
  sessionId: string,
  mentorName?: string,
  studentName?: string
): string {
  // Create a readable room name from session ID and names
  // Format: mentor-student-sessionId (sanitized)
  const sanitize = (str: string) => {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  let roomName = "";

  if (mentorName && studentName) {
    // Create readable room name: mentor-student-sessionId
    const mentorSlug = sanitize(mentorName).substring(0, 10);
    const studentSlug = sanitize(studentName).substring(0, 10);
    const sessionSlug = sessionId.substring(0, 8);
    roomName = `${mentorSlug}-${studentSlug}-${sessionSlug}`;
  } else {
    // Fallback: use session ID with random suffix
    const randomSuffix = crypto.randomBytes(4).toString("hex");
    roomName = `session-${sessionId.substring(0, 8)}-${randomSuffix}`;
  }

  // Jitsi Meet base URL (using public instance)
  // For self-hosted Jitsi, change this to your domain
  const jitsiDomain = process.env.JITSI_MEET_DOMAIN || "meet.jit.si";

  return `https://${jitsiDomain}/${roomName}`;
}

/**
 * Generate a simple Jitsi Meet link with just session ID
 */
export function generateSimpleJitsiLink(sessionId: string): string {
  const jitsiDomain = process.env.JITSI_MEET_DOMAIN || "meet.jit.si";
  // Use session ID as room name (sanitized)
  const roomName = sessionId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return `https://${jitsiDomain}/${roomName}`;
}
