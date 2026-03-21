/**
 * Africa Payments MCP Server - Type Definitions
 * Unified interface for all African payment providers
 */
// ==================== Error Types ====================
export class PaymentError extends Error {
    code;
    provider;
    transactionId;
    isRetryable;
    constructor(message, code, provider, transactionId, isRetryable = false) {
        super(message);
        this.code = code;
        this.provider = provider;
        this.transactionId = transactionId;
        this.isRetryable = isRetryable;
        this.name = 'PaymentError';
    }
}
export var ErrorCodes;
(function (ErrorCodes) {
    // General errors
    ErrorCodes["UNKNOWN_ERROR"] = "UNKNOWN_ERROR";
    ErrorCodes["INVALID_CONFIG"] = "INVALID_CONFIG";
    ErrorCodes["PROVIDER_NOT_AVAILABLE"] = "PROVIDER_NOT_AVAILABLE";
    // Validation errors
    ErrorCodes["INVALID_AMOUNT"] = "INVALID_AMOUNT";
    ErrorCodes["INVALID_PHONE"] = "INVALID_PHONE";
    ErrorCodes["INVALID_CURRENCY"] = "INVALID_CURRENCY";
    ErrorCodes["MISSING_REQUIRED_FIELD"] = "MISSING_REQUIRED_FIELD";
    // Provider errors
    ErrorCodes["PROVIDER_ERROR"] = "PROVIDER_ERROR";
    ErrorCodes["INSUFFICIENT_FUNDS"] = "INSUFFICIENT_FUNDS";
    ErrorCodes["TRANSACTION_FAILED"] = "TRANSACTION_FAILED";
    ErrorCodes["TRANSACTION_NOT_FOUND"] = "TRANSACTION_NOT_FOUND";
    ErrorCodes["DUPLICATE_TRANSACTION"] = "DUPLICATE_TRANSACTION";
    // Network errors
    ErrorCodes["NETWORK_ERROR"] = "NETWORK_ERROR";
    ErrorCodes["TIMEOUT_ERROR"] = "TIMEOUT_ERROR";
    ErrorCodes["RATE_LIMITED"] = "RATE_LIMITED";
    // Auth errors
    ErrorCodes["AUTHENTICATION_FAILED"] = "AUTHENTICATION_FAILED";
    ErrorCodes["PERMISSION_DENIED"] = "PERMISSION_DENIED";
})(ErrorCodes || (ErrorCodes = {}));
// ==================== Country/Provider Mapping ====================
export const COUNTRY_DEFAULT_PROVIDERS = {
    KE: ['mpesa', 'intasend', 'paystack'], // Kenya
    NG: ['paystack', 'intasend', 'flutterwave'], // Nigeria
    GH: ['paystack', 'mtn_momo', 'vodafone_cash'], // Ghana
    UG: ['mtn_momo', 'airtel_money', 'paystack'], // Uganda
    TZ: ['mpesa', 'airtel_money', 'tigo_pesa'], // Tanzania
    ZA: ['paystack', 'flutterwave'], // South Africa
    RW: ['mtn_momo', 'airtel_money'], // Rwanda
    CI: ['wave', 'mtn_momo', 'orange_money'], // Ivory Coast
    SN: ['wave', 'orange_money'], // Senegal
    CM: ['mtn_momo', 'orange_money'], // Cameroon
    ET: ['cbe_birr', 'telebirr'], // Ethiopia
    ZM: ['airtel_money', 'mtn_momo'], // Zambia
    MW: ['airtel_money', 'tnm_mpamba'], // Malawi
    MZ: ['m-pesa', 'mkesh'], // Mozambique
    BW: ['orange_money', 'smega'], // Botswana
};
export const PROVIDER_COUNTRIES = {
    mpesa: ['KE', 'TZ', 'MZ', 'EG', 'IN', 'RO'],
    paystack: ['NG', 'GH', 'ZA', 'KE'],
    flutterwave: ['NG', 'GH', 'KE', 'ZA', 'UG', 'TZ', 'RW', 'ZM', 'MW', 'CM', 'CI', 'SN'],
    mtn_momo: ['UG', 'GH', 'CM', 'CI', 'RW', 'ZA', 'SN', 'BJ', 'CG', 'GN'],
    airtel_money: ['KE', 'UG', 'TZ', 'ZM', 'MW', 'RW', 'CG', 'CD', 'GA'],
    wave: ['SN', 'CI', 'UG', 'BF', 'ML'],
    intasend: ['KE', 'NG'],
    chipper_cash: ['NG', 'GH', 'KE', 'UG', 'ZA', 'GB'],
};
//# sourceMappingURL=index.js.map