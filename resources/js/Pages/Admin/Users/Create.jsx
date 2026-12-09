import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useTranslation } from '@/Hooks/useTranslation';

export default function CreateUser({ auth, roles, teams }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        phone: '',
        address: '',
        is_active: true,
        roles: [],
        teams: [],
        managed_teams: [],
    });

    const encargadoRoleId = (roles || []).find(r => r.name === 'encargado')?.id;
    const isEncargadoSelected = encargadoRoleId ? data.roles.includes(encargadoRoleId) : false;

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('admin.users.store'));
    };

    const handleRoleChange = (roleId) => {
        const updatedRoles = data.roles.includes(roleId)
            ? data.roles.filter(id => id !== roleId)
            : [...data.roles, roleId];
        const updates = { ...data, roles: updatedRoles };
        if (encargadoRoleId && roleId === encargadoRoleId && data.roles.includes(roleId)) {
            updates.managed_teams = [];
        }
        setData(updates);
    };

    const handleTeamChange = (teamId) => {
        const updatedTeams = data.teams.includes(teamId)
            ? data.teams.filter(id => id !== teamId)
            : [...data.teams, teamId];
        const updates = { ...data, teams: updatedTeams };
        if (data.teams.includes(teamId)) {
            updates.managed_teams = (data.managed_teams || []).filter(id => id !== teamId);
        }
        setData(updates);
    };

    const handleManagedTeamChange = (teamId) => {
        const current = data.managed_teams || [];
        const updated = current.includes(teamId)
            ? current.filter(id => id !== teamId)
            : [...current, teamId];
        setData('managed_teams', updated);
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            headerClassName="lg:hidden"
            header={
                <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:px-6">
                    <div className="shrink-0 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 p-2 shadow-lg">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <h2 className="min-w-0 break-words text-lg font-bold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                            {t('admin.users.create')}
                        </h2>
                        <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">
                            Gerenciamento de Usuários
                        </p>
                    </div>
                </div>
            }
        >
            <Head title={t('admin.users.create')} />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        {/* Header do Formulário */}
                        <div className="bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-600 dark:to-emerald-700 px-6 py-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <svg className="w-8 h-8 text-white mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                    </svg>
                                    <div>
                                        <h1 className="text-2xl font-bold text-white">{t('admin.users.create')}</h1>
                                        <p className="text-green-100 text-sm mt-1">Preencha os dados para criar um novo usuário</p>
                                    </div>
                                </div>
                                <Link
                                    href={route('admin.users.index')}
                                    className="inline-flex items-center bg-white/20 hover:bg-white/30 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-200 backdrop-blur-sm"
                                >
                                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                    </svg>
                                    {t('common.back')}
                                </Link>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Información básica */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            {t('admin.users.name')} *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                            required
                                        />
                                        {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            {t('admin.users.email')} *
                                        </label>
                                        <input
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                            required
                                        />
                                        {errors.email && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            {t('auth.password')} *
                                        </label>
                                        <input
                                            type="password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                            required
                                        />
                                        {errors.password && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            {t('auth.confirm_password')} *
                                        </label>
                                        <input
                                            type="password"
                                            value={data.password_confirmation}
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            Telefone
                                        </label>
                                        <input
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                        />
                                        {errors.phone && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.phone}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                            {t('admin.users.status')}
                                        </label>
                                        <div className="flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={data.is_active}
                                                onChange={(e) => setData('is_active', e.target.checked)}
                                                className="h-4 w-4 text-blue-600 dark:text-blue-500 focus:ring-blue-500 dark:focus:ring-blue-600 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 rounded"
                                            />
                                            <label className="ml-2 block text-sm text-gray-900 dark:text-zinc-100">
                                                Usuário ativo
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                        Endereço
                                    </label>
                                    <textarea
                                        value={data.address}
                                        onChange={(e) => setData('address', e.target.value)}
                                        rows={3}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 transition-colors duration-200"
                                    />
                                    {errors.address && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.address}</p>}
                                </div>

                                {/* Roles */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                        {t('navigation.roles')}
                                    </label>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {roles.map((role) => (
                                            <div key={role.id} className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    id={`role-${role.id}`}
                                                    checked={data.roles.includes(role.id)}
                                                    onChange={() => handleRoleChange(role.id)}
                                                    className="h-4 w-4 text-blue-600 dark:text-blue-500 focus:ring-blue-500 dark:focus:ring-blue-600 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 rounded"
                                                />
                                                <label htmlFor={`role-${role.id}`} className="ml-2 block text-sm text-gray-900 dark:text-zinc-100">
                                                    {role.name}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                    {errors.roles && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.roles}</p>}
                                </div>

                                {/* Equipos */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                        {t('navigation.teams')}
                                    </label>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {teams.map((team) => (
                                            <div key={team.id} className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    id={`team-${team.id}`}
                                                    checked={data.teams.includes(team.id)}
                                                    onChange={() => handleTeamChange(team.id)}
                                                    className="h-4 w-4 text-blue-600 dark:text-blue-500 focus:ring-blue-500 dark:focus:ring-blue-600 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 rounded"
                                                />
                                                <label htmlFor={`team-${team.id}`} className="ml-2 block text-sm text-gray-900 dark:text-zinc-100">
                                                    {team.name}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                    {errors.teams && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.teams}</p>}
                                </div>

                                {/* Equipos que gestiona como encargado */}
                                {isEncargadoSelected && (
                                    <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20">
                                        <label className="block text-sm font-medium text-amber-900 dark:text-amber-200 mb-1">
                                            Equipos que gestiona como encargado
                                        </label>
                                        <p className="text-xs text-amber-700 dark:text-amber-300 mb-3">
                                            Seleccioná en qué equipo(s) será encargado. Solo verá/gestionará colaboradores de esos equipos.
                                        </p>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                            {(teams || []).filter(team => data.teams.includes(team.id)).map((team) => (
                                                <div key={team.id} className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        id={`managed-team-${team.id}`}
                                                        checked={(data.managed_teams || []).includes(team.id)}
                                                        onChange={() => handleManagedTeamChange(team.id)}
                                                        className="h-4 w-4 text-amber-600 dark:text-amber-500 focus:ring-amber-500 dark:focus:ring-amber-600 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 rounded"
                                                    />
                                                    <label htmlFor={`managed-team-${team.id}`} className="ml-2 block text-sm text-gray-900 dark:text-zinc-100">
                                                        {team.name}
                                                    </label>
                                                </div>
                                            ))}
                                            {(data.teams || []).length === 0 && (
                                                <p className="text-sm text-amber-700 dark:text-amber-300 col-span-full">
                                                    Primero seleccioná los equipos del usuario arriba.
                                                </p>
                                            )}
                                        </div>
                                        {errors.managed_teams && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.managed_teams}</p>}
                                    </div>
                                )}

                                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                    <Link
                                        href={route('admin.users.index')}
                                        className="bg-gray-500 dark:bg-zinc-500 hover:bg-gray-700 dark:hover:bg-zinc-600 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
                                    >
                                        {t('common.cancel')}
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="bg-blue-500 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 transition-colors duration-200"
                                    >
                                        {processing ? 'Criando...' : t('admin.users.create')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}