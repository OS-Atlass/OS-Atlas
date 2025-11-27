import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import CreditCard from "../models/CreditCard.js";

const router = express.Router();

// GET /credit-cards - Get all credit cards for the authenticated user
router.get(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const cards = await CreditCard.find({ userId: authReq.user.id })
        .select("-cardNumber") // Don't return encrypted card numbers
        .sort({ isDefault: -1, createdAt: -1 }); // Default cards first, then by creation date

      res.json({ cards });
    } catch (error: any) {
      console.error("Error fetching credit cards:", error);
      res.status(500).json({
        message: "Error fetching credit cards",
        error: error.message,
      });
    }
  }
);

// POST /credit-cards - Add a new credit card
router.post(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { cardholderName, cardNumber, expiryMonth, expiryYear, isDefault } = req.body;

      // Validate required fields
      if (!cardholderName || !cardNumber || !expiryMonth || !expiryYear) {
        return res.status(400).json({
          message: "Missing required fields: cardholderName, cardNumber, expiryMonth, expiryYear",
        });
      }

      // Validate expiry date
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth() + 1;

      if (expiryYear < currentYear || (expiryYear === currentYear && expiryMonth < currentMonth)) {
        return res.status(400).json({
          message: "Card has expired",
        });
      }

      // Clean card number for validation
      const cleanCardNumber = cardNumber.replace(/\D/g, "");

      // Basic card number validation
      if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
        return res.status(400).json({
          message: "Invalid card number length",
        });
      }

      // Check if card already exists (same last 4 digits and expiry)
      const last4 = cleanCardNumber.slice(-4);
      const existingCard = await CreditCard.findOne({
        userId: authReq.user.id,
        last4Digits: last4,
        expiryMonth,
        expiryYear,
      });

      if (existingCard) {
        return res.status(400).json({
          message: "A card with the same details already exists",
        });
      }

      // Create new credit card
      const newCard = new CreditCard({
        userId: authReq.user.id,
        cardholderName: cardholderName.trim(),
        cardNumber: cleanCardNumber, // Will be encrypted in pre-save hook
        expiryMonth: parseInt(expiryMonth),
        expiryYear: parseInt(expiryYear),
        isDefault: Boolean(isDefault),
      });

      await newCard.save();

      // Return card without sensitive data
      const savedCard = await CreditCard.findById(newCard._id).select("-cardNumber");

      res.status(201).json({
        message: "Credit card added successfully",
        card: savedCard,
      });
    } catch (error: any) {
      console.error("Error adding credit card:", error);
      res.status(500).json({
        message: "Error adding credit card",
        error: error.message,
      });
    }
  }
);

// PUT /credit-cards/:id - Update a credit card (limited fields)
router.put(
  "/:id",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { id } = req.params;
      const { cardholderName, expiryMonth, expiryYear, isDefault } = req.body;

      // Find the card and verify ownership
      const card = await CreditCard.findOne({
        _id: id,
        userId: authReq.user.id,
      });

      if (!card) {
        return res.status(404).json({
          message: "Credit card not found",
        });
      }

      // Update allowed fields
      if (cardholderName !== undefined) {
        card.cardholderName = cardholderName.trim();
      }

      if (expiryMonth !== undefined) {
        card.expiryMonth = parseInt(expiryMonth);
      }

      if (expiryYear !== undefined) {
        card.expiryYear = parseInt(expiryYear);
      }

      if (isDefault !== undefined) {
        card.isDefault = Boolean(isDefault);
      }

      // Validate expiry date if updated
      if (expiryMonth !== undefined || expiryYear !== undefined) {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;

        if (
          card.expiryYear < currentYear ||
          (card.expiryYear === currentYear && card.expiryMonth < currentMonth)
        ) {
          return res.status(400).json({
            message: "Card has expired",
          });
        }
      }

      await card.save();

      // Return updated card without sensitive data
      const updatedCard = await CreditCard.findById(card._id).select("-cardNumber");

      res.json({
        message: "Credit card updated successfully",
        card: updatedCard,
      });
    } catch (error: any) {
      console.error("Error updating credit card:", error);
      res.status(500).json({
        message: "Error updating credit card",
        error: error.message,
      });
    }
  }
);

// DELETE /credit-cards/:id - Delete a credit card
router.delete(
  "/:id",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { id } = req.params;

      // Find and delete the card, verify ownership
      const deletedCard = await CreditCard.findOneAndDelete({
        _id: id,
        userId: authReq.user.id,
      });

      if (!deletedCard) {
        return res.status(404).json({
          message: "Credit card not found",
        });
      }

      // If the deleted card was default, make another card default if available
      if (deletedCard.isDefault) {
        const nextCard = await CreditCard.findOne({
          userId: authReq.user.id,
        }).sort({ createdAt: 1 });

        if (nextCard) {
          nextCard.isDefault = true;
          await nextCard.save();
        }
      }

      res.json({
        message: "Credit card deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting credit card:", error);
      res.status(500).json({
        message: "Error deleting credit card",
        error: error.message,
      });
    }
  }
);

// PUT /credit-cards/:id/set-default - Set a card as default
router.put(
  "/:id/set-default",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { id } = req.params;

      // Find the card and verify ownership
      const card = await CreditCard.findOne({
        _id: id,
        userId: authReq.user.id,
      });

      if (!card) {
        return res.status(404).json({
          message: "Credit card not found",
        });
      }

      // Set as default (pre-save hook will handle removing default from others)
      card.isDefault = true;
      await card.save();

      res.json({
        message: "Default card updated successfully",
      });
    } catch (error: any) {
      console.error("Error setting default card:", error);
      res.status(500).json({
        message: "Error setting default card",
        error: error.message,
      });
    }
  }
);

export default router;
