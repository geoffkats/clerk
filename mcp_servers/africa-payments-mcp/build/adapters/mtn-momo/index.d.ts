/**
 * MTN Mobile Money API Adapter
 * Official API docs: https://momodeveloper.mtn.com/
 */
import { PaymentProvider, MTNMoMoConfig, SendMoneyParams, RequestPaymentParams, RefundParams, Transaction, Money, PaymentMethod } from '../../types/index.js';
export declare class MTNMoMoAdapter implements PaymentProvider {
    readonly config: MTNMoMoConfig;
    readonly name = "mtn_momo";
    readonly displayName = "MTN Mobile Money";
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    private accessToken?;
    private tokenExpiry?;
    private client;
    private baseUrl;
    private apiUser;
    constructor(config: MTNMoMoConfig);
    private isRetryableError;
    initialize(config: Record<string, any>): Promise<void>;
    private authenticate;
    private ensureAuthenticated;
    private generateUUID;
    private formatPhone;
    private mapMoMoStatus;
    private handleError;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance(): Promise<Money>;
    validatePhone(phone: string): Promise<boolean>;
}
//# sourceMappingURL=index.d.ts.map