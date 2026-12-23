import { useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'

// const [confirm, ConfirmUI] = useConfirm()
// if (await confirm({ title, subject, detail, photos, text, confirmLabel })) { ... }
export function useConfirm() {
    const [dialog, setDialog] = useState({ open: false, options: {}, resolve: null })

    const confirm = options =>
        new Promise(resolve => setDialog({ open: true, options, resolve }))

    const answer = value => {
        dialog.resolve?.(value)
        setDialog(prev => ({ ...prev, open: false }))
    }

    const ConfirmUI = (
        <ConfirmDialog
            {...dialog.options}
            isOpen={dialog.open}
            onClose={() => answer(false)}
            onConfirm={() => answer(true)}
        />
    )

    return [confirm, ConfirmUI]
}
