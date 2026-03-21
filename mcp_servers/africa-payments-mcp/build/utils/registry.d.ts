/**
 * Provider Registry - Manages payment provider instances
 */
import { PaymentProvider } from '../types/index.js';
import { Logger } from './logger.js';
export declare class ProviderRegistry {
    private logger;
    private providers;
    constructor(logger: Logger);
    register(name: string, provider: PaymentProvider): void;
    getProvider(name: string): PaymentProvider | undefined;
    getAllProviders(): Map<string, PaymentProvider>;
    getProviderNames(): string[];
    getProviderCount(): number;
    initializeAll(): Promise<void>;
}
//# sourceMappingURL=registry.d.ts.map