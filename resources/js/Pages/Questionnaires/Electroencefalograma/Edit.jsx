import { PriorityField, useQuestionnaireTeam } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import SignaturePad from '@/Components/SignaturePad';
import AnexosUploader from '@/Components/AnexosUploader';
import { compressImage, formatFileSize, getCompressionRatio } from '@/Utils/imageCompression';
import { upperAll } from '@/Utils/uppercase';

import useDraftAutosave from '@/Hooks/useDraftAutosave';
import DraftRestoreBanner from '@/Components/DraftRestoreBanner';
export default function Edit({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl, momentoExameOptions, tipoExameOptions }) {
    // Função para formatar datas no formato YYYY-MM-DD
    const formatDateForInput = (date) => {
        if (!date) return '';
        const d = new Date(date);
        return d.toISOString().split('T')[0];
    };

    const expectedTeam = useQuestionnaireTeam();
    const { data, setData, post, processing, errors, transform } = useForm({
        expected_team_id: expectedTeam,
        priority: questionnaire?.incomplete ? true : null,
        priority_complete: Boolean(questionnaire?.priority && !questionnaire?.incomplete),
        // Laravel no puede parsear multipart/form-data en PUT: al enviar
        // fotos se hace un POST real con este campo para que el método
        // efectivo siga siendo PUT (ver handleSubmit).
        _method: 'put',
        clinica: questionnaire.clinica || '',
        data_exame: formatDateForInput(questionnaire.data_exame) || '',
        nome_completo: questionnaire.nome_completo || '',
        data_nascimento: formatDateForInput(questionnaire.data_nascimento) || '',
        sexo: questionnaire.sexo || '',
        rg_ou_cpf: questionnaire.rg_ou_cpf || '',
        tipo_exame: questionnaire.tipo_exame || '',
        teve_covid: questionnaire.teve_covid === true,
        teve_desmaio: questionnaire.teve_desmaio === true,
        ja_teve_avc: questionnaire.ja_teve_avc === true,
        quando_teve_avc: questionnaire.quando_teve_avc || '',
        ja_teve_convulsao: questionnaire.ja_teve_convulsao === true,
        quando_teve_convulsao: questionnaire.quando_teve_convulsao || '',
        ja_bateu_cabeca: questionnaire.ja_bateu_cabeca === true,
        tem_dor_cabeca: questionnaire.tem_dor_cabeca === true,
        tem_depressao: questionnaire.tem_depressao === true,
        tem_ansiedade: questionnaire.tem_ansiedade === true,
        tem_insonia: questionnaire.tem_insonia === true,
        tem_esquecimento: questionnaire.tem_esquecimento === true,
        tem_alzheimer: questionnaire.tem_alzheimer === true,
        tem_parkinson: questionnaire.tem_parkinson === true,
        hipertensao: questionnaire.hipertensao === true,
        hipertensao_faz_uso: questionnaire.hipertensao_faz_uso || '',
        diabetes: questionnaire.diabetes === true,
        diabetes_faz_uso: questionnaire.diabetes_faz_uso || '',
        tem_dificuldade_aprendizado: questionnaire.tem_dificuldade_aprendizado === true,
        hiperativo: questionnaire.hiperativo === true,
        agressivo: questionnaire.agressivo === true,
        autismo: questionnaire.autismo === true,
        tem_dificuldade_dormir: questionnaire.tem_dificuldade_dormir === true,
        nome_profissional_pedido: questionnaire.nome_profissional_pedido || '',
        nome_tecnico_medico_exame: questionnaire.nome_tecnico_medico_exame || '',
        momento_exame: questionnaire.momento_exame || '',
        comentario: questionnaire.comentario || '',
        assinatura_paciente: null,
        assinatura_paciente_remove: false,
        pedido_medico: null,
        anexos: [],
    });

    const draft = useDraftAutosave({
        key: { type: 'electroencefalograma', mode: 'edit', id: questionnaire.id },
        data,
        setData,
        version: questionnaire.updated_at || null,
        enabled: !processing,
    });

    transform(upperAll);

    const [idade, setIdade] = useState(null);
    const [isMobile, setIsMobile] = useState(false);
    const [pedidoMedicoPreview, setPedidoMedicoPreview] = useState(null);
    const [imageCompressionInfo, setImageCompressionInfo] = useState(null);
    const [isCompressing, setIsCompressing] = useState(false);

    useEffect(() => {
        setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    }, []);

    useEffect(() => {
        if (data.data_nascimento) {
            const birthDate = new Date(data.data_nascimento);
            const today = new Date();
            const age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            
            let finalAge = age;
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                finalAge = age - 1;
            }
            
            if (finalAge < 1) {
                // Calcular meses
                let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
                months -= birthDate.getMonth();
                months += today.getMonth();
                if (today.getDate() < birthDate.getDate()) {
                    months--;
                }
                setIdade(months + (months === 1 ? ' mês' : ' meses'));
            } else {
                setIdade(finalAge + (finalAge === 1 ? ' ano' : ' anos'));
            }
        } else {
            setIdade(null);
        }
    }, [data.data_nascimento]);

    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Use POST with method spoofing so PHP parses files and all form fields.
        post(route('questionnaires.electroencefalograma.update', questionnaire.id), {
            onSuccess: () => draft.clear(),
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const handleBooleanChange = (field, value) => {
        setData(field, value);
        
        // Limpar campos condicionais quando se marca como false
        if (!value) {
            if (field === 'ja_teve_avc') setData('quando_teve_avc', '');
            if (field === 'ja_teve_convulsao') setData('quando_teve_convulsao', '');
            if (field === 'hipertensao') setData('hipertensao_faz_uso', '');
            if (field === 'diabetes') setData('diabetes_faz_uso', '');
        }
    };

    const BooleanField = ({ label, field, conditionalField = null }) => {
        const getPlaceholder = () => {
            if (conditionalField === 'hipertensao_faz_uso' || conditionalField === 'diabetes_faz_uso') {
                return 'Que medicamento usa?';
            }
            return `Quando ${label.toLowerCase()}?`;
        };

        const handleRadioClick = (value) => {
            handleBooleanChange(field, value);
        };

        return (
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">{label}</label>
                <div className="flex space-x-4">
                    <label className="flex items-center cursor-pointer text-gray-900 dark:text-zinc-100" onClick={() => handleRadioClick(true)}>
                        <input
                            type="radio"
                            name={`${field}_radio`}
                            value="true"
                            checked={data[field] === true}
                            onChange={() => {}}
                            className="mr-2 pointer-events-none text-blue-700 text-blue-700 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 focus:ring-blue-600 dark:focus:ring-blue-600"
                        />
                        SIM
                    </label>
                    <label className="flex items-center cursor-pointer text-gray-900 dark:text-zinc-100" onClick={() => handleRadioClick(false)}>
                        <input
                            type="radio"
                            name={`${field}_radio`}
                            value="false"
                            checked={data[field] === false}
                            onChange={() => {}}
                            className="mr-2 pointer-events-none text-blue-700 text-blue-700 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 focus:ring-blue-600 dark:focus:ring-blue-600"
                        />
                        NÃO
                    </label>
                </div>
                {errors[field] && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors[field]}</div>}
                
                {conditionalField && data[field] && (
                    <div className="mt-2">
                        <input
                            type="text" spellCheck={false}
                            value={data[conditionalField]}
                            onChange={(e) => setData(conditionalField, e.target.value.toUpperCase())}
                            placeholder={getPlaceholder()}
                            className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                        />
                        {errors[conditionalField] && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors[conditionalField]}</div>}
                    </div>
                )}
            </div>
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={QT.electroencefalograma.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                                Editar Questionário
                            </h2>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">
                                Eletroencefalograma
                            </p>
                        </div>
                    </div>
                    <Link
                        href={route('questionnaires.electroencefalograma.index')}
                        className={QA.neutral}
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Voltar
                    </Link>
                </div>
            }
        >
            <Head title="Editar Questionário - EEG" />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        {/* Header do Formulário */}
                        <div className={QT.electroencefalograma.header + " px-6 py-4"}>
                            <div className="flex items-center">
                                <svg className="w-8 h-8 text-white mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <div>
                                    <h3 className="text-lg sm:text-xl font-bold text-white">Editar Formulário</h3>
                                    <p className={QT.electroencefalograma.caption + " text-sm"}>Atualize as informações do paciente</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 text-gray-900 dark:text-zinc-100">
                            <DraftRestoreBanner draft={draft} />
                            <form noValidate={Boolean(data.priority ?? questionnaire?.priority) && !data.priority_complete} onSubmit={handleSubmit} encType="multipart/form-data">
                                <PriorityField checked={data.priority ?? questionnaire?.priority} onChange={value => setData('priority', value)} complete={data.priority_complete} onComplete={value => setData(previous => ({ ...previous, priority: true, priority_complete: value }))} error={errors.expected_team_id || errors.priority} />
                                {/* Dados básicos */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Dados Básicos</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Clínica *
                                            </label>
                                            <input
                                                type="text" spellCheck={false}
                                                value={data.clinica}
                                                onChange={(e) => setData('clinica', e.target.value.toUpperCase())}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.clinica && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.clinica}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Data do Exame *
                                            </label>
                                            <input
                                                type="date"
                                                value={data.data_exame}
                                                onChange={(e) => setData('data_exame', e.target.value)}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.data_exame && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.data_exame}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Nome Completo *
                                            </label>
                                            <input
                                                type="text" spellCheck={false}
                                                value={data.nome_completo}
                                                onChange={(e) => setData('nome_completo', e.target.value.toUpperCase())}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.nome_completo && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.nome_completo}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Data de Nascimento *
                                            </label>
                                            <input
                                                type="date"
                                                value={data.data_nascimento}
                                                onChange={(e) => setData('data_nascimento', e.target.value)}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {idade !== null && (
                                                <div className="text-sm text-gray-600 dark:text-zinc-400 mt-1">Idade: {idade}</div>
                                            )}
                                            {errors.data_nascimento && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.data_nascimento}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Sexo *
                                            </label>
                                            <select
                                                value={data.sexo}
                                                onChange={(e) => setData('sexo', e.target.value)}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            >
                                                <option value="">Selecione...</option>
                                                <option value="Masculino">Masculino</option>
                                                <option value="Feminino">Feminino</option>
                                            </select>
                                            {errors.sexo && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.sexo}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                RG ou CPF *
                                            </label>
                                            <input
                                                type="text" spellCheck={false}
                                                value={data.rg_ou_cpf}
                                                onChange={(e) => setData('rg_ou_cpf', e.target.value.toUpperCase())}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.rg_ou_cpf && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.rg_ou_cpf}</div>}
                                        </div>


                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Tipo de Exame *
                                            </label>
                                            <select
                                                value={data.tipo_exame}
                                                onChange={(e) => setData('tipo_exame', e.target.value)}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            >
                                                <option value="">Selecione o tipo de exame...</option>
                                                {tipoExameOptions.map((option) => (
                                                    <option key={option} value={option}>
                                                        {option}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.tipo_exame && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.tipo_exame}</div>}
                                        </div>
                                    </div>
                                </div>

                                {/* Histórico médico */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Histórico Médico</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <BooleanField label="Teve COVID" field="teve_covid" />
                                        
                                        <BooleanField label="Teve Desmaio" field="teve_desmaio" />
                                        
                                        <BooleanField label="Já teve AVC" field="ja_teve_avc" />
                                        
                                        {data.ja_teve_avc && (
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                    Quando teve AVC?
                                                </label>
                                                <input
                                                    type="text" spellCheck={false}
                                                    value={data.quando_teve_avc || ''}
                                                    onChange={(e) => setData('quando_teve_avc', e.target.value)}
                                                    placeholder="Quando teve AVC?"
                                                    className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                />
                                                {errors.quando_teve_avc && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.quando_teve_avc}</div>}
                                            </div>
                                        )}

                                        <BooleanField label="Já teve convulsão" field="ja_teve_convulsao" />
                                        
                                        {data.ja_teve_convulsao && (
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                    Quando teve convulsão?
                                                </label>
                                                <input
                                                    type="text" spellCheck={false}
                                                    value={data.quando_teve_convulsao || ''}
                                                    onChange={(e) => setData('quando_teve_convulsao', e.target.value)}
                                                    placeholder="Quando teve convulsão?"
                                                    className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                />
                                                {errors.quando_teve_convulsao && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.quando_teve_convulsao}</div>}
                                            </div>
                                        )}
                                        <BooleanField label="Já bateu a cabeça" field="ja_bateu_cabeca" />
                                        <BooleanField label="Tem dor de cabeça" field="tem_dor_cabeca" />
                                        <BooleanField label="Tem depressão" field="tem_depressao" />
                                        <BooleanField label="Tem ansiedade" field="tem_ansiedade" />
                                        <BooleanField label="Tem insônia" field="tem_insonia" />
                                        <BooleanField label="Tem esquecimento" field="tem_esquecimento" />
                                        <BooleanField label="Tem Alzheimer" field="tem_alzheimer" />
                                        <BooleanField label="Tem Parkinson" field="tem_parkinson" />
                                        <BooleanField label="Hipertensão" field="hipertensao" />
                                        
                                        {data.hipertensao && (
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                    Que medicamento usa para hipertensão?
                                                </label>
                                                <input
                                                    type="text" spellCheck={false}
                                                    value={data.hipertensao_faz_uso || ''}
                                                    onChange={(e) => setData('hipertensao_faz_uso', e.target.value)}
                                                    placeholder="Que medicamento usa?"
                                                    className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                />
                                                {errors.hipertensao_faz_uso && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.hipertensao_faz_uso}</div>}
                                            </div>
                                        )}

                                        <BooleanField label="Diabetes" field="diabetes" />
                                        
                                        {data.diabetes && (
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                    Que medicamento usa para diabetes?
                                                </label>
                                                <input
                                                    type="text" spellCheck={false}
                                                    value={data.diabetes_faz_uso || ''}
                                                    onChange={(e) => setData('diabetes_faz_uso', e.target.value)}
                                                    placeholder="Que medicamento usa?"
                                                    className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                />
                                                {errors.diabetes_faz_uso && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.diabetes_faz_uso}</div>}
                                            </div>
                                        )}
                                        <BooleanField label="Tem dificuldade de aprendizado" field="tem_dificuldade_aprendizado" />
                                        <BooleanField label="Hiperativo" field="hiperativo" />
                                        <BooleanField label="Agressivo" field="agressivo" />
                                        <BooleanField label="Autismo" field="autismo" />
                                        <BooleanField label="Tem dificuldade para dormir" field="tem_dificuldade_dormir" />
                                    </div>
                                </div>

                                {/* Profissionais */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Profissionais</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Nome do Profissional que fez o Pedido *
                                            </label>
                                            <input
                                                type="text" spellCheck={false}
                                                value={data.nome_profissional_pedido}
                                                onChange={(e) => setData('nome_profissional_pedido', e.target.value.toUpperCase())}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.nome_profissional_pedido && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.nome_profissional_pedido}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Nome do Técnico ou Médico que fez o Exame *
                                            </label>
                                            <input
                                                type="text" spellCheck={false}
                                                value={data.nome_tecnico_medico_exame}
                                                onChange={(e) => setData('nome_tecnico_medico_exame', e.target.value.toUpperCase())}
                                                className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                                required
                                            />
                                            {errors.nome_tecnico_medico_exame && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.nome_tecnico_medico_exame}</div>}
                                        </div>
                                    </div>
                                </div>

                                {/* Momento do exame */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Momento do Exame</h3>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                            Como o paciente ficou durante o exame? *
                                        </label>
                                        <select
                                            value={data.momento_exame}
                                            onChange={(e) => setData('momento_exame', e.target.value)}
                                            className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                            required
                                        >
                                            <option value="">Selecione...</option>
                                            {momentoExameOptions.map((option) => (
                                                <option key={option} value={option}>
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.momento_exame && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.momento_exame}</div>}
                                    </div>

                                    <div className="mt-4">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                            Comentários
                                        </label>
                                        <textarea spellCheck={false}
                                            value={data.comentario}
                                            onChange={(e) => setData('comentario', e.target.value.toUpperCase())}
                                            rows={4}
                                            className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                            placeholder="Observações adicionais..."
                                        />
                                        {errors.comentario && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.comentario}</div>}
                                    </div>
                                </div>

                                {/* Arquivos */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroencefalograma.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Arquivos</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Pedido Médico
                                            </label>
                                            {questionnaire.pedido_medico && !pedidoMedicoPreview && (
                                                <div className="mb-2">
                                                    <p className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">Arquivo atual:</p>
                                                    <div className="relative">
                                                        <img 
                                                            src={pedidoMedicoUrl}
                                                            alt="Pedido Médico Atual"
                                                            className="max-w-full h-auto max-h-64 border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                // Aqui você pode implementar lógica para excluir o arquivo atual se necessário
                                                                // Por enquanto apenas mostramos o botão para consistência visual
                                                            }}
                                                            className="absolute top-2 right-2 bg-gray-500 dark:bg-zinc-500 hover:bg-gray-700 dark:hover:bg-zinc-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-colors duration-200"
                                                            title="Arquivo atual"
                                                        >
                                                            ℹ
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            <AnexosUploader type="electroencefalograma" id={questionnaire.id} files={data.anexos} onFilesChange={(f) => setData('anexos', f)} existing={questionnaire.attachments || []} />
                                            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">Selecione um novo arquivo para substituir o atual</p>
                                            {errors.pedido_medico && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.pedido_medico}</div>}
                                            {errors.anexos && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.anexos}</div>}
                                            {data.anexos.map((_, i) => errors[`anexos.${i}`] && (
                                                <div key={i} className="text-red-600 dark:text-red-400 text-sm mt-1">
                                                    Foto {i + 1}: {errors[`anexos.${i}`]}
                                                </div>
                                            ))}
                                            
                                            {/* Indicador de compresión */}
                                            {isCompressing && (
                                                <div className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                                                    🔄 Comprimiendo imagen...
                                                </div>
                                            )}
                                            
                                            {/* Información de compresión */}
                                            {imageCompressionInfo && (
                                                <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-sm">
                                                    <div className="text-green-800 dark:text-green-300">
                                                        ✅ Imagen comprimida exitosamente
                                                    </div>
                                                    <div className="text-green-700 dark:text-green-400 mt-1">
                                                        Tamaño original: {imageCompressionInfo.originalSize} → 
                                                        Comprimido: {imageCompressionInfo.compressedSize} 
                                                        ({imageCompressionInfo.compressionRatio}% reducción)
                                                    </div>
                                                </div>
                                            )}
                                            
                                            {/* Pré-visualização da nova imagem */}
                                            {pedidoMedicoPreview && (
                                                <div className="mt-3">
                                                    <p className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">Nova imagem selecionada:</p>
                                                    <div className="relative">
                                                        <img 
                                                            src={pedidoMedicoPreview}
                                                            alt="Pré-visualização do novo pedido médico"
                                                            className="max-w-full h-auto max-h-64 border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setPedidoMedicoPreview(null);
                                                                setData('pedido_medico', null);
                                                                setImageCompressionInfo(null);
                                                                // Limpar o input file específico
                                                                const fileInput = document.getElementById('pedido_medico_input');
                                                                if (fileInput) fileInput.value = '';
                                                            }}
                                                            className="absolute top-2 right-2 bg-red-500 dark:bg-red-600 hover:bg-red-700 dark:hover:bg-red-700 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-colors duration-200"
                                                            title="Excluir nova imagem"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                                                Assinatura do Paciente
                                            </label>
                                            <SignaturePad
                                                onSignatureChange={(file) => { setData('assinatura_paciente', file); setData('assinatura_paciente_remove', !file); }}
                                                initialSignature={assinaturaPacienteUrl}
                                                className="w-full"
                                            />
                                            {errors.assinatura_paciente && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.assinatura_paciente}</div>}
                                        </div>
                                    </div>
                                </div>

                                {/* Botões */}
                                <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-zinc-600 flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => window.history.back()}
                                        className={QA.neutral}
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className={QA.primary}
                                    >
                                        {processing ? (
                                            <>
                                                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Salvando...
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                                Atualizar Questionário
                                            </>
                                        )}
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
