/**
 * MTN MoMo Webhook Handler
 * Handles payment notifications and transfer callbacks
 */
import { createEventId } from '../events.js';
// ==================== Handler Class ====================
export class MTNMoMoWebhookHandler {
    logger;
    eventEmitter;
    verifier;
    apiKey;
    constructor(logger, eventEmitter, verifier, apiKey) {
        this.logger = logger;
        this.eventEmitter = eventEmitter;
        this.verifier = verifier;
        this.apiKey = apiKey;
    }
    /**
     * Handle incoming MTN MoMo webhook
     */
    async handleWebhook(payload, headers) {
        const eventId = createEventId('mtn-momo');
        const receivedAt = new Date();
        try {
            // Log raw webhook for debugging
            this.logger.debug(`MTN MoMo webhook received [${eventId}]: ${JSON.stringify(this.verifier.sanitizePayload(payload))}`);
            // Determine webhook type
            const webhookType = this.detectWebhookType(payload);
            // Emit webhook received event
            this.eventEmitter.emitWebhookReceived({
                id: eventId,
                provider: 'mtn-momo',
                eventType: webhookType,
                payload: this.verifier.sanitizePayload(payload),
                receivedAt,
            });
            // Verify webhook
            const apiKeyFromHeader = this.extractApiKey(headers);
            const verification = this.verifier.verifyMtnMomoWebhook(payload, apiKeyFromHeader, this.apiKey);
            if (!verification.valid) {
                this.eventEmitter.emitWebhookError('mtn-momo', verification.error || 'Verification failed', payload);
                return { success: false, message: verification.error || 'Invalid webhook' };
            }
            // Route to specific handler
            switch (webhookType) {
                case 'request_to_pay':
                    return this.handleRequestToPayNotification(payload, eventId);
                case 'payment_notification':
                    return this.handlePaymentNotification(payload, eventId);
                case 'transfer':
                    return this.handleTransferNotification(payload, eventId);
                case 'collection_callback':
                    return this.handleCollectionCallback(payload, eventId);
                default:
                    this.logger.warn(`Unknown MTN MoMo webhook type [${eventId}]`);
                    return { success: false, message: 'Unknown webhook type' };
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`MTN MoMo webhook handling error [${eventId}]: ${errorMessage}`);
            this.eventEmitter.emitWebhookError('mtn-momo', errorMessage, payload);
            return { success: false, message: errorMessage };
        }
    }
    /**
     * Handle Request to Pay notification (customer payment)
     */
    handleRequestToPayNotification(data, eventId) {
        this.logger.info(`Processing MTN MoMo Request to Pay [${eventId}]: ${data.externalId}`);
        const status = this.mapStatus(data.status);
        const isSuccess = status === 'completed';
        // Parse payer phone
        const phone = this.parsePartyId(data.payer);
        const transaction = {
            id: `mtnmomo_reqpay_${data.externalId}`,
            providerTransactionId: data.financialTransactionId || data.externalId,
            provider: 'mtn-momo',
            status,
            amount: {
                amount: parseFloat(data.amount),
                currency: data.currency,
            },
            customer: {
                phone,
            },
            description: data.payeeNote || data.payerMessage || 'MTN MoMo Payment',
            metadata: {
                externalId: data.externalId,
                partyIdType: data.payer.partyIdType,
                reason: data.reason,
                eventId,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
            completedAt: isSuccess ? new Date() : undefined,
            failureReason: !isSuccess ? (data.reason || data.status) : undefined,
        };
        // Emit appropriate event
        const eventType = isSuccess ? 'payment.success' :
            status === 'failed' ? 'payment.failed' : 'payment.pending';
        this.eventEmitter.emitPaymentEvent(eventType, {
            provider: 'mtn-momo',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: isSuccess ? 'Payment successful' : `Payment ${data.status}`,
            transaction,
        };
    }
    /**
     * Handle Payment Notification (deposit/transfer received)
     */
    handlePaymentNotification(data, eventId) {
        this.logger.info(`Processing MTN MoMo Payment Notification [${eventId}]: ${data.financialTransactionId}`);
        const status = this.mapStatus(data.status);
        const isSuccess = status === 'completed';
        // Parse payer phone
        const phone = this.parsePartyId(data.payer);
        const transaction = {
            id: `mtnmomo_payment_${data.financialTransactionId}`,
            providerTransactionId: data.financialTransactionId,
            provider: 'mtn-momo',
            status,
            amount: {
                amount: parseFloat(data.amount),
                currency: data.currency,
            },
            customer: {
                phone,
            },
            description: data.payeeNote || data.payerMessage || 'MTN MoMo Deposit',
            metadata: {
                externalId: data.externalId,
                partyIdType: data.payer.partyIdType,
                reason: data.reason,
                eventId,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
            completedAt: isSuccess ? new Date() : undefined,
            failureReason: !isSuccess ? (data.reason || data.status) : undefined,
        };
        // Emit appropriate event
        const eventType = isSuccess ? 'payment.success' :
            status === 'failed' ? 'payment.failed' : 'payment.pending';
        this.eventEmitter.emitPaymentEvent(eventType, {
            provider: 'mtn-momo',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: isSuccess ? 'Payment received' : `Payment ${data.status}`,
            transaction,
        };
    }
    /**
     * Handle Transfer notification (payout)
     */
    handleTransferNotification(data, eventId) {
        this.logger.info(`Processing MTN MoMo Transfer [${eventId}]: ${data.externalId}`);
        const status = this.mapStatus(data.status);
        const isSuccess = status === 'completed';
        // Parse payee phone
        const phone = this.parsePartyId(data.payee);
        const transaction = {
            id: `mtnmomo_transfer_${data.externalId}`,
            providerTransactionId: data.financialTransactionId || data.externalId,
            provider: 'mtn-momo',
            status,
            amount: {
                amount: parseFloat(data.amount),
                currency: data.currency,
            },
            customer: {
                phone,
            },
            description: data.payeeNote || data.payerMessage || 'MTN MoMo Transfer',
            metadata: {
                externalId: data.externalId,
                partyIdType: data.payee.partyIdType,
                reason: data.reason,
                eventId,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
            completedAt: isSuccess ? new Date() : undefined,
            failureReason: !isSuccess ? (data.reason || data.status) : undefined,
        };
        // Emit appropriate event
        const eventType = isSuccess ? 'transfer.success' :
            status === 'failed' ? 'transfer.failed' : 'transfer.success';
        this.eventEmitter.emitPaymentEvent(eventType, {
            provider: 'mtn-momo',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: isSuccess ? 'Transfer successful' : `Transfer ${data.status}`,
            transaction,
        };
    }
    /**
     * Handle Collection callback (alternative format)
     */
    handleCollectionCallback(data, eventId) {
        this.logger.info(`Processing MTN MoMo Collection Callback [${eventId}]: ${data.transactionId}`);
        const status = this.mapStatus(data.status);
        const isSuccess = status === 'completed';
        // Parse phone number
        const phone = this.parsePhoneNumber(data.phoneNumber);
        const transaction = {
            id: `mtnmomo_collection_${data.referenceId}`,
            providerTransactionId: data.transactionId,
            provider: 'mtn-momo',
            status,
            amount: {
                amount: parseFloat(data.amount),
                currency: data.currency,
            },
            customer: {
                phone,
            },
            description: data.message || 'MTN MoMo Collection',
            metadata: {
                referenceId: data.referenceId,
                eventId,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
            completedAt: isSuccess ? new Date() : undefined,
            failureReason: !isSuccess ? data.message : undefined,
        };
        // Emit appropriate event
        const eventType = isSuccess ? 'payment.success' :
            status === 'failed' ? 'payment.failed' : 'payment.pending';
        this.eventEmitter.emitPaymentEvent(eventType, {
            provider: 'mtn-momo',
            transaction,
            rawPayload: data,
            receivedAt: new Date(),
        });
        return {
            success: true,
            message: isSuccess ? 'Collection successful' : `Collection ${data.status}`,
            transaction,
        };
    }
    // ==================== Helper Methods ====================
    /**
     * Detect webhook type from payload
     */
    detectWebhookType(payload) {
        if (payload.payer && payload.externalId && !payload.financialTransactionId) {
            return 'request_to_pay';
        }
        if (payload.financialTransactionId && payload.payer) {
            return 'payment_notification';
        }
        if (payload.payee) {
            return 'transfer';
        }
        if (payload.transactionId && payload.referenceId) {
            return 'collection_callback';
        }
        return 'unknown';
    }
    /**
     * Map MTN status to our TransactionStatus
     */
    mapStatus(mtnStatus) {
        switch (mtnStatus.toUpperCase()) {
            case 'SUCCESSFUL':
                return 'completed';
            case 'PENDING':
                return 'pending';
            case 'FAILED':
                return 'failed';
            default:
                return 'pending';
        }
    }
    /**
     * Parse party ID into PhoneNumber
     */
    parsePartyId(party) {
        if (party.partyIdType === 'MSISDN') {
            return this.parsePhoneNumber(party.partyId);
        }
        return undefined;
    }
    /**
     * Parse phone number string
     */
    parsePhoneNumber(phoneStr) {
        const cleanPhone = phoneStr.replace(/^\+/, '').replace(/\s/g, '');
        // Handle various formats
        let countryCode = '';
        let nationalNumber = '';
        if (cleanPhone.startsWith('256')) {
            // Uganda
            countryCode = '256';
            nationalNumber = cleanPhone.substring(3);
        }
        else if (cleanPhone.startsWith('233')) {
            // Ghana
            countryCode = '233';
            nationalNumber = cleanPhone.substring(3);
        }
        else if (cleanPhone.startsWith('237')) {
            // Cameroon
            countryCode = '237';
            nationalNumber = cleanPhone.substring(3);
        }
        else if (cleanPhone.startsWith('250')) {
            // Rwanda
            countryCode = '250';
            nationalNumber = cleanPhone.substring(3);
        }
        else {
            // Default: assume first 3 digits are country code
            countryCode = cleanPhone.substring(0, 3);
            nationalNumber = cleanPhone.substring(3);
        }
        return {
            countryCode,
            nationalNumber,
            formatted: `+${cleanPhone}`,
        };
    }
    /**
     * Extract API key from headers
     */
    extractApiKey(headers) {
        const authHeader = headers['authorization'] || headers['Authorization'];
        if (authHeader) {
            const auth = Array.isArray(authHeader) ? authHeader[0] : authHeader;
            // Remove Bearer prefix
            return auth.replace(/^Bearer\s+/i, '');
        }
        const apiKeyHeader = headers['x-api-key'] || headers['X-API-Key'];
        if (apiKeyHeader) {
            return Array.isArray(apiKeyHeader) ? apiKeyHeader[0] : apiKeyHeader;
        }
        return undefined;
    }
}
// ==================== Factory Function ====================
export function createMTNMoMoWebhookHandler(logger, eventEmitter, verifier, apiKey) {
    return new MTNMoMoWebhookHandler(logger, eventEmitter, verifier, apiKey);
}
//# sourceMappingURL=mtn-momo.js.map