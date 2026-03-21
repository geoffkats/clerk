/**
 * Webhook Signature Verification Utilities
 * HMAC validation for each payment provider
 */
import { Logger } from '../utils/logger.js';
export interface VerificationResult {
    valid: boolean;
    error?: string;
    details?: Record<string, any>;
}
export interface MpesaCallbackMetadata {
    Item: Array<{
        Name: string;
        Value: string | number;
    }>;
}
export interface MpesaStkCallback {
    MerchantRequestID: string;
    CheckoutRequestID: string;
    ResultCode: number;
    ResultDesc: string;
    CallbackMetadata?: MpesaCallbackMetadata;
}
export declare class WebhookVerifier {
    private logger;
    constructor(logger: Logger);
    /**
     * Verify M-Pesa webhook callback
     * Note: M-Pesa doesn't use HMAC signatures, but validates via API calls
     * We verify the structure and ResultCode
     */
    verifyMpesaWebhook(payload: any): VerificationResult;
    /**
     * Verify M-Pesa B2C result callback
     */
    verifyMpesaB2CWebhook(payload: any): VerificationResult;
    /**
     * Verify Paystack webhook signature
     * Paystack uses HMAC-SHA512 of the request body with your webhook secret
     */
    verifyPaystackWebhook(payload: any, signature: string, secret: string): VerificationResult;
    /**
     * Verify Paystack signature without full payload validation
     * Useful for raw body verification
     */
    verifyPaystackSignature(rawBody: string | Buffer, signature: string, secret: string): boolean;
    /**
     * Verify MTN MoMo webhook
     * MTN MoMo uses API Key validation and OAuth2
     */
    verifyMtnMomoWebhook(payload: any, apiKey?: string, expectedApiKey?: string): VerificationResult;
    /**
     * Verify MTN MoMo API user credentials
     */
    verifyMtnMomoApiKey(apiKey: string, subscriptionKey: string): VerificationResult;
    /**
     * Verify IntaSend webhook signature
     * IntaSend uses HMAC-SHA256 verification
     */
    verifyIntasendWebhook(payload: any, signature: string, secret: string): VerificationResult;
    /**
     * Verify Airtel Money webhook
     * Airtel Money uses Bearer token authentication
     */
    verifyAirtelMoneyWebhook(payload: any, bearerToken?: string, expectedToken?: string): VerificationResult;
    /**
     * Generic HMAC signature verification
     */
    verifyHmacSignature(payload: string | Buffer, signature: string, secret: string, algorithm?: 'sha256' | 'sha512'): boolean;
    /**
     * Extract signature from request headers
     * Different providers use different header names
     */
    extractSignature(headers: Record<string, string | string[] | undefined>, provider: string): string | undefined;
    /**
     * Sanitize webhook payload for logging (remove sensitive data)
     */
    sanitizePayload(payload: any): any;
}
export declare function getGlobalVerifier(logger?: Logger): WebhookVerifier;
//# sourceMappingURL=verifier.d.ts.map