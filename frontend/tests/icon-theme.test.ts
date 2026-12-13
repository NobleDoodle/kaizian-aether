import {beforeEach, expect, test, vi} from 'vitest';
import IconThemePicker from '../src/lib/components/sidebar/IconThemePicker.svelte';
import KaizianThemes from '../src/lib/components/blueprints/KaizianThemes.svelte';
import * as theme from '../src/lib/stores/theme.svelte';
import {isAppIncluded, setAppIncluded} from '../src/lib/stores/settings.svelte';
import {
    normalizeIconThemeSelection,
    DEFAULT_PALETTE,
} from '../src/lib/types/theme';
import {undoAction, redoAction} from '../src/lib/actions/themeActions';
import {loadBlueprintIntoEditor} from '../src/lib/actions/blueprintActions';
import {
    GetIconThemePreview,
    ListInstalledIconThemes,
    RefreshInstalledIconThemes,
    LoadKaizianThemes,
    MakeKaizianThemePreview,
} from '../wailsjs/go/main/App';
import {render, settle} from './setup';

vi.mock('../wailsjs/go/main/App', () => ({
    GetSettings: vi.fn().mockResolvedValue({}),
    SaveSettings: vi.fn().mockResolvedValue(undefined),
    ListInstalledIconThemes: vi.fn(),
    RefreshInstalledIconThemes: vi.fn(),
    GetIconThemePreview: vi.fn().mockResolvedValue({samples: []}),
    LoadKaizianThemes: vi.fn().mockResolvedValue([]),
    MakeKaizianThemePreview: vi.fn(),
    GetThumbnail: vi.fn().mockResolvedValue(''),
    ReadImageAsDataURL: vi.fn().mockResolvedValue(''),
}));
const runtimeEvents = vi.hoisted(
    () => new Map<string, (...data: unknown[]) => void>()
);
vi.mock('../wailsjs/runtime/runtime', async importOriginal => ({
    ...(await importOriginal<object>()),
    EventsOn: (name: string, callback: (...data: unknown[]) => void) => {
        runtimeEvents.set(name, callback);
        return () => runtimeEvents.delete(name);
    },
}));
vi.mock('../src/lib/stores/kaizian.svelte', () => ({
    getKaizianAvailable: () => true,
    getKaizianCapabilities: () => ({
        overrideApps: ['kitty'],
        themePreview: true,
    }),
    initKaizianCapabilities: vi.fn().mockResolvedValue(undefined),
    refreshKaizianCapabilities: vi.fn().mockResolvedValue(undefined),
}));

const ocean = {id: 'Ocean', name: 'Ocean', origin: 'user', hasPreview: true};

beforeEach(async () => {
    await settle();
    theme.reset();
    theme.markApplied();
    setAppIncluded('icons', true);
    vi.mocked(ListInstalledIconThemes).mockReset().mockResolvedValue([ocean]);
    vi.mocked(RefreshInstalledIconThemes)
        .mockReset()
        .mockResolvedValue([ocean]);
    vi.mocked(GetIconThemePreview)
        .mockReset()
        .mockResolvedValue({themeId: 'Ocean', samples: []});
    vi.mocked(LoadKaizianThemes).mockReset().mockResolvedValue([]);
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            constructor(
                private callback: (entries: {isIntersecting: boolean}[]) => void
            ) {}
            observe() {
                this.callback([{isIntersecting: true}]);
            }
            disconnect() {}
        }
    );
});

test('legacy selection defaults to automatic and missing explicit IDs survive', () => {
    expect(normalizeIconThemeSelection(undefined)).toEqual({mode: 'automatic'});
    expect(normalizeIconThemeSelection({mode: 'automatic'})).toEqual({
        mode: 'automatic',
    });
    expect(
        normalizeIconThemeSelection({mode: 'explicit', id: 'Missing-Icons'})
    ).toEqual({mode: 'explicit', id: 'Missing-Icons'});
});

test('icon undo and redo preserve adjusted colors and their original baselines', () => {
    theme.setPalette(Array(16).fill('#123456'), true);
    theme.setAdjustedPalette(Array(16).fill('#456789'));
    theme.markApplied();
    const before = theme.getHistorySnapshot();
    theme.setIconTheme({mode: 'explicit', id: 'Ocean'});
    expect(theme.isDirty()).toBe(true);
    undoAction();
    expect(theme.getHistorySnapshot()).toEqual(before);
    expect(theme.isDirty()).toBe(false);
    redoAction();
    expect(theme.getBasePalette()).toEqual(before.basePalette);
    expect(theme.getPalette()).toEqual(before.palette);
    expect(theme.getIconTheme()).toEqual({mode: 'explicit', id: 'Ocean'});
});

test('blueprint loads restore the icon selection and clear it for legacy blueprints', () => {
    const blueprint = {
        name: 'Saved',
        timestamp: 0,
        palette: {colors: [...DEFAULT_PALETTE]},
    };
    loadBlueprintIntoEditor({
        ...blueprint,
        iconTheme: {mode: 'explicit', id: 'Missing-Icons'},
    });
    expect(theme.getIconTheme()).toEqual({
        mode: 'explicit',
        id: 'Missing-Icons',
    });
    loadBlueprintIntoEditor(blueprint);
    expect(theme.getIconTheme()).toEqual({mode: 'automatic'});
});

test('extraction preserves the icon choice and reset restores automatic', () => {
    theme.setIconTheme({mode: 'explicit', id: 'Ocean'}, true);
    theme.setPaletteFromExtraction('/new.png', [...DEFAULT_PALETTE]);
    expect(theme.getIconTheme()).toEqual({mode: 'explicit', id: 'Ocean'});
    theme.reset();
    expect(theme.getIconTheme()).toEqual({mode: 'automatic'});
});

test('an Kaizian theme import replaces the previous icon selection', async () => {
    theme.setIconTheme({mode: 'explicit', id: 'Previous'}, true);
    vi.mocked(LoadKaizianThemes).mockResolvedValue([
        {
            name: 'Native',
            colors: [...DEFAULT_PALETTE],
            wallpapers: [],
            iconTheme: {mode: 'explicit', id: 'Native-Icons'},
        },
    ]);
    const {target} = render(KaizianThemes, {});
    await settle();
    [...target.querySelectorAll('button')]
        .find(button => button.textContent?.trim() === 'Import')!
        .click();
    expect(theme.getIconTheme()).toEqual({
        mode: 'explicit',
        id: 'Native-Icons',
    });
});

test('a theme switch outside Aether moves the Current badge', async () => {
    const native = (name: string, isCurrentTheme: boolean) => ({
        name,
        colors: [...DEFAULT_PALETTE],
        wallpapers: [],
        isCurrentTheme,
    });
    vi.mocked(LoadKaizianThemes).mockResolvedValue([
        native('gruvbox', false),
        native('tokyo-night', true),
    ]);
    const {target} = render(KaizianThemes, {});
    await settle();
    const currentCard = () =>
        [...target.querySelectorAll('span')]
            .find(span => span.textContent?.trim() === 'Current')
            ?.closest('.p-3')?.textContent ?? '';
    expect(currentCard()).toContain('tokyo-night');

    vi.mocked(LoadKaizianThemes).mockResolvedValue([
        native('gruvbox', true),
        native('tokyo-night', false),
    ]);
    runtimeEvents.get('kaizian-theme-changed')!('gruvbox');
    await settle();
    expect(currentCard()).toContain('gruvbox');
    expect(currentCard()).not.toContain('tokyo-night');
});

test('the chooser selects an installed theme and preserves it while Icons is disabled', async () => {
    const {target} = render(IconThemePicker, {});
    await settle();
    target
        .querySelector<HTMLButtonElement>(
            'button[aria-label^="Choose icon theme"]'
        )!
        .click();
    await settle();
    const option = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Use icon theme Ocean"]'
    )!;
    expect(option.getAttribute('aria-pressed')).toBe('false');
    option.focus();
    option.click();
    await settle();
    expect(theme.getIconTheme()).toEqual({mode: 'explicit', id: 'Ocean'});
    expect(target.querySelector('[role="dialog"]')).toBeNull();
    target
        .querySelector<HTMLButtonElement>('[aria-label="Toggle Icons"]')!
        .click();
    await settle();
    expect(isAppIncluded('icons')).toBe(false);
    expect(
        target.querySelector<HTMLButtonElement>(
            'button[aria-label^="Choose icon theme"]'
        )!.disabled
    ).toBe(true);
    expect(theme.getIconTheme()).toEqual({mode: 'explicit', id: 'Ocean'});
});

test('catalog refresh reloads previews for unchanged theme IDs', async () => {
    const {target} = render(IconThemePicker, {});
    await settle();
    target
        .querySelector<HTMLButtonElement>(
            'button[aria-label^="Choose icon theme"]'
        )!
        .click();
    await settle();
    expect(GetIconThemePreview).toHaveBeenCalledTimes(1);
    [...target.querySelectorAll('button')]
        .find(button => button.textContent?.trim() === 'Refresh')!
        .click();
    await settle();
    expect(GetIconThemePreview).toHaveBeenCalledTimes(2);
});

test('a failed catalog refresh preserves the explicit selection', async () => {
    theme.setIconTheme({mode: 'explicit', id: 'Missing-Icons'}, true);
    const {target} = render(IconThemePicker, {});
    await settle();
    target
        .querySelector<HTMLButtonElement>(
            'button[aria-label^="Choose icon theme"]'
        )!
        .click();
    await settle();
    expect(target.textContent).toContain('Missing-Icons');
    vi.mocked(RefreshInstalledIconThemes).mockRejectedValueOnce(
        new Error('unavailable')
    );
    [...target.querySelectorAll('button')]
        .find(button => button.textContent?.trim() === 'Refresh')!
        .click();
    await settle();
    expect(target.querySelector('[role="status"]')?.textContent).toContain(
        'Could not refresh'
    );
    expect(theme.getIconTheme()).toEqual({
        mode: 'explicit',
        id: 'Missing-Icons',
    });
});

test('a user theme can have its preview retaken by Kaizian', async () => {
    const native = (name: string, isUserTheme: boolean) => ({
        name,
        colors: [...DEFAULT_PALETTE],
        wallpapers: [],
        isUserTheme,
    });
    vi.mocked(LoadKaizianThemes).mockResolvedValue([
        native('gruvbox', false),
        native('rohan', true),
    ]);
    vi.mocked(MakeKaizianThemePreview)
        .mockReset()
        .mockResolvedValue('/home/u/.config/kaizian/themes/rohan/preview.png');
    const {target} = render(KaizianThemes, {});
    await settle();
    const buttons = () =>
        [...target.querySelectorAll<HTMLButtonElement>('button')].filter(
            button => button.textContent?.trim() === 'Remake preview'
        );
    // Built-in themes keep the pictures Kaizian ships.
    expect(buttons()).toHaveLength(1);
    buttons()[0].click();
    await settle();
    expect(MakeKaizianThemePreview).toHaveBeenCalledWith('rohan');
    expect(buttons()).toHaveLength(1);
    expect(buttons()[0].disabled).toBe(false);
});
