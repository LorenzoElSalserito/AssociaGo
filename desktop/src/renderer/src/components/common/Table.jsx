import React, { useEffect, useRef, useState } from 'react';
import { Table as BootstrapTable } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

/**
 * Bootstrap's Table. With `responsive`, a table wider than its place scrolls sideways, and then it takes the
 * keyboard focus: a table of text only has no control that could bring its last columns into view.
 */
export default function Table({ responsive, ...props }) {
    const { t } = useTranslation();
    const frame = useRef(null);
    const [scrolls, setScrolls] = useState(false);
    useEffect(() => {
        const node = frame.current;
        if (!node) return undefined;
        const observer = new ResizeObserver(() => setScrolls(node.scrollWidth > node.clientWidth));
        observer.observe(node);
        observer.observe(node.firstElementChild);
        return () => observer.disconnect();
    }, [responsive]);

    if (!responsive) return <BootstrapTable {...props} />;
    return (
        <div ref={frame} className="table-responsive" {...(scrolls ? { tabIndex: 0, role: 'group', 'aria-label': t('table.scroll') } : {})}>
            <BootstrapTable {...props} />
        </div>
    );
}
