import mongoose, { Document, Schema } from "mongoose";

export interface IMessage {
    sender: "user" | "admin";
    message: string;
    createdAt: Date;
}

export interface ITicket extends Document {
    user: mongoose.Types.ObjectId;
    subject: string;
    category: "General" | "Billing" | "Technical" | "Feature Request" | "Bug";
    status: "Open" | "In Progress" | "Resolved" | "Closed";
    priority: "Low" | "Medium" | "High";
    messages: IMessage[];
    createdAt: Date;
    updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
    sender: { type: String, enum: ["user", "admin"], required: true },
    message: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

const ticketSchema = new Schema<ITicket>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        subject: { type: String, required: true },
        category: {
            type: String,
            enum: ["General", "Billing", "Technical", "Feature Request", "Bug"],
            default: "General",
        },
        status: {
            type: String,
            enum: ["Open", "In Progress", "Resolved", "Closed"],
            default: "Open",
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Low",
        },
        messages: [messageSchema],
    },
    { timestamps: true }
);

export default mongoose.model<ITicket>("Ticket", ticketSchema);
