/**
 * M-Pesa Webhook Handler
 * Handles C2B, STK Push, and B2C callbacks
 */
import { Transaction } from '../../types/index.js';
import { Logger } from '../../utils/logger.js';
import { PaymentEventEmitter } from '../events.js';
import { WebhookVerifier } from '../verifier.js';
export interface MpesaStkPushCallback {
    Body: {
        stkCallback: MpesaStkCallbackBody;
    };
}
interface MpesaStkCallbackBody {
    MerchantRequestID: string;
    CheckoutRequestID: string;
    ResultCode: number;
    ResultDesc: string;
    CallbackMetadata?: {
        Item: Array<{
            Name: string;
            Value: string | number;
        }>;
    };
}
export interface MpesaC2BCallback {
    TransactionType: string;
    TransID: string;
    TransTime: string;
    TransAmount: string;
    BusinessShortCode: string;
    BillRefNumber: string;
    InvoiceNumber?: string;
    OrgAccountBalance?: string;
    ThirdPartyTransID?: string;
    MSISDN: string;
    FirstName?: string;
    MiddleName?: string;
    LastName?: string;
}
export interface MpesaB2CCallback {
    Result: {
        ResultType: number;
        ResultCode: number;
        ResultDesc: string;
        OriginatorConversationID: string;
        ConversationID: string;
        TransactionID: string;
        ResultParameters?: {
            ResultParameter: Array<{
                Key: string;
                Value: any;
            }>;
        };
        ReferenceData?: {
            ReferenceItem: {
                Key: string;
                Value: any;
            };
        };
    };
}
export interface MpesaReversalCallback {
    Result: {
        ResultType: number;
        ResultCode: number;
        ResultDesc: string;
        OriginatorConversationID: string;
        ConversationID: string;
        TransactionID: string;
    };
}
export declare class MpesaWebhookHandler {
    private logger;
    private eventEmitter;
    private verifier;
    constructor(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier);
    /**
     * Handle incoming M-Pesa webhook
     */
    handleWebhook(payload: any, headers: Record<string, string | string[] | undefined>): Promise<{
        success: boolean;
        message: string;
        transaction?: Transaction;
    }>;
    /**
     * Handle STK Push callback
     */
    private handleStkPushCallback;
    /**
     * Handle C2B (Customer to Business) callback
     */
    private handleC2BCallback;
    /**
     * Handle B2C (Business to Customer) callback
     */
    private handleB2CCallback;
    /**
     * Handle Reversal callback
     */
    private handleReversalCallback;
    /**
     * Detect event type from payload
     */
    private detectEventType;
    /**
     * Parse callback metadata into key-value object
     */
    private parseCallbackMetadata;
    /**
     * Parse result parameters into key-value object
     */
    private parseResultParameters;
    /**
     * Parse phone number from M-Pesa name format
     * Format is typically: "Name - 2547XXXXXXXX"
     */
    private parsePhoneNumber;
}
export declare function createMpesaWebhookHandler(logger: Logger, eventEmitter: PaymentEventEmitter, verifier: WebhookVerifier): MpesaWebhookHandler;
export {};
//# sourceMappingURL=mpesa.d.ts.map