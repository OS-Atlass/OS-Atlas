import { Response } from "express";
import User from "../models/User.js";
import { AuthRequest } from "../types/index.js";
import { UnauthorizedError, NotFoundError } from "../errors/AppError.js";

export const getUserProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  const user = await User.findById(req.user.id);
  
  if (!user) {
    throw new NotFoundError("User not found");
  }

  res.json(user);
};

