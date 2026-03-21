/**
 * Paystack Webhook Handler
 * Handles charge.success, transfer.success, refund.processed events
 */
import { Transaction } from '../../types/index.js';
import { Logger } from '../../utils/logger.js';
import { PaymentEventEmitter } from '../events.js';
import { WebhookVerifier } from '../verifier.js';
export type PaystackEventType = 'charge.success' | 'charge.failed' | 'charge.pending' | 'transfer.success' | 'transfer.failed' | 'transfer.reversed' | 'refund.processed' | 'refund.pending' | 'paymentrequest.success' | 'paymentrequest.failed' | 'invoice.create' | 'invoice.update' | 'subscription.create' | 'subscription.disable' | 'subscription.enable';
export interface PaystackWebhookPayload {
    event: PaystackEventType;
    data: PaystackChargeData | PaystackTransferData | PaystackRefundData;
}
export interface PaystackChargeData {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    message?: string;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    channel: string;
    currency: string;
    ip_address?: string;
    metadata: Record<string, any>;
    log?: any;
    fees: number;
    fees_split?: any;
    authorization: {
        authorization_code: string;
        bin: string;
        last4: string;
        exp_month: string;
        exp_year: string;
        channel: string;
        card_type: string;
        bank: string;
        country_code: string;
        brand: string;
        reusable: boolean;
        signature?: string;
        account_name?: string;
    };
    customer: {
        id: number;
        first_name: string;
        last_name: string;
        email: string;
        customer_code: string;
        phone: string;
        metadata?: Record<string, any>;
        risk_action: string;
    };
    plan?: any;
    subaccount?: any;
    split?: any;
    order_id?: string;
    paidAt: string;
    createdAt: string;
    requested_amount: number;
}
export interface PaystackTransferData {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    source: string;
    source_details?: any;
    reason: string;
    recipient: {
        id: number;
        domain: string;
        type: string;
        currency: string;
        name: string;
        details: {
            account_number: string;
            account_name?: string;
            bank_code: string;
            bank_name: string;
        };
        description: string;
        metadata?: Record<string, any>;
        recipient_code: string;
    };
    created_at: string;
    updated_at: string;
    transferred_at?: string;
}
export interface PaystackRefundData {
    id: number;
    transaction: {
        id: number;
        reference: string;
        domain: string;
        amount: number;
        currency: string;
    };
    amount: number;
    currency: string;
    status: string;
    refunded_by: string;
    refunded_at?: string;
    expected_at?: string;
    reason?: string;
    created_at: string;
    updated_at: string;
}
export declare class PaystackWebhookHandler {
    private logger;
    private eventEmitter;
    private verifier;
    private webhookSecret?;
    constructor(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, webhookSecret?: string);
    /**
     * Handle incoming Paystack webhook
     */
    handleWebhook(payload: PaystackWebhookPayload, signature: string | undefined, rawBody?: string): Promise<{
        success: boolean;
        message: string;
        transaction?: Transaction;
    }>;
    /**
     * Handle charge.success event
     */
    private handleChargeSuccess;
    /**
     * Handle charge.failed event
     */
    private handleChargeFailed;
    /**
     * Handle transfer.success event
     */
    private handleTransferSuccess;
    /**
     * Handle transfer.failed event
     */
    private handleTransferFailed;
    /**
     * Handle transfer.reversed event
     */
    private handleTransferReversed;
    /**
     * Handle refund.processed event
     */
    private handleRefundProcessed;
    /**
     * Build Transaction from Paystack charge data
     */
    private buildTransactionFromCharge;
    /**
     * Build Transaction from Paystack transfer data
     */
    private buildTransactionFromTransfer;
}
export declare function createPaystackWebhookHandler(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier, webhookSecret?: string): PaystackWebhookHandler;
//# sourceMappingURL=paystack.d.ts.map