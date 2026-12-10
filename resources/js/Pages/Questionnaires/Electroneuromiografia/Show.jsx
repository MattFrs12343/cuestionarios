import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnexosUploader from '@/Components/AnexosUploader';
import ImageZoomModal from '@/Components/ImageZoomModal';
import { Head, Link } from '@inertiajs/react';
import { formatDateShort } from '@/Utils/dateFormatter';
import { useState } from 'react';

export default function Show({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl, can }) {
    const [zoomImage, setZoomImage] = useState(null);
    const BooleanDisplay = ({ label, value, conditionalValue = null }) => (
        <div className="mb-4">
            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">{label}</dt>
            <dd className="mt-1 flex items-center">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${value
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
                        <div className={QT.electroneuromiografia.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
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
                                Electroneuromiografia
                            </p>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Visualizar Questionário - ENMG" />
        <QuestionnairePriorityIndicator />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        {/* Header do Questionário */}
                        <div className={QT.electroneuromiografia.header + " px-6 py-4"}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mr-4">
                                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-bold text-white">{questionnaire.nome}</h1>
                                        <p className={QT.electroneuromiografia.caption + " text-sm mt-1"}>Electroneuromiografia - {formatDateShort(questionnaire.data_exame)}</p>
                                    </div>
                                </div>
                                <div className="flex space-x-2">
                                    <Link
                                        href={route('questionnaires.electroneuromiografia.index')}
                                        className={QA.neutral}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                        </svg>
                                        Voltar
                                    </Link>
                                    {can.edit && (
                                        <Link
                                            href={route('questionnaires.electroneuromiografia.edit', questionnaire.id)}
                                            className={QA.primary}
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                            <div className="mb-8 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/10 dark:to-purple-900/10 rounded-xl p-4 sm:p-6 border-l-4 border-indigo-500 dark:border-indigo-400">
                                <h4 className="text-xl mb-6 text-gray-900 dark:text-zinc-100 flex items-center font-semibold">
                                    <span className="w-8 h-8 bg-indigo-500 dark:bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
                                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </span>
                                    Dados Básicos
                                </h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Nome</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.nome}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Data de Nascimento</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">
                                            {formatDateShort(questionnaire.data_nascimento)}
                                            {questionnaire.idade && <span className="ml-2 text-gray-600 dark:text-zinc-400">({questionnaire.idade})</span>}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Peso</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.peso || 'Não informado'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Altura</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.altura || 'Não informado'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Data do Exame</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{formatDateShort(questionnaire.data_exame)}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">RG</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.rg}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Sexo</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.sexo}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Solicitante</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.solicitante}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Clínica</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.clinica}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Equipe</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.team.name}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Tipos de Exame</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">
                                            {questionnaire.tipos_exame && questionnaire.tipos_exame.length > 0
                                                ? questionnaire.tipos_exame.join(', ')
                                                : 'Não informado'}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Informação Adicional */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Informação Adicional</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="É primeira vez que vai fazer esse exame?" value={questionnaire.primeira_vez_exame} />
                                    <BooleanDisplay label="Diabético(a)" value={questionnaire.diabetico} />
                                    <BooleanDisplay label="Se diabético(a), faz o tratamento?" value={questionnaire.diabetico_tratamento} />
                                    <BooleanDisplay label="Está tomando medicamentos (Glifage, Metformina, AAS.)" value={questionnaire.tomando_medicamentos} />
                                    {questionnaire.tomando_medicamentos && questionnaire.medicamentos_detalhes && (
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                                                Medicamentos que está tomando:
                                            </label>
                                            <div className="p-3 bg-gray-50 dark:bg-zinc-600 rounded-md border border-gray-200 dark:border-zinc-500">
                                                <p className="text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">
                                                    {questionnaire.medicamentos_detalhes}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    <BooleanDisplay label="Pegou COVID?" value={questionnaire.teve_covid} />
                                    <BooleanDisplay
                                        label="Teve AVC?"
                                        value={questionnaire.teve_avc}
                                        conditionalValue={questionnaire.avc_tipo && questionnaire.avc_quando ? `${questionnaire.avc_tipo} - ${questionnaire.avc_quando}` : questionnaire.avc_tipo || questionnaire.avc_quando}
                                    />
                                    <BooleanDisplay label="Sente dor na coluna?" value={questionnaire.dor_coluna} />

                                    {questionnaire.dor_coluna && questionnaire.areas_coluna && questionnaire.areas_coluna.length > 0 && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Áreas da coluna afetadas</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.areas_coluna.join(', ')}</dd>
                                        </div>
                                    )}

                                    <BooleanDisplay label="Trabalha" value={questionnaire.trabalha} conditionalValue={questionnaire.tipo_trabalho} />
                                    <BooleanDisplay label="Teve fraturas?" value={questionnaire.teve_fraturas} conditionalValue={questionnaire.fraturas_regiao} />
                                    <BooleanDisplay label="Já fez ou faz quimioterapia?" value={questionnaire.faz_quimioterapia} />
                                    <BooleanDisplay label="Já fez ou faz radioterapia?" value={questionnaire.faz_radioterapia} />
                                    <BooleanDisplay label="Já fez ou faz hemodiálise?" value={questionnaire.faz_hemodialise} />
                                    <BooleanDisplay label="Tem Marca-passo?" value={questionnaire.tem_marcapasso} />
                                    <BooleanDisplay label="Recentemente passou por um processo infeccioso?" value={questionnaire.processo_infeccioso} conditionalValue={questionnaire.processo_infeccioso_detalhes} />
                                    <BooleanDisplay label="Consome alguma bebida alcoólica?" value={questionnaire.consome_alcool} conditionalValue={questionnaire.alcool_frequencia} />
                                    <BooleanDisplay label="Experimentou drogas?" value={questionnaire.usa_drogas} conditionalValue={questionnaire.drogas_quais} />
                                </dl>
                            </div>

                            {/* Membros Superiores */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Membros Superiores</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="Sente dor nos braços?" value={questionnaire.ms_dor_bracos} />
                                    <BooleanDisplay label="A dor começa nos ombros?" value={questionnaire.ms_dor_comeca_ombros} />
                                    <BooleanDisplay label="Sente dor nas mãos?" value={questionnaire.ms_dor_maos} />

                                    {questionnaire.ms_dor_mais_de && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">A dor é mais de</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.ms_dor_mais_de}</dd>
                                        </div>
                                    )}

                                    <BooleanDisplay label="Sente formigamento nos braços?" value={questionnaire.ms_formigamento_bracos} />
                                    <BooleanDisplay label="O formigamento começa nos ombros?" value={questionnaire.ms_formigamento_comeca_ombros} />
                                    <BooleanDisplay label="Sente formigamento nas mãos?" value={questionnaire.ms_formigamento_maos} />
                                    <BooleanDisplay label="Sente dormência nos braços?" value={questionnaire.ms_dormencia_bracos} />
                                    <BooleanDisplay label="A dormência começa nos ombros?" value={questionnaire.ms_dormencia_comeca_ombros} />
                                    <BooleanDisplay label="Sente dormência nas mãos?" value={questionnaire.ms_dormencia_maos} />
                                    <BooleanDisplay label="Tem tremores nos braços?" value={questionnaire.ms_tremores_bracos} />
                                    <BooleanDisplay label="Tem tremores nas mãos?" value={questionnaire.ms_tremores_maos} />
                                    <BooleanDisplay label="O 1º (polegar) dedo treme?" value={questionnaire.ms_polegar_treme} />
                                    <BooleanDisplay label="Sente fraqueza nos braços?" value={questionnaire.ms_fraqueza_bracos} />
                                    <BooleanDisplay label="Sente fraqueza nas mãos?" value={questionnaire.ms_fraqueza_maos} />
                                    <BooleanDisplay label="Sente fadiga ao falar?" value={questionnaire.ms_fadiga_falar} />
                                    <BooleanDisplay label="Perda de peso nestes últimos meses?" value={questionnaire.ms_perda_peso} />
                                    <BooleanDisplay label="Tem sensação de queimação nas mãos, braços?" value={questionnaire.ms_queimacao} />
                                    <BooleanDisplay label="Sente cãibra (braços/mãos)?" value={questionnaire.ms_caibra} />

                                    {questionnaire.ms_membro_mais_afetado && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Membro mais afetado</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.ms_membro_mais_afetado}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {/* Membros Inferiores */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Membros Inferiores</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="Sente dor nas pernas?" value={questionnaire.mi_dor_pernas} />
                                    <BooleanDisplay label="A dor começa na bacia?" value={questionnaire.mi_dor_comeca_bacia} />
                                    <BooleanDisplay label="A dor passa pelas nádegas, coxa se estende até joelho indo até pés (CIÁTICO)?" value={questionnaire.mi_dor_ciatico} />
                                    <BooleanDisplay label="Sente dor nos pés?" value={questionnaire.mi_dor_pes} />
                                    <BooleanDisplay label="Sente formigamento nas pernas?" value={questionnaire.mi_formigamento_pernas} />
                                    <BooleanDisplay label="O formigamento começa na bacia?" value={questionnaire.mi_formigamento_comeca_bacia} />
                                    <BooleanDisplay label="Sente formigamento nos pés?" value={questionnaire.mi_formigamento_pes} />
                                    <BooleanDisplay label="Sente dormência nas pernas?" value={questionnaire.mi_dormencia_pernas} />
                                    <BooleanDisplay label="A dormência começa na bacia?" value={questionnaire.mi_dormencia_comeca_bacia} />
                                    <BooleanDisplay label="Sente dormência nos pés?" value={questionnaire.mi_dormencia_pes} />
                                    <BooleanDisplay label="Tem tremores nas pernas?" value={questionnaire.mi_tremores_pernas} />
                                    <BooleanDisplay label="Tem tremores nos pés?" value={questionnaire.mi_tremores_pes} />
                                    <BooleanDisplay label="Sente fraqueza nas pernas?" value={questionnaire.mi_fraqueza_pernas} />
                                    <BooleanDisplay label="Sente fraqueza nos pés?" value={questionnaire.mi_fraqueza_pes} />
                                    <BooleanDisplay label="A fraqueza é ascendente?" value={questionnaire.mi_fraqueza_ascendente} />
                                    <BooleanDisplay label="Sente fadiga ao falar?" value={questionnaire.mi_fadiga_falar} />
                                    <BooleanDisplay label="Perda de peso nestes últimos meses?" value={questionnaire.mi_perda_peso} />
                                    <BooleanDisplay label="Tem sensação de queimação nos pés, pernas?" value={questionnaire.mi_queimacao} />
                                    <BooleanDisplay label="Sente cãibra (pernas/pés)?" value={questionnaire.mi_caibra} />

                                    {questionnaire.mi_membro_mais_afetado && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400">Membro mais afetado</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-zinc-100">{questionnaire.mi_membro_mais_afetado}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {/* Especialistas */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Especialistas</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <BooleanDisplay label="Consultou com REUMATOLOGISTA?" value={questionnaire.consultou_reumatologista} conditionalValue={questionnaire.reumatologista_motivo} />
                                    <BooleanDisplay label="Consultou com NEUROLOGISTA?" value={questionnaire.consultou_neurologista} conditionalValue={questionnaire.neurologista_motivo} />
                                    <BooleanDisplay label="Consultou com NEUROCIRURGIÃO?" value={questionnaire.consultou_neurocirurgiao} conditionalValue={questionnaire.neurocirurgiao_motivo} />
                                    <BooleanDisplay label="Consultou com DERMATOLOGISTA?" value={questionnaire.consultou_dermatologista} conditionalValue={questionnaire.dermatologista_motivo} />
                                    <BooleanDisplay label="Consultou com GERIATRA?" value={questionnaire.consultou_geriatra} conditionalValue={questionnaire.geriatra_motivo} />
                                    <BooleanDisplay label="Consultou com ORTOPEDISTA?" value={questionnaire.consultou_ortopedista} conditionalValue={questionnaire.ortopedista_motivo} />
                                </dl>
                            </div>

                            {/* Observações */}
                            {questionnaire.observacoes && (
                                <div className="mb-8">
                                    <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Observações</h4>
                                    <div className="bg-gray-50 dark:bg-zinc-600 p-4 rounded-lg">
                                        <p className="text-sm text-gray-900 dark:text-zinc-100 whitespace-pre-wrap">{questionnaire.observacoes}</p>
                                    </div>
                                </div>
                            )}

                            {/* Profissionais */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Profissionais</h4>
                                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                </dl>
                            </div>

                            {/* Arquivos */}
                            <div className="mb-8">
                                <h4 className="text-lg mb-4 text-gray-800 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-600 pb-2 font-semibold">Arquivos</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Pedido Médico</dt>
                                        {questionnaire.pedido_medico ? (
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => setZoomImage({ src: pedidoMedicoUrl, alt: 'Pedido médico' })}
                                                    className="block w-full cursor-zoom-in"
                                                    title="Ampliar imagem"
                                                >
                                                    <img
                                                        src={pedidoMedicoUrl}
                                                        alt="Pedido médico"
                                                        className="max-w-full h-48 w-full object-cover rounded border"
                                                    />
                                                </button>
                                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">Clique para ampliar</p>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-gray-500 dark:text-zinc-400">Nenhum arquivo enviado</p>
                                        )}
                                    </div>
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-zinc-400 mb-2">Assinatura do Paciente ou Acompanhante</dt>
                                        {assinaturaPacienteUrl ? (
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => setZoomImage({ src: assinaturaPacienteUrl, alt: 'Assinatura do paciente' })}
                                                    className="block cursor-zoom-in"
                                                    title="Ampliar imagem"
                                                >
                                                    <img
                                                        src={assinaturaPacienteUrl}
                                                        alt="Assinatura do paciente"
                                                        className="max-w-full h-32 object-contain border rounded bg-white"
                                                    />
                                                </button>
                                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">Clique para ampliar</p>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-gray-500 dark:text-zinc-400">Nenhuma assinatura registrada</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Informações de auditoria */}
                            <div className="border-t border-gray-200 dark:border-zinc-600 pt-4">
                                <div className="text-sm text-gray-500 dark:text-zinc-400">
                                    <p>Criado em: {questionnaire.created_at ? new Date(questionnaire.created_at).toLocaleString('pt-BR') : 'N/A'}</p>
                                    {questionnaire.creator && <p>Criado por: {questionnaire.creator.name}</p>}
                                    {questionnaire.updated_at && questionnaire.updated_at !== questionnaire.created_at && (
                                        <>
                                            <p>Última atualização: {new Date(questionnaire.updated_at).toLocaleString('pt-BR')}</p>
                                            {questionnaire.editor && <p>Atualizado por: {questionnaire.editor.name}</p>}
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        <div className="mt-6 bg-white dark:bg-zinc-700 shadow-sm sm:rounded-lg p-4 sm:p-6">
                        <AnexosUploader type="electroneuromiografia" id={questionnaire.id} existing={questionnaire.attachments || []} readOnly={true} />
                    </div>

            <ImageZoomModal
                isOpen={!!zoomImage}
                onClose={() => setZoomImage(null)}
                imageSrc={zoomImage?.src}
                imageAlt={zoomImage?.alt}
            />
                </AuthenticatedLayout>
    );
}