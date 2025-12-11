import mongoose, { Document, Schema } from "mongoose";

export interface ILead extends Document {
    name: string;
    email: string;
    mobile: string;
    createdAt: Date;
}

const LeadSchema: Schema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    mobile: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

export default mongoose.model<ILead>("Lead", LeadSchema);
