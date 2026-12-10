import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnexosUploader from '@/Components/AnexosUploader';
import { useTranslation } from '@/Hooks/useTranslation';
import { useFieldVisibility } from '@/Hooks/useFieldVisibility';
import { QuestionnairePrimaryButton as PrimaryButton } from '@/Components/Questionnaires/presentation';
import { QuestionnaireSecondaryButton as SecondaryButton } from '@/Components/Questionnaires/presentation';
import ImageZoomModal from '@/Components/ImageZoomModal';
import { formatDateShort } from '@/Utils/dateFormatter';

export default function Show({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl, can }) {
    const { t } = useTranslation();
    const { sees } = useFieldVisibility();
    const [showSignatureModal, setShowSignatureModal] = useState(false);
    const [showMedicalRequestModal, setShowMedicalRequestModal] = useState(false);

    const formatBoolean = (value) => {
        return value ? t('Sim') : t('Não');
    };

    const InfoSection = ({ title, children }) => (
        <div className="bg-gray-50 dark:bg-zinc-600 p-4 rounded-lg mb-6">
            <h3 className="text-gray-900 dark:text-zinc-100 mb-4 font-semibold text-lg sm:text-xl">
                {title}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {children}
            </div>
        </div>
    );

    const InfoItem = ({ label, value, fullWidth = false }) => (
        <div className={fullWidth ? "md:col-span-2" : ""}>
            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">
                {label}
            </dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">
                {value || '-'}
            </dd>
        </div>
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                        {t('Questionário de Potencial Evocado')} - {questionnaire.nome}
                    </h2>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {can.edit && (
                            <Link href={route('questionnaires.potencial.edit', questionnaire.id)}>
                                <PrimaryButton>
                                    {t('Editar')}
                                </PrimaryButton>
                            </Link>
                        )}
                        <Link href={route('questionnaires.potencial.index')}>
                            <SecondaryButton>
                                {t('Voltar')}
                            </SecondaryButton>
                        </Link>
                    </div>
                </div>
            }
        >
            <Head title={`Questionário - ${questionnaire.nome}`} />
        <QuestionnairePriorityIndicator />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-4 sm:p-6 space-y-6">
                            {/* Dados Básicos */}
                            <InfoSection title={t('Dados Básicos')}>
                                <InfoItem label={t('Nome')} value={questionnaire.nome} />
                                <InfoItem label={t('RG ou CPF')} value={questionnaire.rg} />
                                <InfoItem label={t('Data de Nascimento')} value={formatDateShort(questionnaire.data_nascimento)} />
                                <InfoItem label={t('Idade')} value={questionnaire.idade} />
                                {sees('peso') && <InfoItem label={t('Peso')} value={questionnaire.peso} />}
                                {sees('altura') && <InfoItem label={t('Altura')} value={questionnaire.altura} />}
                                <InfoItem label={t('Data do Exame')} value={formatDateShort(questionnaire.data_exame)} />
                                <InfoItem label={t('Sexo')} value={questionnaire.sexo} />
                                <InfoItem label={t('Solicitante')} value={questionnaire.solicitante} />
                                <InfoItem label={t('Clínica')} value={questionnaire.clinica} />
                                {sees('hiperativo') && <InfoItem label={t('Hiperativo?')} value={formatBoolean(questionnaire.hiperativo)} />}
                                <InfoItem label={t('Equipe')} value={questionnaire.team?.name} />
                            </InfoSection>

                            {/* Potencial Evocado Auditivo */}
                            <InfoSection title={t('Questionário de Potencial Evocado Auditivo')}>
                                <InfoItem label={t('Tem zumbido no ouvido?')} value={formatBoolean(questionnaire.tem_zumbido_ouvido)} />
                                <InfoItem 
                                    label={t('Passou com fonoaudiólogo?')} 
                                    value={questionnaire.passou_fonoaudiologo ? 
                                        `${t('Sim')} ${questionnaire.fonoaudiologo_motivo ? `(${questionnaire.fonoaudiologo_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Passou com otorrino?')} 
                                    value={questionnaire.passou_otorrino ? 
                                        `${t('Sim')} ${questionnaire.otorrino_motivo ? `(${questionnaire.otorrino_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Passa com neurologista?')} 
                                    value={questionnaire.passa_neurologista ? 
                                        `${t('Sim')} ${questionnaire.neurologista_motivo ? `(${questionnaire.neurologista_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Passa com neuropediatra?')} 
                                    value={questionnaire.passa_neuropediatra ? 
                                        `${t('Sim')} ${questionnaire.neuropediatra_motivo ? `(${questionnaire.neuropediatra_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Passa com psiquiatra?')} 
                                    value={questionnaire.passa_psiquiatra ? 
                                        `${t('Sim')} ${questionnaire.psiquiatra_motivo ? `(${questionnaire.psiquiatra_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Tem retardo mental?')} 
                                    value={questionnaire.tem_retardo_mental ? 
                                        `${t('Sim')} ${questionnaire.retardo_mental_grau ? `(${questionnaire.retardo_mental_grau})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem label={t('Tem paralisia cerebral?')} value={formatBoolean(questionnaire.tem_paralisia_cerebral)} />
                                <InfoItem label={t('Síndrome de Down?')} value={formatBoolean(questionnaire.sindrome_down)} />
                                <InfoItem label={t('Autismo?')} value={formatBoolean(questionnaire.autismo)} />
                                <InfoItem label={t('Cefaléa ou Enxaqueca?')} value={formatBoolean(questionnaire.cefaleia_enxaqueca)} />
                                <InfoItem label={t('Crise Convulsiva?')} value={formatBoolean(questionnaire.crise_convulsiva)} />
                                <InfoItem label={t('Desmaios?')} value={formatBoolean(questionnaire.desmaios)} />
                                <InfoItem label={t('Dificuldade na fala?')} value={formatBoolean(questionnaire.dificuldade_fala)} />
                                <InfoItem label={t('Déficit de atenção?')} value={formatBoolean(questionnaire.deficit_atencao)} />
                                <InfoItem label={t('Dificuldade de aprendizado?')} value={formatBoolean(questionnaire.dificuldade_aprendizado)} />
                                <InfoItem 
                                    label={t('Familiar com perda auditiva?')} 
                                    value={questionnaire.familiar_perda_auditiva ? 
                                        `${t('Sim')} ${questionnaire.familiar_perda_auditiva_quem ? `(${questionnaire.familiar_perda_auditiva_quem})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem label={t('Teste da orelhinha alterado?')} value={formatBoolean(questionnaire.teste_orelhinha_alterado)} />
                                <InfoItem label={t('Meses de gestação')} value={questionnaire.gestacao_meses} />
                                <InfoItem 
                                    label={t('Teve perda da audição?')} 
                                    value={questionnaire.teve_perda_audicao ? 
                                        `${t('Sim')} ${questionnaire.perda_audicao_ouvido ? `(${questionnaire.perda_audicao_ouvido})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem label={t('Teve infecção de ouvido?')} value={formatBoolean(questionnaire.teve_infeccao_ouvido)} />
                                <InfoItem label={t('Teve trauma de ouvido?')} value={formatBoolean(questionnaire.teve_trauma_ouvido)} />
                                <InfoItem label={t('Tem labirintite ou tontura?')} value={formatBoolean(questionnaire.tem_labirintite_tontura_auditivo)} />
                                <InfoItem label={t('Tem hipertensão arterial?')} value={formatBoolean(questionnaire.tem_hipertensao_auditivo)} />
                                <InfoItem label={t('Tem diabetes?')} value={formatBoolean(questionnaire.tem_diabetes_auditivo)} />
                            </InfoSection>

                            {/* Potencial Evocado Visual */}
                            <InfoSection title={t('Questionário de Potencial Evocado Visual')}>
                                <InfoItem 
                                    label={t('Já teve AVC?')} 
                                    value={questionnaire.teve_avc ? 
                                        `${t('Sim')} ${questionnaire.avc_quando ? `(${questionnaire.avc_quando})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem label={t('Dificuldade para olhar fixo?')} value={formatBoolean(questionnaire.dificuldade_olhar_fixo)} />
                                <InfoItem label={t('Tem diplopia (visão dupla)?')} value={formatBoolean(questionnaire.tem_diplopia)} />
                                <InfoItem 
                                    label={t('Passou com oftalmologista?')} 
                                    value={questionnaire.passou_oftalmologista ? 
                                        `${t('Sim')} ${questionnaire.oftalmologista_motivo ? `(${questionnaire.oftalmologista_motivo})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Tem patologia no olho?')} 
                                    value={questionnaire.tem_patologia_olho ? 
                                        `${t('Sim')} ${questionnaire.patologia_olho_detalhes ? `(${questionnaire.patologia_olho_detalhes})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem 
                                    label={t('Usa óculos?')} 
                                    value={questionnaire.usa_oculos ? 
                                        `${t('Sim')} ${questionnaire.grau_oculos ? `(${questionnaire.grau_oculos})` : ''}` : 
                                        t('Não')
                                    } 
                                />
                                <InfoItem label={t('Cefaléia?')} value={formatBoolean(questionnaire.cefaleia_visual)} />
                                <InfoItem label={t('Tem enxaqueca?')} value={formatBoolean(questionnaire.tem_enxaqueca_visual)} />
                                <InfoItem label={t('Se incomoda com claridade?')} value={formatBoolean(questionnaire.incomoda_claridade)} />
                                <InfoItem label={t('Vê pontinhos coloridos?')} value={formatBoolean(questionnaire.ve_pontinhos_coloridos)} />
                                <InfoItem label={t('Tem alucinações visuais?')} value={formatBoolean(questionnaire.tem_alucinacoes_visuais)} />
                                <InfoItem label={t('Tem labirintite ou tontura?')} value={formatBoolean(questionnaire.tem_labirintite_tontura_visual)} />
                                <InfoItem label={t('Tem hipertensão arterial?')} value={formatBoolean(questionnaire.tem_hipertensao_visual)} />
                                <InfoItem label={t('Tem diabetes?')} value={formatBoolean(questionnaire.tem_diabetes_visual)} />
                            </InfoSection>

                            {/* Observações */}
                            {questionnaire.observacoes && (
                                <InfoSection title={t('Observações')}>
                                    <InfoItem 
                                        label={t('Observações')} 
                                        value={questionnaire.observacoes} 
                                        fullWidth={true}
                                    />
                                </InfoSection>
                            )}

                            {/* Assinatura e Documentos */}
                            <InfoSection title={t('Assinatura e Documentos')}>
                                <div className="md:col-span-2 space-y-4">
                                    {assinaturaPacienteUrl && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">
                                                {t('Assinatura do Paciente')}
                                            </dt>
                                            <dd>
                                                <button
                                                    onClick={() => setShowSignatureModal(true)}
                                                    className="inline-block border border-gray-300 dark:border-zinc-500 rounded-lg p-2 hover:bg-gray-50 dark:hover:bg-zinc-600 transition-colors"
                                                >
                                                    <img
                                                        src={assinaturaPacienteUrl}
                                                        alt={t('Assinatura do Paciente')}
                                                        className="h-20 w-auto"
                                                    />
                                                </button>
                                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                                    {t('Clique para ampliar')}
                                                </p>
                                            </dd>
                                        </div>
                                    )}

                                    {questionnaire.pedido_medico && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">
                                                {t('Pedido Médico')}
                                            </dt>
                                            <dd>
                                                <button
                                                    onClick={() => setShowMedicalRequestModal(true)}
                                                    className="inline-block border border-gray-300 dark:border-zinc-500 rounded-lg p-2 hover:bg-gray-50 dark:hover:bg-zinc-600 transition-colors"
                                                >
                                                    <img
                                                        src={pedidoMedicoUrl}
                                                        alt={t('Pedido Médico')}
                                                        className="h-20 w-auto"
                                                    />
                                                </button>
                                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                                    {t('Clique para ampliar')}
                                                </p>
                                            </dd>
                                        </div>
                                    )}
                                </div>
                            </InfoSection>

                            {/* Informações de Auditoria */}
                            <InfoSection title={t('Informações do Sistema')}>
                                <InfoItem label={t('Criado por')} value={questionnaire.creator?.name} />
                                <InfoItem label={t('Data de criação')} value={new Date(questionnaire.created_at).toLocaleString('pt-BR')} />
                                <InfoItem label={t('Última modificação')} value={questionnaire.last_modified_by} />
                                <InfoItem label={t('Equipe')} value={questionnaire.team?.name} />
                            </InfoSection>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal para ampliar assinatura */}
            <ImageZoomModal
                isOpen={showSignatureModal}
                onClose={() => setShowSignatureModal(false)}
                imageSrc={assinaturaPacienteUrl}
                imageAlt={t('Assinatura do Paciente')}
            />

            {/* Modal para ampliar pedido médico */}
            <ImageZoomModal
                isOpen={showMedicalRequestModal}
                onClose={() => setShowMedicalRequestModal(false)}
                imageSrc={questionnaire.pedido_medico ? pedidoMedicoUrl : ''}
                imageAlt={t('Pedido Médico')}
            />
        <div className="mt-6 bg-white dark:bg-zinc-700 shadow-sm sm:rounded-lg p-4 sm:p-6">
                        <AnexosUploader type="potencial" id={questionnaire.id} existing={questionnaire.attachments || []} readOnly={true} />
                    </div>
                </AuthenticatedLayout>
    );
}