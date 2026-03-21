/**
 * Security Utilities for Africa Payments MCP
 *
 * Provides security-related functions for:
 * - Masking sensitive data in logs
 * - Webhook signature verification
 * - Rate limiting
 * - Input sanitization
 * - Configuration validation
 */
/**
 * Mask sensitive data in logs
 * Recursively traverses objects and masks sensitive fields
 */
export declare function maskSensitiveData(data: any): any;
/**
 * Mask a phone number for logging (show only last 4 digits)
 */
export declare function maskPhoneNumber(phone: string): string;
/**
 * Mask an email address for logging
 */
export declare function maskEmail(email: string): string;
export type HashAlgorithm = 'sha256' | 'sha512';
/**
 * Verify webhook signature using HMAC
 *
 * @param payload - Raw request body
 * @param signature - Signature from header
 * @param secret - Webhook secret
 * @param algorithm - Hash algorithm
 * @returns boolean indicating if signature is valid
 */
export declare function verifyWebhookSignature(payload: string, signature: string, secret: string, algorithm?: HashAlgorithm): boolean;
/**
 * Verify Paystack webhook signature
 */
export declare function verifyPaystackSignature(payload: string, signature: string, secret: string): boolean;
/**
 * Verify M-Pesa webhook signature (if applicable)
 */
export declare function verifyMpesaSignature(payload: string, signature: string, secret: string): boolean;
export interface RateLimiterOptions {
    windowMs: number;
    maxRequests: number;
    keyPrefix?: string;
}
/**
 * Simple in-memory rate limiter
 * For production, consider using Redis-backed rate limiter
 */
export declare class RateLimiter {
    private store;
    private options;
    constructor(options: RateLimiterOptions);
    /**
     * Check if request is allowed
     * @param key - Unique identifier (IP, user ID, etc.)
     * @returns Object with allowed status and remaining info
     */
    check(key: string): {
        allowed: boolean;
        remaining: number;
        resetTime: number;
    };
    /**
     * Reset rate limit for a key
     */
    reset(key: string): void;
    /**
     * Get current status without incrementing
     */
    status(key: string): {
        count: number;
        remaining: number;
        resetTime: number;
    };
    private cleanup;
}
/**
 * Sanitize phone number to E.164 format
 * @param phone - Phone number string
 * @returns Sanitized phone number or empty string if invalid
 */
export declare function sanitizePhoneNumber(phone: string): string;
/**
 * Validate email format
 */
export declare function isValidEmail(email: string): boolean;
/**
 * Sanitize string input to prevent XSS
 */
export declare function sanitizeString(input: string): string;
/**
 * Validate amount is a positive number
 */
export declare function isValidAmount(amount: any): boolean;
/**
 * Validate currency code
 */
export declare function isValidCurrency(currency: string): boolean;
export interface ValidationError {
    field: string;
    message: string;
}
export interface ConfigValidationResult {
    valid: boolean;
    errors: ValidationError[];
}
interface ConfigToValidate {
    paystackSecretKey?: string;
    paystackPublicKey?: string;
    mpesaConsumerKey?: string;
    mpesaConsumerSecret?: string;
    mpesaPasskey?: string;
    mpesaShortcode?: string;
    webhookSecret?: string;
    environment?: string;
}
/**
 * Validate configuration for security issues
 */
export declare function validateConfig(config: ConfigToValidate): ConfigValidationResult;
export declare function getSecurityHeaders(): Record<string, string>;
/**
 * Check if IP is from a trusted payment provider
 */
export declare function isTrustedProviderIP(ip: string, provider?: 'paystack' | 'mpesa'): boolean;
/**
 * Validate IP format
 */
export declare function isValidIP(ip: string): boolean;
export {};
//# sourceMappingURL=security.d.ts.map