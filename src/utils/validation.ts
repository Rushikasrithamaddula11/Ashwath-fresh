import { z } from 'zod';

export const phoneRegex = /^[6-9]\d{9}$/;
export const pincodeRegex = /^\d{6}$/;

export const addressSchema = z.object({
  label: z.string().min(1, 'Label is required').default('Home'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => phoneRegex.test(v), 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  houseNo: z.string().trim().min(1, 'House / Flat number is required'),
  street: z.string().trim().min(2, 'Street / Road is required'),
  area: z.string().trim().min(2, 'Area / Landmark is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z
    .string()
    .trim()
    .refine((v) => pincodeRegex.test(v), 'Enter a valid 6-digit pincode'),
  notes: z.string().max(300, 'Notes cannot exceed 300 characters').optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => phoneRegex.test(v), 'Enter a valid 10-digit mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  description: z.string().trim().min(5, 'Description must be at least 5 characters'),
  category: z.string().min(1, 'Category is required'),
  originalPrice: z.coerce.number().min(1, 'Original price must be greater than 0'),
  price: z.coerce.number().min(1, 'Selling price must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  weight: z.string().min(1, 'Weight label is required'),
  stock: z.coerce.number().min(0, 'Stock cannot be negative'),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3, 'Coupon code must be at least 3 characters').toUpperCase(),
  title: z.string().trim().min(3, 'Coupon title is required'),
  type: z.enum(['percentage', 'fixed']),
  value: z.coerce.number().positive('Discount value must be greater than 0'),
  minCartValue: z.coerce.number().min(0, 'Minimum cart value cannot be negative'),
  maxDiscount: z.coerce.number().min(0).optional(),
  expiresAt: z.string().min(1, 'Expiration date is required'),
  usageLimit: z.coerce.number().min(1).optional(),
  firstOrderOnly: z.boolean().optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  title: z.string().trim().max(80).optional(),
  comment: z.string().trim().min(4, 'Please write at least 4 characters for your review').max(500),
});

export const deliveryPartnerSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => phoneRegex.test(v), 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email address'),
  vehicleType: z.string().min(2, 'Vehicle type is required'),
  vehicleNumber: z.string().min(3, 'Vehicle number is required'),
});
