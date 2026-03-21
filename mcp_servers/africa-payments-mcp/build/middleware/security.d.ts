/**
 * Security Middleware for Africa Payments MCP
 *
 * Express middleware for:
 * - IP whitelisting
 * - Webhook signature verification
 * - Rate limiting
 * - Request size limiting
 * - CORS configuration
 * - Security headers
 */
import { Request, Response, NextFunction } from 'express';
import cors from 'cors';
export interface IPWhitelistOptions {
    allowedIPs: string[];
    allowLocalhost?: boolean;
    provider?: 'paystack' | 'mpesa' | 'all';
}
/**
 * Create IP whitelist middleware
 */
export declare function createIPWhitelist(options: IPWhitelistOptions): (req: Request, res: Response, next: NextFunction) => void;
export interface SignatureVerificationOptions {
    secret: string;
    algorithm?: 'sha256' | 'sha512';
    headerName?: string;
    provider?: 'paystack' | 'mpesa' | 'generic';
}
/**
 * Create webhook signature verification middleware
 */
export declare function createSignatureVerification(options: SignatureVerificationOptions): (req: Request, res: Response, next: NextFunction) => void;
export interface RateLimitMiddlewareOptions {
    windowMs: number;
    maxRequests: number;
    keyGenerator?: (req: Request) => string;
    skipSuccessfulRequests?: boolean;
    message?: string;
}
/**
 * Create rate limiting middleware
 */
export declare function createRateLimiter(options: RateLimitMiddlewareOptions): (req: Request, res: Response, next: NextFunction) => void;
/**
 * Rate limiter with different limits for different endpoints
 */
export declare function createTieredRateLimiter(tiers: {
    webhooks: RateLimitMiddlewareOptions;
    api: RateLimitMiddlewareOptions;
    health: RateLimitMiddlewareOptions;
}): (req: Request, res: Response, next: NextFunction) => void;
export interface SizeLimitOptions {
    maxSize: string | number;
    message?: string;
}
/**
 * Create request size limit middleware
 */
export declare function createSizeLimit(options: SizeLimitOptions): (req: Request, res: Response, next: NextFunction) => void;
export interface CORSOptions {
    allowedOrigins: string[];
    allowedMethods?: string[];
    allowedHeaders?: string[];
    allowCredentials?: boolean;
    maxAge?: number;
}
/**
 * Create CORS middleware with strict configuration
 */
export declare function createCORS(options: CORSOptions): (req: cors.CorsRequest, res: {
    statusCode?: number | undefined;
    setHeader(key: string, value: string): any;
    end(): any;
}, next: (err?: any) => any) => void;
/**
 * Configure Helmet with recommended security headers
 */
export declare function createHelmetMiddleware(): (req: import("http").IncomingMessage, res: import("http").ServerResponse, next: (err?: unknown) => void) => void;
/**
 * Validate request content type
 */
export declare function validateContentType(allowedTypes?: string[]): (req: Request, res: Response, next: NextFunction) => void;
/**
 * Sanitize request body
 */
export declare function sanitizeRequest(): (req: Request, res: Response, next: NextFunction) => void;
export interface SecurityMiddlewareOptions {
    helmet?: boolean;
    cors?: CORSOptions;
    rateLimit?: RateLimitMiddlewareOptions;
    sizeLimit?: SizeLimitOptions;
}
/**
 * Apply all security middleware
 */
export declare function applySecurityMiddleware(app: any, options?: SecurityMiddlewareOptions): any;
/**
 * Security-focused error handler
 * Prevents information leakage in error responses
 */
export declare function securityErrorHandler(err: Error, req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=security.d.ts.map