import Razorpay from "razorpay";
import crypto from "crypto";

// Lazy initialization of Razorpay instance
let razorpayInstance: Razorpay | null = null;

function getRazorpayInstance(): Razorpay {
  if (!razorpayInstance) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error(
        "Razorpay credentials not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables."
      );
    }

    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  return razorpayInstance;
}

/**
 * Create a Razorpay order
 * @param amount Amount in paise (e.g., 9900 for ₹99)
 * @param currency Currency code (default: INR)
 * @param receipt Receipt identifier
 * @param notes Additional notes/metadata
 */
export async function createRazorpayOrder(
  amount: number,
  receipt: string,
  notes?: Record<string, any>
): Promise<{ id: string; amount: number; currency: string; receipt: string }> {
  try {
    const options = {
      amount: amount, // Amount in paise
      currency: "INR",
      receipt: receipt,
      notes: notes || {},
    };

    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create(options);
    return {
      id: order.id,
      amount: typeof order.amount === 'string' ? parseInt(order.amount, 10) : order.amount,
      currency: order.currency,
      receipt: order.receipt ?? "",
    };
  } catch (error: any) {
    console.error("Error creating Razorpay order:", error);
    console.error("Error details:", {
      message: error.message,
      description: error.error?.description,
      field: error.error?.field,
      source: error.error?.source,
      step: error.error?.step,
      reason: error.error?.reason,
      metadata: error.error?.metadata,
    });
    
    // Provide more detailed error message
    const errorMessage = error.error?.description || error.message || "Unknown Razorpay error";
    throw new Error(`Failed to create Razorpay order: ${errorMessage}`);
  }
}

/**
 * Verify Razorpay payment signature
 * @param razorpayOrderId Order ID from Razorpay
 * @param razorpayPaymentId Payment ID from Razorpay
 * @param razorpaySignature Signature from Razorpay
 */
export function verifyPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      console.error("RAZORPAY_KEY_SECRET is not configured");
      return false;
    }

    const text = `${razorpayOrderId}|${razorpayPaymentId}`;
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(text)
      .digest("hex");

    return generatedSignature === razorpaySignature;
  } catch (error) {
    console.error("Error verifying payment signature:", error);
    return false;
  }
}

/**
 * Verify Razorpay webhook signature
 * @param webhookBody Raw webhook body (string)
 * @param webhookSignature Signature from X-Razorpay-Signature header
 */
export function verifyWebhookSignature(
  webhookBody: string,
  webhookSignature: string
): boolean {
  try {
    const secret =
      process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      console.error(
        "RAZORPAY_WEBHOOK_SECRET or RAZORPAY_KEY_SECRET is not configured"
      );
      return false;
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(webhookBody)
      .digest("hex");

    return generatedSignature === webhookSignature;
  } catch (error) {
    console.error("Error verifying webhook signature:", error);
    return false;
  }
}

/**
 * Convert rupees to paise
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Convert paise to rupees
 */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

