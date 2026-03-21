/**
 * Africa Payments MCP Server
 * Main server implementation
 */
import { ServerConfig } from './types/index.js';
export interface ServerOptions {
    configPath: string;
    port?: string;
    logLevel?: string;
}
export declare class AfricaPaymentsMCPServer {
    private server;
    private config;
    private logger;
    private registry;
    private toolManager;
    constructor(config: ServerConfig, logLevel?: string);
    initialize(): Promise<void>;
    private registerProviders;
    private setupHandlers;
    start(): Promise<void>;
    close(): Promise<void>;
}
export declare function createServer(options: ServerOptions): Promise<AfricaPaymentsMCPServer>;
export declare class AfricaPaymentsClient {
    private config;
    private logger;
    private registry;
    constructor(options: {
        configPath: string;
        environment?: string;
    });
    initialize(): Promise<void>;
    getProviderNames(): string[];
    sendMoney(params: any): Promise<any>;
    requestPayment(params: any): Promise<any>;
    verifyTransaction(params: any): Promise<any>;
    checkBalance(params: any): Promise<any>;
    refund(params: any): Promise<any>;
    getTransactions(params: any): Promise<any>;
    verifyWebhook(params: any): Promise<boolean>;
    close(): Promise<void>;
}
//# sourceMappingURL=server.d.ts.map