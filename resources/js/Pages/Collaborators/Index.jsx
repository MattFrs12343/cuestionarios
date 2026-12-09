import { useEffect, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { Head, router, useForm, usePage } from '@inertiajs/react';

const ACTIONS = [
    { key: 'view', label: 'Ver' },
    { key: 'edit', label: 'Editar' },
    { key: 'delete', label: 'Excluir' },
];

function Badge({ children, tone = 'slate' }) {
    const tones = {
        slate: 'bg-slate-100 text-slate-700 dark:bg-zinc-600 dark:text-zinc-200',
        green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    };
    return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone] || tones.slate}`}>{children}</span>;
}

function ActionCheckboxes({ value, onChange, errors }) {
    const toggle = (key) => {
        if (value.includes(key)) onChange(value.filter(v => v !== key));
        else onChange([...value, key]);
    };
    return <div>
        <div className="flex flex-wrap gap-4">
            {ACTIONS.map(a => (
                <label key={a.key} className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-200">
                    <input type="checkbox" checked={value.includes(a.key)} onChange={() => toggle(a.key)} className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 dark:border-zinc-500 dark:bg-zinc-800" />
                    {a.label}
                </label>
            ))}
        </div>
        {errors?.allowed_actions && <InputError message={errors.allowed_actions} className="mt-2" />}
    </div>;
}

function ModuleSelector({ modules, scope, setScope, selected, setSelected, error }) {
    const toggle = (name) => {
        if (selected.includes(name)) setSelected(selected.filter(v => v !== name));
        else setSelected([...selected, name]);
    };
    return <div className="space-y-3">
        <div className="flex gap-4 flex-wrap">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-200">
                <input type="radio" checked={scope === 'all'} onChange={() => setScope('all')} className="border-gray-300 text-cyan-600 focus:ring-cyan-500 dark:border-zinc-500 dark:bg-zinc-800" />
                Todos os questionários da equipe
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-200">
                <input type="radio" checked={scope === 'selected'} onChange={() => setScope('selected')} className="border-gray-300 text-cyan-600 focus:ring-cyan-500 dark:border-zinc-500 dark:bg-zinc-800" />
                Selecionar questionários
            </label>
        </div>
        {scope === 'selected' && <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 dark:border-zinc-600 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-gray-50 dark:bg-zinc-800/50">
            {modules.map(m => (
                <label key={m.name} className="inline-flex items-start gap-2 text-sm text-gray-700 dark:text-zinc-200">
                    <input type="checkbox" checked={selected.includes(m.name)} onChange={() => toggle(m.name)} className="mt-0.5 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 dark:border-zinc-500 dark:bg-zinc-800" />
                    <span>{m.label}</span>
                </label>
            ))}
            {modules.length === 0 && <p className="text-sm text-gray-500 dark:text-zinc-400">Nenhum módulo ativo nesta equipe.</p>}
        </div>}
        {error && <InputError message={error} className="mt-1" />}
    </div>;
}

export default function Index({ auth, collaborators, teams, modulesByTeam, filters, can, generated }) {
    const page = usePage();
    const flashGenerated = generated || page.props.flash?.generated_collaborator;
    const [search, setSearch] = useState(filters.search || '');
    const [teamId, setTeamId] = useState(filters.team_id || (teams[0]?.id ?? ''));
    const [showCreate, setShowCreate] = useState(false);
    const [showGenerated, setShowGenerated] = useState(!!flashGenerated);
    const [generatedData, setGeneratedData] = useState(flashGenerated || null);
    const [editing, setEditing] = useState(null);

    useEffect(() => { if (flashGenerated) { setGeneratedData(flashGenerated); setShowGenerated(true); } }, [flashGenerated]);

    const activeTeamId = can.chooseTeam ? teamId : (teams[0]?.id ?? '');
    const createForm = useForm({ team_id: activeTeamId || '', questionnaire_scope: 'all', modules: [], allowed_actions: ['view'] });
    const editForm = useForm({ name: '', questionnaire_scope: 'all', modules: [], allowed_actions: ['view'], is_active: true });

    useEffect(() => { createForm.setData('team_id', activeTeamId || ''); }, [activeTeamId]);

    const submitFilter = (e) => {
        e?.preventDefault();
        router.get(route('collaborators.index'), { search, team_id: can.chooseTeam ? teamId : undefined }, { preserveState: true, replace: true });
    };
    const clearFilters = () => { setSearch(''); router.get(route('collaborators.index'), can.chooseTeam ? {} : undefined); };
    const openCreate = () => {
        createForm.setData({ team_id: can.chooseTeam ? (teamId || teams[0]?.id || '') : (teams[0]?.id || ''), questionnaire_scope: 'all', modules: [], allowed_actions: ['view'] });
        createForm.clearErrors(); setShowCreate(true);
    };
    const submitCreate = (e) => { e.preventDefault(); createForm.post(route('collaborators.store'), { preserveScroll: true, onSuccess: () => setShowCreate(false) }); };
    const openEdit = (c) => {
        setEditing(c);
        editForm.setData({ name: c.name === 'Pendente' ? '' : (c.name || ''), questionnaire_scope: c.collaborator_permission?.questionnaire_scope || 'all', modules: (c.collaborator_module_access || []).map(m => m.module_name), allowed_actions: c.collaborator_permission?.allowed_actions || ['view'], is_active: !!c.is_active });
        editForm.clearErrors();
    };
    const submitEdit = (e) => { e.preventDefault(); if (!editing) return; editForm.put(route('collaborators.update', editing.id), { preserveScroll: true, onSuccess: () => setEditing(null) }); };
    const copyCredentials = async () => { if (!generatedData) return; const text = `Código: ${generatedData.access_code}\nSenha: ${generatedData.password}`; try { await navigator.clipboard.writeText(text); alert('Credenciais copiadas.'); } catch {} };
    const toggleStatus = (c) => router.patch(route('collaborators.toggle-status', c.id), {}, { preserveScroll: true });
    const resetPassword = (c) => { if (confirm(`Redefinir a senha de ${c.access_code}? A senha voltará para 12345678 e será exigida a troca no próximo acesso.`)) router.post(route('collaborators.reset-password', c.id), {}, { preserveScroll: true }); };
    const remove = (c) => { if (confirm(`Excluir o colaborador ${c.access_code}? Esta ação não pode ser desfeita.`)) router.delete(route('collaborators.destroy', c.id), { preserveScroll: true }); };
    const createModules = modulesByTeam[createForm.data.team_id] || [];
    const editTeamModules = modulesByTeam[editing?.collaborator_team_id] || modulesByTeam[activeTeamId] || [];

    return (
        <AuthenticatedLayout
            user={auth.user}
            headerClassName="lg:hidden"
            header={
                <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:px-6">
                    <div className="shrink-0 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 p-2 shadow-lg">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <h2 className="min-w-0 break-words text-lg font-bold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">Colaboradores</h2>
                        <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">Códigos de acesso para equipes rotativas</p>
                    </div>
                </div>
            }
        >
            <Head title="Colaboradores" />

            <div className="py-4 sm:py-8">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl transition-colors duration-200">
                        <div className="p-4 sm:p-6">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                                <div>
                                    <h3 className="text-2xl font-bold text-gray-900 dark:text-zinc-100 flex items-center">
                                        <span className="w-1 h-8 bg-gradient-to-b from-cyan-500 to-blue-600 rounded-full mr-3"></span>
                                        Lista de Colaboradores
                                    </h3>
                                    <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">Gere códigos e senhas para colaboradores rotativos. O código identifica a equipe e o acesso.</p>
                                </div>
                                <button onClick={openCreate} className="inline-flex items-center justify-center bg-gradient-to-r from-cyan-500 to-blue-600 dark:from-cyan-600 dark:to-blue-700 hover:from-cyan-600 hover:to-blue-700 dark:hover:from-cyan-700 dark:hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 shrink-0">
                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                                    Gerar acesso
                                </button>
                            </div>

                            <div className="mb-6 p-4 sm:p-5 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-zinc-600 dark:to-zinc-700 border border-gray-200 dark:border-zinc-500 rounded-xl shadow-sm transition-colors duration-200">
                                <div className="flex items-center mb-4">
                                    <svg className="w-5 h-5 text-gray-600 dark:text-zinc-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                                    <h4 className="text-sm font-semibold text-gray-700 dark:text-zinc-300 uppercase tracking-wide">Filtros de Busca</h4>
                                </div>
                                <form onSubmit={submitFilter} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                                    <div className="sm:col-span-2 lg:col-span-2">
                                        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou código..." className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent shadow-sm transition-all" />
                                    </div>
                                    {can.chooseTeam && <div className="lg:col-span-2">
                                        <select value={teamId} onChange={e => setTeamId(e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent shadow-sm transition-all">
                                            <option value="">Todas as equipes</option>
                                            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                        </select>
                                    </div>}
                                    <div className="flex gap-2 lg:col-span-2">
                                        <button type="submit" className="flex-1 inline-flex items-center justify-center bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow-md hover:shadow-lg transition-all duration-200">
                                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                            Buscar
                                        </button>
                                        <button type="button" onClick={clearFilters} className="px-4 py-2.5 bg-white dark:bg-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-600 text-gray-700 dark:text-zinc-200 font-medium rounded-lg border border-gray-300 dark:border-zinc-500 shadow-sm hover:shadow transition-all duration-200">Limpar</button>
                                    </div>
                                </form>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {collaborators.data.length === 0 && <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 text-center text-gray-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-400">Nenhum colaborador encontrado.</div>}
                                {collaborators.data.map((c) => {
                                    const pending = !!c.must_complete_profile;
                                    const scope = c.collaborator_permission?.questionnaire_scope || 'all';
                                    const actions = c.collaborator_permission?.allowed_actions || [];
                                    return <div key={c.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-600 dark:bg-zinc-700">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="break-all font-mono text-sm font-semibold text-gray-900 dark:text-zinc-100">{c.access_code}</p>
                                                <p className="mt-1 truncate text-sm font-medium text-gray-900 dark:text-zinc-100">{c.name || 'Pendente'}</p>
                                                {pending && <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Aguardando primeiro acesso</p>}
                                            </div>
                                            {c.is_active ? <Badge tone="green">Ativo</Badge> : <Badge tone="red">Desativado</Badge>}
                                        </div>
                                        <p className="mt-3 text-sm text-gray-700 dark:text-zinc-300">
                                            <span className="text-gray-500 dark:text-zinc-400">Equipe:</span> {c.collaborator_team?.name || '-'}
                                        </p>
                                        <div className="mt-3 flex flex-wrap gap-1">
                                            <Badge tone="blue">{scope === 'all' ? 'Todos' : 'Selecionados'}</Badge>
                                            {actions.map(a => <Badge key={a}>{ACTIONS.find(x => x.key === a)?.label || a}</Badge>)}
                                        </div>
                                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-200 pt-3 dark:border-zinc-600">
                                            <button type="button" onClick={() => openEdit(c)} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700 transition-colors hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300 dark:hover:bg-cyan-900/50">Editar</button>
                                            <button type="button" onClick={() => resetPassword(c)} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50">Redefinir senha</button>
                                            <button type="button" onClick={() => toggleStatus(c)} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-600">{c.is_active ? 'Desativar' : 'Ativar'}</button>
                                            <button type="button" onClick={() => remove(c)} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50">Excluir</button>
                                        </div>
                                    </div>;
                                })}
                            </div>

                            <div className="hidden overflow-x-auto rounded-lg border border-gray-200 dark:border-zinc-600 md:block">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-zinc-600">
                                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-zinc-800 dark:to-zinc-700">
                                        <tr>
                                            {['Código', 'Nome', 'Equipe', 'Status', 'Permissões', 'Ações'].map((h, i) => (
                                                <th key={h} className={`px-6 py-4 text-xs font-bold text-gray-700 dark:text-zinc-200 uppercase tracking-wider ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-zinc-700 divide-y divide-gray-200 dark:divide-zinc-600">
                                        {collaborators.data.length === 0 && <tr><td colSpan="6" className="px-6 py-10 text-center text-gray-500 dark:text-zinc-400">Nenhum colaborador encontrado.</td></tr>}
                                        {collaborators.data.map((c) => {
                                            const pending = !!c.must_complete_profile;
                                            const scope = c.collaborator_permission?.questionnaire_scope || 'all';
                                            const actions = c.collaborator_permission?.allowed_actions || [];
                                            return <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-zinc-600/50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap"><span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">{c.access_code}</span></td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-zinc-100">{c.name || 'Pendente'}</div>
                                                    {pending && <div className="text-xs text-amber-600 dark:text-amber-400">Aguardando primeiro acesso</div>}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-zinc-300">{c.collaborator_team?.name || '-'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">{c.is_active ? <Badge tone="green">Ativo</Badge> : <Badge tone="red">Desativado</Badge>}</td>
                                                <td className="px-6 py-4 text-sm text-gray-700 dark:text-zinc-300">
                                                    <div className="flex flex-wrap gap-1">
                                                        <Badge tone="blue">{scope === 'all' ? 'Todos' : 'Selecionados'}</Badge>
                                                        {actions.map(a => <Badge key={a}>{ACTIONS.find(x => x.key === a)?.label || a}</Badge>)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex flex-wrap justify-end gap-3">
                                                        <button onClick={() => openEdit(c)} className="text-cyan-700 hover:text-cyan-900 dark:text-cyan-400 dark:hover:text-cyan-300">Editar</button>
                                                        <button onClick={() => resetPassword(c)} className="text-amber-700 hover:text-amber-900 dark:text-amber-400 dark:hover:text-amber-300">Redefinir senha</button>
                                                        <button onClick={() => toggleStatus(c)} className="text-gray-700 hover:text-gray-900 dark:text-zinc-300 dark:hover:text-white">{c.is_active ? 'Desativar' : 'Ativar'}</button>
                                                        <button onClick={() => remove(c)} className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300">Excluir</button>
                                                    </div>
                                                </td>
                                            </tr>;
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Modal show={showCreate} onClose={() => setShowCreate(false)} maxWidth="2xl">
                <form onSubmit={submitCreate} className="p-4 sm:p-6 space-y-5 bg-white dark:bg-zinc-800">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-100">Gerar acesso de colaborador</h2>
                        <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">Será gerado um código e a senha padrão <span className="font-mono font-semibold">12345678</span>. O colaborador deverá completar o perfil no primeiro acesso.</p>
                    </div>
                    {can.chooseTeam && <div>
                        <InputLabel htmlFor="create_team" value="Equipe" />
                        <select id="create_team" value={createForm.data.team_id} onChange={e => createForm.setData('team_id', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 shadow-sm focus:border-cyan-500 focus:ring-cyan-500">
                            <option value="">Selecione</option>
                            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        <InputError message={createForm.errors.team_id} className="mt-2" />
                    </div>}
                    <div>
                        <InputLabel value="Questionários que pode ver" className="mb-2" />
                        <ModuleSelector modules={createModules} scope={createForm.data.questionnaire_scope} setScope={v => createForm.setData('questionnaire_scope', v)} selected={createForm.data.modules} setSelected={v => createForm.setData('modules', v)} error={createForm.errors.modules} />
                    </div>
                    <div>
                        <InputLabel value="Ações permitidas" className="mb-2" />
                        <ActionCheckboxes value={createForm.data.allowed_actions} onChange={v => createForm.setData('allowed_actions', v)} errors={createForm.errors} />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <SecondaryButton type="button" onClick={() => setShowCreate(false)}>Cancelar</SecondaryButton>
                        <PrimaryButton disabled={createForm.processing} className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700">{createForm.processing ? 'Gerando...' : 'Gerar código'}</PrimaryButton>
                    </div>
                </form>
            </Modal>

            <Modal show={!!editing} onClose={() => setEditing(null)} maxWidth="2xl">
                <form onSubmit={submitEdit} className="p-4 sm:p-6 space-y-5 bg-white dark:bg-zinc-800">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-100">Editar colaborador</h2>
                        {editing && <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">Código: <span className="font-mono font-semibold">{editing.access_code}</span> — Equipe: {editing.collaborator_team?.name || '-'}</p>}
                    </div>
                    <div>
                        <InputLabel htmlFor="edit_name" value="Nome completo" />
                        <TextInput id="edit_name" value={editForm.data.name} onChange={e => editForm.setData('name', e.target.value)} className="mt-1 block w-full" />
                        <InputError message={editForm.errors.name} className="mt-2" />
                    </div>
                    <div>
                        <InputLabel value="Questionários que pode ver" className="mb-2" />
                        <ModuleSelector modules={editTeamModules} scope={editForm.data.questionnaire_scope} setScope={v => editForm.setData('questionnaire_scope', v)} selected={editForm.data.modules} setSelected={v => editForm.setData('modules', v)} error={editForm.errors.modules} />
                    </div>
                    <div>
                        <InputLabel value="Ações permitidas" className="mb-2" />
                        <ActionCheckboxes value={editForm.data.allowed_actions} onChange={v => editForm.setData('allowed_actions', v)} errors={editForm.errors} />
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-200">
                        <input type="checkbox" checked={!!editForm.data.is_active} onChange={e => editForm.setData('is_active', e.target.checked)} className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 dark:border-zinc-500 dark:bg-zinc-800" />
                        Acesso ativo
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <SecondaryButton type="button" onClick={() => setEditing(null)}>Cancelar</SecondaryButton>
                        <PrimaryButton disabled={editForm.processing} className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700">{editForm.processing ? 'Salvando...' : 'Salvar'}</PrimaryButton>
                    </div>
                </form>
            </Modal>

            <Modal show={showGenerated && !!generatedData} onClose={() => setShowGenerated(false)} maxWidth="lg">
                <div className="p-4 sm:p-6 space-y-4 bg-white dark:bg-zinc-800">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-100">{generatedData?.reset ? 'Senha redefinida' : 'Acesso gerado'}</h2>
                        <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">Copie estas credenciais e envie ao colaborador. A senha não será exibida novamente desta forma.</p>
                    </div>
                    <div className="rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 dark:from-zinc-700 dark:to-zinc-800 border border-gray-200 dark:border-zinc-600 p-4 space-y-2">
                        <div className="text-sm"><span className="text-gray-500 dark:text-zinc-400">Equipe:</span> <span className="font-medium text-gray-900 dark:text-zinc-100">{generatedData?.team_name || '-'}</span></div>
                        <div className="text-sm"><span className="text-gray-500 dark:text-zinc-400">Código:</span> <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">{generatedData?.access_code}</span></div>
                        <div className="text-sm"><span className="text-gray-500 dark:text-zinc-400">Senha:</span> <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">{generatedData?.password}</span></div>
                    </div>
                    <div className="flex justify-end gap-3">
                        <SecondaryButton type="button" onClick={copyCredentials}>Copiar</SecondaryButton>
                        <PrimaryButton type="button" onClick={() => setShowGenerated(false)} className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700">Fechar</PrimaryButton>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
