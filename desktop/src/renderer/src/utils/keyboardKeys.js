/**
 * The manual writes keys as `<kbd>Ctrl</kbd>`. The Markdown reader does not run HTML, so the tags would be shown as
 * they are: this remark plugin turns that one pair into a real key, and nothing else becomes HTML.
 */
export default function keyboardKeys() {
    return function keys(node) {
        const children = node.children ?? [];
        for (let i = 0; i < children.length; i++) {
            const [open, text, close] = children.slice(i, i + 3);
            if (open.type === 'html' && open.value === '<kbd>' && text?.type === 'text' && close?.value === '</kbd>') {
                children.splice(i, 3, { type: 'keyboardKey', data: { hName: 'kbd' }, children: [text] });
            } else {
                keys(open);
            }
        }
    };
}
