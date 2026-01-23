import express, { Request, Response } from "express";
import { adminMiddleware } from "../middleware/adminMiddleware";
import Ticket from "../models/Ticket";
import User from "../models/User";
import { sendEmail, emailTemplates } from "../utils/emailService";

const router = express.Router();

// Get all tickets (with filters)
router.get("/", adminMiddleware, async (req: Request, res: Response) => {
    try {
        const { status, priority, search } = req.query;
        const query: any = {};

        if (status && status !== "All") {
            query.status = status;
        }
        if (priority && priority !== "All") {
            query.priority = priority;
        }

        // Advanced search logic could go here (search by subject, username, etc.)

        const tickets = await Ticket.find(query)
            .populate("user", "username email avatar")
            .sort({ updatedAt: -1 });

        res.json(tickets);
    } catch (error: any) {
        res.status(500).json({ message: "Error fetching tickets", error: error.message });
    }
});

// Get ticket by ID
router.get("/:id", adminMiddleware, async (req: Request, res: Response) => {
    try {
        const ticket = await Ticket.findById(req.params.id)
            .populate("user", "username email avatar");

        if (!ticket) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        res.json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error fetching ticket", error: error.message });
    }
});

// Update ticket status/priority
router.put("/:id/status", adminMiddleware, async (req: Request, res: Response) => {
    try {
        const { status, priority } = req.body;
        const ticket = await Ticket.findById(req.params.id).populate("user", "username email");

        if (!ticket) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        let statusChanged = false;
        if (status && ticket.status !== status) {
            ticket.status = status;
            statusChanged = true;
        }
        if (priority) ticket.priority = priority;

        await ticket.save();

        // Notify User of status change
        if (statusChanged && ticket.user) {
            const user = ticket.user as any;
            const emailContent = emailTemplates.ticketStatusChanged(
                { username: user.username },
                { id: ticket._id.toString(), subject: ticket.subject, status: ticket.status }
            );

            sendEmail({
                to: user.email,
                subject: emailContent.subject,
                html: emailContent.html
            }).catch(err => console.error(`Failed to send status update to ${user.email}`, err));
        }

        res.json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error updating ticket", error: error.message });
    }
});

// Admin reply to ticket
router.post("/:id/reply", adminMiddleware, async (req: Request, res: Response) => {
    try {
        const { message } = req.body;
        const ticket = await Ticket.findById(req.params.id).populate("user", "username email");

        if (!ticket) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        ticket.messages.push({
            sender: "admin",
            message,
            createdAt: new Date(),
        } as any);

        if (ticket.status === "Open") {
            ticket.status = "In Progress";
        }

        await ticket.save();

        // Notify User
        if (ticket.user) {
            const user = ticket.user as any;
            const emailContent = emailTemplates.ticketReply(
                "user",
                { id: ticket._id.toString(), subject: ticket.subject },
                { sender: "OS Atlas Support", message }
            );

            sendEmail({
                to: user.email,
                subject: emailContent.subject,
                html: emailContent.html
            }).catch(err => console.error(`Failed to send reply notification to ${user.email}`, err));
        }

        res.json(ticket);
    } catch (error: any) {
        res.status(500).json({ message: "Error replying to ticket", error: error.message });
    }
});

export default router;
