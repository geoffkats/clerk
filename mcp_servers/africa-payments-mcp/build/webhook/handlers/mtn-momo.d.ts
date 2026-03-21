/**
 * MTN MoMo Webhook Handler
 * Handles payment notifications and transfer callbacks
 */
import { Transaction } from '../../types/index.js';
import { Logger } from '../../utils/logger.js';
import { PaymentEventEmitter } from '../events.js';
import { WebhookVerifier } from '../verifier.js';
export interface MTNMoMoPaymentNotification {
    financialTransactionId: string;
    externalId: string;
    amount: string;
    currency: string;
    payer: {
        partyIdType: string;
        partyId: string;
    };
    payerMessage?: string;
    payeeNote?: string;
    status: 'SUCCESSFUL' | 'PENDING' | 'FAILED';
    reason?: string;
}
export interface MTNMoMoRequestToPayNotification {
    amount: string;
    currency: string;
    externalId: string;
    payer: {
        partyIdType: 'MSISDN' | 'EMAIL' | 'PARTY_CODE';
        partyId: string;
    };
    payerMessage?: string;
    payeeNote?: string;
    status: 'SUCCESSFUL' | 'PENDING' | 'FAILED';
    financialTransactionId?: string;
    reason?: string;
}
export interface MTNMoMoTransferNotification {
    amount: string;
    currency: string;
    externalId: string;
    payee: {
        partyIdType: 'MSISDN' | 'EMAIL' | 'PARTY_CODE';
        partyId: string;
    };
    payerMessage?: string;
    payeeNote?: string;
    status: 'SUCCESSFUL' | 'PENDING' | 'FAILED';
    financialTransactionId?: string;
    reason?: string;
}
export interface MTNMoMoCollectionCallback {
    transactionId: string;
    referenceId: string;
    status: 'SUCCESSFUL' | 'PENDING' | 'FAILED';
    amount: string;
    currency: string;
    phoneNumber: string;
    message?: string;
}
export declare class MTNMoMoWebhookHandler {
    private logger;
    private eventEmitter;
    private verifier;
    private apiKey?;
    constructor(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, apiKey?: string);
    /**
     * Handle incoming MTN MoMo webhook
     */
    handleWebhook(payload: any, headers: Record<string, string | string[] | undefined>): Promise<{
        success: boolean;
        message: string;
        transaction?: Transaction;
    }>;
    /**
     * Handle Request to Pay notification (customer payment)
     */
    private handleRequestToPayNotification;
    /**
     * Handle Payment Notification (deposit/transfer received)
     */
    private handlePaymentNotification;
    /**
     * Handle Transfer notification (payout)
     */
    private handleTransferNotification;
    /**
     * Handle Collection callback (alternative format)
     */
    private handleCollectionCallback;
    /**
     * Detect webhook type from payload
     */
    private detectWebhookType;
    /**
     * Map MTN status to our TransactionStatus
     */
    private mapStatus;
    /**
     * Parse party ID into PhoneNumber
     */
    private parsePartyId;
    /**
     * Parse phone number string
     */
    private parsePhoneNumber;
    /**
     * Extract API key from headers
     */
    private extractApiKey;
}
export declare function createMTNMoMoWebhookHandler(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, apiKey?: string): MTNMoMoWebhookHandler;
//# sourceMappingURL=mtn-momo.d.ts.map