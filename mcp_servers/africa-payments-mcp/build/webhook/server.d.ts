/**
 * Webhook Server for Africa Payments MCP
 * Express server to receive and process webhooks from all payment providers
 */
import { IncomingMessage } from 'http';
import { Logger } from '../utils/logger.js';
import { PaymentEventEmitter } from './events.js';
export interface WebhookServerConfig {
    port: number;
    host?: string;
    path?: string;
    secrets?: {
        paystack?: string;
        intasend?: string;
        'mtn-momo'?: string;
        'airtel-money'?: string;
    };
    getRawBody?: (req: IncomingMessage) => Promise<Buffer>;
    eventEmitter?: PaymentEventEmitter;
    logger?: Logger;
}
export interface WebhookLogEntry {
    id: string;
    timestamp: Date;
    provider: string;
    method: string;
    path: string;
    statusCode: number;
    processingTimeMs: number;
    success: boolean;
    error?: string;
}
export declare class WebhookServer {
    private server;
    private logger;
    private eventEmitter;
    private verifier;
    private config;
    private requestLogs;
    private maxLogEntries;
    private mpesaHandler;
    private paystackHandler;
    private mtnMomoHandler;
    private intasendHandler;
    constructor(config: WebhookServerConfig);
    /**
     * Start the webhook server
     */
    start(): Promise<void>;
    /**
     * Stop the webhook server
     */
    stop(): Promise<void>;
    /**
     * Handle incoming HTTP request
     */
    private handleRequest;
    /**
     * Handle M-Pesa webhook
     */
    private handleMpesaWebhook;
    /**
     * Handle Paystack webhook
     */
    private handlePaystackWebhook;
    /**
     * Handle MTN MoMo webhook
     */
    private handleMTNMoMoWebhook;
    /**
     * Handle IntaSend webhook
     */
    private handleIntaSendWebhook;
    /**
     * Handle health check
     */
    private handleHealthCheck;
    /**
     * Handle logs request
     */
    private handleLogsRequest;
    /**
     * Parse JSON body from request
     */
    private parseJsonBody;
    /**
     * Get raw body buffer from request
     */
    private getRawBody;
    /**
     * Extract header value (case-insensitive)
     */
    private extractHeader;
    /**
     * Send error response
     */
    private sendError;
    /**
     * Send OK response
     */
    private respondOk;
    /**
     * Log request for monitoring
     */
    private logRequest;
    /**
     * Get recent request logs
     */
    getLogs(limit?: number): WebhookLogEntry[];
    /**
     * Clear request logs
     */
    clearLogs(): void;
    /**
     * Get event emitter for registering handlers
     */
    getEventEmitter(): PaymentEventEmitter;
}
export declare function createWebhookServer(config: WebhookServerConfig): WebhookServer;
/**
 * Create Express middleware for handling webhooks
 * Usage: app.post('/webhooks/:provider', createWebhookMiddleware(config));
 */
export declare function createWebhookMiddleware(config: Omit<WebhookServerConfig, 'port' | 'host'>): (req: any, res: any, next: any) => Promise<void>;
//# sourceMappingURL=server.d.ts.map