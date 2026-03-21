/**
 * Logger Utility
 */
export class Logger {
    level;
    constructor(level = 'info') {
        this.level = level;
    }
    shouldLog(level) {
        const levels = ['debug', 'info', 'warn', 'error'];
        return levels.indexOf(level) >= levels.indexOf(this.level);
    }
    debug(message) {
        if (this.shouldLog('debug')) {
            console.error(`[DEBUG] ${new Date().toISOString()} - ${message}`);
        }
    }
    info(message) {
        if (this.shouldLog('info')) {
            console.error(`[INFO] ${new Date().toISOString()} - ${message}`);
        }
    }
    warn(message) {
        if (this.shouldLog('warn')) {
            console.error(`[WARN] ${new Date().toISOString()} - ${message}`);
        }
    }
    error(message) {
        if (this.shouldLog('error')) {
            console.error(`[ERROR] ${new Date().toISOString()} - ${message}`);
        }
    }
}
//# sourceMappingURL=logger.js.map