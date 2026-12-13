<script lang="ts">
    import ConfirmDialog from '$lib/components/shared/ConfirmDialog.svelte';
    import {
        PREVIEW_DURATION,
        dismissPreviewOffer,
        getOfferedPreviewName,
        getPreviewingName,
        makeThemePreview,
    } from '$lib/stores/themePreview.svelte';

    let name = $derived(getOfferedPreviewName());
    let busy = $derived(getPreviewingName());

    function accept() {
        const theme = name;
        dismissPreviewOffer();
        void makeThemePreview(theme);
    }
</script>

<ConfirmDialog
    open={!!name}
    title={`Make a preview of ${name}?`}
    body={busy
        ? `The preview of ${busy} is still being taken. Once it is done, use Remake preview in the Kaizian tab.`
        : `Kaizian photographs a desktop in this theme out of sight, like the preview of every other theme in the picker. It takes ${PREVIEW_DURATION}; you can keep working, and Theme Maker tells you when it is done.`}
    confirmLabel={busy ? 'OK' : 'Make preview'}
    cancelLabel="Not now"
    onconfirm={busy ? dismissPreviewOffer : accept}
    oncancel={dismissPreviewOffer}
/>
