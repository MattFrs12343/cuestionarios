import { PriorityBadge, PriorityFilter } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { formatDateShort } from '@/Utils/dateFormatter';
import { useFieldVisibility } from '@/Hooks/useFieldVisibility';

function ExportButton({ questionnaire, className, exportingId, onExport }) {
    return (
        <button
            type="button"
            onClick={() => onExport(questionnaire)}
            disabled={exportingId === questionnaire.id}
            className={className}
            title="Exportar questionário como imagem JPG"
        >
            {exportingId === questionnaire.id ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
            )}
        </button>
    );
}

function SortableHeader({ field, children, sortField, sortDirection, onSort }) {
    const isActive = sortField === field;
    const isAsc = isActive && sortDirection === 'asc';
    const isDesc = isActive && sortDirection === 'desc';

    return (
        <th
            className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-zinc-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-500 transition-colors duration-200"
            onClick={() => onSort(field)}
        >
            <div className="flex items-center space-x-1">
                <span>{children}</span>
                <div className="flex flex-col">
                    <svg className={`w-3 h-3 ${isAsc ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`} fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
                    </svg>
                    <svg className={`w-3 h-3 -mt-1 ${isDesc ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`} fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </div>
            </div>
        </th>
    );
}

export default function PotencialIndex({
    auth,
    questionnaires = { data: [], links: [] },
    filters = {},
    can = {}
}) {
    const { hidden: hiddenFields } = useFieldVisibility();

    const [search, setSearch] = useState(() => (filters && typeof filters.search === 'string') ? filters.search : '');
    const [dateFrom, setDateFrom] = useState(() => (filters && typeof filters.date_from === 'string') ? filters.date_from : '');
    const [dateTo, setDateTo] = useState(() => (filters && typeof filters.date_to === 'string') ? filters.date_to : '');
    const [clinica, setClinica] = useState(() => (filters && typeof filters.clinica === 'string') ? filters.clinica : '');
    const [sortField, setSortField] = useState(() => (filters && typeof filters.sort === 'string') ? filters.sort : '');
    const [sortDirection, setSortDirection] = useState(() => (filters && typeof filters.direction === 'string') ? filters.direction : 'desc');

    const buildParams = () => {
        const params = filters?.priority ? { priority: 1 } : {};
        if (search.trim()) params.search = search.trim();
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
        if (clinica.trim()) params.clinica = clinica.trim();
        if (sortField) params.sort = sortField;
        if (sortDirection) params.direction = sortDirection;
        return params;
    };

    const handleSearch = () => {
        router.get(route('questionnaires.potencial.index'), buildParams(), {
            preserveState: true,
            replace: true
        });
    };

    const clearFilters = () => {
        setSearch('');
        setDateFrom('');
        setDateTo('');
        setClinica('');
        setSortField('');
        setSortDirection('desc');
        router.get(route('questionnaires.potencial.index'));
    };

    const handleSort = (field) => {
        let direction = 'asc';
        if (sortField === field && sortDirection === 'asc') {
            direction = 'desc';
        }
        setSortField(field);
        setSortDirection(direction);

        const params = buildParams();
        params.sort = field;
        params.direction = direction;

        router.get(route('questionnaires.potencial.index'), params, {
            preserveState: true,
            replace: true
        });
    };

    const deleteQuestionnaire = (questionnaire) => {
        if (confirm('Tem certeza que deseja excluir este questionário?')) {
            router.delete(route('questionnaires.potencial.destroy', questionnaire.id));
        }
    };

    const [exportingId, setExportingId] = useState(null);

    const handleExportToJPG = async (questionnaire) => {
        setExportingId(questionnaire.id);
        try {
            const { exportQuestionnaireToJPG } = await import('@/Utils/exportQuestionnaire');
            await exportQuestionnaireToJPG(questionnaire, 'potencial', 'questionario_potencial', questionnaire.nome, hiddenFields);
        } catch (error) {
            console.error('Error al exportar:', error);
            alert('Erro ao exportar o questionário. Por favor, tente novamente.');
        } finally {
            setExportingId(null);
        }
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            headerClassName="lg:hidden"
            header={
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={QT.potencial.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12h4l2-8 4 16 2-8h6" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                                Potencial Evocado
                            </h2>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">
                                Potenciais evocados auditivo e visual
                            </p>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Questionários de Potencial Evocado" />
            <PriorityFilter />

            <div className="py-4 sm:py-8">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">

                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl transition-colors duration-200">
                        <div className="p-4 sm:p-6">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                                <div>
                                    <h3 className="text-gray-900 dark:text-zinc-100 flex items-center font-semibold text-lg sm:text-xl">
                                        <span className="w-1 h-8 bg-gradient-to-b from-green-500 to-emerald-600 rounded-full mr-3"></span>
                                        Questionários de Potencial Evocado
                                    </h3>
                                </div>
                                {can.create && (
                                    <Link href={route('questionnaires.potencial.create')} className={QA.primary}>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        Novo Questionário
                                    </Link>
                                )}
                            </div>

                            {/* Filtros */}
                            <div className="mb-6 p-4 sm:p-5 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-zinc-600 dark:to-zinc-700 border border-gray-200 dark:border-zinc-500 rounded-xl shadow-sm transition-colors duration-200">
                                <div className="flex items-center mb-4">
                                    <svg className="w-5 h-5 text-gray-600 dark:text-zinc-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                    </svg>
                                    <h4 className="text-sm font-semibold text-gray-700 dark:text-zinc-300 uppercase tracking-wide">Filtros de Busca</h4>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                                    <input type="text" placeholder="Buscar por nome ou RG/CPF..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSearch()} className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-600 text-sm transition-colors" />
                                    <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-600 text-sm transition-colors" />
                                    <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-600 text-sm transition-colors" />
                                    <input type="text" placeholder="Buscar por clínica..." value={clinica} onChange={(e) => setClinica(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSearch()} className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-600 text-sm transition-colors" />
                                    <div className="flex gap-2">
                                        <button onClick={handleSearch} className={QA.primary}>Buscar</button>
                                        <button onClick={clearFilters} className={QA.neutral}>Limpar</button>
                                    </div>
                                </div>
                            </div>

                            {/* Vista de Cards (Mobile) */}
                            <div className="block md:hidden space-y-4">
                                {questionnaires.data && questionnaires.data.length > 0 ? (
                                    questionnaires.data.map((questionnaire) => (
                                        <div key={questionnaire.id} className="bg-white dark:bg-zinc-700 border border-gray-200 dark:border-zinc-600 rounded-lg shadow-sm dark:shadow-zinc-900/50 hover:shadow-md dark:hover:shadow-zinc-900/70 transition-all duration-200">
                                            <div className="p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex-1">
                                                        <h3 className="text-gray-900 dark:text-zinc-100 font-semibold text-lg sm:text-xl">{questionnaire.nome} <PriorityBadge priority={questionnaire.priority} incomplete={questionnaire.incomplete} /></h3>
                                                        <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">
                                                            {questionnaire.idade ? `${questionnaire.idade} anos` : 'Idade não informada'}
                                                        </p>
                                                    </div>
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                                                        {questionnaire.idade ?? '-'} anos
                                                    </span>
                                                </div>
                                                <div className="space-y-2 mb-4">
                                                    <div className="flex items-center text-sm">
                                                        <span className="font-medium text-gray-700 dark:text-zinc-300 w-24">RG/CPF:</span>
                                                        <span className="text-gray-900 dark:text-zinc-100">{questionnaire.rg || '-'}</span>
                                                    </div>
                                                    <div className="flex items-center text-sm">
                                                        <span className="font-medium text-gray-700 dark:text-zinc-300 w-24">Data Exame:</span>
                                                        <span className="text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_exame)}</span>
                                                    </div>
                                                    <div className="flex items-center text-sm">
                                                        <span className="font-medium text-gray-700 dark:text-zinc-300 w-24">Clínica:</span>
                                                        <span className="text-gray-900 dark:text-zinc-100">{questionnaire.clinica || '-'}</span>
                                                    </div>
                                                    {questionnaire.team?.name && (
                                                        <div className="flex items-center text-sm">
                                                            <span className="font-medium text-gray-700 dark:text-zinc-300 w-24">Equipe:</span>
                                                            <span className="text-gray-900 dark:text-zinc-100">{questionnaire.team.name}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex justify-center gap-3 pt-3 border-t border-gray-200 dark:border-zinc-600">
                                                    <Link href={route('questionnaires.potencial.show', questionnaire.id)} className={QA.iconView} title="Ver questionário">
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </Link>
                                                    <ExportButton
                                                        questionnaire={questionnaire}
                                                        exportingId={exportingId}
                                                        onExport={handleExportToJPG}
                                                        className={QA.iconExport}
                                                    />
                                                    {can.edit && (
                                                        <Link href={route('questionnaires.potencial.edit', questionnaire.id)} className={QA.iconPrimary} title="Editar questionário">
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </Link>
                                                    )}
                                                    {can.delete && (
                                                        <button onClick={() => deleteQuestionnaire(questionnaire)} className={QA.iconDelete} title="Excluir questionário">
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-4 sm:py-8 text-gray-500 dark:text-zinc-400">Não há questionários registrados</div>
                                )}
                            </div>

                            {/* Vista de Tabela (Tablet e Desktop) */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-zinc-600">
                                    <thead className="bg-gray-50 dark:bg-zinc-600">
                                        <tr>
                                            <SortableHeader field="nome" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>Paciente</SortableHeader>
                                            <SortableHeader field="rg" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>RG/CPF</SortableHeader>
                                            <SortableHeader field="data_exame" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>Data Exame</SortableHeader>
                                            <SortableHeader field="clinica" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>Clínica</SortableHeader>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-zinc-300 uppercase tracking-wider">Equipe</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-zinc-300 uppercase tracking-wider">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-zinc-700 divide-y divide-gray-200 dark:divide-zinc-600">
                                        {questionnaires.data && questionnaires.data.length > 0 ? (
                                            questionnaires.data.map((questionnaire, index) => (
                                                <tr key={questionnaire.id} className={`hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 dark:hover:from-green-900/10 dark:hover:to-emerald-900/10 transition-all duration-200 ${index % 2 === 0 ? 'bg-white dark:bg-zinc-700' : 'bg-gray-50/50 dark:bg-zinc-600/40'}`}>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center">
                                                            <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 rounded-lg flex items-center justify-center mr-3 flex-shrink-0">
                                                                <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                                </svg>
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-semibold text-gray-900 dark:text-zinc-100">{questionnaire.nome} <PriorityBadge priority={questionnaire.priority} incomplete={questionnaire.incomplete} /></div>
                                                                <div className="text-xs text-gray-500 dark:text-zinc-400">
                                                                    {questionnaire.idade ? `${questionnaire.idade} anos` : 'Idade não informada'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-zinc-600 text-gray-800 dark:text-zinc-200 border border-gray-200 dark:border-zinc-500">{questionnaire.rg || '-'}</span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="text-sm font-medium text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_exame)}</span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="text-sm text-gray-600 dark:text-zinc-300">{questionnaire.clinica || '-'}</span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-green-100 to-emerald-200 dark:from-green-900 dark:to-emerald-800 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-700 shadow-sm">
                                                            {questionnaire.team?.name}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm font-medium">
                                                        <div className="flex space-x-2">
                                                            <Link href={route('questionnaires.potencial.show', questionnaire.id)} className={QA.iconView} title="Ver questionário">
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                                </svg>
                                                            </Link>
                                                            <ExportButton
                                                                questionnaire={questionnaire}
                                                                exportingId={exportingId}
                                                                onExport={handleExportToJPG}
                                                                className={QA.iconExport}
                                                            />
                                                            {can.edit && (
                                                                <Link href={route('questionnaires.potencial.edit', questionnaire.id)} className={QA.iconPrimary} title="Editar questionário">
                                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </Link>
                                                            )}
                                                            {can.delete && (
                                                                <button onClick={() => deleteQuestionnaire(questionnaire)} className={QA.iconDelete} title="Excluir questionário">
                                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-16 text-center">
                                                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 rounded-full mb-3">
                                                        <svg className="w-8 h-8 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </div>
                                                    <h3 className="text-base font-semibold text-gray-700 dark:text-zinc-300 mb-1">Nenhum questionário encontrado</h3>
                                                    <p className="text-sm text-gray-500 dark:text-zinc-400">Não há questionários registrados com os filtros atuais.</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Paginação */}
                            {questionnaires.links && questionnaires.links.length > 3 && (
                                <div className="mt-6 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 border border-gray-200 dark:border-zinc-500">
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                                        <div className="flex items-center text-sm font-medium text-gray-700 dark:text-zinc-300 text-center sm:text-left">
                                            Mostrando <span className="font-bold text-green-600 dark:text-green-400 mx-1">{questionnaires.from || 0}</span> a <span className="font-bold text-green-600 dark:text-green-400 mx-1">{questionnaires.to || 0}</span> de <span className="font-bold text-green-600 dark:text-green-400 mx-1">{questionnaires.total || 0}</span> resultados
                                        </div>
                                        <div className="flex flex-wrap justify-center gap-1">
                                            {questionnaires.links.map((link, index) => {
                                                if (!link.url) {
                                                    return (
                                                        <span key={index} className="inline-flex items-center px-3 py-2 text-sm bg-gray-200 dark:bg-zinc-500 text-gray-400 dark:text-zinc-300 border border-gray-300 dark:border-zinc-400 rounded-lg cursor-not-allowed" dangerouslySetInnerHTML={{ __html: link.label }} />
                                                    );
                                                }
                                                const handlePaginationClick = (e) => {
                                                    e.preventDefault();
                                                    const url = new URL(link.url);
                                                    const page = url.searchParams.get('page');
                                                    const params = buildParams();
                                                    if (page) params.page = page;
                                                    router.get(route('questionnaires.potencial.index'), params, { preserveState: true, replace: true });
                                                };
                                                return (
                                                    <button
                                                        key={index}
                                                        onClick={handlePaginationClick}
                                                        className={`inline-flex items-center px-4 py-2 text-sm font-medium border rounded-lg transition-all duration-200 shadow-sm hover:shadow ${link.active ? 'bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-600 dark:to-emerald-700 text-white border-green-500 dark:border-green-600 shadow-md' : 'bg-white dark:bg-zinc-700 text-gray-700 dark:text-zinc-300 border-gray-300 dark:border-zinc-500 hover:bg-gray-50 dark:hover:bg-zinc-600 hover:border-green-300 dark:hover:border-green-600'}`}
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
