/**
 * Paystack API Adapter
 * Official API docs: https://paystack.com/docs/api/
 */
import { PaymentProvider, PaystackConfig, SendMoneyParams, RequestPaymentParams, RefundParams, Transaction, Money, PaymentMethod } from '../../types/index.js';
export declare class PaystackAdapter implements PaymentProvider {
    readonly config: PaystackConfig;
    readonly name = "paystack";
    readonly displayName = "Paystack";
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    private client;
    private baseUrl;
    constructor(config: PaystackConfig);
    private isRetryableError;
    initialize(config: Record<string, any>): Promise<void>;
    private mapPaystackStatus;
    private handleError;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance(): Promise<Money>;
    getRates(from: string, to: string): Promise<number>;
}
//# sourceMappingURL=index.d.ts.map