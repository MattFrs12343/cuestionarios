import { PriorityBadge } from '@/Components/Questionnaires/Priority';
import { groupPatients } from '@/Utils/patients/groupPatients';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import ShellIcon from '@/Components/AdminShell/ShellIcon';
import ClinicalHistoryDrawer from '@/Components/AdminShell/ClinicalHistoryDrawer';
import PendingDraftsPanel from '@/Components/PendingDraftsPanel';
import { questionnaireCatalog } from '@/Components/AdminShell/catalog';
import usePatientDirectory from '@/Hooks/usePatientDirectory';
import { normalizeDocument, normalizeName } from '@/Utils/patients/groupPatients';
import { formatDateShort } from '@/Utils/dateFormatter';
import styles from '@/Components/AdminShell/AdminShell.module.css';
import heroBrain from '@/Assets/dashboard/hero-brain.webp';

function PatientAvatar({ name }) {
    return <span aria-hidden="true" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">{name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('')}</span>;
}
function HistoryButton({ onClick }) {
    return <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-500"><ShellIcon name="history" className="h-4 w-4" />Historial clínico</button>;
}

export default function Index({ auth, modules = [], pendingDrafts = [] }) {
    const { patients, records, loading, errors, reload, scope } = usePatientDirectory();
    const [query, setQuery] = useState('');
    const [priorityOnly, setPriorityOnly] = useState(false);
    const [moduleFilter, setModuleFilter] = useState('');
    const [sort, setSort] = useState('recent');
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const available = questionnaireCatalog.filter(module => modules.some(item => item.href?.endsWith(`/questionnaires/${module.slug}`)));
    const filtered = useMemo(() => {
        const name = normalizeName(query), doc = normalizeDocument(query);
        const candidates = groupPatients(records.filter(record => record.priority === priorityOnly && (!moduleFilter || record.moduleKey === moduleFilter)));
        const list = candidates.filter(patient => (!query.trim() || normalizeName(patient.name).includes(name) || (doc && normalizeDocument(patient.document).includes(doc))) && (!moduleFilter || patient.records.some(record => record.moduleKey === moduleFilter)));
        if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
        return list;
    }, [patients, records, query, moduleFilter, sort, priorityOnly]);
    useEffect(() => { setCurrentPage(1); }, [query, moduleFilter, perPage, sort, priorityOnly]);
    useEffect(() => { setSelectedRecord(null); setQuery(''); setModuleFilter(''); setPriorityOnly(false); }, [scope]);
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const activePage = Math.min(currentPage, totalPages);
    const visible = filtered.slice((activePage - 1) * perPage, activePage * perPage);
    const selectedPatient = selectedRecord ? filtered.find(patient => patient.records.some(record => record.key === selectedRecord)) : null;
    const openHistory = patient => setSelectedRecord(patient.records[0].key);
    const displayDate = value => value ? formatDateShort(value) : 'Não informada';
    return <AuthenticatedLayout>
        <Head title="Pacientes — Painel de Questionários" />
        <div className="mx-auto max-w-screen-2xl space-y-5 py-3 sm:px-6 sm:py-5 lg:py-6">
            <section aria-label="Painel de pacientes" className="relative isolate overflow-hidden rounded-2xl bg-[#102549] text-white">
                <div className="absolute inset-0 -z-10"><img src={heroBrain} alt="" width="1600" height="512" className={styles.heroImage + ' h-full w-full object-cover object-[70%_center] opacity-80'} /><div className="absolute inset-0 bg-gradient-to-r from-[#102549] via-[#102549]/90 to-[#102549]/20" /></div>
                <div className="px-6 pb-7 pt-8 sm:px-9 sm:pt-10 lg:px-10"><h1 className="max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Cada paciente,<br />uma história de cuidado.</h1><p className="mt-4 max-w-md text-sm leading-6 text-blue-100">Todas as avaliações da sua equipe, reunidas para acompanhar cada paciente.</p>
                    <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/15 pt-5 sm:gap-x-12">{[[patients.length, 'Pacientes'], [records.length, 'Avaliações'], [available.length, 'Questionários']].map(([value, label]) => <div key={label} className="flex items-baseline gap-2"><span className="text-2xl font-semibold tabular-nums">{value}{loading && label !== 'Questionários' ? '…' : ''}</span><span className="text-xs text-blue-100 sm:text-sm">{label}</span></div>)}</div>
                </div>
            </section>
            <PendingDraftsPanel drafts={pendingDrafts} />
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-800" aria-labelledby="patient-list-title">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-6 sm:px-7 dark:border-zinc-700"><div><h2 id="patient-list-title" className="text-xl font-semibold tracking-tight text-gray-800 dark:text-zinc-100">Pacientes</h2><p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">{loading ? 'Consultando avaliações. A lista e os históricos serão atualizados automaticamente.' : errors.length ? 'Lista parcial: algumas avaliações não puderam ser consultadas.' : 'Selecione um paciente para consultar suas avaliações.'}</p></div><button type="button" disabled={loading} onClick={reload} className="inline-flex min-h-10 items-center gap-2 rounded border border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"><ShellIcon name="refresh" className={`h-4 w-4 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />Atualizar</button></div>
                <nav aria-label="Tipo de atendimento" className="flex gap-4 border-b px-4 dark:border-zinc-700">
                    {[['Rotina', false], ['Prioritários', true]].map(([label, priority]) => (
                        <button key={label} type="button" aria-pressed={priorityOnly === priority}
                            onClick={() => { setPriorityOnly(priority); setSelectedRecord(null); }}
                            className={'min-h-11 border-b-2 px-2 text-sm font-semibold ' + (priorityOnly === priority ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-600 dark:text-zinc-300')}>
                            {label} <span className="ml-1 text-xs">{records.filter(record => record.priority === priority).length}</span>
                        </button>
                    ))}
                </nav>
                <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-5 sm:px-7 dark:border-zinc-700 dark:bg-zinc-900/20 sm:flex-row"><div className="relative min-w-0 flex-1"><ShellIcon name="search" className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" /><input aria-label="Buscar na lista de pacientes" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por nome ou documento" className="h-11 w-full rounded-lg border-gray-200 bg-slate-50 pl-9 text-sm text-gray-800 placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100" /></div><select aria-label="Filtrar pacientes por questionário" value={moduleFilter} onChange={event => setModuleFilter(event.target.value)} className="h-11 max-w-full rounded-lg border-gray-200 bg-white text-sm text-gray-600 focus:border-blue-500 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 sm:max-w-64"><option value="">Todos os questionários</option>{available.map(module => <option key={module.key} value={module.key}>{module.label}</option>)}</select><label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={priorityOnly} onChange={event => setPriorityOnly(event.target.checked)} /> Somente prioritários</label><select aria-label="Ordenar pacientes" value={sort} onChange={event => setSort(event.target.value)} className="h-11 rounded-lg border-gray-200 bg-white text-sm text-gray-600 focus:border-blue-500 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"><option value="recent">Mais recentes</option><option value="name">Nome A–Z</option></select></div>
                {errors.length > 0 && <div role="alert" className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-xs leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-900/20 dark:text-amber-100">Não foi possível consultar: {errors.join(', ')}. Use Atualizar para tentar novamente.</div>}
                {visible.length > 0 ? <>
                    <div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-zinc-700 dark:bg-zinc-900/20 dark:text-zinc-400"><tr>{['Paciente', 'Documento', 'Última avaliação', 'Questionários', 'Ações'].map(label => <th key={label} scope="col" className="px-5 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-gray-100 dark:divide-zinc-700">{visible.map(patient => <tr key={patient.key} className="hover:bg-gray-50/70 dark:hover:bg-zinc-700/30"><td className="px-5 py-5"><div className="flex items-center gap-3"><PatientAvatar name={patient.name} /><div className="min-w-44 max-w-72"><p className="break-words text-sm font-semibold leading-5 text-gray-800 dark:text-zinc-100">{patient.name} <PriorityBadge priority={patient.records.some(record => record.priority)} /></p><p className="mt-0.5 text-xs text-slate-500">Nascimento: {displayDate(patient.birthDate)}</p></div></div></td><td className="px-5 py-5 text-xs text-gray-600 dark:text-zinc-300">{patient.document || 'Não informado'}</td><td className="px-5 py-5"><p className="whitespace-nowrap text-xs text-gray-700 dark:text-zinc-200">{displayDate(patient.lastExamDate)}</p><p className="mt-1 max-w-52 text-xs text-slate-500">{patient.lastType}</p></td><td className="px-5 py-5"><div className="flex items-center gap-2"><span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-slate-100 px-2 text-xs font-semibold tabular-nums text-slate-700 dark:bg-zinc-700 dark:text-zinc-200">{patient.records.length}</span><div className="flex -space-x-1">{[...new Set(patient.records.map(record => record.moduleKey))].slice(0, 5).map(key => <span key={key} title={questionnaireCatalog.find(module => module.key === key)?.label} className={'h-3 w-3 rounded-full ring-2 ring-white dark:ring-zinc-800 ' + questionnaireCatalog.find(module => module.key === key)?.color} />)}</div></div></td><td className="px-5 py-5"><HistoryButton onClick={() => openHistory(patient)} /></td></tr>)}</tbody></table></div>
                    <div className="divide-y divide-gray-100 md:hidden dark:divide-zinc-700">{visible.map(patient => <div key={patient.key} className="p-4 sm:p-5"><div className="flex items-start gap-3"><PatientAvatar name={patient.name} /><div className="min-w-0"><h3 className="break-words text-sm font-semibold text-gray-800 dark:text-zinc-100">{patient.name} <PriorityBadge priority={patient.records.some(record => record.priority)} /></h3><p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">{patient.document || 'Documento não informado'}</p><p className="mt-1 text-xs text-slate-500">Nascimento: {displayDate(patient.birthDate)}</p></div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs leading-5 text-gray-500 dark:text-zinc-400">{patient.records.length} questionário(s)<br />Última avaliação: {displayDate(patient.lastExamDate)}</p><HistoryButton onClick={() => openHistory(patient)} /></div></div>)}</div>
                </> : loading ? <div aria-label="Carregando pacientes" role="status" className="space-y-4 p-4 sm:p-6">{[0, 1, 2, 3].map(index => <div key={index} className="flex animate-pulse items-center gap-4 motion-reduce:animate-none"><div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-zinc-700" /><div className="h-3 flex-1 rounded bg-gray-100 dark:bg-zinc-700" /><div className="h-8 w-28 rounded bg-gray-100 dark:bg-zinc-700" /></div>)}</div> : <div className="px-5 py-14 text-center"><ShellIcon name="patients" className="mx-auto h-10 w-10 text-gray-300 dark:text-zinc-600" /><h3 className="mt-4 font-semibold text-gray-700 dark:text-zinc-200">{query || moduleFilter || priorityOnly ? 'Nenhum paciente encontrado' : available.length ? 'Nenhuma avaliação registrada' : 'Nenhum questionário disponível'}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-zinc-400">{query || moduleFilter || priorityOnly ? 'Tente outro nome, documento ou questionário.' : available.length ? 'Os pacientes aparecerão aqui quando as primeiras avaliações forem salvas nos questionários.' : 'Solicite ao administrador a liberação dos módulos para sua conta.'}</p>{(query || moduleFilter || priorityOnly) && <button type="button" onClick={() => { setQuery(''); setModuleFilter(''); setPriorityOnly(false); }} className="mt-4 rounded px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-900/20">Limpar filtros</button>}</div>}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-5 text-xs text-gray-500 dark:border-zinc-700 dark:text-zinc-400"><div className="flex flex-wrap items-center gap-3"><span>{filtered.length ? `${(activePage - 1) * perPage + 1}–${Math.min(activePage * perPage, filtered.length)}` : '0'} de {filtered.length} paciente(s){loading ? ' · carregando' : ''}</span><label className="inline-flex items-center gap-2">Por página<select value={perPage} onChange={event => setPerPage(Number(event.target.value))} className="rounded border-gray-200 bg-white py-1 text-xs focus:border-blue-500 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800">{[10, 20, 50].map(value => <option key={value}>{value}</option>)}</select></label></div><div className="flex items-center gap-1"><button type="button" disabled={activePage <= 1} onClick={() => setCurrentPage(page => page - 1)} className="min-h-9 rounded border border-gray-200 px-3 hover:bg-gray-50 disabled:opacity-40 dark:border-zinc-600 dark:hover:bg-zinc-700">Anterior</button><span className="px-3 tabular-nums">{activePage} / {totalPages}</span><button type="button" disabled={activePage >= totalPages} onClick={() => setCurrentPage(page => page + 1)} className="min-h-9 rounded border border-gray-200 px-3 hover:bg-gray-50 disabled:opacity-40 dark:border-zinc-600 dark:hover:bg-zinc-700">Próxima</button></div></div>
            </section>
        </div>
        <ClinicalHistoryDrawer patient={selectedPatient} open={!!selectedPatient} loading={loading} errors={errors} onClose={() => setSelectedRecord(null)} />
    </AuthenticatedLayout>;
}
