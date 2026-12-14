import { formatDateShort } from '@/Utils/dateFormatter';
import {
    BooleanBadge,
    DependentValue,
    NeutralBadge,
    ResultCard,
    ResultChildren,
    ResultGrid,
    ResultItem,
    ResultText,
} from '@/Components/Questionnaires/ResultsDisplay';

export const QUESTIONS = {
    sustenta_60_segundos: '1. O paciente consegue permanecer em decúbito ventral, mantendo ambos os joelhos flexionados aproximadamente a 90°, com as pernas elevadas durante 60 segundos?',
    queda_progressiva: '2. Durante a execução da manobra, observa-se queda progressiva de uma ou ambas as pernas?',
    tremor_oscilacao: '3. O paciente apresenta tremor, oscilação ou dificuldade para manter as pernas elevadas?',
    assimetria: '4. Observa-se assimetria da força muscular ou da capacidade de sustentação entre os membros inferiores?',
    interrupcao: '5. Durante a manobra, o paciente apresentou queda de uma ou ambas as pernas, perda da posição ou incapacidade de completar o tempo solicitado?',
};

export const ALTERACOES = [
    ['queda_progressiva_direita', 'Queda progressiva da perna direita'],
    ['queda_progressiva_esquerda', 'Queda progressiva da perna esquerda'],
    ['queda_subita_direita', 'Queda súbita da perna direita'],
    ['queda_subita_esquerda', 'Queda súbita da perna esquerda'],
    ['perda_flexao_direita', 'Perda gradual da flexão do joelho direito'],
    ['perda_flexao_esquerda', 'Perda gradual da flexão do joelho esquerdo'],
    ['tremor_oscilacao', 'Tremor ou oscilação'],
    ['fadiga', 'Fadiga muscular'],
    ['dor', 'Dor durante a sustentação'],
    ['incapacidade', 'Incapacidade de manter a posição'],
    ['sem_alteracoes', 'Completou o tempo solicitado sem alterações'],
];

const STEPS = [
    ['Posicionar o paciente', 'O paciente permanece em decúbito ventral (de barriga para baixo).'],
    ['Flexionar os joelhos', 'Manter os joelhos flexionados aproximadamente a 90°.'],
    ['Observar a sustentação', 'Manter as pernas elevadas durante 30 a 60 segundos.'],
];
export function Instructions() {
    return <div className="text-sm leading-7 text-gray-600 dark:text-zinc-300">
        <p className="max-w-prose">Avaliar a força muscular e identificar paresias discretas, especialmente relacionadas ao comprometimento da via corticoespinal.</p>
        <div className="mb-2 mt-7 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h4 className="text-base font-semibold text-gray-900 dark:text-zinc-100">Sequência de aplicação</h4><span className="text-xs text-gray-500 dark:text-zinc-400">Membros inferiores · MMII</span></div>
        <ol className="divide-y divide-gray-100 dark:divide-zinc-600">{STEPS.map(([title, text], index) => <li key={title} className="flex gap-4 py-4 sm:gap-5"><span aria-hidden="true" className="w-5 shrink-0 pt-0.5 text-sm font-medium tabular-nums text-teal-700 dark:text-teal-300">{index + 1}.</span><div className="min-w-0"><h5 className="font-semibold text-gray-900 dark:text-zinc-100">{title}</h5><p className="mt-1 max-w-prose">{text}</p></div></li>)}</ol>
        <p className="mt-5 max-w-prose">Avaliação neurológica da força muscular, da capacidade de sustentação e da presença de paresia nos membros inferiores.</p>
    </div>;
}
const sidesAnswer = value => {
    if (!Array.isArray(value) || value.length === 0) return null;
    return value.length === 2 ? 'Bilateral' : value[0];
};
const sideText = value => value === 'Direita' ? 'À direita' : value === 'Esquerda' ? 'À esquerda' : value;
const secondsAnswer = value => value === null || value === undefined || value === ''
    ? <NeutralBadge>Não informado</NeutralBadge>
    : <span>{value} segundos</span>;

export function Results({ questionnaire: q, accent }) {
    const selectedAlterations = ALTERACOES.filter(([key]) => q.alteracoes?.includes(key));

    return <ResultCard title="Avaliação dos Membros Inferiores" accent={accent}>
        <ResultGrid>
            <ResultItem label={QUESTIONS.sustenta_60_segundos}>
                <BooleanBadge value={q.sustenta_60_segundos} />
            </ResultItem>

            <ResultItem label={QUESTIONS.queda_progressiva}>
                <BooleanBadge value={q.queda_progressiva} />
                <ResultChildren>
                    <ResultItem label="Lado observado (queda progressiva)">
                        <DependentValue applies={q.queda_progressiva} value={q.queda_lados}>
                            <ResultText value={sidesAnswer(q.queda_lados)} />
                        </DependentValue>
                    </ResultItem>
                </ResultChildren>
            </ResultItem>

            <ResultItem label={QUESTIONS.tremor_oscilacao}>
                <BooleanBadge value={q.tremor_oscilacao} />
                <ResultChildren>
                    <ResultItem label="Lado observado (tremor, oscilação ou dificuldade)">
                        <DependentValue applies={q.tremor_oscilacao} value={q.tremor_lados}>
                            <ResultText value={sidesAnswer(q.tremor_lados)} />
                        </DependentValue>
                    </ResultItem>
                </ResultChildren>
            </ResultItem>

            <ResultItem label={QUESTIONS.assimetria}>
                <BooleanBadge value={q.assimetria} />
                <ResultChildren>
                    <ResultItem label="Maior comprometimento">
                        <DependentValue applies={q.assimetria} value={q.assimetria_lado}>
                            <ResultText value={sideText(q.assimetria_lado)} />
                        </DependentValue>
                    </ResultItem>
                </ResultChildren>
            </ResultItem>

            <ResultItem label={QUESTIONS.interrupcao}>
                <BooleanBadge value={q.interrupcao} />
                <ResultChildren>
                    <ResultItem label="Membro inferior afetado">
                        <DependentValue applies={q.interrupcao} value={q.interrupcao_lados}>
                            <ResultText value={sidesAnswer(q.interrupcao_lados)} />
                        </DependentValue>
                    </ResultItem>
                    <ResultItem label="Tempo até a queda ou interrupção — membro inferior direito">
                        <DependentValue applies={q.interrupcao} value={q.tempo_direito_segundos}>
                            {secondsAnswer(q.tempo_direito_segundos)}
                        </DependentValue>
                    </ResultItem>
                    <ResultItem label="Tempo até a queda ou interrupção — membro inferior esquerdo">
                        <DependentValue applies={q.interrupcao} value={q.tempo_esquerdo_segundos}>
                            {secondsAnswer(q.tempo_esquerdo_segundos)}
                        </DependentValue>
                    </ResultItem>
                </ResultChildren>
            </ResultItem>

            <ResultItem label="Tipo de alteração observada">
                {selectedAlterations.length ? <ul className="list-disc space-y-1 pl-4">
                    {selectedAlterations.map(([key, label]) => <li key={key}>{label}</li>)}
                </ul> : <NeutralBadge>Não informado</NeutralBadge>}
            </ResultItem>
        </ResultGrid>
    </ResultCard>;
}

export function PatientDetails({ questionnaire: q }) {
    return <dl className="grid grid-cols-2 gap-4">{[
        ['Nome', q.nome_completo], ['RG ou CPF', q.rg_ou_cpf],
        ['Nascimento', formatDateShort(q.data_nascimento)], ['Idade', q.idade],
        ['Sexo', q.sexo], ['Data do exame', formatDateShort(q.data_exame)],
        ['Clínica', q.clinica], ['Equipe', q.team?.name],
        ['Avaliador', q.nome_avaliador], ['CID', q.cid],
    ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="font-semibold">{label}</dt><dd className="mt-1 break-words">{value || 'Não informado'}</dd></div>)}</dl>;
}
