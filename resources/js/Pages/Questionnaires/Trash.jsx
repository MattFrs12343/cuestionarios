import ShellIcon from '@/Components/AdminShell/ShellIcon';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

function RestoreButton({ entry, teamId }) {
    const form = useForm({ expected_team_id: teamId });

    return (
        <>
            <button type="button" disabled={form.processing}
                onClick={() => form.post(route('questionnaires.trash.restore', entry), { preserveScroll: true })}
                className="rounded bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50">
                Restaurar
            </button>
            {form.errors.expected_team_id && <p role="alert" className="mt-2 text-sm text-red-600">{form.errors.expected_team_id}</p>}
        </>
    );
}

export default function Trash({ entries, restored, team }) {
    return (
        <AuthenticatedLayout
            header={
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <h1 className="text-xl font-bold text-gray-800 dark:text-zinc-100 sm:text-2xl">
                        Lixeira de questionários
                    </h1>
                    <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 px-5 py-3 text-white shadow-lg">
                        <ShellIcon name="trash" className="h-7 w-7" />
                        <div className="leading-tight">
                            <div className="text-2xl font-bold">{entries.total}</div>
                            <div className="text-xs font-medium uppercase tracking-wider">
                                {restored ? 'Restaurados' : 'Excluídos'}
                            </div>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Lixeira de questionários" />
            <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
                <p className="text-sm text-gray-600 dark:text-zinc-300">{team.name}</p>
                <nav aria-label="Lixeira" className="flex gap-5 text-sm">
                    {[['Excluídos', false], ['Restaurados', true]].map(([label, value]) => (
                        <Link key={label} href={route('questionnaires.trash.index', value ? { restored: 1 } : {})}
                            aria-current={value === restored ? 'page' : undefined}
                            className={value === restored ? 'font-semibold underline' : 'hover:underline'}>
                            {label}
                        </Link>
                    ))}
                </nav>
                <div className="overflow-x-auto rounded border border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-gray-200 dark:border-zinc-700">
                            <tr>
                                <th scope="col" className="p-3">Questionário</th>
                                <th scope="col" className="p-3">Paciente</th>
                                <th scope="col" className="p-3">Exclusão</th>
                                <th scope="col" className="p-3">Motivo</th>
                                <th scope="col" className="p-3">{restored ? 'Restauração' : 'Ação'}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entries.data.map(entry => (
                                <tr key={entry.id} className="border-b border-gray-100 last:border-0 dark:border-zinc-700">
                                    <td className="p-3">{entry.label} #{entry.questionnaire_id}</td>
                                    <td className="p-3">{entry.patient_name || '—'}</td>
                                    <td className="p-3">{entry.deleted_by_name}<span className="block text-xs">{entry.deleted_at}</span></td>
                                    <td className="min-w-32 max-w-xs whitespace-pre-wrap break-words p-3">{entry.deletion_reason || '—'}</td>
                                    <td className="p-3">{restored
                                        ? <>{entry.restored_by_name}<span className="block text-xs">{entry.restored_at}</span></>
                                        : <RestoreButton entry={entry.id} teamId={team.id} />}</td>
                                </tr>
                            ))}
                            {entries.data.length === 0 && <tr><td colSpan={5} className="p-5">Nenhum questionário {restored ? 'restaurado' : 'na lixeira'}.</td></tr>}
                        </tbody>
                    </table>
                </div>
                {(entries.prev_page_url || entries.next_page_url) && (
                    <nav aria-label="Paginação" className="flex gap-4 text-sm">
                        {entries.prev_page_url && <Link href={entries.prev_page_url}>Anterior</Link>}
                        {entries.next_page_url && <Link href={entries.next_page_url}>Próxima</Link>}
                    </nav>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
