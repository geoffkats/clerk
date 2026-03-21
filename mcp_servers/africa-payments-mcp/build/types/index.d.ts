/**
 * Africa Payments MCP Server - Type Definitions
 * Unified interface for all African payment providers
 */
export interface Money {
    amount: number;
    currency: string;
}
export interface PhoneNumber {
    countryCode: string;
    nationalNumber: string;
    formatted: string;
}
export interface Customer {
    id?: string;
    name?: string;
    email?: string;
    phone?: PhoneNumber;
    country?: string;
}
export type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded';
export type PaymentMethod = 'mobile_money' | 'card' | 'bank_transfer' | 'wallet' | 'qr_code';
export interface Transaction {
    id: string;
    providerTransactionId: string;
    provider: string;
    status: TransactionStatus;
    amount: Money;
    customer: Customer;
    description?: string;
    metadata?: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
    completedAt?: Date;
    failureReason?: string;
    refundId?: string;
}
export interface TransactionQuery {
    startDate?: Date;
    endDate?: Date;
    status?: TransactionStatus;
    provider?: string;
    customerId?: string;
    phoneNumber?: string;
    minAmount?: number;
    maxAmount?: number;
    currency?: string;
    limit?: number;
    offset?: number;
}
export interface SendMoneyParams {
    recipient: {
        phone?: PhoneNumber;
        email?: string;
        name?: string;
        bankAccount?: {
            accountNumber: string;
            bankCode: string;
            accountName?: string;
        };
    };
    amount: Money;
    description?: string;
    callbackUrl?: string;
    metadata?: Record<string, any>;
    provider?: string;
}
export interface RequestPaymentParams {
    customer: Customer;
    amount: Money;
    description?: string;
    expiryMinutes?: number;
    callbackUrl?: string;
    metadata?: Record<string, any>;
    provider?: string;
}
export interface RefundParams {
    originalTransactionId: string;
    amount?: Money;
    reason?: string;
}
export interface ProviderConfig {
    enabled: boolean;
    environment: 'sandbox' | 'production';
    timeoutMs?: number;
    retryAttempts?: number;
}
export interface PaymentProvider {
    readonly name: string;
    readonly displayName: string;
    readonly countries: string[];
    readonly currencies: string[];
    readonly supportedMethods: PaymentMethod[];
    readonly config: ProviderConfig;
    initialize(config: Record<string, any>): Promise<void>;
    sendMoney(params: SendMoneyParams): Promise<Transaction>;
    requestPayment(params: RequestPaymentParams): Promise<Transaction>;
    verifyTransaction(id: string): Promise<Transaction>;
    refund(params: RefundParams): Promise<Transaction>;
    getBalance?(): Promise<Money>;
    getRates?(from: string, to: string): Promise<number>;
    validatePhone?(phone: string): Promise<boolean>;
    listTransactions?(query: TransactionQuery): Promise<Transaction[]>;
    parseWebhook?(payload: any, signature?: string): Promise<Transaction>;
    verifyWebhookSignature?(payload: any, signature: string): Promise<boolean>;
}
export interface ToolDefinition {
    name: string;
    description: string;
    inputSchema: object;
}
export interface ToolCall {
    name: string;
    arguments: Record<string, any>;
}
export interface ToolResult {
    content: Array<{
        type: 'text' | 'image' | 'resource';
        text?: string;
        data?: any;
    }>;
    isError?: boolean;
}
export interface ServerConfig {
    providers: {
        mpesa?: MpesaConfig;
        paystack?: PaystackConfig;
        intasend?: IntaSendConfig;
        mtn_momo?: MTNMoMoConfig;
        airtel_money?: AirtelMoneyConfig;
    };
    defaults: {
        currency: string;
        country: string;
        provider?: string;
    };
    server: {
        port?: number;
        logLevel?: 'debug' | 'info' | 'warn' | 'error';
        webhookBaseUrl?: string;
    };
}
export interface MpesaConfig extends ProviderConfig {
    consumerKey: string;
    consumerSecret: string;
    passkey: string;
    shortCode: string;
    initiatorName?: string;
    initiatorPassword?: string;
    securityCredential?: string;
}
export interface PaystackConfig extends ProviderConfig {
    secretKey: string;
    publicKey?: string;
    webhookSecret?: string;
}
export interface IntaSendConfig extends ProviderConfig {
    publishableKey: string;
    secretKey: string;
    serviceProvider?: 'M-PESA' | 'T-KASH' | 'AIRTEL' | 'MTN';
}
export interface MTNMoMoConfig extends ProviderConfig {
    apiUser: string;
    apiKey: string;
    subscriptionKey: string;
    targetEnvironment?: 'sandbox' | 'production';
    apiBaseUrl?: string;
}
export interface AirtelMoneyConfig extends ProviderConfig {
    clientId: string;
    clientSecret: string;
    environment: 'sandbox' | 'production';
}
export declare class PaymentError extends Error {
    readonly code: string;
    readonly provider?: string | undefined;
    readonly transactionId?: string | undefined;
    readonly isRetryable: boolean;
    constructor(message: string, code: string, provider?: string | undefined, transactionId?: string | undefined, isRetryable?: boolean);
}
export declare enum ErrorCodes {
    UNKNOWN_ERROR = "UNKNOWN_ERROR",
    INVALID_CONFIG = "INVALID_CONFIG",
    PROVIDER_NOT_AVAILABLE = "PROVIDER_NOT_AVAILABLE",
    INVALID_AMOUNT = "INVALID_AMOUNT",
    INVALID_PHONE = "INVALID_PHONE",
    INVALID_CURRENCY = "INVALID_CURRENCY",
    MISSING_REQUIRED_FIELD = "MISSING_REQUIRED_FIELD",
    PROVIDER_ERROR = "PROVIDER_ERROR",
    INSUFFICIENT_FUNDS = "INSUFFICIENT_FUNDS",
    TRANSACTION_FAILED = "TRANSACTION_FAILED",
    TRANSACTION_NOT_FOUND = "TRANSACTION_NOT_FOUND",
    DUPLICATE_TRANSACTION = "DUPLICATE_TRANSACTION",
    NETWORK_ERROR = "NETWORK_ERROR",
    TIMEOUT_ERROR = "TIMEOUT_ERROR",
    RATE_LIMITED = "RATE_LIMITED",
    AUTHENTICATION_FAILED = "AUTHENTICATION_FAILED",
    PERMISSION_DENIED = "PERMISSION_DENIED"
}
export declare const COUNTRY_DEFAULT_PROVIDERS: Record<string, string[]>;
export declare const PROVIDER_COUNTRIES: Record<string, string[]>;
//# sourceMappingURL=index.d.ts.map