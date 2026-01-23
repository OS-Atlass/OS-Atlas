import express, { Request, Response } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import Ticket from "../models/Ticket";
import User from "../models/User";
import { sendEmail, emailTemplates } from "../utils/emailService";

const router = express.Router();

// Helper to get admin emails (placeholder - ideally fetch from DB or env)
const ADMIN_EMAILS = [
    "osatlasroot.admiin@gmail.com"
];

// Create a new ticket
router.post("/", authMiddleware, async (req: Request, res: Response) => {
    try {
        const { subject, category, message, priority } = req.body;
        const userId = (req as any).user._id;

        const ticket = new Ticket({
            user: userId,
            subject,
            category,
            priority: priority || "Low",
            messages: [
                {
                    sender: "user",
                    message,
                },
            ],
        });

        await ticket.save();

        // Notify Admins
        const user = await User.findById(userId).select("username email");
        if (user) {
            const emailContent = emailTemplates.ticketCreated(
                { username: user.username, email: user.email },
                { id: ticket._id.toString(), subject: ticket.subject, category: ticket.category }
            );

            ADMIN_EMAILS.forEach(email => {
                sendEmail({
                    to: email,
                    subject: emailContent.subject,
                    html: emailContent.html
                }).catch(err => console.error(`Failed to send ticket notification to ${email}`, err));
            });
        }

        res.status(201).json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error creating ticket", error: error.message });
    }
});

// Get user's tickets
router.get("/", authMiddleware, async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const tickets = await Ticket.find({ user: userId }).sort({ updatedAt: -1 });
        res.json(tickets);
    } catch (error: any) {
        res.status(500).json({ message: "Error fetching tickets", error: error.message });
    }
});

// Get single ticket details
router.get("/:id", authMiddleware, async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const ticket = await Ticket.findOne({ _id: req.params.id, user: userId });

        if (!ticket) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        res.json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error fetching ticket", error: error.message });
    }
});

// Reply to a ticket
router.post("/:id/reply", authMiddleware, async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { message } = req.body;

        const ticket = await Ticket.findOne({ _id: req.params.id, user: userId });

        if (!ticket) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        if (ticket.status === "Closed") {
            return res.status(400).json({ message: "Cannot reply to a closed ticket" });
        }

        ticket.messages.push({
            sender: "user",
            message,
            createdAt: new Date(),
        } as any);

        // Re-open if resolved? Optional logic. Keeping simple for now.
        // ticket.status = "Open"; 

        await ticket.save();

        // Notify Admins of reply
        const user = await User.findById(userId).select("username email");
        if (user) {
            const emailContent = emailTemplates.ticketReply(
                "admin",
                { id: ticket._id.toString(), subject: ticket.subject },
                { sender: user.username, message }
            );

            ADMIN_EMAILS.forEach(email => {
                sendEmail({
                    to: email,
                    subject: emailContent.subject,
                    html: emailContent.html
                }).catch(err => console.error(`Failed to send reply notification to ${email}`, err));
            });
        }

        res.json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error replying to ticket", error: error.message });
    }
});

export default router;
