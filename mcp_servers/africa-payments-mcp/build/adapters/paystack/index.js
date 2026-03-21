/**
 * Paystack API Adapter
 * Official API docs: https://paystack.com/docs/api/
 */
import axios from 'axios';
import { PaymentError, ErrorCodes } from '../../types/index.js';
export class PaystackAdapter {
    config;
    name = 'paystack';
    displayName = 'Paystack';
    countries = ['NG', 'GH', 'ZA', 'KE'];
    currencies = ['NGN', 'GHS', 'ZAR', 'USD'];
    supportedMethods = ['card', 'bank_transfer', 'mobile_money'];
    client;
    baseUrl = 'https://api.paystack.co';
    constructor(config) {
        this.config = config;
        this.client = axios.create({
            baseURL: this.baseUrl,
            timeout: config.timeoutMs || 30000,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.config.secretKey}`,
            },
        });
        // Add request retry interceptor
        this.client.interceptors.response.use((response) => response, async (error) => {
            const config = error.config;
            if (!config)
                return Promise.reject(error);
            const retryCount = config.retryCount || 0;
            const maxRetries = this.config.retryAttempts || 3;
            if (retryCount < maxRetries && this.isRetryableError(error)) {
                config.retryCount = retryCount + 1;
                const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
                await new Promise(resolve => setTimeout(resolve, delay));
                return this.client(config);
            }
            return Promise.reject(error);
        });
    }
    isRetryableError(error) {
        return !error.response || // Network error
            error.code === 'ECONNABORTED' || // Timeout
            error.code === 'ETIMEDOUT' ||
            !!(error.response?.status && error.response.status >= 500); // Server errors
    }
    async initialize(config) {
        // Validate secret key format
        if (!this.config.secretKey) {
            throw new PaymentError('Paystack secret key is required', ErrorCodes.INVALID_CONFIG, this.name);
        }
        if (!this.config.secretKey.startsWith('sk_')) {
            throw new PaymentError('Invalid Paystack secret key format. Must start with "sk_"', ErrorCodes.INVALID_CONFIG, this.name);
        }
        // Verify API key is valid by calling the bank endpoint
        try {
            const response = await this.client.get('/bank');
            if (!response.data.status) {
                throw new PaymentError('Paystack API key validation failed', ErrorCodes.AUTHENTICATION_FAILED, this.name);
            }
        }
        catch (error) {
            const axiosError = error;
            if (axiosError.response?.status === 401) {
                throw new PaymentError('Invalid Paystack secret key', ErrorCodes.AUTHENTICATION_FAILED, this.name);
            }
            throw new PaymentError(`Paystack initialization failed: ${axiosError.message}`, ErrorCodes.NETWORK_ERROR, this.name, undefined, this.isRetryableError(axiosError));
        }
    }
    mapPaystackStatus(paystackStatus) {
        const statusMap = {
            'success': 'completed',
            'failed': 'failed',
            'abandoned': 'cancelled',
            'pending': 'pending',
            'ongoing': 'processing',
            'processing': 'processing',
            'queued': 'pending',
            'reversed': 'refunded',
        };
        return statusMap[paystackStatus] || 'failed';
    }
    handleError(error, operation, transactionId) {
        if (error instanceof PaymentError) {
            throw error;
        }
        const axiosError = error;
        const isRetryable = this.isRetryableError(axiosError);
        if (axiosError.response) {
            const status = axiosError.response.status;
            const data = axiosError.response.data;
            if (status === 401) {
                throw new PaymentError(`Paystack ${operation} failed: Invalid API key`, ErrorCodes.AUTHENTICATION_FAILED, this.name, transactionId, false);
            }
            if (status === 400) {
                throw new PaymentError(`Paystack ${operation} failed: ${data.message || 'Bad request'}`, ErrorCodes.INVALID_AMOUNT, this.name, transactionId, false);
            }
            if (status === 404) {
                throw new PaymentError(`Paystack ${operation} failed: Transaction not found`, ErrorCodes.TRANSACTION_NOT_FOUND, this.name, transactionId, false);
            }
            throw new PaymentError(`Paystack ${operation} failed: ${data.message || `HTTP ${status}`}`, ErrorCodes.PROVIDER_ERROR, this.name, transactionId, isRetryable);
        }
        if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
            throw new PaymentError(`Paystack ${operation} timed out`, ErrorCodes.TIMEOUT_ERROR, this.name, transactionId, true);
        }
        throw new PaymentError(`Paystack ${operation} failed: ${axiosError.message}`, ErrorCodes.NETWORK_ERROR, this.name, transactionId, true);
    }
    async sendMoney(params) {
        // For Paystack, we need to first create a transfer recipient, then initiate the transfer
        // This is a simplified implementation
        const id = `paystack_transfer_${Date.now()}`;
        try {
            // Step 1: Create transfer recipient (if bank account)
            let recipientCode;
            if (params.recipient.bankAccount) {
                const recipientResponse = await this.client.post('/transferrecipient', {
                    type: 'nuban',
                    name: params.recipient.bankAccount.accountName || params.recipient.name,
                    account_number: params.recipient.bankAccount.accountNumber,
                    bank_code: params.recipient.bankAccount.bankCode,
                    currency: params.amount.currency,
                });
                if (!recipientResponse.data.status) {
                    throw new PaymentError('Failed to create transfer recipient', ErrorCodes.PROVIDER_ERROR, this.name);
                }
                recipientCode = recipientResponse.data.data.recipient_code;
            }
            else {
                throw new PaymentError('Bank account details required for Paystack transfers', ErrorCodes.MISSING_REQUIRED_FIELD, this.name);
            }
            // Step 2: Initiate transfer
            const response = await this.client.post('/transfer', {
                source: 'balance',
                amount: params.amount.amount * 100, // Paystack amounts are in kobo/pesewas
                recipient: recipientCode,
                reason: params.description || 'Transfer',
                reference: `TRF_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            });
            if (!response.data.status) {
                throw new PaymentError(response.data.message || 'Transfer initiation failed', ErrorCodes.TRANSACTION_FAILED, this.name);
            }
            const data = response.data.data;
            return {
                id,
                providerTransactionId: data.transfer_code,
                provider: this.name,
                status: this.mapPaystackStatus(data.status),
                amount: params.amount,
                customer: {
                    name: params.recipient.name,
                    phone: params.recipient.phone,
                    email: params.recipient.email,
                },
                description: params.description,
                metadata: {
                    ...params.metadata,
                    transferReference: data.reference,
                    paystackTransferId: data.id,
                },
                createdAt: new Date(data.createdAt),
                updatedAt: new Date(data.updatedAt),
            };
        }
        catch (error) {
            this.handleError(error, 'sendMoney', id);
        }
    }
    async requestPayment(params) {
        const id = `paystack_${Date.now()}`;
        const reference = `PS_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        try {
            const payload = {
                email: params.customer.email || `customer_${Date.now()}@placeholder.com`,
                amount: params.amount.amount * 100, // Paystack amounts are in kobo/pesewas
                reference: reference,
                currency: params.amount.currency,
                callback_url: params.callbackUrl,
                metadata: {
                    ...params.metadata,
                    custom_fields: [
                        {
                            display_name: 'Customer Name',
                            variable_name: 'customer_name',
                            value: params.customer.name || 'Unknown',
                        },
                        {
                            display_name: 'Phone Number',
                            variable_name: 'phone_number',
                            value: params.customer.phone?.formatted || '',
                        },
                    ],
                },
            };
            // Add channels based on supported methods
            if (params.metadata?.channels) {
                payload.channels = params.metadata.channels;
            }
            const response = await this.client.post('/transaction/initialize', payload);
            if (!response.data.status) {
                throw new PaymentError(response.data.message || 'Payment initialization failed', ErrorCodes.TRANSACTION_FAILED, this.name);
            }
            const data = response.data.data;
            return {
                id,
                providerTransactionId: data.reference,
                provider: this.name,
                status: 'pending',
                amount: params.amount,
                customer: params.customer,
                description: params.description,
                metadata: {
                    ...params.metadata,
                    paymentLink: data.authorization_url,
                    accessCode: data.access_code,
                },
                createdAt: new Date(),
                updatedAt: new Date(),
            };
        }
        catch (error) {
            this.handleError(error, 'requestPayment', id);
        }
    }
    async verifyTransaction(id) {
        // Extract the reference from the id
        const reference = id.startsWith('paystack_') ? id.replace('paystack_', '') : id;
        try {
            const response = await this.client.get(`/transaction/verify/${reference}`);
            if (!response.data.status) {
                throw new PaymentError(response.data.message || 'Transaction verification failed', ErrorCodes.PROVIDER_ERROR, this.name, id);
            }
            const data = response.data.data;
            const status = this.mapPaystackStatus(data.status);
            return {
                id,
                providerTransactionId: data.reference,
                provider: this.name,
                status,
                amount: {
                    amount: data.amount / 100, // Convert from kobo/pesewas
                    currency: data.currency
                },
                customer: {
                    email: data.customer.email,
                    name: `${data.customer.first_name} ${data.customer.last_name}`.trim(),
                    phone: data.customer.phone ? {
                        formatted: data.customer.phone,
                        countryCode: '',
                        nationalNumber: data.customer.phone
                    } : undefined,
                },
                description: data.metadata?.description || data.gateway_response,
                metadata: {
                    channel: data.channel,
                    gatewayResponse: data.gateway_response,
                    fees: data.fees ? data.fees / 100 : 0,
                    authorization: data.authorization,
                    log: data.log,
                },
                createdAt: new Date(data.createdAt),
                updatedAt: new Date(data.paidAt || data.createdAt),
                completedAt: data.paidAt ? new Date(data.paidAt) : undefined,
                failureReason: status === 'failed' ? data.gateway_response : undefined,
            };
        }
        catch (error) {
            this.handleError(error, 'verifyTransaction', id);
        }
    }
    async refund(params) {
        const id = `paystack_refund_${Date.now()}`;
        try {
            const payload = {
                transaction: params.originalTransactionId,
            };
            if (params.amount) {
                payload.amount = params.amount.amount * 100; // Convert to kobo/pesewas
            }
            if (params.reason) {
                payload.merchant_note = params.reason;
            }
            const response = await this.client.post('/refund', payload);
            if (!response.data.status) {
                throw new PaymentError(response.data.message || 'Refund failed', ErrorCodes.TRANSACTION_FAILED, this.name);
            }
            const data = response.data.data;
            return {
                id,
                providerTransactionId: data.refund_reference,
                provider: this.name,
                status: this.mapPaystackStatus(data.status),
                amount: {
                    amount: data.amount / 100, // Convert from kobo/pesewas
                    currency: data.currency
                },
                customer: {},
                description: `Refund: ${params.reason || 'Customer request'}`,
                metadata: {
                    originalTransaction: params.originalTransactionId,
                    deductedAmount: data.deducted_amount ? data.deducted_amount / 100 : 0,
                    customerNote: data.customer_note,
                },
                createdAt: new Date(data.refunded_at),
                updatedAt: new Date(),
                completedAt: data.status === 'processed' ? new Date() : undefined,
            };
        }
        catch (error) {
            this.handleError(error, 'refund', id);
        }
    }
    async getBalance() {
        try {
            const response = await this.client.get('/balance');
            if (!response.data.status) {
                throw new PaymentError(response.data.message || 'Failed to fetch balance', ErrorCodes.PROVIDER_ERROR, this.name);
            }
            // Return the first balance (usually NGN)
            const balance = response.data.data[0];
            return {
                amount: balance.balance / 100, // Convert from kobo/pesewas
                currency: balance.currency,
            };
        }
        catch (error) {
            this.handleError(error, 'getBalance');
        }
    }
    async getRates(from, to) {
        // Paystack doesn't provide FX rates directly
        // Return mock rates for common conversions
        const rates = {
            'USD_NGN': 1550,
            'USD_GHS': 15.8,
            'USD_ZAR': 18.5,
            'GBP_NGN': 1950,
            'EUR_NGN': 1650,
            'NGN_USD': 1 / 1550,
            'GHS_USD': 1 / 15.8,
            'ZAR_USD': 1 / 18.5,
        };
        const key = `${from}_${to}`;
        return rates[key] || 1;
    }
}
//# sourceMappingURL=index.js.map