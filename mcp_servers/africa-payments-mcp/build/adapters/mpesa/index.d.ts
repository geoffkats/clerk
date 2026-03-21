/**
 * M-Pesa Daraja API Adapter
 * Official API docs: https://developer.safaricom.co.ke/
 */
import { PaymentProvider, MpesaConfig, SendMoneyParams, RequestPaymentParams, RefundParams, Transaction, Money, PaymentMethod } from '../../types/index.js';
export declare class MpesaAdapter implements PaymentProvider {
    readonly config: MpesaConfig;
    readonly name = "mpesa";
    readonly displayName = "M-Pesa";
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    private accessToken?;
    private tokenExpiry?;
    private client;
    private baseUrl;
    constructor(config: MpesaConfig);
    private isRetryableError;
    initialize(config: Record<string, any>): Promise<void>;
    private authenticate;
    private ensureAuthenticated;
    private generateTimestamp;
    private generatePassword;
    private formatPhone;
    private mapMpesaStatus;
    private handleError;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance(): Promise<Money>;
    validatePhone(phone: string): Promise<boolean>;
}
//# sourceMappingURL=index.d.ts.map