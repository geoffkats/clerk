/**
 * Webhook Event Emitter
 * Centralized event system for payment notifications
 */
import { EventEmitter } from 'events';
import { Logger } from '../utils/logger.js';
// ==================== Event Emitter Class ====================
export class PaymentEventEmitter extends EventEmitter {
    logger;
    processedEvents = new Set();
    maxCacheSize = 10000; // Prevent memory leak
    constructor(logger) {
        super();
        this.logger = logger;
        this.setupDefaultListeners();
    }
    setupDefaultListeners() {
        // Log all events for debugging
        this.on('webhook.received', (event) => {
            this.logger.info(`📨 Webhook received from ${event.provider}: ${event.eventType}`);
        });
        this.on('webhook.error', (data) => {
            this.logger.error(`❌ Webhook error from ${data.provider}: ${data.error}`);
        });
        this.on('payment.success', (data) => {
            const tx = data.transaction;
            if (tx) {
                this.logger.info(`✅ Payment successful: ${tx.providerTransactionId} (${tx.amount.amount} ${tx.amount.currency})`);
            }
        });
        this.on('payment.failed', (data) => {
            const tx = data.transaction;
            if (tx) {
                this.logger.error(`❌ Payment failed: ${tx.providerTransactionId} - ${tx.failureReason || 'Unknown error'}`);
            }
        });
        this.on('payment.refunded', (data) => {
            const tx = data.transaction;
            if (tx) {
                this.logger.info(`💰 Payment refunded: ${tx.providerTransactionId}`);
            }
        });
    }
    /**
     * Emit a payment event
     */
    emitPaymentEvent(eventType, data) {
        const eventData = {
            ...data,
            eventType,
            processedAt: new Date(),
        };
        // Check for duplicates using transaction ID if available
        if (data.transaction?.id) {
            const eventKey = `${eventType}:${data.transaction.id}`;
            if (this.isDuplicate(eventKey)) {
                this.logger.warn(`⚠️ Duplicate event detected: ${eventKey}`);
                return false;
            }
            this.trackEvent(eventKey);
        }
        return this.emit(eventType, eventData);
    }
    /**
     * Emit webhook received event
     */
    emitWebhookReceived(event) {
        return this.emit('webhook.received', event);
    }
    /**
     * Emit webhook error event
     */
    emitWebhookError(provider, error, rawPayload, signature) {
        return this.emitPaymentEvent('webhook.error', {
            provider,
            rawPayload,
            signature,
            receivedAt: new Date(),
            error,
        });
    }
    /**
     * Subscribe to a specific payment event
     */
    onPaymentEvent(eventType, handler) {
        this.on(eventType, handler);
        return this;
    }
    /**
     * Subscribe to all payment events
     */
    onAllPaymentEvents(handler) {
        const eventTypes = [
            'payment.success',
            'payment.failed',
            'payment.pending',
            'payment.processing',
            'payment.cancelled',
            'payment.refunded',
            'payment.disputed',
            'transfer.success',
            'transfer.failed',
            'transfer.reversed',
            'refund.processed',
        ];
        eventTypes.forEach((eventType) => {
            this.on(eventType, handler);
        });
        return this;
    }
    /**
     * Subscribe to webhook received events
     */
    onWebhookReceived(handler) {
        this.on('webhook.received', handler);
        return this;
    }
    /**
     * Subscribe to webhook errors
     */
    onWebhookError(handler) {
        this.on('webhook.error', handler);
        return this;
    }
    /**
     * Check if an event is a duplicate (idempotency check)
     */
    isDuplicate(eventKey) {
        return this.processedEvents.has(eventKey);
    }
    /**
     * Track an event for idempotency
     */
    trackEvent(eventKey) {
        // Prevent memory leak by limiting cache size
        if (this.processedEvents.size >= this.maxCacheSize) {
            // Clear oldest 20% of entries
            const entriesToDelete = Math.floor(this.maxCacheSize * 0.2);
            const entries = Array.from(this.processedEvents).slice(0, entriesToDelete);
            entries.forEach((key) => this.processedEvents.delete(key));
        }
        this.processedEvents.add(eventKey);
        // Auto-expire after 24 hours
        setTimeout(() => {
            this.processedEvents.delete(eventKey);
        }, 24 * 60 * 60 * 1000);
    }
    /**
     * Get the number of tracked events (for monitoring)
     */
    getTrackedEventCount() {
        return this.processedEvents.size;
    }
    /**
     * Clear all tracked events
     */
    clearTrackedEvents() {
        this.processedEvents.clear();
    }
}
// ==================== Singleton Instance ====================
let globalEventEmitter = null;
export function getGlobalEventEmitter(logger) {
    if (!globalEventEmitter) {
        globalEventEmitter = new PaymentEventEmitter(logger || new Logger());
    }
    return globalEventEmitter;
}
export function setGlobalEventEmitter(emitter) {
    globalEventEmitter = emitter;
}
// ==================== Helper Functions ====================
export function mapStatusToEventType(status, isRefund = false) {
    switch (status) {
        case 'completed':
            return isRefund ? 'refund.processed' : 'payment.success';
        case 'failed':
            return 'payment.failed';
        case 'pending':
            return 'payment.pending';
        case 'processing':
            return 'payment.processing';
        case 'cancelled':
            return 'payment.cancelled';
        case 'refunded':
            return 'payment.refunded';
        default:
            return 'payment.pending';
    }
}
export function createEventId(provider, timestamp = new Date()) {
    return `${provider}_${timestamp.getTime()}_${Math.random().toString(36).substring(2, 11)}`;
}
//# sourceMappingURL=events.js.map