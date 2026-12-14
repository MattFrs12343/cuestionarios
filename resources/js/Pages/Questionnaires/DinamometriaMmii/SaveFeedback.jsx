export default function SaveFeedback({ errors, invalidField }) {
    const messages = [...new Set(Object.values(errors))];

    if (!invalidField && messages.length === 0) {
        return null;
    }

    return (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200">
            <p className="font-semibold">O questionário ainda não foi salvo.</p>
            {invalidField && <p className="mt-1">Revise o campo indicado pelo navegador e tente salvar novamente.</p>}
            {messages.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                    {messages.map(message => <li key={message}>{message}</li>)}
                </ul>
            )}
        </div>
    );
}
