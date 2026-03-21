/**
 * Webhook Event Emitter
 * Centralized event system for payment notifications
 */
import { EventEmitter } from 'events';
import { Transaction, TransactionStatus } from '../types/index.js';
import { Logger } from '../utils/logger.js';
export type PaymentEventType = 'payment.success' | 'payment.failed' | 'payment.pending' | 'payment.processing' | 'payment.cancelled' | 'payment.refunded' | 'payment.disputed' | 'transfer.success' | 'transfer.failed' | 'transfer.reversed' | 'refund.processed' | 'webhook.received' | 'webhook.error';
export interface PaymentEventData {
    eventType: PaymentEventType;
    provider: string;
    transaction?: Transaction;
    rawPayload: any;
    signature?: string;
    receivedAt: Date;
    processedAt?: Date;
    error?: string;
    metadata?: Record<string, any>;
}
export interface WebhookEvent {
    id: string;
    provider: string;
    eventType: string;
    payload: any;
    signature?: string;
    receivedAt: Date;
    ip?: string;
    userAgent?: string;
}
export type PaymentEventHandler = (data: PaymentEventData) => void | Promise<void>;
export type WebhookReceivedHandler = (event: WebhookEvent) => void | Promise<void>;
export declare class PaymentEventEmitter extends EventEmitter {
    private logger;
    private processedEvents;
    private maxCacheSize;
    constructor(logger: Logger);
    private setupDefaultListeners;
    /**
     * Emit a payment event
     */
    emitPaymentEvent(eventType: PaymentEventType, data: Omit<PaymentEventData, 'eventType' | 'processedAt'>): boolean;
    /**
     * Emit webhook received event
     */
    emitWebhookReceived(event: WebhookEvent): boolean;
    /**
     * Emit webhook error event
     */
    emitWebhookError(provider: string, error: string, rawPayload: any, signature?: string): boolean;
    /**
     * Subscribe to a specific payment event
     */
    onPaymentEvent(eventType: PaymentEventType, handler: PaymentEventHandler): this;
    /**
     * Subscribe to all payment events
     */
    onAllPaymentEvents(handler: PaymentEventHandler): this;
    /**
     * Subscribe to webhook received events
     */
    onWebhookReceived(handler: WebhookReceivedHandler): this;
    /**
     * Subscribe to webhook errors
     */
    onWebhookError(handler: (data: PaymentEventData) => void): this;
    /**
     * Check if an event is a duplicate (idempotency check)
     */
    private isDuplicate;
    /**
     * Track an event for idempotency
     */
    private trackEvent;
    /**
     * Get the number of tracked events (for monitoring)
     */
    getTrackedEventCount(): number;
    /**
     * Clear all tracked events
     */
    clearTrackedEvents(): void;
}
export declare function getGlobalEventEmitter(logger?: Logger): PaymentEventEmitter;
export declare function setGlobalEventEmitter(emitter: PaymentEventEmitter): void;
export declare function mapStatusToEventType(status: TransactionStatus, isRefund?: boolean): PaymentEventType;
export declare function createEventId(provider: string, timestamp?: Date): string;
//# sourceMappingURL=events.d.ts.map