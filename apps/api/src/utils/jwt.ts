import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export const generateToken = (userId: mongoose.Types.ObjectId, role: string) => {
  const secret = process.env.JWT_SECRET!;
  const expiresIn = '7d'; // 7 days for access token since no refresh tokens
  
  return jwt.sign({ id: userId, role }, secret, { expiresIn });
};

export const verifyToken = (token: string): any => {
  const secret = process.env.JWT_SECRET!;
  return jwt.verify(token, secret);
};
