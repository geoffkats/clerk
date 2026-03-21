/**
 * IntaSend API Adapter
 * Official API docs: https://developers.intasend.com/
 */
import { PaymentProvider, IntaSendConfig, SendMoneyParams, RequestPaymentParams, RefundParams, Transaction, Money, PaymentMethod } from '../../types/index.js';
export declare class IntaSendAdapter implements PaymentProvider {
    readonly config: IntaSendConfig;
    readonly name = "intasend";
    readonly displayName = "IntaSend";
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    private client;
    private baseUrl;
    constructor(config: IntaSendConfig);
    private isRetryableError;
    initialize(config: Record<string, any>): Promise<void>;
    private mapIntaSendStatus;
    private formatPhone;
    private handleError;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance(): Promise<Money>;
    validatePhone(phone: string): Promise<boolean>;
}
//# sourceMappingURL=index.d.ts.map