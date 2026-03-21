/**
 * Configuration Manager
 */
import { ServerConfig } from '../types/index.js';
export declare class ConfigManager {
    load(path: string): Promise<ServerConfig>;
    private validate;
}
//# sourceMappingURL=config.d.ts.map