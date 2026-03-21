/**
 * Provider Registry - Manages payment provider instances
 */
export class ProviderRegistry {
    logger;
    providers = new Map();
    constructor(logger) {
        this.logger = logger;
    }
    register(name, provider) {
        this.providers.set(name, provider);
        this.logger.info(`Registered provider: ${name}`);
    }
    getProvider(name) {
        return this.providers.get(name);
    }
    getAllProviders() {
        return this.providers;
    }
    getProviderNames() {
        return Array.from(this.providers.keys());
    }
    getProviderCount() {
        return this.providers.size;
    }
    async initializeAll() {
        for (const [name, provider] of this.providers) {
            try {
                this.logger.info(`Initializing provider: ${name}`);
                await provider.initialize({});
                this.logger.info(`✅ Provider ${name} initialized`);
            }
            catch (error) {
                this.logger.error(`Failed to initialize provider ${name}: ${error}`);
                // Remove failed provider
                this.providers.delete(name);
            }
        }
    }
}
//# sourceMappingURL=registry.js.map