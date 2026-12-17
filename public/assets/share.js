// Opens the phone's share menu, or copies the text where there isn't one. Returns what happened.
export async function share(text, url) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ text, url }); return 'shared'; } catch (error) { if (error.name === 'AbortError') return 'cancelled'; }
    }
    return copy(`${text}\n${url}`);
}

export async function copy(text) {
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
