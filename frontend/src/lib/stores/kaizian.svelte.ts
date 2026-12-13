export interface KaizianCapabilities {
    available: boolean;
    version: string;
    themesDir: string;
    stateDir: string;
    currentTheme: string;
    overrideApps: string[];
    themePreview: boolean;
}

const EMPTY_CAPABILITIES: KaizianCapabilities = {
    available: false,
    version: '',
    themesDir: '',
    stateDir: '',
    currentTheme: '',
    overrideApps: [],
    themePreview: false,
};

let capabilities = $state<KaizianCapabilities>({...EMPTY_CAPABILITIES});
let initialized = false;
let initialization: Promise<void> | null = null;

export function getKaizianCapabilities(): KaizianCapabilities {
    return capabilities;
}

export function getKaizianAvailable(): boolean {
    return capabilities.available;
}

export async function refreshKaizianCapabilities(): Promise<void> {
    try {
        const {GetKaizianCapabilities} = await import(
            '../../../wailsjs/go/main/App'
        );
        capabilities = await GetKaizianCapabilities();
    } catch {
        capabilities = {...EMPTY_CAPABILITIES};
    }
    initialized = true;
}

export function initKaizianCapabilities(): Promise<void> {
    if (initialized) return Promise.resolve();
    if (!initialization) {
        initialization = refreshKaizianCapabilities().finally(() => {
            initialization = null;
        });
    }
    return initialization;
}
