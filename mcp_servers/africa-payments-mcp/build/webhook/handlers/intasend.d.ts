/**
 * IntaSend Webhook Handler
 * Handles payment and payout notifications
 */
import { Transaction } from '../../types/index.js';
import { Logger } from '../../utils/logger.js';
import { PaymentEventEmitter } from '../events.js';
import { WebhookVerifier } from '../verifier.js';
export type IntaSendEventType = 'payment.success' | 'payment.failed' | 'payment.pending' | 'payout.completed' | 'payout.failed' | 'payout.processing' | 'invoice.paid' | 'invoice.failed' | 'refund.processed';
export interface IntaSendPaymentNotification {
    invoice_id: string;
    state: 'COMPLETE' | 'FAILED' | 'PENDING' | 'PROCESSING';
    provider: 'M-PESA' | 'T-KASH' | 'AIRTEL' | 'MTN' | 'CARD' | 'BANK';
    charges: number;
    net_amount: number;
    currency: string;
    value: number;
    account: string;
    api_ref?: string;
    clearing_status?: 'Cleared' | 'Pending';
    failed_reason?: string | null;
    failed_code?: string | null;
    created_at: string;
    updated_at: string;
}
export interface IntaSendPayoutNotification {
    transaction_id: string;
    status: 'Completed' | 'Failed' | 'Processing' | 'Queued';
    provider: string;
    amount: number;
    currency: string;
    account: string;
    name?: string;
    narration?: string;
    reference?: string;
    created_at: string;
    updated_at: string;
    failed_reason?: string;
}
export interface IntaSendRefundNotification {
    refund_id: string;
    original_invoice_id: string;
    status: 'Completed' | 'Failed' | 'Processing';
    amount: number;
    currency: string;
    reason?: string;
    created_at: string;
    updated_at: string;
}
export interface IntaSendWalletNotification {
    wallet_id: string;
    transaction_type: 'credit' | 'debit';
    amount: number;
    currency: string;
    description?: string;
    balance_after: number;
    created_at: string;
}
export declare class IntaSendWebhookHandler {
    private logger;
    private eventEmitter;
    private verifier;
    private webhookSecret?;
    constructor(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, webhookSecret?: string);
    /**
     * Handle incoming IntaSend webhook
     */
    handleWebhook(payload: any, signature: string | undefined): Promise<{
        success: boolean;
        message: string;
        transaction?: Transaction;
    }>;
    /**
     * Handle Payment notification
     */
    private handlePaymentNotification;
    /**
     * Handle Payout notification
     */
    private handlePayoutNotification;
    /**
     * Handle Refund notification
     */
    private handleRefundNotification;
    /**
     * Handle Wallet notification (balance updates)
     */
    private handleWalletNotification;
    /**
     * Detect webhook type from payload
     */
    private detectWebhookType;
    /**
     * Map IntaSend payment status to TransactionStatus
     */
    private mapPaymentStatus;
    /**
     * Map IntaSend payout status to TransactionStatus
     */
    private mapPayoutStatus;
    /**
     * Parse phone number from account string
     * IntaSend account can be phone number, bank account, or name
     */
    private parsePhoneNumber;
}
export declare function createIntaSendWebhookHandler(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, webhookSecret?: string): IntaSendWebhookHandler;
//# sourceMappingURL=intasend.d.ts.map