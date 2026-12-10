import { formatDateShort } from '@/Utils/dateFormatter';

export default function IncompleteExport({ questionnaire }) {
    const rows = [
        ['Paciente', questionnaire.nome_completo || questionnaire.nome],
        ['RG ou CPF', questionnaire.rg_ou_cpf || questionnaire.rg],
        ['Nascimento', formatDateShort(questionnaire.data_nascimento)],
        ['Sexo', questionnaire.sexo],
        ['Data do exame', formatDateShort(questionnaire.data_exame)],
        ['Clínica', questionnaire.clinica],
    ];

    return <div style={{ width: '210mm', padding: '10mm', background: '#fff', color: '#111827' }}>
        <h1 className="mb-4 text-xl font-bold">Questionário prioritário incompleto</h1>
        <p className="mb-5 text-sm">Avaliação clínica pendente de conclusão.</p>
        <dl className="grid grid-cols-2 gap-4">
            {rows.map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd>{value || 'Não informado'}</dd></div>)}
        </dl>
    </div>;
}
