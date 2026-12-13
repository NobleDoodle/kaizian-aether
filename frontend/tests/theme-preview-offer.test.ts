import {beforeEach, expect, test, vi} from 'vitest';
import ThemePreviewOffer from '../src/lib/components/layout/ThemePreviewOffer.svelte';
import * as theme from '../src/lib/stores/theme.svelte';
import {saveAndApplyTheme} from '../src/lib/actions/themeActions';
import {dismissPreviewOffer} from '../src/lib/stores/themePreview.svelte';
import {
    MakeKaizianThemePreview,
    SaveAndApplyTheme,
} from '../wailsjs/go/main/App';
import {deferred, render, settle} from './setup';

vi.mock('../wailsjs/go/main/App', () => ({
    SaveAndApplyTheme: vi.fn(),
    ApplyTheme: vi.fn(),
    MakeKaizianThemePreview: vi.fn(),
    GetSettings: vi.fn().mockResolvedValue({}),
    SaveSettings: vi.fn().mockResolvedValue(undefined),
}));
const kaizian = vi.hoisted(() => ({themePreview: true}));
vi.mock('../src/lib/stores/kaizian.svelte', () => ({
    initKaizianCapabilities: vi.fn().mockResolvedValue(undefined),
    getKaizianAvailable: () => true,
    getKaizianCapabilities: () => ({
        overrideApps: [],
        themePreview: kaizian.themePreview,
    }),
}));

beforeEach(() => {
    kaizian.themePreview = true;
    dismissPreviewOffer();
    theme.reset();
    theme.setIsApplying(false);
    theme.setWallpaperPath('/wall.png');
    vi.mocked(SaveAndApplyTheme).mockReset().mockResolvedValue({
        success: true,
        isKaizian: true,
        themePath: '/theme',
    });
    vi.mocked(MakeKaizianThemePreview).mockReset();
});

// The offer opens on a timer, after the save dialog has closed.
async function afterSave() {
    await new Promise(resolve => setTimeout(resolve, 0));
    await settle();
}

const dialog = () => document.body.querySelector('[role="dialog"]');
const dialogButton = (label: string) =>
    [...document.body.querySelectorAll<HTMLButtonElement>('button')].find(
        b => b.textContent?.trim() === label
    );

test('a new theme offers its preview, saying how long it takes', async () => {
    render(ThemePreviewOffer, {});
    const taking = deferred<string>();
    vi.mocked(MakeKaizianThemePreview).mockReturnValue(taking.promise);
    expect(await saveAndApplyTheme('rohan')).toBe(true);
    await afterSave();
    expect(dialog()?.textContent).toContain('Make a preview of rohan?');
    expect(dialog()?.textContent).toContain('about three minutes');
    dialogButton('Make preview')!.click();
    await settle();
    expect(dialog()).toBeNull();
    expect(MakeKaizianThemePreview).toHaveBeenCalledExactlyOnceWith('rohan');
    taking.resolve('/home/u/.config/kaizian/themes/rohan/preview.png');
    await settle();
});

test('Not now takes no preview', async () => {
    render(ThemePreviewOffer, {});
    await saveAndApplyTheme('rohan');
    await afterSave();
    dialogButton('Not now')!.click();
    await settle();
    expect(dialog()).toBeNull();
    expect(MakeKaizianThemePreview).not.toHaveBeenCalled();
});

test('updating a saved theme and a Kaizian without previews offer nothing', async () => {
    render(ThemePreviewOffer, {});
    await saveAndApplyTheme('rohan', true);
    await afterSave();
    expect(dialog()).toBeNull();
    kaizian.themePreview = false;
    await saveAndApplyTheme('lothlorien');
    await afterSave();
    expect(dialog()).toBeNull();
});
