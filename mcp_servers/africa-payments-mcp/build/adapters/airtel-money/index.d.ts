/**
 * Airtel Money API Adapter
 * Official API docs: https://developers.airtel.africa/
 */
import { PaymentProvider, AirtelMoneyConfig, SendMoneyParams, RequestPaymentParams, RefundParams, Transaction, Money, PaymentMethod } from '../../types/index.js';
export declare class AirtelMoneyAdapter implements PaymentProvider {
    readonly config: AirtelMoneyConfig;
    readonly name = "airtel_money";
    readonly displayName = "Airtel Money";
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    private accessToken?;
    private tokenExpiry?;
    private client;
    private baseUrl;
    constructor(config: AirtelMoneyConfig);
    private isRetryableError;
    initialize(config: Record<string, any>): Promise<void>;
    private authenticate;
    private ensureAuthenticated;
    private formatPhone;
    private mapAirtelStatus;
    private handleError;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance(): Promise<Money>;
    validatePhone(phone: string): Promise<boolean>;
}
//# sourceMappingURL=index.d.ts.map