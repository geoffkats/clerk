/**
 * Paystack Webhook Handler
 * Handles charge.success, transfer.success, refund.processed events
 */
import { createEventId } from '../events.js';
// ==================== Handler Class ====================
export class PaystackWebhookHandler {
    logger;
    eventEmitter;
    verifier;
    webhookSecret;
    constructor(logger, eventEmitter, verifier, webhookSecret) {
        this.logger = logger;
        this.eventEmitter = eventEmitter;
        this.verifier = verifier;
        this.webhookSecret = webhookSecret;
    }
    /**
     * Handle incoming Paystack webhook
     */
    async handleWebhook(payload, signature, rawBody) {
        const eventId = createEventId('paystack');
        const receivedAt = new Date();
        try {
            // Log raw webhook for debugging
            this.logger.debug(`Paystack webhook received [${eventId}]: ${JSON.stringify(this.verifier.sanitizePayload(payload))}`);
            // Emit webhook received event
            this.eventEmitter.emitWebhookReceived({
                id: eventId,
                provider: 'paystack',
                eventType: payload.event,
                payload: this.verifier.sanitizePayload(payload),
                signature: signature || undefined,
                receivedAt,
            });
            // Verify signature
            if (this.webhookSecret) {
                const isValid = rawBody
                    ? this.verifier.verifyPaystackSignature(rawBody, signature || '', this.webhookSecret)
                    : this.verifier.verifyPaystackWebhook(payload, signature || '', this.webhookSecret).valid;
                if (!isValid) {
                    const error = 'Invalid webhook signature';
                    this.eventEmitter.emitWebhookError('paystack', error, payload, signature);
                    return { success: false, message: error };
                }
                this.logger.debug(`Paystack signature verified [${eventId}]`);
            }
            else {
                this.logger.warn(`Paystack webhook secret not configured, skipping signature verification [${eventId}]`);
            }
            // Validate payload structure
            if (!payload.event || !payload.data) {
                const error = 'Invalid webhook payload: missing event or data';
                this.eventEmitter.emitWebhookError('paystack', error, payload, signature);
                return { success: false, message: error };
            }
            // Route to specific handler based on event type
            switch (payload.event) {
                case 'charge.success':
                    return this.handleChargeSuccess(payload.data, eventId);
                case 'charge.failed':
                    return this.handleChargeFailed(payload.data, eventId);
                case 'transfer.success':
                    return this.handleTransferSuccess(payload.data, eventId);
                case 'transfer.failed':
                    return this.handleTransferFailed(payload.data, eventId);
                case 'transfer.reversed':
                    return this.handleTransferReversed(payload.data, eventId);
                case 'refund.processed':
                    return this.handleRefundProcessed(payload.data, eventId);
                case 'paymentrequest.success':
                case 'paymentrequest.failed':
                    // Payment request (Paystack Terminal, etc.)
                    this.logger.info(`Paystack payment request event [${eventId}]: ${payload.event}`);
                    return { success: true, message: `Payment request ${payload.event.split('.')[1]}` };
                case 'subscription.create':
                case 'subscription.disable':
                case 'subscription.enable':
                    // Subscription events - could be extended
                    this.logger.info(`Paystack subscription event [${eventId}]: ${payload.event}`);
                    return { success: true, message: `Subscription ${payload.event.split('.')[1]}` };
                default:
                    this.logger.warn(`Unhandled Paystack event type [${eventId}]: ${payload.event}`);
                    return { success: true, message: `Unhandled event: ${payload.event}` };
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Paystack webhook handling error [${eventId}]: ${errorMessage}`);
            this.eventEmitter.emitWebhookError('paystack', errorMessage, payload, signature);
            return { success: false, message: errorMessage };
        }
    }
    /**
     * Handle charge.success event
     */
    handleChargeSuccess(data, eventId) {
        this.logger.info(`Processing Paystack charge.success [${eventId}]: ${data.reference}`);
        const transaction = this.buildTransactionFromCharge(data, 'completed', eventId);
        // Emit payment success event
        this.eventEmitter.emitPaymentEvent('payment.success', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: 'Charge successful',
            transaction,
        };
    }
    /**
     * Handle charge.failed event
     */
    handleChargeFailed(data, eventId) {
        this.logger.info(`Processing Paystack charge.failed [${eventId}]: ${data.reference}`);
        const transaction = this.buildTransactionFromCharge(data, 'failed', eventId);
        // Emit payment failed event
        this.eventEmitter.emitPaymentEvent('payment.failed', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: `Charge failed: ${data.gateway_response || data.message || 'Unknown error'}`,
            transaction,
        };
    }
    /**
     * Handle transfer.success event
     */
    handleTransferSuccess(data, eventId) {
        this.logger.info(`Processing Paystack transfer.success [${eventId}]: ${data.reference}`);
        const transaction = this.buildTransactionFromTransfer(data, 'completed', eventId);
        // Emit transfer success event
        this.eventEmitter.emitPaymentEvent('transfer.success', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: 'Transfer successful',
            transaction,
        };
    }
    /**
     * Handle transfer.failed event
     */
    handleTransferFailed(data, eventId) {
        this.logger.info(`Processing Paystack transfer.failed [${eventId}]: ${data.reference}`);
        const transaction = this.buildTransactionFromTransfer(data, 'failed', eventId);
        // Emit transfer failed event
        this.eventEmitter.emitPaymentEvent('transfer.failed', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: `Transfer failed: ${data.reason || 'Unknown error'}`,
            transaction,
        };
    }
    /**
     * Handle transfer.reversed event
     */
    handleTransferReversed(data, eventId) {
        this.logger.info(`Processing Paystack transfer.reversed [${eventId}]: ${data.reference}`);
        const transaction = this.buildTransactionFromTransfer(data, 'refunded', eventId);
        // Emit transfer reversed event
        this.eventEmitter.emitPaymentEvent('transfer.reversed', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: 'Transfer reversed',
            transaction,
        };
    }
    /**
     * Handle refund.processed event
     */
    handleRefundProcessed(data, eventId) {
        this.logger.info(`Processing Paystack refund.processed [${eventId}]: ${data.transaction.reference}`);
        const transaction = {
            id: `paystack_refund_${data.id}`,
            providerTransactionId: String(data.transaction.id),
            provider: 'paystack',
            status: 'refunded',
            amount: {
                amount: data.amount / 100, // Convert from kobo/cents
                currency: data.currency,
            },
            customer: {
                name: data.refunded_by,
            },
            description: data.reason || 'Refund processed',
            metadata: {
                refundId: data.id,
                originalReference: data.transaction.reference,
                expectedAt: data.expected_at,
                eventId,
            },
            createdAt: new Date(data.created_at),
            updatedAt: new Date(data.updated_at),
            completedAt: data.refunded_at ? new Date(data.refunded_at) : undefined,
        };
        // Emit refund processed event
        this.eventEmitter.emitPaymentEvent('refund.processed', {
            provider: 'paystack',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: 'Refund processed',
            transaction,
        };
    }
    // ==================== Helper Methods ====================
    /**
     * Build Transaction from Paystack charge data
     */
    buildTransactionFromCharge(data, status, eventId) {
        // Parse phone number if available
        let phone;
        if (data.customer?.phone) {
            const phoneStr = data.customer.phone.replace(/^\+/, '');
            phone = {
                countryCode: phoneStr.substring(0, 3),
                nationalNumber: phoneStr.substring(3),
                formatted: `+${phoneStr}`,
            };
        }
        return {
            id: `paystack_charge_${data.id}`,
            providerTransactionId: data.reference,
            provider: 'paystack',
            status,
            amount: {
                amount: data.amount / 100, // Convert from kobo/cents
                currency: data.currency,
            },
            customer: {
                id: String(data.customer?.id),
                name: [data.customer?.first_name, data.customer?.last_name].filter(Boolean).join(' '),
                email: data.customer?.email,
                phone,
            },
            description: data.metadata?.description || data.metadata?.reason || `Paystack ${data.channel} payment`,
            metadata: {
                channel: data.channel,
                gatewayResponse: data.gateway_response,
                authorizationCode: data.authorization?.authorization_code,
                cardLast4: data.authorization?.last4,
                cardType: data.authorization?.card_type,
                bank: data.authorization?.bank,
                fees: data.fees / 100,
                ipAddress: data.ip_address,
                eventId,
                ...data.metadata,
            },
            createdAt: new Date(data.created_at),
            updatedAt: new Date(),
            completedAt: status === 'completed' ? new Date(data.paid_at || Date.now()) : undefined,
            failureReason: status === 'failed' ? (data.gateway_response || data.message) : undefined,
        };
    }
    /**
     * Build Transaction from Paystack transfer data
     */
    buildTransactionFromTransfer(data, status, eventId) {
        return {
            id: `paystack_transfer_${data.id}`,
            providerTransactionId: data.reference,
            provider: 'paystack',
            status,
            amount: {
                amount: data.amount / 100, // Convert from kobo/cents
                currency: data.currency,
            },
            customer: {
                name: data.recipient?.name,
                email: data.recipient?.details?.account_name,
            },
            description: data.reason,
            metadata: {
                recipientCode: data.recipient?.recipient_code,
                recipientType: data.recipient?.type,
                accountNumber: data.recipient?.details?.account_number,
                bankCode: data.recipient?.details?.bank_code,
                bankName: data.recipient?.details?.bank_name,
                source: data.source,
                transferredAt: data.transferred_at,
                eventId,
            },
            createdAt: new Date(data.created_at),
            updatedAt: new Date(data.updated_at),
            completedAt: status === 'completed' && data.transferred_at ? new Date(data.transferred_at) : undefined,
            failureReason: status === 'failed' ? data.reason : undefined,
        };
    }
}
// ==================== Factory Function ====================
export function createPaystackWebhookHandler(logger, eventEmitter, verifier, webhookSecret) {
    return new PaystackWebhookHandler(logger, eventEmitter, verifier, webhookSecret);
}
//# sourceMappingURL=paystack.js.map