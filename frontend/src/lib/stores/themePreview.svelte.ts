// Kaizian theme previews taken by `kaizian theme preview`: a photograph of a
// desktop in the theme, taken out of sight, the way every built-in theme's
// picture is made. One is taken at a time; the Kaizian tab and the offer made
// after saving a new theme share this state.
import {showToast} from '$lib/stores/ui.svelte';
import {forgetCachedImage} from '$lib/stores/imagecache.svelte';
import {
    getKaizianAvailable,
    getKaizianCapabilities,
} from '$lib/stores/kaizian.svelte';

// What the offer and the button say about how long it takes.
export const PREVIEW_DURATION = 'about three minutes';

let previewingName = $state('');
let offeredName = $state('');
let revision = $state(0);

export function getPreviewingName(): string {
    return previewingName;
}

export function getOfferedPreviewName(): string {
    return offeredName;
}

// Changes each time a preview is written, so theme lists reload.
export function getPreviewRevision(): number {
    return revision;
}

export function canMakeThemePreviews(): boolean {
    return getKaizianAvailable() && !!getKaizianCapabilities().themePreview;
}

// Ask whether to take the preview of a theme that was just saved.
// It opens once the save dialog that led here has closed.
export function offerThemePreview(name: string): void {
    if (!canMakeThemePreviews() || !name) return;
    setTimeout(() => {
        offeredName = name;
    }, 0);
}

export function dismissPreviewOffer(): void {
    offeredName = '';
}

export async function makeThemePreview(
    name: string,
    oldPreview = ''
): Promise<boolean> {
    if (previewingName || !name) return false;
    previewingName = name;
    showToast(`Taking the preview of ${name}; this takes ${PREVIEW_DURATION}`);
    try {
        const {MakeKaizianThemePreview} = await import(
            '../../../wailsjs/go/main/App'
        );
        const picture = await MakeKaizianThemePreview(name);
        forgetCachedImage(picture);
        if (oldPreview) forgetCachedImage(oldPreview);
        revision += 1;
        showToast(`New preview for ${name}`);
        return true;
    } catch (error: unknown) {
        showToast(
            typeof error === 'string'
                ? error
                : error instanceof Error
                  ? error.message
                  : 'Failed to take the preview'
        );
        return false;
    } finally {
        previewingName = '';
    }
}
