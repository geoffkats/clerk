/**
 * Tool Manager - MCP Tool Definitions and Execution
 */
import { ProviderRegistry } from './registry.js';
import { Logger } from './logger.js';
import { ToolDefinition, ToolResult } from '../types/index.js';
export declare class ToolManager {
    private registry;
    private logger;
    constructor(registry: ProviderRegistry, logger: Logger);
    getAllTools(): ToolDefinition[];
    executeTool(name: string, args: Record<string, any>): Promise<ToolResult>;
    private unifiedSendMoneyTool;
    private executeUnifiedSendMoney;
    private unifiedRequestPaymentTool;
    private executeUnifiedRequestPayment;
    private unifiedVerifyTransactionTool;
    private executeUnifiedVerifyTransaction;
    private unifiedRefundTool;
    private executeUnifiedRefund;
    private unifiedListTransactionsTool;
    private executeUnifiedListTransactions;
    private unifiedGetRatesTool;
    private executeUnifiedGetRates;
    private mpesaSTKPushTool;
    private executeMpesaSTKPush;
    private mpesaB2CTool;
    private executeMpesaB2C;
    private mpesaC2BTool;
    private executeMpesaC2B;
    private mpesaTransactionStatusTool;
    private executeMpesaTransactionStatus;
    private paystackInitializeTool;
    private executePaystackInitialize;
    private paystackVerifyTool;
    private executePaystackVerify;
    private paystackRefundTool;
    private executePaystackRefund;
    private paystackTransferTool;
    private executePaystackTransfer;
    private listProvidersTool;
    private executeListProviders;
    private getProviderInfoTool;
    private executeGetProviderInfo;
    private detectCountryFromPhone;
    private getDefaultCurrency;
    private selectProviderForCountry;
    private parsePhoneNumber;
    private formatTransactionResponse;
    private formatTransactionList;
}
//# sourceMappingURL=tools.d.ts.map