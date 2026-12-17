import { useState } from 'react';
import { DialogTitle } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';

export default function useQuestionnaireDeletion(routeName) {
    const [questionnaireId, setQuestionnaireId] = useState(null);
    const form = useForm({ deletion_reason: '' });

    function close() {
        setQuestionnaireId(null);
        form.reset();
        form.clearErrors();
    }

    function submit(event) {
        event.preventDefault();
        if (questionnaireId === null || form.processing) return;

        form.delete(route(routeName, questionnaireId), {
            preserveScroll: true,
            onSuccess: close,
        });
    }

    return {
        deleteQuestionnaire: (questionnaire) => setQuestionnaireId(questionnaire.id),
        deletionDialog: (
            <Modal show={questionnaireId !== null} onClose={close} closeable={!form.processing} maxWidth="md">
                <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
                    <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-zinc-100">
                        Excluir questionário
                    </DialogTitle>
                    <p className="text-sm text-gray-600 dark:text-zinc-200">O questionário será movido para a lixeira da equipe.</p>
                    <div>
                        <label htmlFor="questionnaire-deletion-reason" className="block text-sm font-medium text-gray-700 dark:text-zinc-100">
                            Motivo da exclusão (opcional)
                        </label>
                        <textarea
                            id="questionnaire-deletion-reason"
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100"
                            rows={3}
                            maxLength={255}
                            disabled={form.processing}
                            value={form.data.deletion_reason}
                            onChange={(event) => form.setData('deletion_reason', event.target.value)}
                            aria-invalid={!!form.errors.deletion_reason}
                            aria-describedby="questionnaire-deletion-reason-error"
                        />
                        <InputError id="questionnaire-deletion-reason-error" message={form.errors.deletion_reason} className="mt-2" />
                    </div>
                    <div className="flex justify-end gap-2">
                        <SecondaryButton onClick={close} disabled={form.processing}>Cancelar</SecondaryButton>
                        <DangerButton disabled={form.processing}>Excluir</DangerButton>
                    </div>
                </form>
            </Modal>
        ),
    };
}
