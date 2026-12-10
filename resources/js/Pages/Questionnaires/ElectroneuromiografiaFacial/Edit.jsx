import { PriorityField, useQuestionnaireTeam } from '@/Components/Questionnaires/Priority';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState, useEffect, useCallback, memo } from 'react';
import SignaturePad from '@/Components/SignaturePad';
import AnexosUploader from '@/Components/AnexosUploader';
import BirthDateSelectInput from '@/Components/BirthDateSelectInput';
import { compressImage, formatFileSize, getCompressionRatio } from '@/Utils/imageCompression';
import { useFieldVisibility } from '@/Hooks/useFieldVisibility';
import useDraftAutosave from '@/Hooks/useDraftAutosave';
import DraftRestoreBanner from '@/Components/DraftRestoreBanner';
import { upperAll } from '@/Utils/uppercase';

// Componente BooleanField fuera del componente principal para evitar recreación
const BooleanField = memo(({ label, field, value, onBooleanChange, conditionalFields = [], data, onDataChange, errors }) => {
    const handleRadioClick = (newValue) => {
        onBooleanChange(field, newValue);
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
                        checked={value === true}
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
                        checked={value === false}
                        onChange={() => {}}
                        className="mr-2 pointer-events-none text-blue-700 text-blue-700 border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 focus:ring-blue-600 dark:focus:ring-blue-600"
                    />
                    NÃO
                </label>
            </div>
            {errors[field] && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors[field]}</div>}
            
            {value && conditionalFields.map((condField, index) => (
                <div key={index} className="mt-2">
                    <input
                        type={condField.type || 'text'}
                        value={data[condField.name] || ''}
                        onChange={(e) => onDataChange(condField.name, e.target.value)}
                        placeholder={condField.placeholder}
                        className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                    />
                    {errors[condField.name] && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors[condField.name]}</div>}
                </div>
            ))}
        </div>
    );
});

BooleanField.displayName = 'BooleanField';

const CONDITIONAL_FIELDS = {
    dor_olhos_lado: [{ name: 'dor_olhos_lado', placeholder: 'Direito ou esquerdo?' }],
    espasmos_face_parte: [{ name: 'espasmos_face_parte', placeholder: 'Qual parte?' }],
    botox_parte_face: [{ name: 'botox_parte_face', placeholder: 'Em qual parte da face foi aplicado o Botox?' }],
    paralisia_facial_vezes: [{ name: 'paralisia_facial_vezes', type: 'number', placeholder: 'Quantas vezes teve paralisia facial?' }],
    parte_face_paralisada_qual: [{ name: 'parte_face_paralisada_qual', placeholder: 'Qual?' }],
    medicamentos: [{ name: 'medicamentos', placeholder: 'Quais?' }],
    avc_quando: [{ name: 'avc_quando', placeholder: 'Quando?' }],
};

export default function Edit({ auth, questionnaire, pedidoMedicoUrl, assinaturaPacienteUrl }) {
    const { sees } = useFieldVisibility();


    const getCurrentDate = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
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
        nome: questionnaire.nome || '',
        data_nascimento: questionnaire.data_nascimento?.slice(0, 10) || '',
        idade: questionnaire.idade || '',
        peso: questionnaire.peso || '',
        altura: questionnaire.altura || '',
        data_exame: questionnaire.data_exame?.slice(0, 10) || getCurrentDate(),
        rg: questionnaire.rg || '',
        solicitante: questionnaire.solicitante || '',
        clinica: questionnaire.clinica || '',
        sexo: questionnaire.sexo || '',
        tem_dor_testa: questionnaire.tem_dor_testa || false,
        tem_dor_olhos: questionnaire.tem_dor_olhos || false,
        dor_olhos_lado: questionnaire.dor_olhos_lado || '',
        tem_dor_mandibula: questionnaire.tem_dor_mandibula || false,
        tem_dor_dentes_agua_gelada: questionnaire.tem_dor_dentes_agua_gelada || false,
        tem_espasmos_face: questionnaire.tem_espasmos_face || false,
        espasmos_face_parte: questionnaire.espasmos_face_parte || '',
        aplicou_botox: questionnaire.aplicou_botox || false,
        botox_parte_face: questionnaire.botox_parte_face || '',
        tem_implante_dentario: questionnaire.tem_implante_dentario || false,
        tem_dores_apos_implante: questionnaire.tem_dores_apos_implante || false,
        teve_paralisia_facial: questionnaire.teve_paralisia_facial || false,
        paralisia_facial_vezes: questionnaire.paralisia_facial_vezes || '',
        tem_parte_face_paralisada: questionnaire.tem_parte_face_paralisada || false,
        parte_face_paralisada_qual: questionnaire.parte_face_paralisada_qual || '',
        tem_enxaqueca: questionnaire.tem_enxaqueca || false,
        consegue_sorrir_normalmente: questionnaire.consegue_sorrir_normalmente || false,
        pode_comer_normalmente: questionnaire.pode_comer_normalmente || false,
        pode_assoviar: questionnaire.pode_assoviar || false,
        consegue_encher_bexiga: questionnaire.consegue_encher_bexiga || false,
        tem_infeccao_ouvido_repetidamente: questionnaire.tem_infeccao_ouvido_repetidamente || false,
        diabetico: questionnaire.diabetico || false,
        toma_medicamento: questionnaire.toma_medicamento || false,
        medicamentos: questionnaire.medicamentos || '',
        teve_avc: questionnaire.teve_avc || false,
        avc_quando: questionnaire.avc_quando || '',
        observacoes: questionnaire.observacoes || '',
        assinatura_paciente: null,
        assinatura_paciente_remove: false,
        pedido_medico: null,
        anexos: [],
    });

    transform(upperAll);

    const draft = useDraftAutosave({
        key: { type: 'electroneuromiografia-facial', mode: 'edit', id: questionnaire?.id },
        data,
        setData,
        enabled: !processing,
    });

    const [idadeCalculada, setIdadeCalculada] = useState(null);
    const [isMobileDevice, setIsMobileDevice] = useState(false);
    const [pedidoMedicoPreview, setPedidoMedicoPreview] = useState(null);
    const [imageCompressionInfo, setImageCompressionInfo] = useState(null);
    const [isCompressing, setIsCompressing] = useState(false);

    useEffect(() => {
        setIsMobileDevice(/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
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
                let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
                months -= birthDate.getMonth();
                months += today.getMonth();
                if (today.getDate() < birthDate.getDate()) {
                    months--;
                }
                setIdadeCalculada(months + (months === 1 ? ' mês' : ' meses'));
            } else {
                setIdadeCalculada(finalAge + (finalAge === 1 ? ' ano' : ' anos'));
            }
        } else {
            setIdadeCalculada(null);
        }
    }, [data.data_nascimento]);

    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Calcular idade antes de enviar
        if (data.data_nascimento && data.data_exame) {
            const birthDate = new Date(data.data_nascimento);
            const examDate = new Date(data.data_exame);
            
            let age = examDate.getFullYear() - birthDate.getFullYear();
            const monthDiff = examDate.getMonth() - birthDate.getMonth();
            
            if (monthDiff < 0 || (monthDiff === 0 && examDate.getDate() < birthDate.getDate())) {
                age--;
            }
            
            // Si es menor de 1 año, calcular meses
            if (age < 1) {
                let months = (examDate.getFullYear() - birthDate.getFullYear()) * 12;
                months -= birthDate.getMonth();
                months += examDate.getMonth();
                if (examDate.getDate() < birthDate.getDate()) {
                    months--;
                }
                setData('idade', months < 1 ? 0 : months);
            } else {
                setData('idade', age);
            }
        }
        
        post(route('questionnaires.electroneuromiografia-facial.update', questionnaire.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                if (draft && draft.clear) draft.clear();
            },
        });
    };

    const handleBooleanChange = useCallback((field, value) => {
        setData(prevData => {
            const newData = { ...prevData, [field]: value };
            
            if (!value) {
                if (field === 'tem_dor_olhos') newData.dor_olhos_lado = '';
                if (field === 'tem_espasmos_face') newData.espasmos_face_parte = '';
                if (field === 'aplicou_botox') newData.botox_parte_face = '';
                if (field === 'teve_paralisia_facial') newData.paralisia_facial_vezes = '';
                if (field === 'tem_parte_face_paralisada') newData.parte_face_paralisada_qual = '';
                if (field === 'toma_medicamento') newData.medicamentos = '';
            }
            
            return newData;
        });
    }, [setData]);

    const handleDataChange = useCallback((field, value) => {
        setData(field, value);
    }, [setData]);

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={QT.electroneuromiografia_facial.header + " shrink-0 rounded-lg p-2 shadow-lg"}>
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-gray-800 dark:text-zinc-200 sm:text-xl">
                                Editar Questionário
                            </h2>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-zinc-400">
                                Electroneuromiografia Facial
                            </p>
                        </div>
                    </div>
                    <Link
                        href={route('questionnaires.electroneuromiografia-facial.index')}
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
            <Head title="Editar Questionário - Electroneuromiografia Facial" />

            <div className="py-4 sm:py-8">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-zinc-700 overflow-hidden shadow-xl dark:shadow-zinc-900/50 rounded-xl border border-gray-200 dark:border-zinc-600 transition-colors duration-200">
                        <div className={QT.electroneuromiografia_facial.header + " px-6 py-4"}>
                            <div className="flex items-center">
                                <svg className="w-8 h-8 text-white mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <div>
                                    <h3 className="text-lg sm:text-xl font-bold text-white">Formulário de Registro</h3>
                                    <p className={QT.electroneuromiografia_facial.caption + " text-sm"}>Preencha as informações do paciente</p>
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
                                        <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Dados Básicos</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Nome *</label>
                                            <input type="text" spellCheck={false} value={data.nome} onChange={(e) => setData('nome', e.target.value.toUpperCase())} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200 uppercase" required />
                                            {errors.nome && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.nome}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Data de Nascimento *</label>
                                            <BirthDateSelectInput value={data.data_nascimento} onChange={(value) => setData('data_nascimento', value)} required={true} />
                                            {idadeCalculada !== null && (<div className="text-sm text-gray-600 dark:text-zinc-400 mt-1">Idade: {idadeCalculada}</div>)}
                                            {errors.data_nascimento && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.data_nascimento}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Peso (kg)</label>
                                            <input type="number" step="0.01" value={data.peso} onChange={(e) => setData('peso', e.target.value)} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200" />
                                            {errors.peso && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.peso}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Altura (m)</label>
                                            <input type="number" step="0.01" value={data.altura} onChange={(e) => setData('altura', e.target.value)} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200" />
                                            {errors.altura && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.altura}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Data do Exame *</label>
                                            <input type="date" value={data.data_exame} onChange={(e) => setData('data_exame', e.target.value)} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200" required />
                                            {errors.data_exame && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.data_exame}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">RG *</label>
                                            <input type="text" spellCheck={false} value={data.rg} onChange={(e) => setData('rg', e.target.value.toUpperCase())} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200 uppercase" required />
                                            {errors.rg && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.rg}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Sexo *</label>
                                            <select value={data.sexo} onChange={(e) => setData('sexo', e.target.value)} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200" required>
                                                <option value="">Selecione...</option>
                                                <option value="Masculino">Masculino</option>
                                                <option value="Feminino">Feminino</option>
                                            </select>
                                            {errors.sexo && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.sexo}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Solicitante *</label>
                                            <input type="text" spellCheck={false} value={data.solicitante} onChange={(e) => setData('solicitante', e.target.value.toUpperCase())} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200 uppercase" required />
                                            {errors.solicitante && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.solicitante}</div>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Clínica *</label>
                                            <input type="text" spellCheck={false} value={data.clinica} onChange={(e) => setData('clinica', e.target.value.toUpperCase())} className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200 uppercase" required />
                                            {errors.clinica && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.clinica}</div>}
                                        </div>

                                    </div>
                                </div>
                                {/* Questionário */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Questionário de Electroneuromiografia Facial</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <BooleanField label="Tem dor na testa?" field="tem_dor_testa" value={data.tem_dor_testa} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Está com dor nos olhos? (Direito ou esquerdo)" field="tem_dor_olhos" value={data.tem_dor_olhos} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.dor_olhos_lado} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Está com dor na mandíbula?" field="tem_dor_mandibula" value={data.tem_dor_mandibula} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Quando toma água gelada, tem dor nos dentes?" field="tem_dor_dentes_agua_gelada" value={data.tem_dor_dentes_agua_gelada} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Tem espasmos na face? Qual parte?" field="tem_espasmos_face" value={data.tem_espasmos_face} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.espasmos_face_parte} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Alguma vez aplicou Botox?" field="aplicou_botox" value={data.aplicou_botox} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.botox_parte_face} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Tem implante dentário?" field="tem_implante_dentario" value={data.tem_implante_dentario} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Depois que colocou o implante, apresentou dores de dente ou da face?" field="tem_dores_apos_implante" value={data.tem_dores_apos_implante} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Já teve paralisia facial?" field="teve_paralisia_facial" value={data.teve_paralisia_facial} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.paralisia_facial_vezes} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Tem alguma parte da face que está paralisada?" field="tem_parte_face_paralisada" value={data.tem_parte_face_paralisada} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.parte_face_paralisada_qual} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Tem enxaqueca?" field="tem_enxaqueca" value={data.tem_enxaqueca} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Consegue sorrir normalmente?" field="consegue_sorrir_normalmente" value={data.consegue_sorrir_normalmente} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Pode comer normalmente?" field="pode_comer_normalmente" value={data.pode_comer_normalmente} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Pode assoviar?" field="pode_assoviar" value={data.pode_assoviar} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Consegue encher uma bexiga?" field="consegue_encher_bexiga" value={data.consegue_encher_bexiga} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Tem infecção de ouvido repetidamente?" field="tem_infeccao_ouvido_repetidamente" value={data.tem_infeccao_ouvido_repetidamente} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Diabético (a)" field="diabetico" value={data.diabetico} onBooleanChange={handleBooleanChange} data={data} onDataChange={handleDataChange} errors={errors} />
                                        <BooleanField label="Toma algum tipo de medicamento?" field="toma_medicamento" value={data.toma_medicamento} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.medicamentos} data={data} onDataChange={handleDataChange} errors={errors} />
                                        {sees('teve_avc') && (
                                        <BooleanField label="Já teve AVC?" field="teve_avc" value={data.teve_avc} onBooleanChange={handleBooleanChange} conditionalFields={CONDITIONAL_FIELDS.avc_quando} data={data} onDataChange={handleDataChange} errors={errors} />
                                        )}
                                    </div>
                                </div>
                                {/* Observações */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Observações</h3>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Observações Gerais</label>
                                        <textarea spellCheck={false}
                                            value={data.observacoes}
                                            onChange={(e) => setData('observacoes', e.target.value.toUpperCase())}
                                            rows={4}
                                            className="w-full border-gray-300 dark:border-zinc-500 bg-white dark:bg-zinc-600 text-gray-900 dark:text-zinc-100 rounded-md shadow-sm focus:ring-blue-600 dark:focus:ring-blue-600 focus:border-blue-600 dark:focus:border-blue-600 transition-colors duration-200"
                                            placeholder="Observações adicionais..."
                                        />
                                        {errors.observacoes && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.observacoes}</div>}
                                    </div>
                                </div>
                                {/* Arquivos */}
                                <div className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-600 dark:to-zinc-700 rounded-xl p-4 sm:p-6 border border-gray-200 dark:border-zinc-500 shadow-sm">
                                    <div className="flex items-center mb-4">
                                        <div className={QT.electroneuromiografia_facial.accent + " w-1 h-8 rounded-full mr-3"}></div>
                                        <h3 className="text-lg sm:text-xl text-gray-900 dark:text-zinc-100 font-semibold">Arquivos</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Pedido Médico</label>
                                            
                                            {/* Mostrar pedido médico existente */}
                                            {questionnaire.pedido_medico && !pedidoMedicoPreview && (
                                                <div className="mb-3">
                                                    <p className="text-sm text-gray-600 dark:text-zinc-400 mb-2">Arquivo atual:</p>
                                                    <img 
                                                        src={pedidoMedicoUrl}
                                                        alt="Pedido médico atual"
                                                        className="max-w-full h-auto max-h-64 border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50 mb-2"
                                                    />
                                                    <p className="text-xs text-gray-500 dark:text-zinc-400">Selecione um novo arquivo para substituir</p>
                                                </div>
                                            )}
                                            
                                            <AnexosUploader type="electroneuromiografia-facial" id={questionnaire.id} files={data.anexos} onFilesChange={(f) => setData('anexos', f)} existing={questionnaire.attachments || []} />
                                            {errors.pedido_medico && <div className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.pedido_medico}</div>}
                                            {isCompressing && (<div className="mt-2 text-sm text-blue-600 dark:text-blue-400">🔄 Comprimindo imagen...</div>)}
                                            {imageCompressionInfo && (<div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-sm"><div className="text-green-800 dark:text-green-300">✅ Imagen comprimida exitosamente</div><div className="text-green-700 dark:text-green-400 mt-1">Tamaño original: {imageCompressionInfo.originalSize} → Comprimido: {imageCompressionInfo.compressedSize} ({imageCompressionInfo.compressionRatio}% reducción)</div></div>)}
                                            {pedidoMedicoPreview && (<div className="mt-3"><p className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">Pré-visualização:</p><div className="relative"><img src={pedidoMedicoPreview} alt="Pré-visualização do pedido médico" className="max-w-full h-auto max-h-64 border border-gray-300 dark:border-zinc-500 rounded-lg shadow-sm dark:shadow-zinc-900/50" /><button type="button" onClick={() => {setPedidoMedicoPreview(null); setData('pedido_medico', null); setImageCompressionInfo(null); const fileInput = document.querySelector('input[type="file"][accept="image/*"]'); if (fileInput) fileInput.value = '';}} className="absolute top-2 right-2 bg-red-500 dark:bg-red-600 hover:bg-red-700 dark:hover:bg-red-700 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-colors duration-200" title="Excluir imagem">×</button></div></div>)}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">Assinatura do Paciente</label>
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
                                <div className="flex justify-end flex-wrap items-center gap-3">
                                    <button type="button" onClick={() => window.history.back()} className={QA.neutral}>Cancelar</button>
                                    <button type="submit" disabled={processing} className={QA.primary}>{processing ? 'Salvando...' : 'Atualizar Questionário'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
