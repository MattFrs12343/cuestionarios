import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnexosUploader from '@/Components/AnexosUploader';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { formatDateShort } from '@/Utils/dateFormatter';
import ImageZoomModal from '@/Components/ImageZoomModal';

export default function Show({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl, can }) {
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);

    const BooleanDisplay = ({ label, value, conditionalValue = null }) => (
        <div className="mb-4">
            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">{label}</dt>
            <dd className="mt-1 flex items-center">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    value 
                        ? 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300' 
                        : 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300'
                }`}>
                    {value ? 'SIM' : 'NÃO'}
                </span>
                {value && conditionalValue && (
                    <span className="ml-2 text-sm text-gray-600 dark:text-zinc-400">({conditionalValue})</span>
                )}
            </dd>
        </div>
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={QT.electroencefalograma.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                                Visualizar Questionário
                            </h2>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">
                                Eletroencefalograma
                            </p>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Visualizar Questionário - EEG" />
        <QuestionnairePriorityIndicator />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        {/* Header do Questionário */}
                        <div className={QT.electroencefalograma.header + " px-6 py-6"}>
                            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                <div className="flex items-center">
                                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mr-4">
                                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-bold text-white">{questionnaire.nome_completo}</h3>
                                        <p className={QT.electroencefalograma.caption + " text-sm mt-1"}>RG/CPF: {questionnaire.rg_ou_cpf}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Link
                                        href={route('questionnaires.electroencefalograma.index')}
                                        className={QA.neutral}
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                        </svg>
                                        Voltar
                                    </Link>
                                    {can.edit && (
                                        <Link
                                            href={route('questionnaires.electroencefalograma.edit', questionnaire.id)}
                                            className={QA.primary}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Editar
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 text-gray-900 dark:text-zinc-100">
                            {/* Dados básicos */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Dados Básicos</h4>
                                </div>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Clínica</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.clinica}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Data do Exame</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_exame)}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Nome Completo</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.nome_completo}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Data de Nascimento</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">
                                            {formatDateShort(questionnaire.data_nascimento)} ({questionnaire.idade})
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Sexo</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.sexo}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">RG ou CPF</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.rg_ou_cpf}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Equipe</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.team.name}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Tipo de Exame</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.tipo_exame || 'Não informado'}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Profissionais */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Profissionais</h4>
                                </div>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Nome do Profissional que fez o Pedido</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.nome_profissional_pedido}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Nome do Técnico ou Médico que fez o Exame</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.nome_tecnico_medico_exame}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Histórico médico */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Histórico Médico</h4>
                                </div>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="Teve COVID" value={questionnaire.teve_covid} />
                                    
                                    <BooleanDisplay label="Teve Desmaio" value={questionnaire.teve_desmaio} />
                                    
                                    <BooleanDisplay 
                                        label="Já teve AVC" 
                                        value={questionnaire.ja_teve_avc} 
                                        conditionalValue={questionnaire.quando_teve_avc}
                                    />
                                    <BooleanDisplay 
                                        label="Já teve convulsão" 
                                        value={questionnaire.ja_teve_convulsao}
                                        conditionalValue={questionnaire.quando_teve_convulsao}
                                    />
                                    <BooleanDisplay label="Já bateu a cabeça" value={questionnaire.ja_bateu_cabeca} />
                                    <BooleanDisplay label="Tem dor de cabeça" value={questionnaire.tem_dor_cabeca} />
                                    <BooleanDisplay label="Tem depressão" value={questionnaire.tem_depressao} />
                                    <BooleanDisplay label="Tem ansiedade" value={questionnaire.tem_ansiedade} />
                                    <BooleanDisplay label="Tem insônia" value={questionnaire.tem_insonia} />
                                    <BooleanDisplay label="Tem esquecimento" value={questionnaire.tem_esquecimento} />
                                    <BooleanDisplay label="Tem Alzheimer" value={questionnaire.tem_alzheimer} />
                                    <BooleanDisplay label="Tem Parkinson" value={questionnaire.tem_parkinson} />
                                    <BooleanDisplay 
                                        label="Hipertensão" 
                                        value={questionnaire.hipertensao}
                                        conditionalValue={questionnaire.hipertensao_faz_uso}
                                    />
                                    <BooleanDisplay 
                                        label="Diabetes" 
                                        value={questionnaire.diabetes}
                                        conditionalValue={questionnaire.diabetes_faz_uso}
                                    />
                                    <BooleanDisplay label="Tem dificuldade de aprendizado" value={questionnaire.tem_dificuldade_aprendizado} />
                                    <BooleanDisplay label="Hiperativo" value={questionnaire.hiperativo} />
                                    <BooleanDisplay label="Agressivo" value={questionnaire.agressivo} />
                                    <BooleanDisplay label="Autismo" value={questionnaire.autismo} />
                                    <BooleanDisplay label="Tem dificuldade para dormir" value={questionnaire.tem_dificuldade_dormir} />
                                </dl>
                            </div>

                            {/* Momento do exame */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Momento do Exame</h4>
                                </div>
                                <dl className="space-y-4">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Como o paciente ficou durante o exame?</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.momento_exame}</dd>
                                    </div>
                                    {questionnaire.comentario && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Comentários</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.comentario}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {/* Arquivos */}
                            {(questionnaire.pedido_medico || assinaturaPacienteUrl) && (
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Arquivos</h4>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {questionnaire.pedido_medico && (
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Pedido Médico</dt>
                                                <dd className="relative group">
                                                    <img 
                                                        src={pedidoMedicoUrl}
                                                        alt="Pedido Médico"
                                                        className="max-w-full h-auto border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50 cursor-pointer hover:opacity-90 transition-opacity"
                                                        onClick={() => setIsImageModalOpen(true)}
                                                    />
                                                    <button
                                                        onClick={() => setIsImageModalOpen(true)}
                                                        className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                                        title="Ampliar imagem"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                                                        </svg>
                                                    </button>
                                                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2 text-center">
                                                        Clique na imagem para ampliar
                                                    </p>
                                                </dd>
                                            </div>
                                        )}
                                        {assinaturaPacienteUrl && (
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Assinatura do Paciente</dt>
                                                <dd>
                                                    <img
                                                        src={assinaturaPacienteUrl}
                                                        alt="Assinatura do Paciente"
                                                        className="max-w-full h-auto border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50"
                                                    />
                                                </dd>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Modal de zoom para pedido médico */}
                            {questionnaire.pedido_medico && (
                                <ImageZoomModal
                                    isOpen={isImageModalOpen}
                                    onClose={() => setIsImageModalOpen(false)}
                                    imageSrc={pedidoMedicoUrl}
                                    imageAlt="Pedido Médico"
                                />
                            )}

                            {/* Informação de última modificação */}
                            <div className="mt-8 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800 transition-colors duration-200">
                                <div className="flex items-center">
                                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p className="text-sm text-blue-800 dark:text-blue-300 font-medium">{questionnaire.last_modified_by}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        <div className="mt-6 bg-white dark:bg-zinc-700 shadow-sm sm:rounded-lg p-4 sm:p-6">
                        <AnexosUploader type="electroencefalograma" id={questionnaire.id} existing={questionnaire.attachments || []} readOnly={true} />
                    </div>
                </AuthenticatedLayout>
    );
}
