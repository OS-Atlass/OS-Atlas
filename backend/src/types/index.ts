import { Request } from "express";

export interface AuthRequest extends Request {
  user?: {
    id: string;
  };
}

export interface TokenPayload {
  id: string;
  iat?: number;
  exp?: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

