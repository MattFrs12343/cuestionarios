import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnexosUploader from '@/Components/AnexosUploader';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { formatDateShort } from '@/Utils/dateFormatter';
import ImageZoomModal from '@/Components/ImageZoomModal';

const CONTEXTO_LABELS = {
    neurologico: 'Neurológico',
    ortopedico: 'Ortopédico',
    geriatrico: 'Geriátrico',
    pediatrico: 'Pediátrico',
};

const BoolField = ({ label, value }) => (
    <div className="flex justify-between border-b border-gray-100 dark:border-zinc-600 py-1 text-sm">
        <span className="text-gray-700 dark:text-zinc-300">{label}</span>
        <span className={`font-semibold ${value ? 'text-violet-600 dark:text-violet-400' : 'text-gray-500 dark:text-zinc-400'}`}>{value ? 'Sim' : 'Não'}</span>
    </div>
);

export default function Show({ auth, questionnaire, assinaturaPacienteUrl, can }) {
    const [zoomSignature, setZoomSignature] = useState(false);

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:px-6">
                    <div className={QT.dinamometro.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5a6 6 0 1112 0V14m-12-2.5V9a1.5 1.5 0 013 0v1.5m0 0V9a1.5 1.5 0 013 0v1.5m0 0V9a1.5 1.5 0 013 0v3.5M7 14v3a4 4 0 004 4h1a4 4 0 004-4v-3" /></svg>
                    </div>
                    <div className="min-w-0">
                        <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">Visualizar Questionário</h2>
                        <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">Dinamômetro - Força de Preensão Manual</p>
                    </div>
                </div>
            }
        >
            <Head title="Visualizar Questionário - Dinamômetro" />
        <QuestionnairePriorityIndicator />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        <div className={QT.dinamometro.header + " px-6 py-6"}>
                            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-white">{questionnaire.nome_completo}</h3>
                                    <p className={QT.dinamometro.caption + " text-sm mt-1"}>Idade: {questionnaire.idade}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Link href={route('questionnaires.dinamometro.index')} className={QA.neutral}>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                                        Voltar
                                    </Link>
                                    {can.edit && (
                                        <Link href={route('questionnaires.dinamometro.edit', questionnaire.id)} className={QA.primary}>
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                            Editar
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 text-gray-900 dark:text-zinc-100 space-y-8">
                            <div className="bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <h4 className="text-xl text-gray-800 dark:text-zinc-200 mb-4 font-semibold">Identificação</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Data de Nascimento</dt><dd className="text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_nascimento)}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Sexo</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.sexo}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Peso / Altura</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.peso ?? '-'} kg / {questionnaire.altura ?? '-'} cm</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Dominância</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.dominancia || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Profissão</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.profissao || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Diagnóstico Principal</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.diagnostico_principal || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Clínica</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.clinica || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Data do Exame</dt><dd className="text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_exame)}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Equipe</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.team?.name}</dd></div>
                                    <div className="md:col-span-2"><dt className="text-gray-500 dark:text-zinc-400">Contextos Clínicos</dt><dd className="text-gray-900 dark:text-zinc-100">{(questionnaire.contextos_clinicos || []).map(c => CONTEXTO_LABELS[c] || c).join(', ') || '-'}</dd></div>
                                </dl>
                            </div>

                            <div className="bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <h4 className="text-xl text-gray-800 dark:text-zinc-200 mb-4 font-semibold">Histórico Clínico</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-4">
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Doenças Crônicas</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.doencas_cronicas || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Dor Atual (0-10)</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.dor_atual ?? '-'}</dd></div>
                                </dl>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <BoolField label="Fisioterapia recente" value={questionnaire.fisioterapia_recente} />
                                    <BoolField label="Lesão prévia/atual" value={questionnaire.lesao_previa_atual} />
                                    <BoolField label="Dor piora com força" value={questionnaire.dor_piora_com_forca} />
                                </div>
                            </div>

                            <div className="bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <h4 className="text-xl text-gray-800 dark:text-zinc-200 mb-4 font-semibold">Padronização e Resultados</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                                    <div>
                                        <p className="font-semibold text-gray-800 dark:text-zinc-200 mb-1">Mão Dominante (kgf)</p>
                                        <p className="text-gray-700 dark:text-zinc-300">1ª: {questionnaire.mao_dominante_t1 ?? '-'} · 2ª: {questionnaire.mao_dominante_t2 ?? '-'} · 3ª: {questionnaire.mao_dominante_t3 ?? '-'}</p>
                                        <p className="text-violet-600 dark:text-violet-400 font-bold">Média: {questionnaire.mao_dominante_media ?? '-'}</p>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-800 dark:text-zinc-200 mb-1">Mão Não Dominante (kgf)</p>
                                        <p className="text-gray-700 dark:text-zinc-300">1ª: {questionnaire.mao_nao_dominante_t1 ?? '-'} · 2ª: {questionnaire.mao_nao_dominante_t2 ?? '-'} · 3ª: {questionnaire.mao_nao_dominante_t3 ?? '-'}</p>
                                        <p className="text-violet-600 dark:text-violet-400 font-bold">Média: {questionnaire.mao_nao_dominante_media ?? '-'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <h4 className="text-xl text-gray-800 dark:text-zinc-200 mb-4 font-semibold">Interpretação e Conduta</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Classificação</dt><dd className="text-gray-900 dark:text-zinc-100 font-semibold">{questionnaire.classificacao || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Assimetria %</dt><dd className="text-gray-900 dark:text-zinc-100 font-semibold">{questionnaire.assimetria_percentual ?? '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">Profissional</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.nome_avaliador || '-'}</dd></div>
                                    <div><dt className="text-gray-500 dark:text-zinc-400">CREFITO/CRM</dt><dd className="text-gray-900 dark:text-zinc-100">{questionnaire.crefito_crm || '-'}</dd></div>
                                </dl>
                                {questionnaire.conclusao && (<div className="mt-4"><dt className="text-sm text-gray-500 dark:text-zinc-400">Conclusão</dt><dd className="text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.conclusao}</dd></div>)}
                                {questionnaire.conduta && (<div className="mt-4"><dt className="text-sm text-gray-500 dark:text-zinc-400">Conduta</dt><dd className="text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.conduta}</dd></div>)}
                                {questionnaire.comentario && (<div className="mt-4"><dt className="text-sm text-gray-500 dark:text-zinc-400">Comentário</dt><dd className="text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.comentario}</dd></div>)}
                            </div>

                            <div className="bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <h4 className="text-xl text-gray-800 dark:text-zinc-200 mb-4 font-semibold">Assinatura do Paciente</h4>
                                {assinaturaPacienteUrl ? (
                                    <div className="border-2 border-gray-300 dark:border-zinc-500 rounded-lg overflow-hidden bg-white cursor-pointer max-w-md" onClick={() => setZoomSignature(true)}>
                                        <img src={assinaturaPacienteUrl} alt="Assinatura" className="w-full h-auto p-4" />
                                    </div>
                                ) : (<div className="border-2 border-dashed border-gray-300 dark:border-zinc-500 rounded-lg p-4 sm:p-6 text-center text-sm text-gray-500 dark:text-zinc-400 max-w-md">Sem assinatura</div>)}
                            </div>

                            <div className="bg-gray-50 dark:bg-zinc-600/50 rounded-lg p-4 border border-gray-200 dark:border-zinc-500 text-sm">
                                <span className="font-medium text-gray-700 dark:text-zinc-300">Criado por:</span>
                                <span className="ml-2 text-gray-600 dark:text-zinc-400">{questionnaire.creator?.name || 'N/A'}</span>
                                {questionnaire.updated_by && (
                                    <>
                                        <br />
                                        <span className="font-medium text-gray-700 dark:text-zinc-300">Última modificação:</span>
                                        <span className="ml-2 text-gray-600 dark:text-zinc-400">{questionnaire.last_modified_by}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 bg-white dark:bg-zinc-700 shadow-sm sm:rounded-lg p-4 sm:p-6">
                        <AnexosUploader type="dinamometro" id={questionnaire.id} existing={questionnaire.attachments || []} readOnly={true} />
                    </div>
                </div>
            </div>

            <ImageZoomModal isOpen={zoomSignature} onClose={() => setZoomSignature(false)} imageSrc={assinaturaPacienteUrl} imageAlt="Assinatura" />
        </AuthenticatedLayout>
    );
}
