import React, { useEffect, useState } from 'react';
import { LoadErrorState, LoadingState } from '../components/ListStates';

/**
 * Reads the record that a form edits, then hands it to `fill`. Returns what to show in the meantime, or null when the
 * form can open: an empty form over a record that was not read would erase it on saving.
 */
export default function useStoredRecord(id, read, fill) {
    const [state, setState] = useState(id ? 'loading' : 'ready');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (!id) return undefined;
        let active = true;
        setState('loading');
        read(id).then(data => { if (active) { fill(data); setState('ready'); } }).catch(error => {
            console.error('Error loading the record to edit:', error);
            if (active) setState('failed');
        });
        return () => { active = false; };
    }, [id, attempt]);
    if (state === 'loading') return <LoadingState />;
    return state === 'failed' ? <LoadErrorState onRetry={() => setAttempt(n => n + 1)} /> : null;
}
