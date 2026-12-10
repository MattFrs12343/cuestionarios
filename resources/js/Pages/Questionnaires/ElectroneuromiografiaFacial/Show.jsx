import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnexosUploader from '@/Components/AnexosUploader';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { formatDateShort } from '@/Utils/dateFormatter';
import ImageZoomModal from '@/Components/ImageZoomModal';
import { useFieldVisibility } from '@/Hooks/useFieldVisibility';

export default function Show({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl, can }) {
    const { sees } = useFieldVisibility();
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    const [isPedidoMedicoModalOpen, setIsPedidoMedicoModalOpen] = useState(false);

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
                        <div className={QT.electroneuromiografia_facial.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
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
                                Electroneuromiografia Facial
                            </p>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Visualizar Questionário - Electroneuromiografia Facial" />
        <QuestionnairePriorityIndicator />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        {/* Header do Questionário */}
                        <div className={QT.electroneuromiografia_facial.header + " px-6 py-6"}>
                            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                <div className="flex items-center">
                                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mr-4">
                                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-bold text-white">{questionnaire.nome}</h3>
                                        <p className={QT.electroneuromiografia_facial.caption + " text-sm mt-1"}>RG: {questionnaire.rg}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Link
                                        href={route('questionnaires.electroneuromiografia-facial.index')}
                                        className={QA.neutral}
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                        </svg>
                                        Voltar
                                    </Link>
                                    {can.edit && (
                                        <Link
                                            href={route('questionnaires.electroneuromiografia-facial.edit', questionnaire.id)}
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
                                    <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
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
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.nome}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Data de Nascimento</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">
                                            {formatDateShort(questionnaire.data_nascimento)} ({questionnaire.idade_calculada})
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Sexo</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.sexo}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">RG</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.rg}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Peso</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.peso ? `${questionnaire.peso} kg` : 'Não informado'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Altura</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.altura ? `${questionnaire.altura} m` : 'Não informado'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Solicitante</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.solicitante}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Equipe</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.team?.name}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Questionário Facial */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Questionário de Electroneuromiografia Facial</h4>
                                </div>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="Tem dor na testa?" value={questionnaire.tem_dor_testa} />
                                    <BooleanDisplay label="Está com dor nos olhos?" value={questionnaire.tem_dor_olhos} conditionalValue={questionnaire.dor_olhos_lado} />
                                    <BooleanDisplay label="Está com dor na mandíbula?" value={questionnaire.tem_dor_mandibula} />
                                    <BooleanDisplay label="Quando toma água gelada, tem dor nos dentes?" value={questionnaire.tem_dor_dentes_agua_gelada} />
                                    <BooleanDisplay label="Tem espasmos na face?" value={questionnaire.tem_espasmos_face} conditionalValue={questionnaire.espasmos_face_parte} />
                                    <BooleanDisplay label="Alguma vez aplicou Botox?" value={questionnaire.aplicou_botox} conditionalValue={questionnaire.botox_parte_face} />
                                    <BooleanDisplay label="Tem implante dentário?" value={questionnaire.tem_implante_dentario} />
                                    <BooleanDisplay label="Depois que colocou o implante, apresentou dores?" value={questionnaire.tem_dores_apos_implante} />
                                    <BooleanDisplay label="Já teve paralisia facial?" value={questionnaire.teve_paralisia_facial} conditionalValue={questionnaire.paralisia_facial_vezes ? `${questionnaire.paralisia_facial_vezes} vezes` : null} />
                                    <BooleanDisplay label="Tem alguma parte da face que está paralisada?" value={questionnaire.tem_parte_face_paralisada} conditionalValue={questionnaire.parte_face_paralisada_qual} />
                                    <BooleanDisplay label="Tem enxaqueca?" value={questionnaire.tem_enxaqueca} />
                                    <BooleanDisplay label="Consegue sorrir normalmente?" value={questionnaire.consegue_sorrir_normalmente} />
                                    <BooleanDisplay label="Pode comer normalmente?" value={questionnaire.pode_comer_normalmente} />
                                    <BooleanDisplay label="Pode assoviar?" value={questionnaire.pode_assoviar} />
                                    <BooleanDisplay label="Consegue encher uma bexiga?" value={questionnaire.consegue_encher_bexiga} />
                                    <BooleanDisplay label="Tem infecção de ouvido repetidamente?" value={questionnaire.tem_infeccao_ouvido_repetidamente} />
                                    <BooleanDisplay label="Diabético(a)" value={questionnaire.diabetico} />
                                    <BooleanDisplay label="Toma algum tipo de medicamento?" value={questionnaire.toma_medicamento} conditionalValue={questionnaire.medicamentos} />
                                    {sees('teve_avc') && <BooleanDisplay label="Já teve AVC?" value={questionnaire.teve_avc} conditionalValue={questionnaire.avc_quando} />}
                                </dl>
                            </div>
                            {/* Observações */}
                            {questionnaire.observacoes && (
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Observações</h4>
                                    </div>
                                    <p className="text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.observacoes}</p>
                                </div>
                            )}
                            {/* Arquivos */}
                            <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                <div className="flex items-center mb-4">
                                    <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                    <h4 className="text-xl text-gray-800 dark:text-zinc-200 font-semibold">Arquivos</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Pedido Médico */}
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Pedido Médico</dt>
                                        {questionnaire.pedido_medico ? (
                                            <div 
                                                className="border-2 border-gray-300 dark:border-zinc-500 rounded-lg overflow-hidden cursor-pointer hover:border-orange-500 dark:hover:border-orange-400 transition-colors duration-200"
                                                onClick={() => setIsPedidoMedicoModalOpen(true)}
                                            >
                                                <img
                                                    src={pedidoMedicoUrl}
                                                    alt="Pedido Médico"
                                                    className="w-full h-auto"
                                                />
                                                <div className="bg-gray-50 dark:bg-zinc-600 px-3 py-2 text-center">
                                                    <span className="text-xs text-gray-600 dark:text-zinc-400">Clique para ampliar</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="border-2 border-dashed border-gray-300 dark:border-zinc-500 rounded-lg p-4 sm:p-8 text-center">
                                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">Nenhum arquivo anexado</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Assinatura */}
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Assinatura do Paciente</dt>
                                        {assinaturaPacienteUrl ? (
                                            <div
                                                className="border-2 border-gray-300 dark:border-zinc-500 rounded-lg overflow-hidden bg-white cursor-pointer hover:border-orange-500 dark:hover:border-orange-400 transition-colors duration-200"
                                                onClick={() => setIsImageModalOpen(true)}
                                            >
                                                <img
                                                    src={assinaturaPacienteUrl}
                                                    alt="Assinatura do Paciente"
                                                    className="w-full h-auto p-4"
                                                />
                                                <div className="bg-gray-50 dark:bg-zinc-600 px-3 py-2 text-center">
                                                    <span className="text-xs text-gray-600 dark:text-zinc-400">Clique para ampliar</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="border-2 border-dashed border-gray-300 dark:border-zinc-500 rounded-lg p-4 sm:p-8 text-center bg-white">
                                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                </svg>
                                                <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">Sem assinatura</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Informações de Auditoria */}
                            <div className="bg-gray-50 dark:bg-zinc-600/50 rounded-lg p-4 border border-gray-200 dark:border-zinc-500">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <span className="font-medium text-gray-700 dark:text-zinc-300">Criado por:</span>
                                        <span className="ml-2 text-gray-600 dark:text-zinc-400">{questionnaire.creator?.name || 'N/A'}</span>
                                        <br />
                                        <span className="font-medium text-gray-700 dark:text-zinc-300">Data de criação:</span>
                                        <span className="ml-2 text-gray-600 dark:text-zinc-400">{new Date(questionnaire.created_at).toLocaleString('pt-BR')}</span>
                                    </div>
                                    {questionnaire.updated_by && (
                                        <div>
                                            <span className="font-medium text-gray-700 dark:text-zinc-300">Última modificação:</span>
                                            <span className="ml-2 text-gray-600 dark:text-zinc-400">{questionnaire.last_modified_by}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal para Assinatura */}
            <ImageZoomModal
                isOpen={isImageModalOpen}
                onClose={() => setIsImageModalOpen(false)}
                imageSrc={assinaturaPacienteUrl}
                imageAlt="Assinatura do Paciente"
            />

            {/* Modal para Pedido Médico */}
            <ImageZoomModal
                isOpen={isPedidoMedicoModalOpen}
                onClose={() => setIsPedidoMedicoModalOpen(false)}
                imageSrc={pedidoMedicoUrl}
                imageAlt="Pedido Médico"
            />
        <div className="mt-6 bg-white dark:bg-zinc-700 shadow-sm sm:rounded-lg p-4 sm:p-6">
                        <AnexosUploader type="electroneuromiografia-facial" id={questionnaire.id} existing={questionnaire.attachments || []} readOnly={true} />
                    </div>
                </AuthenticatedLayout>
    );
}
