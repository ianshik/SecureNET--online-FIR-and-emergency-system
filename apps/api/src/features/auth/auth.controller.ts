import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User, Citizen, Role } from '../../models/User';
import { generateToken } from '../../utils/jwt';
import { z } from 'zod';

import { registerSchema, loginSchema, updateProfileSchema } from '@securenet/shared';

export const register = async (req: Request, res: Response) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const { firstName, lastName, email, phone, password, role } = validatedData;

    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email or phone' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Default to Citizen for public registration
    const userRole = role || Role.CITIZEN;
    let user;

    if (userRole === Role.CITIZEN) {
      user = await Citizen.create({
        firstName, lastName, email, phone, passwordHash, role: userRole
      });
    } else if (userRole === Role.OFFICER) {
      user = await User.create({
        firstName, lastName, email, phone, passwordHash, role: userRole,
        badgeNumber: `OFF-${Math.floor(Math.random() * 10000)}`, // Auto-generate mock badge
        department: "POLICE" // Assuming POLICE by default for testing
      });
    } else {
      user = await User.create({
        firstName, lastName, email, phone, passwordHash, role: userRole
      });
    }

    const token = generateToken(user._id as any, user.role);

    res.status(201).json({
      success: true,
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        officerType: (user as any).officerType,
        token
      }
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed: ' + error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', '),
        errors: error.errors
      });
    }
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { email, password } = validatedData;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'User Not Found' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user._id as any, user.role);

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        officerType: (user as any).officerType,
        token
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMe = async (req: any, res: Response) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};



export const updateProfile = async (req: any, res: Response) => {
  try {
    const validatedData = updateProfileSchema.parse(req.body);
    const { firstName, lastName, phone, password } = validatedData;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;

    if (password) {
      user.passwordHash = await bcrypt.hash(password, 12);
    }

    await user.save();

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      }
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed: ' + error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', '),
        errors: error.errors
      });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
